import assert from "node:assert/strict";
import { test } from "node:test";
import { checkHumanSignals } from "../src/checks/human.ts";
import type { ChannelSnapshot } from "../src/types.ts";

// Fictional channel: 3 of 8 descriptions link to a specific outside source, 5 do not.
const cited = (i: number) => `How the bridge was built.\nSources: https://archive.example/bridge-${i} and https://library.example/plans-${i}`;
const plain = (i: number) => `Episode ${i} of our walks around the old town.`;
const snapshot: ChannelSnapshot = {
  channel: { id: "UCfictionalWalks000000000", title: "Old Town Walks (fictional)" },
  source: "file",
  videos: Array.from({ length: 8 }, (_, i) => ({ id: `w${String(i).padStart(10, "0")}`, title: `Walk ${i}`, views: 1000 * (i + 1), description: i < 3 ? cited(i) : plain(i) })),
};

test("human signals: when the fix asks for sources, the videos listed are ones without sources", () => {
  const r = checkHumanSignals(snapshot);
  assert.ok(r.fix, "a fix is given when fewer than half cite sources");
  assert.ok(r.evidence.length > 0);
  for (const e of r.evidence) assert.ok(!["w0000000000", "w0000000001", "w0000000002"].includes(e.ref), `${e.ref} already cites sources`);
  // Most viewed first.
  assert.equal(r.evidence[0]!.ref, "w0000000007");
});

test("human signals: with no fix, the videos listed are good examples that cite sources", () => {
  const most = { ...snapshot, videos: snapshot.videos.map((v, i) => ({ ...v, description: i < 6 ? cited(i) : plain(i) })) };
  const r = checkHumanSignals(most);
  assert.equal(r.fix, undefined);
  for (const e of r.evidence) assert.ok(Number(e.ref.slice(1)) < 6);
});
