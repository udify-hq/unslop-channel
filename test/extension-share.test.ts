/**
 * The full report runs in a sandboxed frame, where a clipboard write is blocked without a word and a new tab
 * would be sandboxed too. One press of a "Post to" button must still leave one image on the clipboard and open
 * the network's new post. The extension page does both for the frame.
 */
import { test } from "node:test";
import assert from "node:assert";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { auditChannel } from "../src/channel.ts";
import { renderChannelHtml } from "../src/report-html.ts";
import type { ChannelSnapshot } from "../src/types.ts";
import { requireArtifact, requireBrowser } from "./chromium-ci.ts";
import { copyText, frameAsk, postTo, type PostEnv, type ShareEnv } from "../extension/report-share.ts";
import { composeUrl } from "../src/share-targets.ts";

test("Post to X in the extension's full report copies one image and opens X's new post", async (t) => {
  const extDir = join(process.cwd(), "dist-extension", "chromium");
  if (!requireArtifact(t, existsSync(join(extDir, "report-view.js")), "dist-extension/chromium")) return;

  const userDataDir = mkdtempSync(join(tmpdir(), "unslop-share-"));
  let context;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: "chromium",
      headless: true,
      acceptDownloads: true,
      args: [`--disable-extensions-except=${extDir}`, `--load-extension=${extDir}`],
    });
  } catch (err) {
    rmSync(userDataDir, { recursive: true, force: true });
    requireBrowser(t, err);
    return;
  }

  try {
    let [worker] = context.serviceWorkers();
    if (!worker) worker = await context.waitForEvent("serviceworker", { timeout: 15000 });
    const id = worker.url().split("/")[2]!;
    const origin = `chrome-extension://${id}`;
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);

    const snapshot = JSON.parse(readFileSync(join("examples", "channels", "original-channel.json"), "utf-8")) as ChannelSnapshot;
    const html = renderChannelHtml(auditChannel(snapshot), { date: "2026-01-01", lang: "en" });
    await worker.evaluate(async (stored) => {
      await (globalThis as unknown as { chrome: { storage: { local: { set: (v: unknown) => Promise<void> } } } }).chrome.storage.local.set({ lastReport: stored });
    }, { ref: "@example", markdown: "# x", json: "{}", html });

    const page = await context.newPage();
    await page.goto(`${origin}/report-view.html?lang=en`);
    const frame = page.frameLocator("#report-frame");
    const toast = frame.locator("#sharetoast").first();
    await frame.locator("#post-x").first().waitFor({ timeout: 15000 });

    // "Post to X": one image on the clipboard (a paste adds one picture), and X's new post with the text filled in.
    await context.route(/^https:\/\/(x|www\.facebook)\.com\//, (route) => route.fulfill({ status: 200, contentType: "text/html", body: "<p>stub</p>" }));
    const [tab] = await Promise.all([context.waitForEvent("page", { timeout: 10000 }), frame.locator("#post-x").first().click()]);
    await tab.waitForURL(/^https:\/\/x\.com\/intent\/tweet\?text=/, { timeout: 10000 });
    const text = new URL(tab.url()).searchParams.get("text") ?? "";
    assert.match(text, /Not YouTube data/);
    assert.doesNotMatch(text, /https?:|github\.com/, "no link in the text, so the network shows the pasted card, not a link preview");
    assert.equal(await tab.evaluate(() => window.opener), null, "the new tab cannot reach the report");
    const types = await page.evaluate(async () => (await navigator.clipboard.read()).map((item) => item.types));
    assert.deepEqual(types, [["image/png"]], "the clipboard holds exactly one image");
    await assert.doesNotReject(toast.filter({ hasText: /The card image is copied/ }).waitFor({ timeout: 5000 }));
    const steps = await frame.locator("#pasteguide").first().innerText();
    assert.match(steps, /in the X tab/);
    assert.match(steps, /Press (⌘V|Ctrl\+V) to paste the card/);
  } finally {
    await context.close();
    rmSync(userDataDir, { recursive: true, force: true });
  }
});

const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
function env(opts: { clip?: boolean }) {
  const nav = { clipboard: { writeText: async () => { if (opts.clip === false) throw new Error("blocked"); } } } as unknown as ShareEnv["navigator"];
  return { env: { navigator: nav, save: () => {} } };
}

test("the extension page takes only a well-formed ask from the report frame", () => {
  assert.deepEqual(frameAsk({ unslopAsk: "1", copy: "x" }), { id: "1", copy: "x" });
  const ask = frameAsk({ unslopAsk: "1", post: { net: "x", png, text: "t", filename: "../../evil.exe" } });
  assert.ok(ask && "post" in ask);
  assert.equal(ask.post.filename, "unslop.png");
  assert.equal(frameAsk({ unslopAsk: "1", post: { net: "x", png: new Blob(["x"], { type: "text/html" }), text: "t" } }), undefined);
  assert.equal(frameAsk({ copy: "x" }), undefined);
  assert.equal(frameAsk("x"), undefined);
});

test("the report's Download menu may ask the extension to save .md, .json or .html, never another kind or name", () => {
  assert.deepEqual(frameAsk({ unslopAsk: "4", save: { format: "md", body: "# x" } }), { id: "4", save: { format: "md", body: "# x" } });
  assert.deepEqual(frameAsk({ unslopAsk: "4", save: { format: "json", body: "{}", filename: "../../evil.exe" } }), { id: "4", save: { format: "json", body: "{}" } });
  // .html saves the stored report, so the frame's own body is dropped.
  assert.deepEqual(frameAsk({ unslopAsk: "4", save: { format: "html", body: "<script>evil</script>" } }), { id: "4", save: { format: "html" } });
  assert.equal(frameAsk({ unslopAsk: "4", save: { format: "exe", body: "x" } }), undefined);
  assert.equal(frameAsk({ unslopAsk: "4", save: { format: "md" } }), undefined);
  assert.equal(frameAsk({ unslopAsk: "4", save: { format: "md", body: "x".repeat(8 * 1024 * 1024 + 1) } }), undefined);
});

test("when the clipboard API refuses (the press was in the frame), the copy goes through a focused text box", async () => {
  const { env: e } = env({ clip: false });
  const copied: string[] = [];
  assert.equal(await copyText("post", { ...e, legacyCopy: (t) => (copied.push(t), true) }), true);
  assert.deepEqual(copied, ["post"]);
  assert.equal(await copyText("post", { ...e, legacyCopy: () => false }), false);
});

function postEnv(opts: { copy?: boolean; save?: boolean; open?: boolean }) {
  const calls: string[] = [];
  const e: PostEnv = {
    copyImage: async () => { if (opts.copy === false) throw new Error("not focused"); calls.push("copy"); },
    save: (_b, name) => { if (opts.save === false) throw new Error("no"); calls.push(`save:${name}`); },
    pause: async () => { calls.push("pause"); },
    open: (url) => { calls.push(`open:${url}`); return opts.open !== false; },
  };
  return { calls, e };
}

test("Post to copies the card first, pauses so the paste steps can be read, then opens the network's new post with the text filled in", async () => {
  const { calls, e } = postEnv({});
  assert.equal(await postTo("x", png, "a b & c", "unslop-2026-01-01.png", e), "posted");
  assert.deepEqual(calls, ["copy", "pause", "open:https://x.com/intent/tweet?text=a%20b%20%26%20c"]);
  assert.equal(composeUrl("facebook", "ignored"), "https://www.facebook.com/");
  assert.equal(composeUrl("threads", "hi"), "https://www.threads.com/intent/post?text=hi");
  assert.match(composeUrl("linkedin", "hi"), /^https:\/\/www\.linkedin\.com\/feed\/\?shareActive=true&text=hi$/);
});

test("Post to says what happened when the copy or the new tab is refused", async () => {
  assert.equal(await postTo("facebook", png, "t", "unslop-2026-01-01.png", postEnv({ copy: false }).e), "saved-opened");
  assert.equal(await postTo("facebook", png, "t", "unslop-2026-01-01.png", postEnv({ copy: false, save: false }).e), "opened");
  assert.equal(await postTo("facebook", png, "t", "unslop-2026-01-01.png", postEnv({ open: false }).e), "blocked");
});

test("the extension page takes a post ask only for a known network and a PNG", () => {
  const ask = frameAsk({ unslopAsk: "2", post: { net: "x", png, text: "t", filename: "unslop-2026-01-01.png" } });
  assert.ok(ask && "post" in ask);
  assert.equal(ask.post.net, "x");
  assert.equal(frameAsk({ unslopAsk: "2", post: { net: "https://evil.example/", png, text: "t" } }), undefined);
  assert.equal(frameAsk({ unslopAsk: "2", post: { net: "x", png: new Blob(["x"]), text: "t" } }), undefined);
});

test("without a pause the tab opens right after the copy; a fresh Open press may ask only to open a known network", async () => {
  const calls: string[] = [];
  const e: PostEnv = { copyImage: async () => { calls.push("copy"); }, save: () => {}, open: (u) => (calls.push(u), true) };
  assert.equal(await postTo("threads", png, "hi", "unslop-2026-01-01.png", e), "posted");
  assert.deepEqual(calls, ["copy", "https://www.threads.com/intent/post?text=hi"]);
  const ask = frameAsk({ unslopAsk: "3", open: { net: "linkedin", text: "t" } });
  assert.ok(ask && "open" in ask);
  assert.deepEqual(ask.open, { net: "linkedin", text: "t" });
  assert.equal(frameAsk({ unslopAsk: "3", open: { net: "javascript:alert(1)", text: "t" } }), undefined);
});
