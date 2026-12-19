/**
 * The side panel's own words (buttons, steps, notes) follow the panel language, like the result does.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { en, translator, vi, type MsgKey } from "../src/i18n.ts";
import { panelLang } from "../extension/panel-view.ts";
import { transcriptNote } from "../extension/transcript-tab.ts";

const html = readFileSync("extension/panel.html", "utf-8");
const panelTs = readFileSync("extension/panel.ts", "utf-8").replace(/^\s*\/\/.*$/gm, ""); // code only, not comments

test("every word in panel.html comes from the catalog, and the English text in the file matches it", () => {
  const tagged = [...html.matchAll(/<(\w+)[^>]*\sdata-i18n="([\w.]+)"[^>]*>([^<]*)</g)];
  assert.ok(tagged.length >= 6, "buttons and steps carry data-i18n");
  for (const [, , key, text] of tagged) {
    assert.ok(key! in en, `${key} is a catalog key`);
    assert.ok(vi[key as MsgKey], `${key} has a Vietnamese entry`);
    assert.equal(text!.replace(/\s+/g, " ").trim(), en[key as MsgKey], key);
  }
  for (const [, key] of html.matchAll(/data-i18n-(?:title|label)="([\w.]+)"/g)) assert.ok(vi[key as MsgKey], `${key} has a Vietnamese entry`);
  for (const word of ["Check this channel", "Clear data", "Channel data", "Reading transcripts", "Analyzing"]) {
    assert.match(html, new RegExp(`data-i18n="[\\w.]+">${word}<`), `${word} is tagged`);
  }
});

test("panel.ts writes no English button or status text of its own", () => {
  for (const word of ["Check this channel", "Check again", "Checking…", "Ready to check", "No channel on this page", "Open a YouTube channel", "Clear the saved API key", "Cleared the key", "Saved the full report", "Check stopped"]) {
    assert.ok(!panelTs.includes(`"${word}`), `${word} comes from the catalog`);
  }
});

test("the panel buttons read in Vietnamese", () => {
  const { t } = translator("vi");
  assert.equal(t("panel.ui.checkChannel"), "Kiểm tra kênh này");
  assert.equal(t("html.openFull"), "Mở báo cáo đầy đủ");
  assert.equal(t("panel.ui.clearData"), "Xóa dữ liệu");
  assert.equal(t("panel.ui.progress", { done: 3, total: 12 }), "3/12");
});

test("the panel language is the saved choice, else the browser's language", () => {
  assert.equal(panelLang(undefined, "vi-VN"), "vi");
  assert.equal(panelLang(undefined, "vi"), "vi");
  assert.equal(panelLang(undefined, "en-US"), "en");
  assert.equal(panelLang(undefined, "fr"), "en");
  assert.equal(panelLang(undefined, undefined), "en");
  assert.equal(panelLang("en", "vi-VN"), "en", "a choice made in the panel wins");
  assert.equal(panelLang("vi", "en-US"), "vi");
  assert.equal(panelLang("xx", "vi-VN"), "vi", "an unknown saved value is ignored");
});

test("the transcript note is written in the panel language", () => {
  assert.match(transcriptNote("tab"), /background tab/);
  assert.match(transcriptNote("tab", "vi"), /tab nền/);
  assert.match(transcriptNote("window", "vi"), /cửa sổ nhỏ/);
});
