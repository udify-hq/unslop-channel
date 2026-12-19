import assert from "node:assert/strict";
import { test } from "node:test";
import { auditChannel } from "../src/channel.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import type { ChannelSnapshot } from "../src/types.ts";

// Fictional channel; notes and reasons as the ingest code writes them (src/ingest/enrich.ts).
const videos = Array.from({ length: 6 }, (_, i) => ({ id: `b${String(i).padStart(10, "0")}`, title: `Pottery class ${i}`, publishedAt: `2026-0${i + 1}-01T10:00:00Z`, description: "Throwing a bowl on the wheel." }));
const what = `6 of 6 video pages showed YouTube's "confirm you're not a bot" check, so their dates and preview frames were not read; their comments were.`;
const botNote = `Sampled videos: ${what} YouTube shows this check to many cloud servers and VPNs, so running again from the same place rarely helps: run it from a computer on a home connection, or in the browser extension.`;
const unloaded = "2 of 6 video pages could not be loaded (the request failed before YouTube answered).";
const base: ChannelSnapshot = { channel: { id: "UCfictionalPottery0000000", title: "Pottery Class (fictional)" }, source: "youtube-data-api", videos };

async function limits(s: ChannelSnapshot, lang: "en" | "vi" = "en"): Promise<string[]> {
  const r: any = await auditChannel(s, { ...DEFAULT_CONFIG, lang });
  assert.ok(Array.isArray(r.limits));
  return r.limits;
}

for (const lang of ["en", "vi"] as const) {
  test(`${lang}: the sampled-videos reason is given once in Limits when the partial-check line already gives it`, async () => {
    const l = await limits({ ...base, notes: [botNote], incomplete: [`sampled videos: ${what}`], blockedBy: "bot-check" }, lang);
    const home = l.filter((x) => /home connection|mạng gia đình/.test(x));
    assert.equal(home.length, 1, JSON.stringify(l));
  });

  test(`${lang}: a failed-load reason is given once in Limits`, async () => {
    const l = await limits({ ...base, notes: [`Sampled videos: ${unloaded} Their dates, frames and comments were not read. Nothing was retried.`], incomplete: [`sampled videos: ${unloaded} Their dates, frames and comments were not read.`] }, lang);
    assert.equal(l.filter((x) => /\b2 of 6\b|\b2\/6\b/.test(x)).length, 1, JSON.stringify(l));
  });
}

test("the note stays when no partial-check line covers it (frames were not read on purpose)", async () => {
  const l = await limits({ ...base, notes: [botNote] });
  assert.ok(l.includes(botNote), JSON.stringify(l));
});

test("vi: a translated note starts with a capital letter", async () => {
  const l = await limits({ ...base, notes: [botNote] }, "vi");
  const note = l.find((x) => /mạng gia đình/.test(x))!;
  assert.ok(note, JSON.stringify(l));
  assert.equal(note[0], note[0]!.toLocaleUpperCase("vi"), note);
});
