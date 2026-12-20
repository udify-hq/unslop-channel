// A clean result read as a creator would (#242). Each test is one line a creator misread.
import "../src/platform-node.ts";
import assert from "node:assert/strict";
import { test } from "node:test";
import { auditChannel } from "../src/channel.ts";
import { checkPersona } from "../src/checks/persona.ts";
import { checkStills } from "../src/checks/stills.ts";
import { DEFAULT_CONFIG } from "../src/config.ts";
import { whatWeSaw } from "../src/creator-view.ts";
import { translator } from "../src/i18n.ts";
import { loadSnapshot } from "../src/ingest/files.ts";
import { channelReportMarkdown } from "../src/report.ts";
import { postText, renderChannelHtml } from "../src/report-html.ts";
import { resultHtml } from "../extension/panel-view.ts";
import type { Video } from "../src/types.ts";

// The fictional original channel, with descriptions that cite nothing and an empty About page:
// nothing is flagged, and the human-signals note still suggests adding sources.
const base = loadSnapshot(new URL("../examples/channels/original-channel.json", import.meta.url).pathname);
const snapshot = { ...base, channel: { ...base.channel, about: "" }, videos: base.videos.map((v) => ({ ...v, description: `Notes on ${v.title}.` })) };
const clean = (lang: "en" | "vi" = "en") => auditChannel(snapshot, { ...DEFAULT_CONFIG, lang });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const header = (html: string) => html.slice(0, html.indexOf("</header>"));
const rulesBox = (html: string) => html.slice(html.indexOf('<div class="rules">'), html.indexOf("</header>"));
// One language of the page, without its scripts: what a reader of that language sees.
const visible = (html: string, lang: "en" | "vi") => {
  const from = html.indexOf(`class="lang lang-${lang}"`);
  const to = html.indexOf('class="lang lang-', from + 1);
  return html.slice(from, to < 0 ? undefined : to).replace(/<script[\s\S]*?<\/script>/g, "");
};
const page = (r: ReturnType<typeof clean>, lang: "en" | "vi") => visible(renderChannelHtml(r, { lang }), lang);

test("the fixture is a clean result that still carries a suggestion from a note", () => {
  const r = clean();
  assert.equal(r.overall.level, "pass");
  assert.ok(r.topFixes.length > 0);
  assert.ok(r.topFixes.every((f) => f.level === "info"));
});

test("a clean result names no worst signal: nothing was flagged", () => {
  assert.equal(clean().overall.worstSignal, null);
});

for (const lang of ["en", "vi"] as const) {
  const { t } = translator(lang);
  const fixWords = lang === "en" ? /Fix th(is|ese)( \d+)? first/ : /Sửa (những )?(\d+ )?điều này trước/;
  const worthWords = lang === "en" ? /Worth doing \(optional\)/ : /Nên làm thêm \(không bắt buộc\)/;

  test(`a clean result offers suggestions, not things to fix first (${lang})`, () => {
    const r = clean(lang);
    const html = page(r, lang);
    const fixesPart = html.slice(html.indexOf("<main>"), html.search(/id="(vi-)?every"/));
    assert.doesNotMatch(fixesPart, fixWords);
    assert.match(fixesPart, worthWords);
    assert.doesNotMatch(fixesPart, lang === "en" ? /videos that triggered it/ : /video làm nó báo lỗi/);
    assert.match(fixesPart, lang === "en" ? /None of these changes the result/ : /Không mục nào ở đây làm thay đổi kết quả/);
    const md = channelReportMarkdown(r, lang);
    assert.doesNotMatch(md, fixWords);
    assert.match(md, worthWords);
    const panel = resultHtml(r, lang);
    assert.doesNotMatch(panel, fixWords);
    assert.match(panel, worthWords);
  });

  test(`a result that needs fixing still says fix these first (${lang})`, () => {
    const r = auditChannel(loadSnapshot(new URL("../examples/channels/templated-channel.json", import.meta.url).pathname), { ...DEFAULT_CONFIG, lang });
    assert.match(page(r, lang), fixWords);
    assert.match(channelReportMarkdown(r, lang), fixWords);
    assert.match(resultHtml(r, lang), fixWords);
  });

  test(`each rule in the summary box says what was found, as the table below does (${lang})`, () => {
    const r = clean(lang);
    const box = rulesBox(page(r, lang));
    for (const s of r.signals) assert.ok(box.includes(esc(whatWeSaw(s, t))), `${s.id}: its finding is missing from the summary box`);
    assert.doesNotMatch(box, lang === "en" ? /how far to trust/ : /đáng tin đến đâu/);
  });

  test(`the checked count says which checks count toward the result and which are notes (${lang})`, () => {
    const r = clean(lang);
    const top = header(page(r, lang));
    assert.match(top, lang === "en" ? /5 count toward the result, 1 is a note only/ : /5 quy tắc tính vào kết quả, 1 mục chỉ để tham khảo/);
    assert.match(resultHtml(r, lang), lang === "en" ? /5 count toward the result, 1 is a note only/ : /5 quy tắc tính vào kết quả, 1 mục chỉ để tham khảo/);
  });

  test(`the share card of a clean result says improving, not fixing (${lang})`, () => {
    const r = clean(lang);
    const post = postText(r, { name: true, read: true, fixing: true }, t);
    assert.doesNotMatch(post, lang === "en" ? /Fixing next/ : /Sẽ sửa tiếp/);
    assert.match(post, lang === "en" ? /Improving next/ : /Đang cải thiện/);
    const html = page(r, lang);
    assert.doesNotMatch(html, lang === "en" ? /What I'm fixing|Fixing next/ : /Những gì tôi đang sửa|Sẽ sửa tiếp/);
  });

  test(`the rules table explains that calibration labels only weigh a flag (${lang})`, () => {
    const r = clean(lang);
    const sentence = lang === "en" ? /calibration label only says how far to trust a flag/i : /Mức hiệu chỉnh chỉ cho biết một cờ đáng tin đến đâu/;
    assert.match(channelReportMarkdown(r, lang), sentence);
    assert.match(page(r, lang), sentence);
  });
}

test("one Short left out reads as one Short, en and vi", () => {
  const en = translator("en").t;
  assert.match(en("channel.limit.shortsLeftOut", { n: 1, max: 180 }), /1 Short \(180 seconds or less\) was left out/);
  assert.match(en("channel.limit.shortsLeftOut", { n: 3, max: 180 }), /3 Shorts \(180 seconds or less\) were left out/);
  assert.match(translator("vi").t("channel.limit.shortsLeftOut", { n: 1, max: 180 }), /1 video Shorts/);
});

test("the transcript note says calmly that videos may show up in the watch history", () => {
  for (const lang of ["en", "vi"] as const) {
    const s = translator(lang).t("note.tr.session");
    assert.doesNotMatch(s, /may add the videos to your watch history|có thể thêm các video vào lịch sử xem/);
    assert.match(s, lang === "en" ? /signed in to YouTube, these videos may show up in your watch history/ : /đăng nhập YouTube, các video này có thể hiện trong lịch sử xem/);
  }
});

// Fictional frame hashes: every frame different, so no video is a slideshow.
const hash = (seed: number) => (BigInt(seed) * 0x9e3779b97f4a7c15n & 0xffffffffffffffffn).toString(16).padStart(16, "0");
const moving = Array.from({ length: 8 }, (_, v): Video => ({ id: `m${String(v).padStart(10, "0")}`, title: `Video ${v}`, frames: { intervalSeconds: 2, hashes: Array.from({ length: 120 }, (_, k) => hash(v * 1000 + k + 1)) } }));

test("still frames: no slideshow video is No flags, not a note", () => {
  const r = checkStills(moving, DEFAULT_CONFIG);
  assert.equal(r.level, "pass");
  assert.equal(r.strength, null, "still not part of any result while being calibrated");
  assert.equal(r.summary, "None of the 8 videos is mostly still pictures.");
  assert.equal(checkStills(moving, DEFAULT_CONFIG, "music").level, "pass");
});

test("sensitive topics: a clean result says which topics it saw and that none spoke as an expert, en and vi", () => {
  const videos: Video[] = [
    { id: "p0000000001", title: "How compound interest grows your retirement savings", description: "" },
    { id: "p0000000002", title: "Why the 1848 election changed the map", description: "" },
    { id: "p0000000003", title: "The history of the printing press", description: "" },
    { id: "p0000000004", title: "Saving for retirement in your twenties", description: "" },
  ];
  const en = checkPersona(videos, DEFAULT_CONFIG);
  assert.equal(en.level, "pass");
  assert.equal(en.summary, "A sensitive topic comes up in 3 of 4 videos (finance: 2, politics: 1); none of them talks about it as if it were an expert.");
  const vi = checkPersona(videos, { ...DEFAULT_CONFIG, lang: "vi" });
  assert.equal(vi.summary, "3/4 video có nhắc tới chủ đề nhạy cảm (tài chính: 2, chính trị: 1); không video nào nói như một chuyên gia.");
  assert.equal(checkPersona(videos.slice(2, 3), DEFAULT_CONFIG).summary, "No video talks about a sensitive topic as if it were an expert.");
});

test("the share card lists exactly the rules it counts, also when still frames found nothing", () => {
  const withFrames = { ...snapshot, videos: snapshot.videos.map((v, i) => ({ ...v, frames: moving[i % moving.length]!.frames })) };
  const r = auditChannel(withFrames);
  assert.equal(r.signals.find((s) => s.id === "still-frames")!.level, "pass");
  const html = renderChannelHtml(r, { lang: "en" });
  const data = JSON.parse(html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/)![1]!) as { rules: unknown[]; measured: number };
  assert.equal(data.rules.length, data.measured);
  assert.equal(data.measured, r.summary.rulesMeasured);
});

for (const lang of ["en", "vi"] as const) {
  test(`no big "No API key" tile: a small source line says what a free key adds, with a how-to link (${lang})`, () => {
    const r = clean(lang);
    const html = page(r, lang);
    const tiles = html.slice(html.indexOf('<section class="read"'), html.indexOf("</section>", html.indexOf('<section class="read"')));
    assert.doesNotMatch(tiles, lang === "en" ? /No key/ : /Không có API key/);
    assert.match(html, lang === "en" ? /Read from the channel&#39;s public pages/ : /Đọc từ trang công khai của kênh/);
    assert.match(html, lang === "en" ? /free YouTube API key/ : /YouTube API key miễn phí/);
    assert.match(html, /href="https:\/\/github\.com\/udify-hq\/unslop-channel\/blob\/main\/docs\/api-key\.md"/);
    const keyed = page({ ...r, summary: { ...r.summary, read: { ...r.summary.read, apiKey: true } } }, lang);
    assert.match(keyed, lang === "en" ? /YouTube Data API/ : /YouTube Data API/);
    assert.doesNotMatch(keyed, /docs\/api-key\.md/);
  });
}
