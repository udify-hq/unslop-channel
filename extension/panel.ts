/**
 * Panel page shared by Chrome, Edge and Firefox.
 * Browser differences go through ./browser.ts.
 */
import { auditChannel, configurePlatform, DEFAULT_CONFIG, fetchChannel, render, reportThumbnails } from "../src/core.ts";
import { waitNote } from "../src/ingest/pages.ts";
import { attachFetchedTranscripts } from "../src/ingest/transcripts.ts";
import { API_KEY_STORAGE_KEY, readApiKey } from "./api-key.ts";
import { activeTabAvatar } from "./channel-avatar-core.ts";
import { activeTabUrl, extensionApi, onActiveTabChange, openOptionsPage, runtimeUrl, transcriptWay } from "./browser.ts";
import { extractChannelRef, isYouTubePageUrl } from "./channel-ref.ts";
import { panelFetchOptions, panelImageFetcher } from "./check-options.ts";
import { downloadText, LAST_REPORT_KEY, lastReportFromStorage, reportBody, reportFile, type StoredReport } from "./report-download.ts";
import { cacheStorageKey, cacheWriter, clearExtensionData, fillCacheMap, memoryCache } from "./storage-cache.ts";
import { runGuard } from "./run-guard.ts";
import { openTabReader, tabTranscriptOptions, transcriptNote } from "./transcript-tab.ts";
import { pacedFetch, startWaitBudget } from "./paced-fetch.ts";
import { loadWebpWasm } from "./webp-loader.ts";
import { panelLang, parseChannelReport, progressStep, resultHtml, resultViews, type SinceLast } from "./panel-view.ts";
import { sinceLast } from "../src/creator-view.ts";
import { LANGS, translator, type Lang, type MsgKey, type Params } from "../src/i18n.ts";

// Called by the unpacked-extension test from this extension page.
// Web pages cannot see it: this file is not a content script.
const unslopPanel = {
  extractChannelRef,
  loadWebpWasm,
  auditChannel,
  render,
  resultViews,
};
Object.assign(globalThis, { unslopPanel });

const cacheMemory = new Map<string, string>();
const PANEL_LANG_KEY = "panelLang";

const cacheWrites = cacheWriter(extensionApi);
const runs = runGuard();
// Set while a check runs. After Clear data it reports false, and that check's
// cache writes are dropped, so they cannot bring the cleared cache back.
let runIsCurrent: () => boolean = () => true;

configurePlatform({
  cache: memoryCache(cacheMemory, (kind, id, text) => {
    if (!runIsCurrent()) {
      cacheMemory.delete(cacheStorageKey(kind, id));
      return;
    }
    cacheWrites.persist(kind, id, text);
  }),
  loadWebpWasm,
});

function boot(): void {
  const statusLine = document.getElementById("status-line");
  const transcriptNoteEl = document.getElementById("transcript-note");
  const channelRefDiv = document.getElementById("channel-ref");
  const checkBtn = document.getElementById("check-btn");
  const optionsBtn = document.getElementById("options-btn");
  const reportDiv = document.getElementById("report");
  const download = document.getElementById("download");
  const openFull = document.getElementById("open-full");
  const clearBtn = document.getElementById("clear-data");
  const channelCard = document.getElementById("channel-card");
  const channelSub = document.getElementById("channel-sub");
  const channelAvatar = document.getElementById("channel-avatar");
  const stepsList = document.getElementById("steps");
  const reportText = document.getElementById("report-text");
  if (
    !channelCard ||
    !channelSub ||
    !(channelAvatar instanceof HTMLImageElement) ||
    !stepsList ||
    !reportText ||
    !statusLine ||
    !channelRefDiv ||
    !(checkBtn instanceof HTMLButtonElement) ||
    !(optionsBtn instanceof HTMLButtonElement) ||
    !reportDiv ||
    !(download instanceof HTMLDetailsElement) ||
    !(openFull instanceof HTMLButtonElement) ||
    !(clearBtn instanceof HTMLButtonElement)
  ) {
    return;
  }

  let current: StoredReport | undefined;
  let checking = false;

  // The panel's language: its own words and the result. Picked on the EN | VI switch and kept between
  // sessions; before that, the browser's language. Clear data forgets the pick.
  let lang: Lang = panelLang(undefined, navigator.language);
  const t = (key: MsgKey, params?: Params): string => translator(lang).t(key, params);
  // The words in panel.html carry data-i18n; this writes them in the panel's language.
  const applyLang = (): void => {
    document.documentElement.lang = lang;
    document.querySelectorAll<HTMLElement>("[data-i18n]").forEach((el) => {
      el.textContent = t(el.dataset.i18n as MsgKey);
    });
    document.querySelectorAll<HTMLElement>("[data-i18n-title]").forEach((el) => {
      el.title = t(el.dataset.i18nTitle as MsgKey);
    });
    document.querySelectorAll<HTMLElement>("[data-i18n-label]").forEach((el) => {
      el.setAttribute("aria-label", t(el.dataset.i18nLabel as MsgKey));
    });
    if (transcriptNoteEl) transcriptNoteEl.textContent = transcriptNote(transcriptWay(extensionApi()), lang);
  };
  applyLang();

  const stepOrder = ["data", "transcripts", "analyzing"] as const;
  const stepItems = stepOrder.map((step) => stepsList.querySelector<HTMLElement>(`[data-step="${step}"]`));

  // While a check runs, its progress shows as three steps; the status line keeps errors and the end result.
  const showProgress = (message: string): void => {
    const at = progressStep(message);
    const index = stepOrder.indexOf(at.step);
    stepsList.hidden = false;
    stepItems.forEach((item, i) => {
      if (!item) return;
      item.className = `step ${i < index ? "done" : i === index ? "now" : "todo"}`;
      const note = item.querySelector("small");
      const bar = item.querySelector<HTMLElement>(".bar i");
      if (i === index && at.step === "transcripts") {
        if (note) note.textContent = at.total ? t("panel.ui.progress", { done: at.done ?? 0, total: at.total }) : "";
        if (bar) bar.style.width = at.total ? `${Math.round(((at.done ?? 0) / at.total) * 100)}%` : "0";
      }
      if (i > index && note) note.textContent = "";
      if (i > index && bar) bar.style.width = "0";
    });
  };

  const setStatus = (message: string, kind: "" | "loading" | "error"): void => {
    if (kind === "loading") {
      showProgress(message);
      statusLine.className = "";
      statusLine.textContent = "";
      return;
    }
    stepsList.hidden = true;
    statusLine.className = kind;
    statusLine.textContent = message;
  };

  // The page the avatar belongs to; an answer for an earlier page is dropped.
  let avatarFor: string | undefined;
  let avatarAsking: string | undefined; // A lookup for this page is still running.
  const setChannel = (ref: string, sub: string, ready: boolean, pageUrl?: string): void => {
    channelRefDiv.textContent = ref;
    channelSub.textContent = sub;
    channelCard.classList.toggle("off", !ready);
    // Same page: keep the picture shown, or let the lookup already running finish.
    if (pageUrl !== undefined && pageUrl === avatarFor && (!channelAvatar.hidden || avatarAsking === pageUrl)) return;
    avatarFor = pageUrl;
    channelAvatar.hidden = true;
    channelAvatar.removeAttribute("src");
    if (!pageUrl) return;
    avatarAsking = pageUrl;
    void activeTabAvatar(extensionApi(), pageUrl).then((avatar) => {
      if (avatarAsking === pageUrl) avatarAsking = undefined;
      if (!avatar || avatarFor !== pageUrl) return;
      channelAvatar.src = avatar;
      channelAvatar.hidden = false;
    });
  };

  const showReport = (stored: StoredReport): void => {
    current = stored;
    const view = stored.views?.[lang] ?? stored.views?.en;
    const report = view ? undefined : parseChannelReport(stored.json);
    if (view) {
      reportDiv.innerHTML = view;
      reportText.textContent = "";
    } else if (report) {
      // Saved by an earlier version: only the JSON is there, and it can be shown in English only.
      reportDiv.innerHTML = resultHtml(report, "en");
      reportDiv.querySelector(".langs")?.remove();
      reportText.textContent = "";
    } else {
      reportDiv.textContent = "";
      reportText.textContent = stored.markdown;
    }
    download.hidden = false;
    openFull.disabled = !stored.html;
    // .pdf and .html come from the full report, which reports saved by an earlier version do not have.
    download.querySelectorAll<HTMLButtonElement>('[data-dl="pdf"], [data-dl="html"]').forEach((b) => (b.disabled = !stored.html));
  };

  reportDiv.addEventListener("click", (event) => {
    // #148: "Check again" on a rule that was not checked runs the whole check again; pages already read come from the cache.
    if ((event.target as Element | null)?.closest?.("[data-check-again]")) {
      if (!checkBtn.disabled && !checking) checkBtn.click();
      return;
    }
    const button = (event.target as Element | null)?.closest?.("[data-lang]");
    const next = button?.getAttribute("data-lang");
    if (!next || !(LANGS as readonly string[]).includes(next) || next === lang) return;
    lang = next as Lang;
    applyLang();
    if (current) showReport(current);
    // The button and the channel line under it change language too.
    if (!checking) void refreshPage().catch(() => undefined);
    void extensionApi().storage.local.set({ [PANEL_LANG_KEY]: lang }).catch(() => undefined);
  });

  const clearReportView = (): void => {
    current = undefined;
    reportDiv.textContent = "";
    reportText.textContent = "";
    download.open = false;
    download.hidden = true;
    openFull.disabled = true;
  };

  const refreshPage = async (): Promise<void> => {
    checkBtn.textContent = t("panel.ui.checkChannel");
    const url = await activeTabUrl();
    if (url && isYouTubePageUrl(url)) {
      const ref = extractChannelRef(url);
      if (ref) {
        const again = current?.ref === ref;
        setChannel(ref, t(again ? "panel.ui.checkedRunAgain" : "panel.ui.ready"), true, url);
        if (again) checkBtn.textContent = t("panel.checkAgain");
        checkBtn.disabled = false;
        return;
      }
      setChannel(t("panel.ui.noChannel"), t("panel.ui.noChannelHint"), false);
      checkBtn.disabled = true;
      return;
    }
    setChannel(t("panel.ui.openYouTube"), t("panel.ui.openYouTubeHint"), false);
    checkBtn.disabled = true;
  };

  optionsBtn.addEventListener("click", () => {
    void openOptionsPage().catch((err: unknown) => {
      setStatus(err instanceof Error ? err.message : String(err), "error");
    });
  });

  // Chrome and Edge show the full report in a tab, inside a sandboxed frame where its own script may run.
  // Firefox has no sandboxed extension pages, so there the report is saved as an .html file to open.
  // ".pdf" opens the same tab and starts the browser's print window, where "Save as PDF" is a printer.
  const openReport = (print: boolean): void => {
    if (!current?.html) return;
    const api = extensionApi();
    if (api.runtime.getManifest?.().sandbox?.pages?.includes("report-frame.html")) {
      void api.tabs.create({ url: runtimeUrl(`report-view.html?lang=${lang}${print ? "&print=1" : ""}`), active: true }).catch((err: unknown) => {
        setStatus(err instanceof Error ? err.message : String(err), "error");
      });
      return;
    }
    downloadText(reportFile(current.ref, "html", current.html));
    setStatus(t(print ? "panel.ui.savedHtmlPdf" : "panel.ui.savedHtml"), "");
  };
  openFull.addEventListener("click", () => openReport(false));

  // One Download menu: .md and .json as the CLI writes them, .pdf through the print window, .html the full report.
  download.querySelectorAll<HTMLButtonElement>("[data-dl]").forEach((item) => {
    item.addEventListener("click", () => {
      download.open = false;
      if (!current) return;
      const format = item.dataset.dl;
      if (format === "md" || format === "json") downloadText(reportFile(current.ref, format, reportBody(current, format, lang)));
      else if (format === "pdf") openReport(true);
      else if (format === "html" && current.html) downloadText(reportFile(current.ref, "html", current.html));
    });
  });
  document.addEventListener("click", (event) => {
    if (download.open && !download.contains(event.target as Node)) download.open = false;
  });
  download.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !download.open) return;
    download.open = false;
    download.querySelector("summary")?.focus();
  });

  clearBtn.addEventListener("click", () => {
    if (!confirm(t("panel.ui.clearConfirm"))) return;
    // A check still running must not save its report after the clear.
    runs.invalidate();
    void clearExtensionData(extensionApi(), cacheMemory, cacheWrites.settled)
      .then(() => {
        lang = panelLang(undefined, navigator.language);
        applyLang();
        clearReportView();
        setStatus(t("panel.ui.cleared"), "");
        void refreshPage().catch(() => undefined);
      })
      .catch((err: unknown) => {
        setStatus(err instanceof Error ? err.message : String(err), "error");
      });
  });

  // The report on screen before a new check starts; the check's own `current` below is the run guard.
  const shownReport = (): StoredReport | undefined => current;
  const checkChannel = async (): Promise<void> => {
    checking = true;
    const lastChecked = shownReport();
    const current = runs.start();
    runIsCurrent = current;
    try {
      checkBtn.disabled = true;
      checkBtn.textContent = t("panel.ui.checking");
      setStatus("Checking channel...", "loading");
      clearReportView();

      const url = await activeTabUrl();
      if (!url || !isYouTubePageUrl(url)) throw new Error("Not on a YouTube page");
      const ref = extractChannelRef(url);
      if (!ref) throw new Error("Cannot find channel reference in URL");
      setChannel(ref, t("panel.ui.checking"), true, url);

      const stored = await extensionApi().storage.local.get(API_KEY_STORAGE_KEY);
      const apiKey = readApiKey(stored);
      setStatus(apiKey ? "Fetching channel data with the YouTube Data API..." : "Fetching channel data...", "loading");
      // A fresh budget for waiting on 429s for this check (spec 2026-12-11-wait-on-429).
      const waits = startWaitBudget({
        onWait: (message) => {
          if (current()) setStatus(message, "loading");
        },
      });
      const fetched = await fetchChannel(ref, panelFetchOptions(apiKey));
      // #127: the sampled videos' transcripts, read from each video page in a background tab (a small window in Firefox).
      const way = transcriptWay(extensionApi());
      const reader = openTabReader(extensionApi(), { isCurrent: current, way });
      const snapshot = await attachFetchedTranscripts(
        fetched,
        pacedFetch,
        tabTranscriptOptions(
          reader,
          DEFAULT_CONFIG.fetch.transcriptSample,
          (message) => {
            if (current()) setStatus(message, "loading");
          },
          way,
        ),
      );
      setStatus("Analyzing...", "loading");
      const waited = waitNote(waits);
      const report = await auditChannel(waited ? { ...snapshot, notes: [...(snapshot.notes ?? []), waited] } : snapshot);
      // #148: what changed since the last check of this channel, when the panel still holds it.
      const before = lastChecked?.checkedAt ? parseChannelReport(lastChecked.json) : undefined;
      const delta = sinceLast(before, report);
      const since: SinceLast | undefined = delta && lastChecked?.checkedAt ? { date: lastChecked.checkedAt, ...delta } : undefined;
      // The full report embeds the named videos' thumbnails as data URIs, as the CLI's HTML report does.
      const thumbnails = await reportThumbnails(report, panelImageFetcher);
      const saved: StoredReport = {
        ref,
        markdown: render(report, "md"),
        json: render(report, "json"),
        views: resultViews(report, since),
        html: render(report, "html", lang, { thumbnails }),
        files: Object.fromEntries(LANGS.map((l) => [l, { md: render(report, "md", l), json: render(report, "json", l) }])),
        checkedAt: new Date().toISOString().slice(0, 10),
      };
      if (!current()) {
        setStatus(t("panel.ui.stopped"), "");
        checking = false;
        await refreshPage();
        return;
      }
      try {
        await extensionApi().storage.local.set({ [LAST_REPORT_KEY]: saved });
      } catch {
        // The report is on screen either way.
      }
      setStatus("", "");
      showReport(saved);
      checking = false;
      await refreshPage();
    } catch (err) {
      setStatus(t("panel.ui.error", { message: err instanceof Error ? err.message : String(err) }), "error");
      checking = false;
      await refreshPage();
    }
  };

  checkBtn.addEventListener("click", () => {
    void checkChannel();
  });

  // Follow the user to another tab or another YouTube page. A check that is
  // running keeps its button state until it ends.
  onActiveTabChange(() => {
    if (checking) return;
    refreshPage().catch((err: unknown) => {
      setStatus(err instanceof Error ? err.message : String(err), "error");
    });
  });

  checkBtn.disabled = true;
  void (async () => {
    try {
      const all = await extensionApi().storage.local.get(null);
      fillCacheMap(cacheMemory, all);
      lang = panelLang(all[PANEL_LANG_KEY], navigator.language);
      applyLang();
      const saved = lastReportFromStorage(all);
      if (saved) showReport(saved);
    } catch {
      // No cache. The check still runs.
    }
    try {
      await refreshPage();
    } catch (err) {
      setStatus(err instanceof Error ? err.message : String(err), "error");
    }
  })();
}

boot();
