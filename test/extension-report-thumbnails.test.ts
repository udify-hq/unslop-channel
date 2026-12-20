/**
 * The full report from the extension showed grey boxes instead of video thumbnails: the panel rendered the
 * HTML with no thumbnails, and the code that reads them used Node's Buffer. Both are covered here.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { auditChannel, render, reportThumbnails } from "../src/core.ts";
import { loadSnapshot } from "../src/ingest/files.ts";

const snap = (f: string) => loadSnapshot(new URL(`../examples/channels/${f}`, import.meta.url).pathname);
const panelTs = readFileSync("extension/panel.ts", "utf-8").replace(/^\s*\/\/.*$/gm, "");

test("the browser-safe core reads report thumbnails without Buffer and render() embeds them", async () => {
  const r = auditChannel(snap("templated-channel.json"));
  const saved = globalThis.Buffer;
  // @ts-expect-error: the extension has no Buffer
  delete globalThis.Buffer;
  let thumbs: Record<string, string>;
  try {
    thumbs = await reportThumbnails(r, async () => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]));
  } finally {
    globalThis.Buffer = saved;
  }
  const ids = Object.keys(thumbs);
  assert.ok(ids.length > 0, "thumbnails were read");
  assert.equal(thumbs[ids[0]!], "data:image/jpeg;base64,/9j/4AECAw==");
  assert.match(render(r, "html", "vi", { thumbnails: thumbs }), /<img src="data:image\/jpeg;base64,\/9j\/4AECAw==" alt=""/);
});

test("videos listed under 'look at these first' get their thumbnails too", async () => {
  const r = auditChannel(snap("templated-channel.json"));
  const look = (r.videosToLookAt ?? []).map((v) => v.ref);
  assert.ok(look.length > 0, "the example names videos to look at first");
  const thumbs = await reportThumbnails({ ...r, topFixes: [] }, async () => new Uint8Array([0xff, 0xd8, 0xff]));
  for (const ref of look.slice(0, 12)) for (const id of ref.split(" + ")) assert.ok(thumbs[id], `${id} has a thumbnail`);
});

test("the panel embeds thumbnails in the full report it saves", () => {
  assert.match(panelTs, /reportThumbnails\(report, panelImageFetcher\)/);
  assert.match(panelTs, /render\(report, "html", lang, \{ thumbnails \}\)/);
});
