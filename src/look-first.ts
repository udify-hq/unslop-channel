import type { Fix, SignalResult, Video, VideoToLookAt } from "./types.ts";
import type { Translator } from "./i18n.ts";

/** Signals with weak support in published policy. Alone, one of them is a note and never sets the result. */
export const WEAK_BASIS = new Set(["title-templating", "thumbnail-similarity", "visual-reuse", "still-frames", "viewer-complaints"]);

/** How many videos the list names at most. */
export const LOOK_FIRST_MAX = 5;

/** Rules whose evidence is good evidence (sources cited, the About page): they never put a video on the list. */
const NEVER_COUNTED = new Set(["human-signals"]);

const youtubeUrl = (ref: string) => (/^[\w-]{11}$/.test(ref) ? `https://youtu.be/${ref}` : undefined);

/**
 * The videos that several findings point at, most first (#203). Output only: it reads the results and changes none.
 * A video is listed when a High risk finding cites it, or when two different rules that fired cite it and at least one
 * of them is not a weak signal (a weak signal alone is only a note, PRD principle 3). One rule counts once per video.
 * Order: High risk first, then the number of rules, then newest first. At most LOOK_FIRST_MAX videos.
 */
export function videosToLookAt(signals: SignalResult[], videos: Video[], max = LOOK_FIRST_MAX): VideoToLookAt[] {
  const byRef = new Map<string, VideoToLookAt & { strong: boolean }>();
  const titles = new Map(videos.map((v) => [v.id, v.title]));
  for (const s of signals) {
    if ((s.level !== "review" && s.level !== "fail") || NEVER_COUNTED.has(s.id)) continue;
    const seen = new Set<string>();
    for (const e of s.videos ?? []) {
      if (seen.has(e.ref)) continue;
      seen.add(e.ref);
      let entry = byRef.get(e.ref);
      if (!entry) {
        const url = youtubeUrl(e.ref);
        entry = { ref: e.ref, title: titles.get(e.ref) ?? e.label, ...(url ? { url } : {}), high: false, strong: false, findings: [] };
        byRef.set(e.ref, entry);
      }
      if (s.level === "fail") entry.high = true;
      if (!WEAK_BASIS.has(s.id)) entry.strong = true;
      entry.findings.push({ rule: s.id, title: s.title, ...(e.detail ? { detail: e.detail } : {}), ...(s.fix ? { fix: s.fix } : {}) });
    }
  }
  const published = new Map(videos.map((v) => [v.id, Date.parse(v.publishedAt ?? "") || 0]));
  return [...byRef.values()]
    .filter((x) => x.high || (x.findings.length >= 2 && x.strong))
    .sort((a, b) => Number(b.high) - Number(a.high) || b.findings.length - a.findings.length || (published.get(b.ref) ?? 0) - (published.get(a.ref) ?? 0) || a.ref.localeCompare(b.ref))
    .slice(0, max)
    .map(({ strong: _strong, ...x }) => x);
}

/**
 * The "What to do" line for one listed video. Fixes already shown above under "Fix these first" are named, not copied,
 * so five videos with the same problems do not repeat the same paragraph five times. A rule that is not among those
 * fixes gives its own fix text, once for this video.
 */
export function lookFirstTodo(v: VideoToLookAt, topFixes: Fix[], t: Translator["t"]): string | undefined {
  const rules = new Set(v.findings.map((f) => f.rule));
  const named = [...topFixes].sort((a, b) => a.rank - b.rank).filter((f) => rules.has(f.signalId));
  const shown = new Set(named.map((f) => f.signalId));
  const rest = [...new Set(v.findings.filter((f) => !shown.has(f.rule) && f.fix).map((f) => f.fix!))];
  const parts = [...(named.length ? [t("report.lookFirstSee", { fixes: named.map((f) => `"${f.title}"`).join(", ") })] : []), ...rest];
  return parts.length ? parts.join(" ") : undefined;
}
