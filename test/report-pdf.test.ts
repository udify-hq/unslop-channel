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
import type { ChannelSnapshot } from "../src/types.ts";
import { requireArtifact, requireBrowser } from "./chromium-ci.ts";

const snapshot = (name: string) => JSON.parse(readFileSync(join("examples", "channels", `${name}.json`), "utf-8")) as ChannelSnapshot;

test("the full report has a print or save as PDF button in every language, hidden on paper", () => {
  for (const name of ["original-channel", "templated-channel"]) {
    const html = renderChannelHtml(auditChannel(snapshot(name)), { date: "2026-01-01", lang: "vi" });
    assert.match(html, /<button class="btn ghost" id="print" type="button">Print or save as PDF<\/button>/, name);
    assert.match(html, /<button class="btn ghost" id="vi-print" type="button">In hoặc lưu thành PDF<\/button>/, name);
    const print = html.match(/@media print\{[^\n]*\}/)?.[0] ?? "";
    assert.match(print, /\[id\$=print\]/, "the button is not printed");
    assert.match(print, /\.share-band/, "the share section is not printed");
    assert.match(print, /color-scheme:light/, "a dark browser still prints dark text on white paper");
  }
});

test("the panel has a .pdf button beside .md and .json", () => {
  const html = readFileSync("extension/panel.html", "utf-8");
  assert.match(html, /id="download-md"[^\n]*\n[^\n]*id="download-json"[^\n]*\n[^\n]*id="download-pdf"[^>]*data-i18n-title="panel.ui.downloadPdf"[^>]*disabled>\.pdf</);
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
        print: shown("#print"),
        langbar: shown(".langbar"),
        share: shown(".share-band"),
        thumbs: [...document.querySelectorAll(".lang-en .vid img")].filter((i) => (i as HTMLElement).getClientRects().length > 0).length,
        folded: document.querySelectorAll(".lang-en details").length,
        closed: [...document.querySelectorAll(".lang-en details")].filter((d) => !(d as HTMLDetailsElement).open).length,
        ink: getComputedStyle(document.body).color,
      };
    });
    assert.equal(seen.print, false, "the print button is not on paper");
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

test(".pdf in the extension opens the report and starts the print, and the report's own button prints too", async (t) => {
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
    await frame.locator("#vi-print").waitFor({ timeout: 15000 });
    await frame.waitForFunction(() => (window as unknown as { __prints: number }).__prints === 1, undefined, { timeout: 5000 });
    assert.ok(await frame.locator("#lang-vi").isChecked(), "the copy in the panel's language is the one printed");
    await frame.locator("#vi-print").click();
    await frame.waitForFunction(() => (window as unknown as { __prints: number }).__prints === 2, undefined, { timeout: 5000 });

    // Without ?print=1 the report opens as before, with no print window.
    const plain = await context.newPage();
    await plain.goto(`${origin}/report-view.html?lang=en`);
    const plainFrame = plain.frames().find((f) => f !== plain.mainFrame())!;
    await plainFrame.locator("#print").waitFor({ timeout: 15000 });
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
