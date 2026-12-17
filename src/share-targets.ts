/**
 * Where the share card's "Post to" buttons open a new post. A link cannot attach an image on any of these
 * networks, so the report copies the card as one image first and the reader pastes it into the post box.
 * Facebook takes no text from a link either; the others open with the post text filled in.
 */
export const NETWORKS = ["facebook", "x", "threads", "linkedin"] as const;
export type Network = (typeof NETWORKS)[number];

export const NETWORK_NAME: Record<Network, string> = { facebook: "Facebook", x: "X", threads: "Threads", linkedin: "LinkedIn" };

/** A base ending in "=" takes the post text, URL-encoded. */
export const COMPOSE: Record<Network, string> = {
  facebook: "https://www.facebook.com/",
  x: "https://x.com/intent/tweet?text=",
  threads: "https://www.threads.com/intent/post?text=",
  linkedin: "https://www.linkedin.com/feed/?shareActive=true&text=",
};

export function isNetwork(v: unknown): v is Network {
  return typeof v === "string" && (NETWORKS as readonly string[]).includes(v);
}

export function composeUrl(net: Network, text: string): string {
  const base = COMPOSE[net];
  return base.endsWith("=") ? base + encodeURIComponent(text) : base;
}

/**
 * How long the report waits between copying the card and opening the new tab, so the reader sees the paste
 * steps before the new tab takes the screen. Well inside the 5 seconds a click lets a page open a tab.
 */
export const OPEN_PAUSE_MS = 1800;
