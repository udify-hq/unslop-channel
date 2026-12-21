import type { Translator } from "./i18n.ts";

/**
 * Notes from the ingest code, in the report's language. Like the reasons in `partial-reasons.ts`, the ingest code stores
 * notes as English sentences and saved snapshots keep them, so the known formats are recognised when the report is built.
 * English comes out exactly as stored; a note in no known format is shown as is. Error codes from the network stay as they came.
 */

/** Known reasons a transcript could not be read, said in the report's language. Anything else (a network error) stays. */
export function whyText(why: string, t: Translator["t"]): string {
  const refused = /^reading stopped after YouTube refused \((.*)\)$/.exec(why);
  if (refused) return t("why.refused", { by: refused[1]! });
  const known: Record<string, Parameters<Translator["t"]>[0]> = {
    "reading stopped after three failures in a row": "why.threeFailures",
    "the transcript is too short to be a script": "why.tooShort",
    "no transcript came back": "why.noneBack",
    "YouTube serves these captions only to a browser, and the browser route is turned off": "why.browserOff",
    // The extension's transcript tab (extension/transcript-tab.ts TAB_REFUSAL).
    "YouTube showed a consent or verification page instead of the video": "why.tabRefused",
  };
  return known[why] ? t(known[why]!) : why;
}

/** "5: reason; 7: reason" or "reason; reason", with each reason translated. */
export function whyList(list: string, t: Translator["t"]): string {
  const parts = list.split("; ").map((part) => {
    const m = /^(\d+): (.*)$/.exec(part);
    return m ? { n: m[1], why: m[2]! } : { why: part };
  });
  // "reading stopped after YouTube refused (X)" next to X itself says X twice: the refusal is already named (#258).
  const bare = (s: string) => s.trim().replace(/\.$/, "");
  const named = new Set(parts.map((p) => bare(p.why)));
  return parts
    .map(({ n, why }) => {
      const refused = /^reading stopped after YouTube refused \((.*)\)$/.exec(why);
      const text = refused && named.has(bare(refused[1]!)) ? t("why.refusedSame") : whyText(why, t);
      return n ? `${n}: ${text}` : text;
    })
    .join("; ");
}

const TRANSCRIPT_PARTS =
  /^(?:(\d+) from your files(?:, |$))?(?:(\d+) from this machine's cache(?:, |$))?(?:(\d+) from public caption tracks(?:, |$))?(?:(\d+) read from the video page in (a hidden Chrome window|a small window|a background tab)( \(it uses your YouTube session if you are signed in and may add the videos to your watch history\))?(?:, |$))?(?:(\d+) have no captions(?:, |$))?(?:(\d+) could not be read \((.*)\))?$/;
/** The hints the CLI and the browser extension add after failed reads. */
const HINTS: [string, Parameters<Translator["t"]>[0]][] = [
  [" Bring those as files with --transcripts, or run again with --show-browser.", "note.tr.hint"],
  [" Run the check again later, or check the channel with the command line tool and your own transcript files.", "note.tr.hintExtension"],
];
const WHERE: Record<string, Parameters<Translator["t"]>[0]> = {
  "a hidden Chrome window": "note.tr.browser",
  "a small window": "note.tr.window",
  "a background tab": "note.tr.tab",
};

function transcripts(note: string, t: Translator["t"]): string | undefined {
  const head = /^Transcripts for (\d+) videos spread over the channel's history: (.*)$/.exec(note);
  if (!head) return undefined;
  let rest = head[2]!;
  const hint = HINTS.find(([text]) => rest.endsWith(text));
  if (hint) rest = rest.slice(0, -hint[0].length);
  if (!rest.endsWith(".")) return undefined;
  const m = TRANSCRIPT_PARTS.exec(rest.slice(0, -1));
  if (!m || !m.slice(1).some(Boolean)) return undefined;
  const parts = [
    m[1] && t("note.tr.file", { n: m[1] }),
    m[2] && t("note.tr.cache", { n: m[2] }),
    m[3] && t("note.tr.captions", { n: m[3] }),
    m[4] && t(WHERE[m[5]!]!, { n: m[4] }) + (m[6] ? " " + t("note.tr.session") : ""),
    m[7] && t("note.tr.none", { n: m[7] }),
    m[8] && t("note.tr.failed", { n: m[8], why: whyList(m[9]!, t) }),
  ].filter(Boolean);
  return t("note.tr", { n: head[1]!, parts: parts.join(", ") }) + (hint ? " " + t(hint[1]) : "");
}

const FORMATS: { re: RegExp; say: (m: RegExpExecArray, t: Translator["t"]) => string }[] = [
  {
    re: /^YouTube's public feed did not answer \(HTTP (\d+)\), so the videos were listed from the channel's upload history instead\.$/,
    say: (m, t) => t("note.feedDown", { status: m[1]! }),
  },
  {
    re: /^Sampled videos: (\d+) of (\d+) video pages showed YouTube's "confirm you're not a bot" check, so their dates and preview frames were not read(; their comments were)?\. YouTube shows this check to many cloud servers and VPNs, so running again from the same place rarely helps: run it from a computer on a home connection, or in the browser extension\.$/,
    say: (m, t) => `${t(m[3] ? "partial.reason.botCheckComments" : "partial.reason.botCheck", { k: m[1]!, n: m[2]! })} ${t("partial.advice.botCheck")}`,
  },
  {
    re: /^Sampled videos: (\d+) of (\d+) video pages could not be loaded \(the request failed before YouTube answered\)\. Their dates, frames and comments were not read\. Nothing was retried\.$/,
    say: (m, t) => `${t("partial.reason.unloaded", { k: m[1]!, n: m[2]! })} ${t("note.notRetried")}`,
  },
  {
    re: /^Preview frames of (\d+) videos? came from this machine's cache; run with --no-cache to read them again\.$/,
    say: (m, t) => t("note.framesCache", { n: m[1]! }),
  },
  {
    re: /^Comments of (\d+) videos? came from this machine's cache \(read within the last (\d+) days\); run with --no-cache to read them again\.$/,
    say: (m, t) => t("note.commentsCache", { n: m[1]!, days: m[2]! }),
  },
];

const capital = (s: string) => s.charAt(0).toLocaleUpperCase() + s.slice(1);

export function noteText(note: string, tr: Translator): string {
  if (tr.lang === "en") return note;
  const tx = transcripts(note, tr.t);
  if (tx) return tx;
  for (const f of FORMATS) {
    const m = f.re.exec(note);
    if (m) return capital(f.say(m, tr.t));
  }
  return note;
}
