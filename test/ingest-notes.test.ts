import assert from "node:assert/strict";
import { test } from "node:test";
import { noteText } from "../src/ingest-notes.ts";
import { partialReason } from "../src/partial-reasons.ts";
import { translator } from "../src/i18n.ts";

// Notes as the ingest code stores them (English), with fictional counts.
const NOTES = [
  "Transcripts for 12 videos spread over the channel's history: 12 could not be read (5: net::ERR_TUNNEL_CONNECTION_FAILED; 7: reading stopped after three failures in a row). Bring those as files with --transcripts, or run again with --show-browser.",
  "Transcripts for 9 videos spread over the channel's history: 2 from this machine's cache, 5 from public caption tracks, 1 have no captions, 1 could not be read (1: no transcript came back). Bring those as files with --transcripts, or run again with --show-browser.",
  "Transcripts for 4 videos spread over the channel's history: 4 from your files.",
  "Sampled videos: 30 of 30 video pages showed YouTube's \"confirm you're not a bot\" check, so their dates and preview frames were not read; their comments were. YouTube shows this check to many cloud servers and VPNs, so running again from the same place rarely helps: run it from a computer on a home connection, or in the browser extension.",
  "Sampled videos: 2 of 10 video pages could not be loaded (the request failed before YouTube answered). Their dates, frames and comments were not read. Nothing was retried.",
  "Preview frames of 3 videos came from this machine's cache; run with --no-cache to read them again.",
  "Comments of 1 video came from this machine's cache (read within the last 7 days); run with --no-cache to read them again.",
];

test("English notes are shown exactly as stored", () => {
  const { t } = translator("en");
  for (const n of NOTES) assert.equal(noteText(n, translator("en")), n);
  void t;
});

test("Vietnamese notes have no English sentence left, only error codes", () => {
  const vi = translator("vi");
  for (const n of NOTES) {
    const out = noteText(n, vi);
    assert.notEqual(out, n, n);
    assert.doesNotMatch(out, /\b(videos|could not|reading stopped|from your files|cache;|were not read|Bring those)\b/, out);
  }
  assert.match(noteText(NOTES[0]!, vi), /net::ERR_TUNNEL_CONNECTION_FAILED/);
});

test("an unknown note is shown as stored", () => {
  assert.equal(noteText("Something new happened.", translator("vi")), "Something new happened.");
});

test("the reasons inside a partial transcripts line are translated too", () => {
  const out = partialReason("transcripts: 12 of 12 could not be read (net::ERR_TUNNEL_CONNECTION_FAILED; reading stopped after three failures in a row).", translator("vi").t);
  assert.doesNotMatch(out, /reading stopped/);
  assert.match(out, /net::ERR_TUNNEL_CONNECTION_FAILED/);
});
