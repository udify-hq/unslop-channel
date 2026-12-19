import type { Translator } from "./i18n.ts";
import { whyList } from "./ingest-notes.ts";

/**
 * Why a check is partial, in the report's language (#210). The ingest code stores each reason as an English sentence
 * in `snapshot.incomplete`, and saved snapshots keep them, so the known formats are recognised here when the report is
 * built. English text comes out exactly as stored; a reason in no known format (an old snapshot, a file) is shown as is.
 * Error details from the network stay as they came.
 */
const FORMATS: { re: RegExp; say: (m: RegExpExecArray, t: Translator["t"]) => string }[] = [
  {
    re: /^sampled videos: YouTube stopped answering after (\d+) of (\d+) \((.*)\) Dates, frames and comments of the rest were not read\.$/,
    say: (m, t) => t("partial.reason.stopped", { done: m[1]!, n: m[2]!, error: m[3]! }),
  },
  {
    re: /^sampled videos: (\d+) of (\d+) video pages could not be loaded \(the request failed before YouTube answered\)\. Their dates, frames and comments were not read\.$/,
    say: (m, t) => t("partial.reason.unloaded", { k: m[1]!, n: m[2]! }),
  },
  {
    re: /^sampled videos: (\d+) of (\d+) video pages showed YouTube's "confirm you're not a bot" check, so their dates and preview frames were not read(; their comments were)?\.$/,
    say: (m, t) => t(m[3] ? "partial.reason.botCheckComments" : "partial.reason.botCheck", { k: m[1]!, n: m[2]! }),
  },
  {
    re: /^transcripts: (\d+) of (\d+) could not be read \((.*)\)\.$/,
    say: (m, t) => t("partial.reason.transcripts", { k: m[1]!, n: m[2]!, why: whyList(m[3]!, t) }),
  },
  {
    re: /^the upload history: (.*) Only the newest videos from the public feed were read\.$/,
    say: (m, t) => t("partial.reason.history", { error: m[1]! }),
  },
];

export function partialReason(reason: string, t: Translator["t"]): string {
  for (const f of FORMATS) {
    const m = f.re.exec(reason);
    if (m) return f.say(m, t);
  }
  return reason;
}
