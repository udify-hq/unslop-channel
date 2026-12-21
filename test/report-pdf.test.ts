/**
 * The full report can be saved as a PDF (the browser's print window, "Save as PDF"): from a button in the
 * report itself, and from ".pdf" in the extension panel, which opens the report in a tab and starts the print.
 * The printed copy keeps the thumbnails, drops the buttons and the share card, and opens the folded sections.
 */
import { test } from "node:test";
import assert from "node:assert";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright-core";
import { auditChannel } from "../src/channel.ts";
import { renderChannelHtml } from "../src/report-html.ts";
import { render } from "../src/report.ts";
import type { ChannelSnapshot } from "../src/types.ts";
import { requireArtifact, requireBrowser } from "./chromium-ci.ts";

const snapshot = (name: string) => JSON.parse(readFileSync(join("examples", "channels", `${name}.json`), "utf-8")) as ChannelSnapshot;

test("the full report has one Download menu (.md, .json, .pdf, .html) in every language, hidden on paper", () => {
  for (const name of ["original-channel", "templated-channel"]) {
    const html = renderChannelHtml(auditChannel(snapshot(name)), { date: "2026-01-01", lang: "vi" });
    assert.doesNotMatch(html, /id="(vi-)?print"/, "the lone print button is now a menu item");
    for (const [p, word] of [["", "Download"], ["vi-", "Tải về"]]) {
      const menu = html.match(new RegExp(`<details class="dl" id="${p}dl"><summary>${word}</summary>.*?</details>`))?.[0] ?? "";
      assert.deepEqual([...menu.matchAll(/data-dl="(\w+)"/g)].map((m) => m[1]), ["md", "json", "pdf", "html"], `${name} ${word}`);
    }
    // At the top right: in the bar beside EN | VI, above the report, not under "Fix these first".
    for (const p of ["", "vi-"]) assert.match(html, new RegExp(`<div class="langbar"><div class="tools"><details class="dl" id="${p}dl">.*?</div><div class="langs" role="group"[^>]*>.*?</div></div>\\s*<header class="top">`));
    assert.match(html, /data-dl="pdf"><b>\.pdf<\/b><small>In hoặc lưu thành PDF<\/small>/);
    const print = html.match(/@media print\{[^\n]*\}/)?.[0] ?? "";
    assert.match(print, /\.dl[,{]/, "the menu is not printed");
    assert.match(print, /\.share-band/, "the share section is not printed");
    assert.match(print, /color-scheme:light/, "a dark browser still prints dark text on white paper");
  }
});

test("the report's .md and .json are the CLI's files, in the language of each copy", () => {
  const report = auditChannel(snapshot("templated-channel"));
  const html = renderChannelHtml(report, { date: "2026-01-01", lang: "en" });
  for (const [id, lang] of [["files", "en"], ["vi-files", "vi"]] as const) {
    const raw = html.match(new RegExp(`<script type="application/json" id="${id}">(.*?)</script>`))?.[1];
    assert.ok(raw, id);
    assert.ok(!raw.includes("<"), "nothing in the data can end the script block");
    const files = JSON.parse(raw) as { name: string; md: string; json: unknown };
    assert.equal(files.md, render(report, "md", lang));
    assert.equal(JSON.stringify(files.json, null, 2) + "\n", render(report, "json", lang));
    assert.match(files.name, /^[A-Za-z0-9@._-]+$/);
  }
});

test("the panel has one Download menu in place of .md, .json and .pdf", () => {
  const html = readFileSync("extension/panel.html", "utf-8");
  assert.doesNotMatch(html, /id="download-(md|json|pdf)"/);
  const menu = html.match(/<details id="download" class="dl" hidden>[\s\S]*?<\/details>/)?.[0] ?? "";
  assert.match(menu, /data-i18n="html.download">Download</);
  assert.deepEqual([...menu.matchAll(/data-dl="(\w+)"/g)].map((m) => m[1]), ["md", "json", "pdf", "html"]);
});

test("printing the report keeps the thumbnails and the folded sections, and leaves out the buttons", async (t) => {
  let browser;
  try {
    browser = await chromium.launch({ channel: "chromium", headless: true });
  } catch (err) {
    requireBrowser(t, err);
    return;
  }
  try {
    const report = auditChannel(snapshot("templated-channel"));
    const ids = report.topFixes.flatMap((f) => f.evidence.map((e) => e.ref)).filter(Boolean) as string[];
    assert.ok(ids.length, "the example has videos to show");
    const dot = "data:image/gif;base64,R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==";
    const html = renderChannelHtml(report, { date: "2026-01-01", lang: "en", thumbnails: Object.fromEntries(ids.map((id) => [id, dot])) });
    const page = await browser.newPage({ colorScheme: "dark" });
    await page.setContent(html);
    await page.emulateMedia({ media: "print" });
    const seen = await page.evaluate(() => {
      const shown = (sel: string) => [...document.querySelectorAll(".lang-en " + sel)].some((el) => (el as HTMLElement).getClientRects().length > 0);
      window.dispatchEvent(new Event("beforeprint"));
      return {
        print: shown(".dl"),
        langbar: shown(".langbar"),
        share: shown(".share-band"),
        thumbs: [...document.querySelectorAll(".lang-en .vid img")].filter((i) => (i as HTMLElement).getClientRects().length > 0).length,
        folded: document.querySelectorAll(".lang-en details").length,
        closed: [...document.querySelectorAll(".lang-en details")].filter((d) => !(d as HTMLDetailsElement).open).length,
        ink: getComputedStyle(document.body).color,
      };
    });
    assert.equal(seen.print, false, "the Download menu is not on paper");
    assert.equal(seen.share, false, "the share card is not on paper");
    assert.equal(seen.langbar, false, "the EN | VI switch is not on paper");
    assert.ok(seen.thumbs > 0, "the thumbnails are on paper");
    assert.ok(seen.folded > 0, "the report has folded sections to open");
    assert.equal(seen.closed, 0, "the folded sections open for the print");
    assert.equal(seen.ink, "rgb(17, 17, 17)", "dark text on paper, even in a dark browser");
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    assert.ok(await page.evaluate(() => [...document.querySelectorAll(".lang-en details")].every((d) => !(d as HTMLDetailsElement).open)), "they fold again after");
    const pdf = await page.pdf({ format: "A4", printBackground: true });
    assert.ok(pdf.subarray(0, 5).toString() === "%PDF-" && pdf.length > 10_000);
  } finally {
    await browser.close();
  }
});

test(".pdf in the extension opens the report and starts the print; the report's own Download menu prints and saves files", async (t) => {
  const extDir = join(process.cwd(), "dist-extension", "chromium");
  if (!requireArtifact(t, existsSync(join(extDir, "report-view.js")), "dist-extension/chromium")) return;
  const userDataDir = mkdtempSync(join(tmpdir(), "unslop-pdf-"));
  let context;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      channel: "chromium",
      headless: true,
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
    const origin = `chrome-extension://${worker.url().split("/")[2]!}`;
    const html = renderChannelHtml(auditChannel(snapshot("templated-channel")), { date: "2026-01-01", lang: "en" });
    await worker.evaluate(async (stored) => {
      await (globalThis as unknown as { chrome: { storage: { local: { set: (v: unknown) => Promise<void> } } } }).chrome.storage.local.set({ lastReport: stored });
    }, { ref: "@example", markdown: "# x", json: "{}", html });
    // Count print calls in every frame. document.open keeps the window, so the count survives the report being written in.
    await context.addInitScript(() => {
      const w = window as unknown as { __prints: number };
      w.__prints = 0;
      window.print = () => {
        w.__prints++;
      };
    });
    const blocked: string[] = [];
    const page = await context.newPage();
    page.on("console", (m) => {
      if (/print/i.test(m.text()) && /sandbox|allow-modals/i.test(m.text())) blocked.push(m.text());
    });
    await page.goto(`${origin}/report-view.html?lang=vi&print=1`);
    const frame = page.frames().find((f) => f !== page.mainFrame());
    assert.ok(frame, "the report frame is there");
    await frame.locator("#vi-dl").waitFor({ timeout: 15000 });
    await frame.waitForFunction(() => (window as unknown as { __prints: number }).__prints === 1, undefined, { timeout: 5000 });
    assert.ok(await frame.locator("#lang-vi").isChecked(), "the copy in the panel's language is the one printed");
    await frame.locator("#vi-dl summary").click();
    await frame.locator('#vi-dl [data-dl="pdf"]').click();
    await frame.waitForFunction(() => (window as unknown as { __prints: number }).__prints === 2, undefined, { timeout: 5000 });
    // .md and .html: the sandboxed frame cannot download, so the extension page saves them, named from the stored report.
    const saved = async (format: string) => {
      await frame.locator("#vi-dl summary").click();
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 5000 }), frame.locator(`#vi-dl [data-dl="${format}"]`).click()]);
      const path = await download.path();
      return { name: download.suggestedFilename(), body: readFileSync(path!, "utf-8") };
    };
    const md = await saved("md");
    assert.equal(md.name, "unslop-example.md");
    assert.equal(md.body, render(auditChannel(snapshot("templated-channel")), "md", "vi"), "the Vietnamese copy saves the Vietnamese Markdown");
    const page2 = await saved("html");
    assert.equal(page2.name, "unslop-example.html");
    assert.equal(page2.body, html, ".html is the stored report");

    // Without ?print=1 the report opens as before, with no print window.
    const plain = await context.newPage();
    await plain.goto(`${origin}/report-view.html?lang=en`);
    const plainFrame = plain.frames().find((f) => f !== plain.mainFrame())!;
    await plainFrame.locator("#dl").waitFor({ timeout: 15000 });
    await plain.waitForTimeout(500);
    assert.equal(await plainFrame.evaluate(() => (window as unknown as { __prints: number }).__prints), 0);
    assert.deepEqual(blocked, []);
  } finally {
    await context.close();
    rmSync(userDataDir, { recursive: true, force: true });
  }
});

test("the sandboxed report frame may open the print window (allow-modals)", async (t) => {
  const extDir = join(process.cwd(), "dist-extension", "chromium");
  if (!requireArtifact(t, existsSync(join(extDir, "report-view.js")), "dist-extension/chromium")) return;
  const manifest = JSON.parse(readFileSync(join(extDir, "manifest.json"), "utf-8"));
  const csp: string | undefined = manifest.content_security_policy?.sandbox;
  // Chrome's default sandbox policy allows modals, and so print(). A policy set here must keep it.
  if (csp) assert.match(csp, /allow-modals/);
});
