/**
 * "Post to" and copy for the full report in a tab. The report runs in a sandboxed frame, where Chrome drops a
 * download, refuses the clipboard without an error and sandboxes any tab it opens, so the frame asks this page
 * to do them. The steps match the report's own script when it is opened as a file.
 */

import { composeUrl, isNetwork, type Network } from "../src/share-targets.ts";

/** What a frame may ask for. Anything else in a message is ignored. */
export type FrameAsk =
  | { id: string; copy: string }
  | { id: string; post: { net: Network; png: Blob; text: string; filename: string } }
  | { id: string; open: { net: Network; text: string } }
  | { id: string; save: SaveAsk };

/**
 * A file from the report's Download menu. .md and .json carry the text of the language on screen; .html carries
 * none, and the extension saves the report it stored. The extension picks the file name, never the frame.
 */
export type SaveAsk = { format: "md" | "json"; body: string } | { format: "html" };

/** Larger than any report: a body past it is not a report's text. */
const MAX_SAVE = 8 * 1024 * 1024;

const FILENAME = /^unslop-\d{4}-\d{2}-\d{2}\.png$/;

/** Reads a message from the report frame. The file name is checked, so the frame cannot pick an arbitrary one. */
export function frameAsk(data: unknown): FrameAsk | undefined {
  if (!data || typeof data !== "object") return undefined;
  const d = data as Record<string, unknown>;
  const id = d.unslopAsk;
  if (typeof id !== "string" || !id) return undefined;
  if (typeof d.copy === "string") return { id, copy: d.copy };
  const o = d.open as Record<string, unknown> | undefined;
  if (o && isNetwork(o.net) && typeof o.text === "string") return { id, open: { net: o.net, text: o.text } };
  const sv = d.save as Record<string, unknown> | undefined;
  if (sv && sv.format === "html") return { id, save: { format: "html" } };
  if (sv && (sv.format === "md" || sv.format === "json") && typeof sv.body === "string" && sv.body && sv.body.length <= MAX_SAVE)
    return { id, save: { format: sv.format, body: sv.body } };
  const p = d.post as Record<string, unknown> | undefined;
  if (p && isNetwork(p.net) && isPng(p.png) && typeof p.text === "string")
    return { id, post: { net: p.net, png: p.png, text: p.text, filename: safeName(p.filename) } };
  return undefined;
}

const isPng = (v: unknown): v is Blob => typeof Blob !== "undefined" && v instanceof Blob && v.type === "image/png";
const safeName = (v: unknown) => (typeof v === "string" && FILENAME.test(v) ? v : "unslop.png");

export interface ShareEnv {
  navigator: Pick<Navigator, "clipboard">;
  /** Saves the file to downloads. Throws when it cannot. */
  save: (blob: Blob, filename: string) => void;
  /** The older copy path, used when the clipboard API refuses (for example "Document is not focused"). */
  legacyCopy?: (text: string) => boolean;
}

export async function copyText(text: string, env: Pick<ShareEnv, "navigator" | "legacyCopy">): Promise<boolean> {
  try {
    await env.navigator.clipboard.writeText(text);
    return true;
  } catch {
    // The press happened in the report frame, so this page may not hold focus and the clipboard API may refuse.
    try {
      return env.legacyCopy?.(text) ?? false;
    } catch {
      return false;
    }
  }
}

/** Copies through a focused text box: it takes focus itself, so it works when the press was in the frame. */
export function textareaCopy(doc: Document): (text: string) => boolean {
  return (text) => {
    const box = doc.createElement("textarea");
    box.value = text;
    box.setAttribute("readonly", "");
    box.style.position = "fixed";
    box.style.opacity = "0";
    doc.body.appendChild(box);
    box.focus();
    box.select();
    try {
      return doc.execCommand("copy");
    } finally {
      box.remove();
    }
  };
}

/** Saves a file with an anchor click: extension pages may, and no downloads permission is needed. */
export function anchorSave(doc: Document): (blob: Blob, filename: string) => void {
  return (blob, filename) => {
    const url = URL.createObjectURL(blob);
    const a = doc.createElement("a");
    a.href = url;
    a.download = filename;
    doc.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
}

export type PostOutcome = "posted" | "saved-opened" | "opened" | "blocked";

export interface PostEnv extends Pick<ShareEnv, "save"> {
  /** Puts the card on the clipboard as one image, and nothing else, so a paste adds one picture. */
  copyImage: (png: Blob) => Promise<void>;
  /** Waits before the new tab opens, so the reader sees the paste steps first. */
  pause?: () => Promise<void>;
  /** Opens the URL in a new tab. False when the browser blocked it. */
  open: (url: string) => boolean;
}

/**
 * One press of a network's button: copy the card as one image, then open that network's new post. The copy
 * comes first, because the new tab takes focus and a page without focus may not write to the clipboard.
 * When the copy is refused, the card is saved to downloads so it can still be attached.
 */
export async function postTo(net: Network, png: Blob, text: string, filename: string, env: PostEnv): Promise<PostOutcome> {
  let copied = false;
  try {
    await env.copyImage(png);
    copied = true;
  } catch {
    copied = false;
  }
  let saved = false;
  if (!copied) {
    try {
      env.save(png, filename);
      saved = true;
    } catch {
      saved = false;
    }
  }
  await env.pause?.();
  if (!env.open(composeUrl(net, text))) return "blocked";
  return copied ? "posted" : saved ? "saved-opened" : "opened";
}

/** Copies the card as one PNG. Focus moves to this page first: the press happened in the report frame. */
export function clipboardImage(doc: Document, nav: Pick<Navigator, "clipboard">): (png: Blob) => Promise<void> {
  return async (png) => {
    const box = doc.createElement("textarea");
    box.style.position = "fixed";
    box.style.opacity = "0";
    doc.body.appendChild(box);
    box.focus();
    try {
      await nav.clipboard.write([new ClipboardItem({ "image/png": png })]);
    } finally {
      box.remove();
    }
  };
}

/** Opens a tab that cannot reach back to this page. */
export function openTab(win: Pick<Window, "open">): (url: string) => boolean {
  return (url) => {
    // "noopener" would make open() return null even when the tab opened, so cut the link by hand.
    const tab = win.open(url, "_blank");
    if (!tab) return false;
    tab.opener = null;
    return true;
  };
}
