import assert from "node:assert/strict";
import { test } from "node:test";
import { auditChannel } from "../src/channel.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import type { ChannelSnapshot } from "../src/types.ts";

// Fictional hand-made history channel: every title ends with the same series label, no transcripts.
const topics = ["the fall of Rome", "the printing press", "the Silk Road", "the Black Death", "the Magna Carta", "the Hundred Years War", "the Ming voyages", "the Hanseatic League", "the Aztec capital", "the steam engine", "the Treaty of Westphalia", "the first census"];
const snapshot: ChannelSnapshot = {
  channel: { id: "UCfictionalHistory0000000", title: "Little History (fictional)", about: "One historian writes, draws and animates every episode by hand." },
  source: "file",
  videos: topics.map((topic, i) => ({
    id: `h${String(i).padStart(10, "0")}`,
    title: `Why did ${topic} matter? (Short Animated Documentary)`,
    publishedAt: new Date(Date.UTC(2026, 0, 1 + i * 14)).toISOString(),
    description: `An animated look at ${topic}, written and drawn by hand.`,
  })),
};

for (const lang of ["en", "vi"] as const) {
  test(`a lone title note does not tell the creator to rewrite titles (${lang})`, () => {
    const r = auditChannel(snapshot, { ...DEFAULT_CONFIG, lang });
    const titles = r.signals.find((s) => s.id === "title-templating")!;
    assert.equal(titles.level, "info", "the title signal stands alone, so it is a note");
    const fix = r.topFixes.find((f) => f.signalId === "title-templating");
    assert.ok(fix, "the note keeps a fix in Fix these first");
    assert.doesNotMatch(fix.fix, lang === "en" ? /Give each video its own question/ : /Cho mỗi video một câu hỏi/);
    assert.match(titles.fix ?? "", lang === "en" ? /series name/ : /tên series/);
  });
}
