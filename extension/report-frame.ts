/**
 * Runs in the sandboxed frame (manifest "sandbox"). Takes the report HTML from the page that holds this frame,
 * and nothing else, then replaces this page with it so the report's own inline script can run.
 */
window.addEventListener("message", (event: MessageEvent) => {
  if (event.source !== window.parent) return;
  const html: unknown = event.data?.unslopReportHtml;
  if (typeof html !== "string") return;
  document.open();
  document.write(html);
  document.close();
  // Show the language the panel was in. The report's own switch (CSS radio inputs) still works.
  const lang: unknown = event.data?.unslopReportLang;
  const radio = typeof lang === "string" && /^[a-z]{2}$/.test(lang) ? document.getElementById(`lang-${lang}`) : null;
  if (radio instanceof HTMLInputElement) radio.checked = true;
  if (event.data?.unslopPrint === true) void imagesLoaded(document).then(() => window.print());
});

/** Waits for the thumbnails, so the print does not catch an empty box. A broken image does not hold it up. */
function imagesLoaded(doc: Document): Promise<void> {
  const pending = [...doc.images].filter((img) => !img.complete);
  return Promise.all(
    pending.map((img) => new Promise<void>((done) => {
      img.addEventListener("load", () => done(), { once: true });
      img.addEventListener("error", () => done(), { once: true });
    })),
  ).then(() => undefined);
}
window.parent.postMessage({ unslopFrameReady: true }, "*");
