/**
 * Content script on https://www.youtube.com/* (spec 2026-12-08-extension-page-relay).
 * Answers three messages from this extension:
 * - send a youtubei browse or next POST from this page, so it carries YouTube's own origin.
 *   No cookies, no extra headers.
 * - on a video page opened by the panel in a background tab, press "Show transcript" and
 *   answer the lines the page shows (#127, spec 2026-12-08-extension-transcripts).
 * - answer the channel's profile picture this page shows, as a data: URL, for the panel's channel card.
 */
import { answerRelay } from "./page-relay-core.ts";
import { answerTranscript, TRANSCRIPT_TYPE, type PageDeps } from "./transcript-page-core.ts";
import { answerAvatar, AVATAR_SELECTORS, AVATAR_TYPE, type AvatarPageDeps } from "./channel-avatar-core.ts";
import { pressShowTranscript, readPanel } from "../src/ingest/transcript-panel.ts";

type MessageApi = {
  runtime: {
    id: string;
    onMessage: {
      addListener(cb: (message: unknown, sender: { id?: string }, sendResponse: (answer: unknown) => void) => boolean | void): void;
    };
  };
};

const scope = globalThis as unknown as { browser?: MessageApi; chrome?: MessageApi; content?: { fetch?: typeof fetch } };
const api = scope.browser ?? scope.chrome;
// Firefox runs a content script's plain fetch with the extension's origin; content.fetch uses the page's.
const pageFetch: typeof fetch = scope.content?.fetch ? scope.content.fetch.bind(scope.content) : fetch.bind(globalThis);

const page: PageDeps = {
  href: () => location.href,
  ready: () => !!document.querySelector("#movie_player, ytd-player") && !!document.querySelector("ytd-watch-metadata, #description, ytd-text-inline-expander"),
  pauseVideos: () => document.querySelectorAll("video").forEach((v) => v.pause()),
  press: pressShowTranscript,
  rows: readPanel,
  gate: () => document.querySelector("ytd-player-error-message-renderer, yt-playability-error-supported-renderers, #player .ytp-error")?.textContent ?? undefined,
  // The first load's inline scripts carry the player data; the panel opens each video as a fresh page.
  listsTranscript: () => [...document.scripts].some((s) => !s.src && /"captionTracks"|"getTranscriptEndpoint"/.test(s.textContent ?? "")),
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
  now: () => Date.now(),
};

const avatarPage: AvatarPageDeps = {
  href: () => location.href,
  avatarSrc: () => {
    // After an in-app move to another video, the owner box can still show the previous owner for a moment:
    // wait until the watch page says it holds the video in the address bar. Channel pages carry no such id.
    const v = new URL(location.href).searchParams.get("v");
    const watch = document.querySelector("ytd-watch-flexy:not([hidden])");
    if (v && watch && watch.getAttribute("video-id") !== v) return undefined;
    for (const selector of AVATAR_SELECTORS) {
      const src = document.querySelector<HTMLImageElement>(selector)?.src;
      if (src) return src;
    }
    return undefined;
  },
  fetchFn: pageFetch,
  sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
};

const typeOf = (message: unknown): unknown => (message && typeof message === "object" ? (message as { type?: unknown }).type : undefined);

api?.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const runtimeId = api.runtime.id;
  const type = typeOf(message);
  const answer =
    type === TRANSCRIPT_TYPE ? answerTranscript(message, sender, runtimeId, page)
    : type === AVATAR_TYPE ? answerAvatar(message, sender, runtimeId, avatarPage)
    : answerRelay(message, sender, runtimeId, pageFetch);
  void answer.then(
    (answer) => sendResponse(answer),
    () => sendResponse(undefined),
  );
  return true; // The answer comes asynchronously.
});
