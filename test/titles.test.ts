import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_CONFIG } from "../src/config.ts";
import { checkTitles, isTemplatePair } from "../src/checks/titles.ts";
import type { Video } from "../src/types.ts";

const cfg = DEFAULT_CONFIG.thresholds.titleTemplate;
const vids = (titles: string[]): Video[] => titles.map((title, i) => ({ id: `v${i}`, title }));

test("a list template with the subject swapped is a template pair", () => {
  assert.equal(isTemplatePair("Top 10 Facts About Mars", "Top 7 Facts About Venus", cfg), true);
  assert.equal(isTemplatePair("The Untold Story of Rome", "The Untold Story of Carthage", cfg), true);
});

test("false positive guard: question titles that share only function words are not a template", () => {
  assert.equal(isTemplatePair("Why Do We Dream?", "Why Do We Yawn?", cfg), false);
  assert.equal(isTemplatePair("Why Your Coffee Tastes Bitter", "Why Your Knees Crack", cfg), false);
  assert.equal(isTemplatePair("How Does a Tide Work?", "How Does a Compass Work?", cfg), false);
});

test("false positive guard: a channel where most titles start with Why passes", () => {
  const r = checkTitles(
    vids([
      "Why Do Eels Cross an Ocean to Breed?",
      "Why Is the Sea Salty but Rivers Are Not?",
      "Why Do Octopuses Have Three Hearts?",
      "Why Are Deep Sea Fish So Often Red?",
      "The Lighthouse Keeper Who Mapped a Reef by Hand",
      "What Sailors Got Wrong About the Doldrums",
      "How a Tide Pool Survives Being Abandoned Twice a Day",
    ]),
    DEFAULT_CONFIG,
  );
  assert.equal(r.level, "pass");
  assert.equal(r.strength, 100);
});

test("templated titles alone are only a flag, never a fail", () => {
  const titles = ["Mars", "Venus", "Jupiter", "Saturn", "Pluto", "Titan"].map((p) => `Top 10 Facts About ${p}`);
  const alone = checkTitles(vids(titles), DEFAULT_CONFIG);
  assert.equal(alone.level, "review");
  assert.ok(alone.strength! > 40);
  assert.match(alone.summary, /Add transcripts to see whether the videos repeat too/);
});

test("templated titles fail when scripts repeat, and are cleared when scripts differ", () => {
  const titles = ["Mars", "Venus", "Jupiter", "Saturn", "Pluto", "Titan"].map((p) => `Top 10 Facts About ${p}`);
  assert.equal(checkTitles(vids(titles), DEFAULT_CONFIG, "fail").level, "fail");
  const cleared = checkTitles(vids(titles), DEFAULT_CONFIG, "pass");
  assert.equal(cleared.level, "info");
  assert.ok(cleared.strength! > 70);
  assert.equal(cleared.fix, undefined);
});

test("fewer than five videos is not measured", () => {
  assert.equal(checkTitles(vids(["a b c", "a b d"]), DEFAULT_CONFIG).level, "skipped");
});

test("a template that names a different subject each time gets the neutral series sentence, level unchanged (#170)", () => {
  const titles = ["Rome", "Carthage", "Byzantium", "Babylon", "Persia", "Assyria"].map((p) => `The Fall of ${p} Explained`);
  const r = checkTitles(vids(titles), DEFAULT_CONFIG);
  assert.equal(r.level, "review");
  assert.equal(r.metrics.distinctSlotShare, 1);
  assert.equal(r.metrics.numberOnlySlotShare, 0);
  assert.match(r.summary, /names a different subject/);
  assert.doesNotMatch(r.summary, /allowed/i);
  assert.ok(r.fix, "the fix line stays");
});

test("a template that differs only by a number gets the number sentence, level unchanged (#170)", () => {
  const titles = [100, 200, 300, 500, 1000, 2000].map((n) => `I Survived ${n} Days in the Frozen Wasteland`);
  const r = checkTitles(vids(titles), DEFAULT_CONFIG);
  assert.equal(r.level, "review");
  assert.equal(r.metrics.numberOnlySlotShare, 1);
  assert.equal(r.metrics.distinctSlotShare, 0);
  assert.match(r.summary, /differ only by a number/);
});

test("false positive guard: a list format whose numbers and subjects both change gets no number sentence (#170)", () => {
  const titles = ["Top 10 Castles in Spain", "Top 7 Castles in Japan", "Top 12 Castles in Wales", "Top 5 Castles in Poland", "Top 9 Castles in Ireland"];
  const r = checkTitles(vids(titles), DEFAULT_CONFIG);
  assert.equal(r.metrics.numberOnlySlotShare, 0);
  assert.doesNotMatch(r.summary, /differ only by a number/);
});

test("no template, no slot metrics (#170)", () => {
  const r = checkTitles(vids(["Why Do Eels Cross an Ocean?", "The Lighthouse Keeper", "What Sailors Got Wrong", "How a Tide Pool Survives", "Salt in the Sea"]), DEFAULT_CONFIG);
  assert.equal(r.metrics.distinctSlotShare, 0);
  assert.equal(r.metrics.numberOnlySlotShare, 0);
});
