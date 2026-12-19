import assert from "node:assert/strict";
import { test } from "node:test";
import { auditChannel } from "../src/channel.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import { render } from "../src/report.ts";
import { loadSnapshot } from "../src/ingest/files.ts";
import { translator } from "../src/i18n.ts";

const BOT = "sampled videos: 8 of 8 video pages showed YouTube's \"confirm you're not a bot\" check, so their dates and preview frames were not read; their comments were.";

for (const lang of ["en", "vi"] as const) {
  test(`a partial check with nothing flagged gives the advice once at the top (${lang})`, () => {
    const snap = loadSnapshot(new URL("../examples/channels/original-channel.json", import.meta.url).pathname);
    const r = auditChannel({ ...snap, incomplete: [BOT], blockedBy: "bot-check" }, { ...DEFAULT_CONFIG, lang });
    assert.equal(r.partial, true);
    const md = render(r, "md");
    const top = md.slice(0, md.indexOf("\n## "));
    const advice = translator(lang).t("partial.advice.botCheck");
    assert.equal(top.split(advice).length - 1, 1, top);
  });
}
