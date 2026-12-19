import assert from "node:assert/strict";
import { test } from "node:test";
import { checkThumbnails } from "../src/checks/thumbnails.ts";
import { checkTitles } from "../src/checks/titles.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import type { Video } from "../src/types.ts";

// "Run the check again with transcripts" only helps when the scripts were not compared.
// When they were compared and found repeating, the advice sends the creator on a pointless re-run.
const planets = ["Mars", "Venus", "Jupiter", "Saturn", "Neptune", "Uranus", "Pluto", "Ceres"];
const vids: Video[] = planets.map((p, i) => ({ id: `v${String(i).padStart(10, "0")}`, title: `Top ${i + 5} Facts About ${p} That Will Blow Your Mind`, thumbnailHash: "ffff0000ffff0000" }));
const rerun = /transcripts to confirm/;

for (const lang of ["en", "vi"] as const) {
  const config = { ...DEFAULT_CONFIG, lang };
  const re = lang === "en" ? rerun : /kèm transcript để xác nhận/;

  test(`titles (${lang}): no re-run advice when the scripts were compared and repeat`, () => {
    const r = checkTitles(vids, config, "review");
    assert.ok(r.fix);
    assert.doesNotMatch(r.fix!, re);
  });

  test(`titles (${lang}): re-run advice when the scripts were not compared`, () => {
    assert.match(checkTitles(vids, config, "skipped").fix!, re);
    assert.match(checkTitles(vids, config, undefined).fix!, re);
  });

  test(`thumbnails (${lang}): no re-run advice when the scripts were compared and repeat`, () => {
    const r = checkThumbnails(vids, config, "review");
    assert.ok(r.fix);
    assert.doesNotMatch(r.fix!, re);
  });

  test(`thumbnails (${lang}): re-run advice when the scripts were not compared`, () => {
    assert.match(checkThumbnails(vids, config, "skipped").fix!, re);
  });
}
