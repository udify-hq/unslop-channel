/**
 * The channel's profile picture beside its name in the panel.
 * The content script on the open youtube.com tab reads the avatar the page already shows,
 * fetches that picture from the page (YouTube's own origin, no cookies) and answers it as a
 * small data: URL. The panel itself sends no request for it. Testable without a browser.
 */

export const AVATAR_TYPE = "unslop-avatar";

/** Size asked from YouTube's image host: twice the 36 px circle, for sharp screens. */
export const AVATAR_PX = 72;

/** Largest picture accepted, in bytes. A 72 px avatar is a few kB. */
export const AVATAR_MAX_BYTES = 64 * 1024;

const AVATAR_HOSTS = new Set(["yt3.ggpht.com", "yt3.googleusercontent.com"]);

/** Only https pictures on YouTube's avatar hosts. */
export function isAvatarUrl(url: string): boolean {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port) return false;
  return AVATAR_HOSTS.has(parsed.hostname);
}

/** Ask the image host for a small square: the size suffix after "=" (s48-…, s160-…) is replaced. */
export function avatarSizedUrl(url: string, px: number = AVATAR_PX): string {
  return url.replace(/=s\d+[^/=]*$/, `=s${px}-c-k-c0x00ffffff-no-rj`);
}

/** The same page: same path and, on a watch page, the same video. Extra query keys (t, time_continue) do not count. */
export function samePage(a: string, b: string): boolean {
  try {
    const x = new URL(a);
    const y = new URL(b);
    return x.origin === y.origin && x.pathname.replace(/\/+$/, "") === y.pathname.replace(/\/+$/, "") && x.searchParams.get("v") === y.searchParams.get("v");
  } catch {
    return false;
  }
}

const DATA_URL = /^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/;

/** What the panel accepts as an avatar: a base64 image data: URL of bounded size, nothing else. */
export function isAvatarDataUrl(value: unknown): value is string {
  return typeof value === "string" && value.length <= AVATAR_MAX_BYTES * 2 && DATA_URL.test(value);
}

export function toBase64(bytes: Uint8Array): string {
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

export interface AvatarPageDeps {
  href(): string;
  /** The src of the avatar the visible page shows, or undefined while it has none yet. */
  avatarSrc(): string | undefined;
  fetchFn: (url: string, init?: RequestInit) => Promise<Response>;
  sleep(ms: number): Promise<void>;
}

/** YouTube loads the avatar a moment after the page: look a few times before giving up. */
const LOOKS = 6;
const LOOK_EVERY_MS = 500;

/** Answer an avatar message from this extension with a data: URL, or undefined. */
export async function answerAvatar(message: unknown, sender: { id?: string } | undefined, runtimeId: string, page: AvatarPageDeps): Promise<{ avatar: string } | undefined> {
  if (!message || typeof message !== "object") return undefined;
  const { type, url } = message as { type?: unknown; url?: unknown };
  if (type !== AVATAR_TYPE || sender?.id !== runtimeId || typeof url !== "string") return undefined;
  let src: string | undefined;
  for (let look = 0; look < LOOKS; look += 1) {
    // The tab moved on to another page: this answer would show the wrong channel.
    if (!samePage(page.href(), url)) return undefined;
    src = page.avatarSrc();
    if (src && isAvatarUrl(src)) break;
    src = undefined;
    await page.sleep(LOOK_EVERY_MS);
  }
  if (!src) return undefined;
  try {
    const res = await page.fetchFn(avatarSizedUrl(src), { credentials: "omit" });
    const type = (res.headers.get("content-type") ?? "").split(";")[0]!.trim();
    if (!res.ok || !/^image\/(jpeg|png|webp|gif)$/.test(type)) return undefined;
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (bytes.length === 0 || bytes.length > AVATAR_MAX_BYTES) return undefined;
    if (!samePage(page.href(), url)) return undefined;
    const avatar = `data:${type};base64,${toBase64(bytes)}`;
    return isAvatarDataUrl(avatar) ? { avatar } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * The avatar img of the page in front. YouTube keeps earlier pages in the DOM with a hidden
 * attribute, so only the visible watch page or channel page counts.
 */
export const AVATAR_SELECTORS = [
  "ytd-watch-flexy:not([hidden]) ytd-video-owner-renderer #avatar img",
  "ytd-browse:not([hidden]) yt-page-header-renderer yt-avatar-shape img",
  "ytd-browse:not([hidden]) #channel-header #avatar img",
] as const;

type TabsApi = {
  tabs: {
    query(query: { active?: boolean; currentWindow?: boolean }): Promise<Array<{ id?: number; url?: string }>>;
    sendMessage(tabId: number, message: unknown): Promise<unknown>;
  };
};

/** Panel side: the avatar of the channel in the active tab, if that tab is still on `url`. */
export async function activeTabAvatar(api: TabsApi, url: string): Promise<string | undefined> {
  try {
    const [tab] = await api.tabs.query({ active: true, currentWindow: true });
    if (tab?.id === undefined || !tab.url || !samePage(tab.url, url)) return undefined;
    const answer = await api.tabs.sendMessage(tab.id, { type: AVATAR_TYPE, url });
    const avatar = (answer as { avatar?: unknown } | undefined)?.avatar;
    return isAvatarDataUrl(avatar) ? avatar : undefined;
  } catch {
    return undefined; // No content script in that tab yet (opened before the extension loaded): keep the plain circle.
  }
}
