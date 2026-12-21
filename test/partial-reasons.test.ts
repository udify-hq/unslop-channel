// Why a check is partial, in the report's language (#210). Invented reasons, in the formats the ingest code writes.
import assert from "node:assert/strict";
import { test } from "node:test";
import { partialReason } from "../src/partial-reasons.ts";
import { auditChannel } from "../src/channel.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import { render } from "../src/report.ts";
import { loadSnapshot } from "../src/ingest/files.ts";
import { translator } from "../src/i18n.ts";

const STORED = [
  "sampled videos: YouTube stopped answering after 3 of 10 (HTTP 429 Too Many Requests) Dates, frames and comments of the rest were not read.",
  "sampled videos: 2 of 10 video pages could not be loaded (the request failed before YouTube answered). Their dates, frames and comments were not read.",
  "sampled videos: 8 of 8 video pages showed YouTube's \"confirm you're not a bot\" check, so their dates and preview frames were not read.",
  "sampled videos: 8 of 8 video pages showed YouTube's \"confirm you're not a bot\" check, so their dates and preview frames were not read; their comments were.",
  "transcripts: 6 of 9 could not be read (the page did not answer; no captions button).",
  "the upload history: HTTP 403 Forbidden Only the newest videos from the public feed were read.",
];

test("English reasons are shown as stored, with only the stopped read's sentence closed before the next (#258)", () => {
  const { t } = translator("en");
  for (const r of STORED.slice(1)) assert.equal(partialReason(r, t), r);
  assert.equal(partialReason(STORED[0]!, t), STORED[0]!.replace(") Dates", "). Dates"));
});

test("Vietnamese reports say each known reason in Vietnamese, keeping numbers and error details", () => {
  const { t } = translator("vi");
  const out = STORED.map((r) => partialReason(r, t));
  for (const [i, s] of out.entries()) {
    assert.notEqual(s, STORED[i], s);
    assert.doesNotMatch(s, /sampled videos|could not|were not read|stopped answering|the upload history/, s);
  }
  assert.match(out[0]!, /3\/10/);
  assert.match(out[0]!, /HTTP 429 Too Many Requests/);
  assert.match(out[2]!, /bot/);
  assert.match(out[3]!, /bình luận/);
  assert.match(out[4]!, /6\/9/);
  assert.match(out[4]!, /no captions button/);
  assert.match(out[5]!, /HTTP 403 Forbidden/);
});

test("an unknown reason, such as one from an old snapshot, is shown as stored", () => {
  const { t } = translator("vi");
  assert.equal(partialReason("something else went wrong.", t), "something else went wrong.");
});

test("a partial Vietnamese report has no English reason in it", () => {
  const snap = loadSnapshot(new URL("../examples/channels/templated-channel.json", import.meta.url).pathname);
  const partial = { ...snap, incomplete: [STORED[2]!], blockedBy: "bot-check" as const };
  const md = render(auditChannel(partial, { ...DEFAULT_CONFIG, lang: "vi" }), "md");
  assert.match(md, /Kiểm tra một phần/);
  assert.doesNotMatch(md, /sampled videos|were not read/);
  const en = render(auditChannel(partial, DEFAULT_CONFIG), "md");
  assert.ok(en.includes(STORED[2]!));
});

test("a refusal already named is not repeated in brackets (#258)", () => {
  const stored = "transcripts: 12 of 12 could not be read (2: YouTube showed a consent or verification page instead of the video page.; 10: reading stopped after YouTube refused (YouTube showed a consent or verification page instead of the video page.)).";
  for (const lang of ["en", "vi"] as const) {
    const s = partialReason(stored, translator(lang).t);
    assert.equal(s.match(/consent or verification/g)?.length, 1, s);
    assert.doesNotMatch(s, /\)\)/, s);
  }
});

test("the error of a stopped read sits in one pair of brackets, and the sentence ends before the next (#258)", () => {
  const stored = "sampled videos: YouTube stopped answering after 6 of 30 (YouTube answered HTTP 429.) Dates, frames and comments of the rest were not read.";
  const en = partialReason(stored, translator("en").t);
  assert.equal(en, "sampled videos: YouTube stopped answering after 6 of 30 (HTTP 429). Dates, frames and comments of the rest were not read.");
  const vi = partialReason(stored, translator("vi").t);
  assert.match(vi, /\(HTTP 429\)\./);
  assert.doesNotMatch(vi, /YouTube answered/);
});

test("no youtube.com tab is said as such, in the report's language, not as YouTube stopping (#258)", () => {
  const tab = "Open any youtube.com page so the extension can read the channel's history and comments.";
  const stopped = `sampled videos: YouTube stopped answering after 0 of 15 (${tab}) Dates, frames and comments of the rest were not read.`;
  const history = `the upload history: ${tab} Only the newest videos from the public feed were read.`;
  for (const lang of ["en", "vi"] as const) {
    const { t } = translator(lang);
    const s = partialReason(stopped, t);
    assert.doesNotMatch(s, /stopped answering|ngừng trả lời/, s);
    assert.match(s, /youtube\.com/, s);
    if (lang === "vi") {
      assert.doesNotMatch(s, /Open any/, s);
      assert.doesNotMatch(partialReason(history, t), /Open any/);
    }
  }
});

test("the extension's transcript refusal is said in Vietnamese too (#258)", () => {
  const stored = "transcripts: 6 of 6 could not be read (YouTube showed a consent or verification page instead of the video; reading stopped after YouTube refused (YouTube showed a consent or verification page instead of the video)).";
  const vi = partialReason(stored, translator("vi").t);
  assert.doesNotMatch(vi, /YouTube showed/, vi);
  assert.equal(partialReason(stored, translator("en").t), "transcripts: 6 of 6 could not be read (YouTube showed a consent or verification page instead of the video; the rest were not tried after that).");
});
