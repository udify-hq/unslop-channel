// Each check names every video behind its flag, not only the few it shows as evidence (#203).
// Invented channels only: titles, times, comments and frame hashes are made up.
import "../src/platform-node.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_CONFIG } from "../src/config.ts";
import { checkTitles } from "../src/checks/titles.ts";
import { checkProduction } from "../src/checks/production.ts";
import { checkComments } from "../src/checks/comments.ts";
import { checkFootage } from "../src/checks/footage.ts";
import { checkPersona } from "../src/checks/persona.ts";
import { checkScripts } from "../src/checks/scripts.ts";
import { loadSnapshot } from "../src/ingest/files.ts";
import type { Video } from "../src/types.ts";

const refs = (vs: { ref: string }[] | undefined) => (vs ?? []).map((v) => v.ref).sort();

test("titles: every video of the template is listed, beyond the five shown as evidence", () => {
  const planets = ["Mars", "Venus", "Jupiter", "Saturn", "Pluto", "Titan", "Europa", "Io", "Ceres", "Triton"];
  const videos: Video[] = planets.map((p, i) => ({ id: `t${i}`, title: `Top 10 Facts About ${p}` }));
  const r = checkTitles(videos, DEFAULT_CONFIG);
  assert.notEqual(r.level, "pass");
  assert.ok(r.evidence.length <= 5);
  assert.equal(r.videos!.length, 10);
  assert.match(r.videos![0]!.detail!, /9/);
});

test("titles: a passing channel lists no video", () => {
  const titles = ["Why Do Eels Cross an Ocean?", "The Lighthouse Keeper Who Mapped a Reef", "What Sailors Got Wrong About the Doldrums", "How a Tide Pool Survives", "A Week on a Fishing Boat in Winter", "The Last Ferry to the Island"];
  const r = checkTitles(titles.map((title, i) => ({ id: `p${i}`, title })), DEFAULT_CONFIG);
  assert.equal(r.level, "pass");
  assert.deepEqual(r.videos, []);
});

const at = (iso: string, i: number): Video => ({ id: `m${i}`, title: `Upload ${i}`, publishedAt: iso });

test("mass production: every burst is listed, beyond the three shown as evidence", () => {
  // Eight pairs, each pair two minutes apart, one pair a week.
  const videos = Array.from({ length: 16 }, (_, i) => at(new Date(Date.UTC(2026, 0, 1 + 7 * Math.floor(i / 2), 12, (i % 2) * 2)).toISOString(), i));
  const r = checkProduction(videos, DEFAULT_CONFIG);
  assert.notEqual(r.level, "pass");
  assert.ok(r.evidence.length <= 3);
  assert.deepEqual(refs(r.videos), refs(videos.filter((_, i) => i % 2 === 1).map((v) => ({ ref: v.id }))));
});

test("mass production: the uploads of a day at the review limit are listed; a weekly channel lists none", () => {
  const max = DEFAULT_CONFIG.thresholds.massProduction.maxPerDayReview;
  const weekly = Array.from({ length: 10 }, (_, i) => at(new Date(Date.UTC(2026, 0, 1 + 7 * i, 15)).toISOString(), i));
  const busy = [...weekly, ...Array.from({ length: max }, (_, k) => at(new Date(Date.UTC(2026, 3, 1, 1 + 3 * k)).toISOString(), 100 + k))];
  const r = checkProduction(busy, DEFAULT_CONFIG);
  assert.notEqual(r.level, "pass");
  for (let k = 0; k < max; k++) assert.ok(refs(r.videos).includes(`m${100 + k}`));
  const quiet = checkProduction(weekly, DEFAULT_CONFIG);
  assert.equal(quiet.level, "pass");
  assert.deepEqual(quiet.videos, []);
});

const kind = ["Loved the part about the harbour", "Where was this filmed?", "Great pacing, thanks", "Subscribed after this one", "My grandfather worked there"];
const commented = (i: number, extra: string[]): Video => ({ id: `c${i}`, title: `Video ${i}`, comments: [...kind, ...extra] });

test("viewer complaints: only videos with enough complaints are listed", () => {
  const bad = ["ai voice again, unwatchable", "this is a reupload of someone else's video"];
  const videos = [...Array.from({ length: 6 }, (_, i) => commented(i, bad)), commented(6, ["sounds like an ai voice to me"]), commented(7, [])];
  const r = checkComments(videos, DEFAULT_CONFIG);
  assert.equal(r.level, "review");
  assert.deepEqual(refs(r.videos), ["c0", "c1", "c2", "c3", "c4", "c5"]);
  const calm = checkComments(Array.from({ length: 6 }, (_, i) => commented(i, [])), DEFAULT_CONFIG);
  assert.equal(calm.level, "pass");
  assert.deepEqual(calm.videos, []);
});

function hash(seed: number): string {
  let x = (seed + 1) * 2654435761;
  let out = "";
  for (let i = 0; i < 16; i++) {
    x = (Math.imul(x ^ (x >>> 15), 2246822519) + 0x9e3779b9) >>> 0;
    out += (x & 15).toString(16);
  }
  return out;
}
const own = (v: number, n: number, from = 0) => Array.from({ length: n }, (_, k) => hash(v * 1000 + from + k));
const framed = (i: number, hashes: string[]): Video => ({ id: `f${i}`, title: `Video ${i}`, frames: { intervalSeconds: 2, hashes } });

test("reused footage: only videos at or above the review share are listed", () => {
  const pool = own(99, 200);
  const reused = Array.from({ length: 6 }, (_, v) => framed(v, [...own(v, 10), ...own(v, 30, 100), ...pool.slice(v * 20, v * 20 + 60), ...own(v, 10, 500)]));
  const fresh = framed(9, own(9, 110));
  const r = checkFootage([...reused, fresh], DEFAULT_CONFIG);
  assert.equal(r.level, "review");
  assert.ok(r.videos!.length > 0);
  assert.ok(!refs(r.videos).includes("f9"));
  const clean = checkFootage(Array.from({ length: 6 }, (_, v) => framed(v, own(v, 80))), DEFAULT_CONFIG);
  assert.equal(clean.level, "pass");
  assert.deepEqual(clean.videos, []);
});

test("sensitive persona: every video with an expert claim is listed, beyond the five shown", () => {
  const videos: Video[] = Array.from({ length: 7 }, (_, i) => ({ id: `d${i}`, title: `As a doctor, here is the cure for diabetes, part ${i + 1}` }));
  const r = checkPersona([...videos, { id: "n0", title: "Why Do Octopuses Have Three Hearts?" }], DEFAULT_CONFIG);
  assert.ok(r.evidence.length <= 5);
  assert.deepEqual(refs(r.videos), videos.map((v) => v.id).sort());
});

test("script repetition: both videos of each close pair are listed, each naming the other; independent scripts list none", () => {
  const docsOf = (file: string) => loadSnapshot(new URL(`../examples/channels/${file}`, import.meta.url).pathname).videos.map((v) => ({ ref: v.id, label: v.title, text: v.transcript! }));
  const docs = docsOf("templated-channel.json");
  const r = checkScripts(docs, DEFAULT_CONFIG);
  assert.equal(r.level, "fail");
  assert.ok(r.videos!.length >= 2);
  // Each pair puts both videos on the list, and each one names the other as its partner.
  const pair = r.videos!.slice(0, 2);
  const label = (ref: string) => docs.find((d) => d.ref === ref)!.label;
  assert.ok(pair[0]!.detail!.includes(label(pair[1]!.ref)));
  assert.ok(pair[1]!.detail!.includes(label(pair[0]!.ref)));
  assert.ok(!pair[0]!.detail!.includes(label(pair[0]!.ref)) || label(pair[0]!.ref) === label(pair[1]!.ref));
  assert.deepEqual(checkScripts(docsOf("original-channel.json"), DEFAULT_CONFIG).videos, []);
});
