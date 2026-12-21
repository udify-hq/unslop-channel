/**
 * The full report in a tab (Chrome and Edge). This page reads the last report from the extension's storage and
 * hands its HTML to a sandboxed frame, where the report's own script (share card, checklist) may run. The frame
 * has no extension APIs and a unique origin, so that script cannot reach the extension or its storage.
 */
import { extensionApi } from "./browser.ts";
import { LAST_REPORT_KEY, lastReportFromStorage, reportFile } from "./report-download.ts";
import { OPEN_PAUSE_MS, composeUrl } from "../src/share-targets.ts";
import { anchorSave, clipboardImage, copyText, frameAsk, openTab, postTo, textareaCopy } from "./report-share.ts";

const frame = document.getElementById("report-frame");
const stored = extensionApi()
  .storage.local.get(LAST_REPORT_KEY)
  .then((all) => lastReportFromStorage(all));

// Listen before anything else, so the frame's "ready" is not missed while storage is read.
window.addEventListener("message", (event) => {
  if (!(frame instanceof HTMLIFrameElement) || event.source !== frame.contentWindow) return;
  const ask = frameAsk(event.data);
  if (ask) {
    const reply = (result: string) => frame.contentWindow?.postMessage({ unslopReply: ask.id, result }, "*");
    // Say at once that this page will answer, so the frame does not try on its own (and fail) meanwhile.
    reply("pending");
    const env = { navigator, save: anchorSave(document), legacyCopy: textareaCopy(document) };
    if ("copy" in ask) void copyText(ask.copy, env).then((ok) => reply(ok ? "copied" : "failed"));
    else if ("save" in ask) {
      // The Download menu: the file is named from the stored report, and .html is the stored report itself.
      const { save } = ask;
      void stored.then((report) => {
        const body = save.format === "html" ? report?.html : save.body;
        if (!report || !body) return reply("failed");
        const file = reportFile(report.ref, save.format, body);
        try {
          env.save(new Blob([file.body], { type: file.mime }), file.filename);
          reply("saved");
        } catch {
          reply("failed");
        }
      });
    } else if ("open" in ask) reply(openTab(window)(composeUrl(ask.open.net, ask.open.text)) ? "opened" : "blocked");
    else {
      const { net, png, text, filename } = ask.post;
      void postTo(net, png, text, filename, { save: env.save, copyImage: clipboardImage(document, navigator), pause: () => new Promise((r) => setTimeout(r, OPEN_PAUSE_MS)), open: openTab(window) }).then(reply);
    }
    return;
  }
  if (!event.data?.unslopFrameReady) return;
  void stored.then((report) => {
    // The sandboxed frame has an opaque origin, so "*" is the only target that reaches it.
    const params = new URLSearchParams(location.search);
    const lang = params.get("lang");
    // ".pdf" in the panel opens this page with print=1: the frame opens the print window once the report is in.
    const print = params.get("print") === "1";
    if (report?.html) frame.contentWindow?.postMessage({ unslopReportHtml: report.html, unslopReportLang: lang, unslopPrint: print }, "*");
  });
});

void stored.then((report) => {
  if (report?.html) {
    document.title = `Unslop report: ${report.ref}`;
    return;
  }
  const p = document.createElement("p");
  p.textContent = "No full report is saved. Run the check from the Unslop panel, then open the report again.";
  frame?.replaceWith(p);
});
