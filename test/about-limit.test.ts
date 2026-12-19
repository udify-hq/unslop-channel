import assert from "node:assert/strict";
import { test } from "node:test";
import { auditChannel } from "../src/channel.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import type { ChannelSnapshot } from "../src/types.ts";

const videos = Array.from({ length: 6 }, (_, i) => ({ id: `a${String(i).padStart(10, "0")}`, title: `Garden diary ${i}`, publishedAt: `2026-0${i + 1}-01T10:00:00Z`, description: "A walk around the garden." }));
const base: ChannelSnapshot = { channel: { id: "UCfictionalGarden00000000", title: "Garden Diary (fictional)" }, source: "public-pages", videos };

async function limits(s: ChannelSnapshot): Promise<string> {
  const r: any = await auditChannel(s, DEFAULT_CONFIG);
  assert.ok(Array.isArray(r.limits));
  return JSON.stringify(r.limits);
}

test("public pages: the limits do not say the About page was not read when it was", async () => {
  const text = await limits({ ...base, channel: { ...base.channel, about: "Two gardeners film their allotment every week and explain what they planted and why." } });
  assert.doesNotMatch(text, /About page was not read/);
});

test("public pages: the limits say the About page was not read when it was not", async () => {
  assert.match(await limits(base), /About page was not read/);
});
