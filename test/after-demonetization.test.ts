// A channel report that needs fixing says which policy area each fix falls under and what YouTube's
// published process is if the channel has already lost monetization. A report with no flags says neither.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { auditChannel } from "../src/channel.ts";
import { DEFAULT_CONFIG, type Config } from "../src/config.ts";
import { translator } from "../src/i18n.ts";
import { channelReportMarkdown } from "../src/report.ts";
import { renderChannelHtml } from "../src/report-html.ts";
import type { ChannelSnapshot } from "../src/types.ts";

const load = (name: string) => JSON.parse(readFileSync(new URL(`../examples/channels/${name}.json`, import.meta.url), "utf8")) as ChannelSnapshot;
const VI: Config = { ...DEFAULT_CONFIG, lang: "vi" };

for (const lang of ["en", "vi"] as const) {
  const { t } = translator(lang);
  const cfg = lang === "vi" ? VI : DEFAULT_CONFIG;

  test(`${lang}: a report that needs fixing has the after-demonetization section`, () => {
    const r = auditChannel(load("templated-channel"), cfg);
    const md = channelReportMarkdown(r, lang);
    assert.ok(md.includes(`## ${t("report.ifDemonetized")}`), "markdown heading");
    for (const k of ["report.after.review", "report.after.appeal", "report.after.wait", "report.after.related"] as const) assert.ok(md.includes(t(k)), `markdown ${k}`);
    const html = renderChannelHtml(r, { date: "2026-01-01", lang });
    assert.ok(html.includes(t("report.ifDemonetized")), "html heading");
  });

  test(`${lang}: each fix names its policy area`, () => {
    const r = auditChannel(load("templated-channel"), cfg);
    const md = channelReportMarkdown(r, lang);
    for (const f of r.topFixes) {
      const area = r.signals.find((s) => s.id === f.signalId)!.policyArea;
      const line = md.split("\n").find((l) => l.startsWith(`${f.rank}. **${f.title}**`))!;
      assert.ok(line.includes(t("report.policyArea", { area })), `fix ${f.rank} names ${area}`);
    }
  });

  test(`${lang}: a report with no flags has no after-demonetization section`, () => {
    const r = auditChannel(load("original-channel"), cfg);
    assert.ok(!channelReportMarkdown(r, lang).includes(t("report.ifDemonetized")));
    assert.ok(!renderChannelHtml(r, { date: "2026-01-01", lang }).includes(t("report.ifDemonetized")));
  });
}
