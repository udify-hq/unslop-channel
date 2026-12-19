import assert from "node:assert/strict";
import { test } from "node:test";
import { videosToLookAt } from "../src/look-first.ts";
import type { Level, SignalResult, Video } from "../src/types.ts";

// Fictional videos, newest last.
const videos: Video[] = Array.from({ length: 8 }, (_, i) => ({ id: `vid0000000${i}`, title: `Tidepool episode ${i}`, publishedAt: `2026-11-${String(10 + i).padStart(2, "0")}T12:00:00Z` }));
const v = (i: number, detail = `seen in ${i}`) => ({ ref: `vid0000000${i}`, label: `Tidepool episode ${i}`, detail });
const sig = (id: string, level: Level, hits: number[], fix: string | undefined = `fix ${id}`): SignalResult => ({
  id,
  title: `Rule ${id}`,
  policyArea: "Generic or Repetitive Content",
  kind: "measured",
  level,
  summary: "",
  ...(fix ? { fix } : {}),
  evidence: hits.slice(0, 1).map((i) => v(i)),
  metrics: {},
  videos: hits.map((i) => v(i, `${id} in ${i}`)),
});

test("a video two rules point at is listed when one of them is not a weak signal (#203)", () => {
  const list = videosToLookAt([sig("mass-production", "review", [1, 2]), sig("title-templating", "review", [2, 3])], videos);
  assert.deepEqual(list.map((x) => x.ref), ["vid00000002"]);
  assert.deepEqual(list[0]!.findings.map((f) => f.rule), ["mass-production", "title-templating"]);
  assert.equal(list[0]!.findings[0]!.detail, "mass-production in 2");
  assert.equal(list[0]!.url, "https://youtu.be/vid00000002");
});

test("two weak signals alone never list a video", () => {
  const list = videosToLookAt([sig("thumbnail-similarity", "review", [1, 2]), sig("title-templating", "review", [1, 2])], videos);
  assert.deepEqual(list, []);
});

test("one Low risk finding alone does not list a video; one High risk finding does, first", () => {
  assert.deepEqual(videosToLookAt([sig("mass-production", "review", [1, 2])], videos), []);
  const list = videosToLookAt([sig("sensitive-persona", "fail", [5]), sig("mass-production", "review", [1, 2]), sig("script-repetition", "review", [1, 2])], videos);
  assert.deepEqual(list.map((x) => [x.ref, x.high]), [["vid00000005", true], ["vid00000002", false], ["vid00000001", false]]);
});

test("a rule that cites a video twice counts once", () => {
  const twice = sig("script-repetition", "review", [1, 1, 2]);
  assert.deepEqual(videosToLookAt([twice], videos), []);
  const list = videosToLookAt([twice, sig("mass-production", "review", [1])], videos);
  assert.equal(list.length, 1);
  assert.equal(list[0]!.findings.length, 2);
});

test("notes, Info, not-flagged rules and human-work evidence never count", () => {
  const list = videosToLookAt(
    [sig("human-signals", "review", [1]), sig("mass-production", "info", [1]), sig("script-repetition", "pass", [1]), sig("sensitive-persona", "skipped", [1]), sig("viewer-complaints", "review", [1])],
    videos,
  );
  assert.deepEqual(list, []);
});

test("more rules first, then newest; at most 5 videos", () => {
  const all = [0, 1, 2, 3, 4, 5, 6, 7];
  const list = videosToLookAt([sig("mass-production", "review", all), sig("script-repetition", "review", all), sig("sensitive-persona", "review", [0])], videos);
  assert.deepEqual(list.map((x) => x.ref), ["vid00000000", "vid00000007", "vid00000006", "vid00000005", "vid00000004"]);
});

test("a video a rule matched outside its evidence sample is still listed", () => {
  const a = sig("mass-production", "review", [6, 7]);
  const b = sig("script-repetition", "review", [6, 7]);
  assert.equal(a.evidence.some((e) => e.ref === "vid00000007"), false);
  assert.ok(videosToLookAt([a, b], videos).some((x) => x.ref === "vid00000007"));
});

test("a finding without fix text has no fix in the list", () => {
  const list = videosToLookAt([sig("mass-production", "review", [1], ""), sig("script-repetition", "review", [1])], videos);
  assert.deepEqual(list[0]!.findings.map((f) => f.fix), [undefined, "fix script-repetition"]);
});

test("channel report: a channel that needs fixing lists videos, in Markdown and HTML, in both languages", async () => {
  const { readFileSync } = await import("node:fs");
  const { auditChannel } = await import("../src/channel.ts");
  const { channelReportMarkdown } = await import("../src/report.ts");
  const { renderChannelHtml } = await import("../src/report-html.ts");
  const snap = JSON.parse(readFileSync(new URL("../examples/channels/templated-channel.json", import.meta.url), "utf8"));
  const r = auditChannel(snap);
  assert.equal(r.verdict, "Needs fixing");
  assert.ok(r.videosToLookAt!.length > 0 && r.videosToLookAt!.length <= 5);
  // The full per-video lists stay out of the public signals.
  assert.ok(r.signals.every((s) => !("videos" in s)));
  const md = channelReportMarkdown(r);
  assert.match(md, /## Videos to look at first\n\nThese are the videos the findings above point at most often\. YouTube does not say which videos it looked at/);
  assert.match(channelReportMarkdown(r, "vi"), /## Video nên xem trước\n\n.*YouTube không nói họ đã xem những video nào/);
  assert.match(renderChannelHtml(r, { date: "2026-01-01" }), /<h2 id="lookfirst">Videos to look at first<\/h2>/);
});

test("channel report: No flags and Not enough data have no list", async () => {
  const { readFileSync } = await import("node:fs");
  const { auditChannel } = await import("../src/channel.ts");
  const { channelReportMarkdown } = await import("../src/report.ts");
  const ok = auditChannel(JSON.parse(readFileSync(new URL("../examples/channels/original-channel.json", import.meta.url), "utf8")));
  assert.equal(ok.verdict, "No flags");
  assert.equal(ok.videosToLookAt, undefined);
  assert.doesNotMatch(channelReportMarkdown(ok), /Videos to look at first/);
  const templated = JSON.parse(readFileSync(new URL("../examples/channels/templated-channel.json", import.meta.url), "utf8"));
  const few = auditChannel({ ...templated, videos: templated.videos.slice(0, 3) });
  assert.equal(few.verdict, "Not enough data");
  assert.equal(few.videosToLookAt, undefined);
});

test("What to do points at the fixes above by name instead of repeating them; a rule not among them gives its fix once per video", async () => {
  const { readFileSync } = await import("node:fs");
  const { auditChannel } = await import("../src/channel.ts");
  const { channelReportMarkdown } = await import("../src/report.ts");
  const { renderChannelHtml } = await import("../src/report-html.ts");
  const snap = JSON.parse(readFileSync(new URL("../examples/channels/templated-channel.json", import.meta.url), "utf8"));
  const r = auditChannel(snap);
  const md = channelReportMarkdown(r);
  const section = md.slice(md.indexOf("## Videos to look at first"), md.indexOf("## If this channel"));
  const todo = section.split("\n").filter((l) => l.includes("What to do:"));
  assert.equal(todo.length, r.videosToLookAt!.length);
  const top = r.topFixes.map((f) => f.title);
  for (const line of todo) {
    // Fixes already listed above are named, not copied.
    for (const f of r.topFixes) assert.ok(!line.includes(f.fix), line);
    assert.ok(top.some((title) => line.includes(`"${title}"`)), line);
  }
  assert.match(todo[0]!, /^ {3}- What to do: see "[^"]+"(, "[^"]+")* above\./);
  const vi = channelReportMarkdown(r, "vi");
  assert.match(vi, /Nên làm gì: xem cách sửa ở mục "[^"]+"/);
  const html = renderChannelHtml(r, { date: "2026-01-01" });
  const start = html.indexOf('id="lookfirst"');
  const block = html.slice(start, html.indexOf("</ol>", start));
  assert.match(block, /see &quot;/);
  assert.ok(!block.includes(r.topFixes[0]!.fix.slice(0, 40)));
});
