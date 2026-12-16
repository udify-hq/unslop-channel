/**
 * The full report runs in a sandboxed frame, where a download or a clipboard write is blocked without a word.
 * One press of Share must still leave the card in downloads and the post text on the clipboard, when the
 * browser has no share sheet (headless Chromium has none). The extension page does both for the frame.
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
import { copyText, frameAsk, shareCard, type ShareEnv } from "../extension/report-share.ts";

test("Share in the extension's full report saves the card and copies the post text", async (t) => {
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
    const share = frame.locator("#share").first();
    await share.waitFor({ timeout: 15000 });

    const [download] = await Promise.all([page.waitForEvent("download", { timeout: 10000 }), share.click()]);
    assert.equal(download.suggestedFilename(), "unslop-2026-01-01.png");
    const png = readFileSync(await download.path());
    assert.deepEqual([...png.subarray(1, 4)], [0x50, 0x4e, 0x47], "the download is a PNG");

    const toast = frame.locator("#sharetoast").first();
    await assert.doesNotReject(toast.filter({ hasText: /downloads/ }).waitFor({ timeout: 5000 }));
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    assert.match(clip, /Not YouTube data, not affiliated with YouTube/);
  } finally {
    await context.close();
    rmSync(userDataDir, { recursive: true, force: true });
  }
});

const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: "image/png" });
function env(opts: { sheet?: "ok" | "abort" | "fail" | "none"; save?: boolean; clip?: boolean }) {
  const calls: string[] = [];
  const nav = {
    clipboard: { writeText: async (t: string) => { if (opts.clip === false) throw new Error("blocked"); calls.push(`copy:${t}`); } },
    ...(opts.sheet && opts.sheet !== "none"
      ? {
          canShare: () => true,
          share: async (d: { files?: File[]; text?: string }) => {
            if (opts.sheet === "abort") throw Object.assign(new Error("x"), { name: "AbortError" });
            if (opts.sheet === "fail") throw Object.assign(new Error("x"), { name: "NotAllowedError" });
            calls.push(`share:${d.files?.[0]?.name}:${d.text}`);
          },
        }
      : {}),
  } as unknown as ShareEnv["navigator"];
  return { calls, env: { navigator: nav, save: (_b: Blob, name: string) => { if (opts.save === false) throw new Error("no"); calls.push(`save:${name}`); } } };
}

test("Share opens the share sheet with the card and the text when the browser has one", async () => {
  const { calls, env: e } = env({ sheet: "ok" });
  assert.equal(await shareCard(png, "post", "unslop-2026-01-01.png", e), "shared");
  assert.deepEqual(calls, ["share:unslop-2026-01-01.png:post"]);
});

test("closing the share sheet does nothing else; a failed sheet falls back to save and copy", async () => {
  const closed = env({ sheet: "abort" });
  assert.equal(await shareCard(png, "post", "unslop-2026-01-01.png", closed.env), "cancelled");
  assert.deepEqual(closed.calls, []);
  const failed = env({ sheet: "fail" });
  assert.equal(await shareCard(png, "post", "unslop-2026-01-01.png", failed.env), "saved-copied");
  assert.deepEqual(failed.calls, ["save:unslop-2026-01-01.png", "copy:post"]);
});

test("without a share sheet, Share says exactly what it managed to do", async () => {
  assert.equal(await shareCard(png, "p", "unslop-2026-01-01.png", env({}).env), "saved-copied");
  assert.equal(await shareCard(png, "p", "unslop-2026-01-01.png", env({ clip: false }).env), "saved");
  assert.equal(await shareCard(png, "p", "unslop-2026-01-01.png", env({ save: false }).env), "copied");
  assert.equal(await shareCard(png, "p", "unslop-2026-01-01.png", env({ save: false, clip: false }).env), "failed");
});

test("the extension page takes only a well-formed ask from the report frame", () => {
  assert.deepEqual(frameAsk({ unslopAsk: "1", copy: "x" }), { id: "1", copy: "x" });
  const ask = frameAsk({ unslopAsk: "1", share: { png, text: "t", filename: "../../evil.exe" } });
  assert.ok(ask && "share" in ask);
  assert.equal(ask.share.filename, "unslop.png");
  assert.equal(frameAsk({ unslopAsk: "1", share: { png: new Blob(["x"], { type: "text/html" }), text: "t" } }), undefined);
  assert.equal(frameAsk({ copy: "x" }), undefined);
  assert.equal(frameAsk("x"), undefined);
});

test("when the clipboard API refuses (the press was in the frame), the copy goes through a focused text box", async () => {
  const { env: e } = env({ clip: false });
  const copied: string[] = [];
  assert.equal(await copyText("post", { ...e, legacyCopy: (t) => (copied.push(t), true) }), true);
  assert.deepEqual(copied, ["post"]);
  assert.equal(await shareCard(png, "p", "unslop-2026-01-01.png", { ...e, legacyCopy: () => true }), "saved-copied");
  assert.equal(await copyText("post", { ...e, legacyCopy: () => false }), false);
});
