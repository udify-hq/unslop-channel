// On a story channel the transcript is characters' dialogue: a lawyer in the plot is not the channel posing as one (#261).
import "../src/platform-node.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEFAULT_CONFIG } from "../src/config.ts";
import { checkPersona } from "../src/checks/persona.ts";
import type { Video } from "../src/types.ts";

// A fictional drama channel: each episode's captions include a courtroom scene.
const episodes: Video[] = Array.from({ length: 6 }, (_, i) => ({
  id: `ep${i}`,
  title: `The Lantern Keeper's Daughter, Episode ${i + 1}`,
  description: "A fictional drama. The plot is for entertainment only.",
  transcript: `The judge looked up. "My clients will not sign," said the lawyer. "This court case is about the family fortune, and the lawsuit stays." Episode ${i + 1} ends at the lighthouse.`,
}));

test("sensitive persona: characters' dialogue on a story channel is not an expert claim", () => {
  const r = checkPersona(episodes, DEFAULT_CONFIG, "story");
  assert.equal(r.level, "pass");
  assert.deepEqual(r.evidence, []);
});

test("sensitive persona: the same wording still counts on a factual or undetected channel", () => {
  assert.equal(checkPersona(episodes, DEFAULT_CONFIG, "factual").level, "fail");
  assert.equal(checkPersona(episodes, DEFAULT_CONFIG).level, "fail");
});

test("sensitive persona: a story channel that claims expertise in its title or description still flags", () => {
  const posing: Video = { id: "x1", title: "As a doctor, I'll tell you the cure for diabetes", description: "Bedtime story." };
  const r = checkPersona([...episodes, posing], DEFAULT_CONFIG, "story");
  assert.equal(r.level, "review");
  assert.deepEqual(r.evidence.map((e) => e.ref), ["x1"]);
});
