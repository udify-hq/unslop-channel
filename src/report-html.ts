import type { ChannelReport, Evidence, Level } from "./types.ts";
import { lookFirstTodo } from "./look-first.ts";
import { bilingualFragment, bilingualPage } from "./bilingual.ts";
import { inLang, reportLang, translator, type Lang, type MsgKey, type Translator } from "./i18n.ts";
import { checkedLine, chipText, creatorOrder, onlySuggestions, trustNote, whatWeSaw } from "./creator-view.ts";
import { fixFirstLine, resultHeadline } from "./verdict-text.ts";
import { COMPOSE, NETWORKS, NETWORK_NAME, OPEN_PAUSE_MS } from "./share-targets.ts";
// report.ts imports this file too; channelReportMarkdown is only called while a page is rendered, never at load.
import { channelReportMarkdown } from "./report.ts";

/**
 * The channel report as one self-contained HTML file: system fonts, inline CSS and script,
 * thumbnails as data URIs. Opening it makes no network request. The share card is drawn
 * on a canvas from the report's own data and saved only when the reader clicks.
 */

export interface HtmlOptions {
  /** JPEG data URIs of video thumbnails, by video id. Only videos named in the report are used. */
  thumbnails?: Record<string, string>;
  /** Date shown on the report and the share card, YYYY-MM-DD. Defaults to today. */
  date?: string;
  /** Language of the words on the page (#98). Default en. */
  lang?: Lang;
}

type T = Translator["t"];
const en = () => translator("en").t;
const MARK = "\u0001";
/** A translated template as a browser JS expression: the text in quotes, each parameter as the given expression. */
export function jsText(t: T, key: MsgKey, exprs: Record<string, string> = {}): string {
  const params = Object.fromEntries(Object.keys(exprs).map((k) => [k, MARK + k + MARK]));
  return t(key, params).split(MARK).map((part, i) => (i % 2 ? exprs[part]! : part ? JSON.stringify(part) : "")).filter(Boolean).join("+");
}
const q = (s: string) => JSON.stringify(s);

/** Words that must never appear on the share card: it makes no prediction and claims no endorsement. */
export const SHARE_CARD_BANNED = /\b(safe|monetized|monetised|approved|guaranteed?|certified|\d+\s*\/\s*100|\d+\s*%\s*chance)\b/i;

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const videoUrl = (ref: string) => (/^[\w-]{11}$/.test(ref) ? `https://www.youtube.com/watch?v=${ref}` : null);
const RESULT_KEY: Record<Level, [MsgKey, string]> = { pass: ["verdict.noFlags", "p"], review: ["severity.low", "f"], fail: ["severity.high", "s"], info: ["verdict.info", "i"], skipped: ["verdict.notMeasured", "i"] };
const result = (level: Level, t: T): [string, string] => [t(RESULT_KEY[level][0]), RESULT_KEY[level][1]];
/** Where "How to get a free key" points: the short guide to a YouTube Data API key. */
export const API_KEY_HOW_URL = "https://github.com/udify-hq/unslop-channel/blob/main/docs/api-key.md";
/** Where "How does Unslop check?" points: the README section on what backs each rule. */
export const HOW_WE_CHECK_URL = "https://github.com/udify-hq/unslop-channel#why-you-can-trust-the-result";
const isMeasured = (level: Level) => level === "pass" || level === "review" || level === "fail";

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function notMeasured(r: ChannelReport, t: T): string {
  const key = r.overall.notEnough === "no-scripts" ? "html.notMeasuredScripts" : r.partial ? "html.notMeasuredPartial" : "html.notMeasuredFew";
  return t(key, { notEnoughData: t("verdict.notEnoughData") });
}

/** One line under the verdict when part of the reads did not complete (#44). Never hidden. */
export function partialHtml(r: ChannelReport, t: T = en(), next = ""): string {
  return r.partial ? `<p class="partial"><b>${t("report.partialLabel")}</b> ${esc(partialText(r, t, next))}</p>` : "";
}

/** Why part of the reads did not complete, then what to do, unless the text shown right after it (next) already says what to do. */
export function partialText(r: ChannelReport, t: T, next = ""): string {
  const advice = t(r.blockedBy === "bot-check" ? "partial.advice.botCheck" : "partial.advice.laterFull");
  return t("report.partialText", { reasons: r.partialReasons!.join(" "), advice: next.includes(advice) ? "" : advice }).trim();
}

/** The verdict as one sentence, the way the report and the share card say it. */
export function verdictLine(r: ChannelReport, t: T = en()): string {
  const s = r.summary;
  if (r.overall.level === "skipped") return notMeasured(r, t);
  if (r.overall.level === "pass") return t("html.noFlagsOn", { n: s.rulesMeasured, noFlags: t("verdict.noFlags") });
  return resultHeadline(r.overall.verdict, r.counts, t);
}

/** The headline: the result, with its counts when something fired. The share card shows the same. */
export const headline = (r: ChannelReport, t: T = en()): string => verdictLine(r, t);

/** The headline for the page: the counts on their own line under the result. */
function headlineHtml(r: ChannelReport, t: T): string {
  const [result, counts] = headline(r, t).split(" · ");
  return counts ? `${esc(result!)}<span class="cnt">${esc(counts)}</span>` : esc(result!);
}

/** What YouTube's published process says once a channel has lost monetization. Shown only when a channel needs fixing. */
export const AFTER_DEMONETIZATION_KEYS = ["report.after.review", "report.after.appeal", "report.after.wait", "report.after.related"] as const;

/** "Fix first: <finding>" under a result that needs fixing, naming the most serious finding. */
export function fixFirstHtml(r: ChannelReport, t: T = en()): string {
  const line = r.overall.level === "review" || r.overall.level === "fail" ? fixFirstLine(r.topFixes, t) : undefined;
  return line ? `<p class="first">${esc(line)}</p>` : "";
}

/** The text a reader copies to post with the share card. Only what they ticked. */
export function postText(r: ChannelReport, opts: { name: boolean; read: boolean; fixing: boolean }, t: T = en()): string {
  const s = r.summary;
  const lines = [`${opts.name ? r.channel.title : t("html.myChannel")}: ${verdictLine(r, t)}.`];
  if (opts.read) lines.push(`${t("html.card.checked", { n: s.read.videosChecked })}${s.read.transcripts ? t("html.card.scripts", { n: s.read.transcripts }) : ""}${s.read.comments ? t("html.post.comments", { n: s.read.comments }) : ""}.`);
  if (opts.fixing && r.topFixes.length) lines.push(`${t(onlySuggestions(r) ? "html.card.improving" : "html.card.fixing", { list: r.topFixes.map((f) => f.title.toLowerCase()).join(", ") })}.`);
  lines.push(t("html.post.footer"));
  return lines.join("\n");
}

/** "Videos to look at first" (#203), under the fixes. */
function lookFirstHtml(r: ChannelReport, t: Translator["t"], thumbs: Record<string, string>): string {
  const list = r.videosToLookAt ?? [];
  if (!list.length) return "";
  const items = list
    .map((v) => {
      const todo = lookFirstTodo(v, r.topFixes, t);
      return `<li class="look"><div class="vids">${evidenceHtml({ ref: v.ref, label: v.title }, thumbs)}</div>${v.high ? `<em class="chip">${esc(t("severity.high"))}</em>` : ""}<ul>${v.findings.map((f) => `<li><b>${esc(f.title)}</b>${f.detail ? `: ${esc(f.detail)}` : ""}</li>`).join("")}</ul>${todo ? `<p><b>${esc(t("report.lookFirstDo"))}</b> ${esc(todo)}</p>` : ""}</li>`;
    })
    .join("");
  return `<h2 id="lookfirst">${esc(t("report.lookFirst"))}</h2><p class="lead">${esc(t("report.lookFirstLead"))}</p><ol class="lookfirst">${items}</ol>`;
}

function evidenceHtml(e: Evidence, thumbs: Record<string, string>): string {
  const url = videoUrl(e.ref);
  const thumb = thumbs[e.ref];
  // A pair of videos ("id + id", as script repetition reports them) shows both thumbnails, one over the other.
  const pair = e.ref.split(" + ").map((id) => thumbs[id]);
  const pic = thumb
    ? `<img src="${esc(thumb)}" alt="" width="96" height="54">`
    : pair.length === 2 && pair[0] && pair[1]
      ? `<span class="pair" aria-hidden="true"><img src="${esc(pair[0])}" alt=""><img src="${esc(pair[1])}" alt=""></span>`
      : `<span class="ph" aria-hidden="true"></span>`;
  const body = `${pic}<span>${esc(e.label)}${e.detail ? `<small>${esc(e.detail)}</small>` : ""}</span>`;
  return url ? `<a class="vid" href="${esc(url)}" target="_blank" rel="noopener">${body}</a>` : `<span class="vid">${body}</span>`;
}

export const REPORT_CSS = `:root{color-scheme:light dark;--bg:light-dark(#fff,#0b0b0b);--ink:light-dark(#111,#f2f2f2);--mut:light-dark(#5c5c5c,#a8a8a8);--line:light-dark(#e3e3e3,#262626);--soft:light-dark(#f5f5f5,#161616)}
body{--field:#d9d9d9;--fieldink:#1a1a1a}
body[data-v=pass]{--field:#b8f5d0;--fieldink:#0a2a18}
body[data-v=review]{--field:#ffd27a;--fieldink:#3a2600}
body[data-v=fail]{--field:#ff9a8a;--fieldink:#3a0a04}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow-x:clip}
h1,h2,h3{letter-spacing:-.02em;line-height:1.1}
h2{font-size:clamp(24px,3vw,30px);margin:0 0 6px}
.wrap{max-width:1180px;margin:0 auto;padding:0 max(4vw,16px)}
.top{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,6fr);border-bottom:1px solid var(--line)}
.field{background:var(--field);color:var(--fieldink);padding:clamp(24px,4vw,48px) max(4vw,16px);display:flex;flex-direction:column;gap:12px}
.ch{font-weight:600;font-size:17px}.ch small{display:block;font-weight:400;opacity:.8;font-size:14px}
h1{font-size:clamp(32px,4.2vw,48px);margin:4px 0 0;text-wrap:balance}
.cnt{display:block;font-size:.6em;margin-top:6px}
.first{margin:0;font-size:19px;font-weight:600;max-width:36ch}
.count{display:flex;align-items:baseline;gap:10px;margin-top:auto}
.count b{font-size:clamp(64px,9vw,110px);line-height:.9;font-weight:800;letter-spacing:-.03em}
.count span{font-size:14px;max-width:16em;line-height:1.35}
.rules{padding:clamp(24px,4vw,48px) max(4vw,16px)}
.rules h3{font-size:19px;margin:0 0 10px}
.row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:7px 0;border-top:1px solid var(--line)}
.lab{font-size:15px;line-height:1.3}.lab small{display:block;color:var(--mut);font-size:13px}
.chip{font-size:13px;font-weight:600;padding:3px 10px;border-radius:12px;white-space:nowrap;justify-self:start}
.chip.p{background:var(--soft)}.chip.s{background:#ffd9d2;color:#6b1306}.chip.f{background:#ffeab8;color:#4a3000}.chip.i{color:var(--mut);border:1px solid var(--line)}
.checked{margin:8px 0 0;font-size:14px}.checked a{color:inherit}.trust{margin:4px 0 0;color:var(--mut);font-style:italic}
.read{display:grid;grid-template-columns:repeat(auto-fit,minmax(9em,1fr));border-bottom:1px solid var(--line)}
.read div{padding:16px max(2vw,16px);border-right:1px solid var(--line)}
.source{margin:0;padding:10px max(4vw,16px);color:var(--mut);font-size:13px;border-bottom:1px solid var(--line)}
.read b{display:block;font-size:clamp(26px,3vw,34px);line-height:1.1}
.read span{font-size:14px;color:var(--mut)}
.band{padding-block:clamp(28px,4vw,52px);border-top:1px solid var(--line)}
.band:first-of-type{border-top:0}
.lead{color:var(--mut);margin:0 0 18px;max-width:64ch}
.fixes{display:grid;gap:14px}
.fix{display:grid;grid-template-columns:auto minmax(0,1fr);gap:4px 14px;border:1px solid var(--line);border-radius:10px;padding:18px}
.fix input{width:22px;height:22px;margin-top:3px}
.fix h3{margin:0;font-size:19px;cursor:pointer}
.fix h3 em{font-style:normal;font-size:13px;font-weight:600;padding:2px 8px;border-radius:10px;background:var(--field);color:var(--fieldink);vertical-align:2px;white-space:nowrap}
.fix p,.fix .vids{grid-column:2}.fix p{margin:4px 0 8px}
.fix .area{grid-column:2;margin:0 0 8px;font-size:13px;color:var(--mut)}.after{margin-top:18px}
.fix.done{opacity:.55}.fix.done h3{text-decoration:line-through}
.vids{display:flex;flex-wrap:wrap;gap:8px}
.lookfirst{display:grid;gap:14px;padding-left:22px}.lookfirst>li{border:1px solid var(--line);border-radius:10px;padding:14px 18px}.lookfirst ul{margin:8px 0;padding-left:18px}.lookfirst p{margin:4px 0}
.vid{display:grid;grid-template-columns:96px minmax(0,1fr);gap:10px;align-items:center;flex:1 1 16em;color:inherit;text-decoration:none;border-radius:8px;padding:4px;font-size:14px;line-height:1.3}
a.vid:hover{background:var(--soft)}
.vid img,.vid .ph{width:96px;height:54px;border-radius:5px;object-fit:cover;display:block;background:var(--soft)}
.vid .pair{position:relative;width:96px;height:54px;flex:none}.vid .pair img{position:absolute;width:68px;height:38px;box-shadow:0 0 0 2px #fff}.vid .pair img+img{right:0;bottom:0}
.vid small{display:block;color:var(--mut);font-size:13px}
.calm{border:1px solid var(--line);border-radius:10px;padding:18px;display:grid;gap:6px}.calm b{font-size:19px}
.btn{font:inherit;font-weight:600;min-height:44px;padding:0 18px;border-radius:8px;border:1px solid var(--ink);background:var(--ink);color:var(--bg);cursor:pointer}
.btn.ghost{background:transparent;color:var(--ink)}
button:focus-visible,input:focus-visible,summary:focus-visible,a:focus-visible{outline:3px solid #3a7bff;outline-offset:2px}
.toast{font-size:14px;color:var(--mut)}
details.dl{position:relative;border:0;margin:0;padding:0}
.dl>summary{display:inline-flex;align-items:center;gap:8px;list-style:none;min-height:0;padding:6px 13px;border-radius:999px;background:var(--ink);color:var(--bg);font-weight:600}.dl>summary::-webkit-details-marker{display:none}.dl>summary::after{content:"";width:6px;height:6px;border:solid currentColor;border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}
.dl .menu{position:absolute;z-index:5;top:calc(100% + 6px);right:0;min-width:270px;padding:6px;border:1px solid var(--line);border-radius:10px;background:var(--bg);box-shadow:0 8px 24px rgba(0,0,0,.16);font:400 15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.dl .menu button{display:grid;grid-template-columns:3.4em minmax(0,1fr);gap:10px;align-items:baseline;width:100%;padding:10px 12px;border:0;border-radius:8px;background:none;color:var(--ink);font:inherit;text-align:left;cursor:pointer}.dl .menu button:hover{background:var(--soft)}.dl .menu b{font-weight:700}.dl .menu small{color:var(--mut);font-size:14px}
.langbar .toast:empty{display:none}.langbar .toast{font-weight:400}
.share{display:grid;grid-template-columns:minmax(0,7fr) minmax(0,4fr);gap:clamp(20px,3vw,36px);align-items:start}
canvas{width:100%;height:auto;border-radius:10px;box-shadow:0 0 0 1px var(--line);display:block}
fieldset{border:0;padding:0;margin:0 0 14px}legend{font-weight:600;margin-bottom:6px}
.opt{display:flex;gap:10px;align-items:center;min-height:40px;cursor:pointer}.opt input{width:20px;height:20px}
.acts{display:flex;flex-wrap:wrap;gap:10px;align-items:center}
.guide{margin-top:12px;padding:14px 16px;border:2px solid var(--ink);border-radius:10px}.guide .gt{margin:0 0 6px;font-weight:700}.guide ol{margin:0;padding-left:20px;line-height:1.6}.guide .btn{margin-top:10px}.guide kbd{font:inherit;font-weight:800;padding:1px 6px;border:1px solid currentColor;border-radius:5px}
.posts{margin-top:18px;gap:8px}.posts .btn{padding:0 14px}.postto{flex-basis:100%;font-size:15px;font-weight:600}
.note{font-size:14px;color:var(--mut)}
.tbl{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:15px}
th,td{text-align:left;vertical-align:top;padding:10px 12px 10px 0;border-top:1px solid var(--line)}
th{font-size:14px;color:var(--mut);font-weight:500}td:first-child{font-weight:600}
td small{color:var(--mut);font-size:13px}
.tag{font-size:13px;font-weight:600;white-space:nowrap}.tag.s{color:#c4321f}.tag.f{color:#9a6700}.tag.p{color:light-dark(#1a7f37,#5fd38a)}.tag.i{color:var(--mut)}
details{border-top:1px solid var(--line);margin-top:18px;padding-top:14px}summary{cursor:pointer;font-weight:600;min-height:32px}
details li{margin:6px 0;color:var(--mut);max-width:80ch}
footer{font-size:14px;color:var(--mut);padding-block:20px;border-top:1px solid var(--line)}
@media(max-width:860px){.top,.share{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){table{font-size:14px}}
.partial{margin:0 0 12px;padding:8px 12px;border-radius:8px;background:rgba(0,0,0,.12);max-width:44ch}
@media print{:root{color-scheme:light}.share-band,[id$=copyfix],[id$=print],details.dl,.langbar{display:none}.field,.chip,.fix h3 em{-webkit-print-color-adjust:exact;print-color-adjust:exact}.fix,.vid,.row,tr{break-inside:avoid}}
`;

/** Draws the 1200 x 630 share card on a canvas. Browser code, kept as text so the report and the agent view share it. */
export function cardJs(t: T = en()): string {
  return `const FIELD={pass:["#b8f5d0","#0a2a18"],review:["#ffd27a","#3a2600"],fail:["#ff9a8a","#3a0a04"],skipped:["#d9d9d9","#1a1a1a"]};
function wrap(ctx,text,x,y,w,lh,max){const words=text.split(" ");let line="",n=0;for(const word of words){const t=line?line+" "+word:word;if(ctx.measureText(t).width>w&&line){ctx.fillText(line,x,y+n*lh);n++;line=word;if(n===max-1){ctx.fillText(words.slice(words.indexOf(word)).join(" "),x,y+n*lh);return n+1}}else line=t}ctx.fillText(line,x,y+n*lh);return n+1}
function drawCard(c,D,opt){const ctx=c.getContext("2d"),f=FIELD[D.level]||FIELD.skipped,font="system-ui,-apple-system,'Segoe UI',Roboto,sans-serif";
ctx.fillStyle="#fff";ctx.fillRect(0,0,1200,630);ctx.fillStyle=f[0];ctx.fillRect(0,0,500,630);ctx.fillStyle=f[1];
ctx.font="600 30px "+font;wrap(ctx,opt("name")?D.name:${q(t("html.myChannel"))},48,72,410,36,2);
ctx.font="800 50px "+font;wrap(ctx,D.headline,48,190,410,56,4);
if(D.measured){ctx.font="800 150px "+font;ctx.fillText(String(D.flagged),44,540);ctx.font="500 22px "+font;ctx.fillText(${jsText(t, "html.card.ofRules", { n: "D.measured" })},48,580)}
ctx.fillStyle="#111";let y=80;
// The rows share what the lines under them and the footer leave free, so any number of rules fits above the footer at y=580.
const low=(opt("read")?34:0)+(opt("fix")&&D.fixing.length?68:0),n=Math.max(1,D.rules.length),pitch=Math.min(50,Math.floor((540-low-y)/n)),fs=Math.min(24,pitch-10);
if(opt("rules")){for(const r of D.rules){ctx.font="500 "+fs+"px "+font;ctx.fillStyle="#111";ctx.fillText(r[0],548,y);ctx.fillStyle=r[2]==="pass"?"#1a7f37":r[2]==="review"?"#9a6700":"#c4321f";ctx.font="700 "+fs+"px "+font;ctx.textAlign="right";ctx.fillText(r[1],1152,y);ctx.textAlign="left";ctx.fillStyle="#e6e6e6";ctx.fillRect(548,y+Math.round(pitch*.28),604,2);y+=pitch}}
ctx.fillStyle="#111";ctx.font="500 22px "+font;let by=Math.min(Math.max(y+10,470),550-low);
if(opt("read")){ctx.fillText(${jsText(t, "html.card.checked", { n: "D.read.videos" })}+(D.read.scripts?${jsText(t, "html.card.scripts", { n: "D.read.scripts" })}:"")+(D.read.comments?${jsText(t, "html.card.comments", { n: "D.read.comments" })}:""),548,by);by+=34}
if(opt("fix")&&D.fixing.length){ctx.font="600 22px "+font;by+=34*(wrap(ctx,(D.improving?${jsText(t, "html.card.improving", { list: 'D.fixing.join(", ")' })}:${jsText(t, "html.card.fixing", { list: 'D.fixing.join(", ")' })}),548,by,604,30,2)-1)+34}
ctx.fillStyle="#666";ctx.font="400 18px "+font;ctx.fillText(${jsText(t, "html.card.footer", { date: "D.date", version: "D.version" })},548,580);ctx.fillText(${q(t("html.card.notYouTube"))},548,606)}
`;
}
/** The share card script in English. */
export const CARD_JS = cardJs();

/** What the page script needs: the share card, the checklist, the storage key. */
export function reportData(r: ChannelReport, date: string, t: T = en()) {
  const s = r.summary;
  return {
    name: r.channel.title,
    verdict: verdictLine(r, t),
    headline: headline(r, t),
    level: r.overall.level,
    flagged: s.rulesFlagged,
    measured: s.rulesMeasured,
    // The card lists the rules it counts: a rule still being calibrated is outside every result, even when it says No flags.
    rules: r.signals.filter((x) => isMeasured(x.level) && x.calibration !== "being-calibrated").map((x) => [x.title, result(x.level, t)[0], x.level]),
    fixing: r.topFixes.map((f) => f.title.toLowerCase()),
    improving: onlySuggestions(r),
    fixes: r.topFixes.map((f) => `- [ ] ${f.rank}. ${f.title}: ${f.fix}\n${f.evidence.map((e) => `    - ${e.label}${videoUrl(e.ref) ? ` (${videoUrl(e.ref)})` : ""}`).join("\n")}`),
    read: { videos: s.read.videosChecked, scripts: s.read.transcripts, comments: s.read.comments },
    date,
    version: r.version,
    key: `unslop:${r.channel.id}:${date}`,
  };
}

/** The file name after "unslop-": the channel's handle or id, as the extension names its downloads. */
function fileStem(r: ChannelReport): string {
  const handle = r.channel.url?.match(/\/@([^/?#]+)/)?.[1];
  return (handle ? `@${decodeURIComponent(handle)}` : r.channel.id).replace(/[^A-Za-z0-9@._-]+/g, "").replace(/^_+|_+$/g, "") || "channel";
}

/**
 * The Download menu, at the top right beside EN | VI: .md, .json, .pdf (the print window, where "Save as PDF" is a
 * printer) and .html, the same four files as the extension panel. A details element, so it opens without the script.
 */
function downloadMenu(t: T): string {
  const item = (f: string, label: string) => `<button type="button" role="menuitem" data-dl="${f}"><b>.${f}</b><small>${esc(label)}</small></button>`;
  return `<details class="dl" id="dl"><summary>${t("html.download")}</summary><div class="menu" role="menu">${item("md", t("html.dl.md"))}${item("json", t("html.dl.json"))}${item("pdf", t("html.print"))}${item("html", t("html.dl.html"))}</div></details><span class="toast" id="dltoast" role="status"></span>`;
}

/** The full channel report, in every language with a switch; options.lang (default: the report's) is shown first. */
export function renderChannelHtml(r: ChannelReport, options: HtmlOptions = {}): string {
  // The Download menu sits in the top bar, beside EN | VI, so it is the first thing at the top right.
  return bilingualPage((lang) => channelPage(inLang(r, lang), { ...options, lang }), options.lang ?? reportLang(r), (lang) => downloadMenu(translator(lang).t));
}

function channelPage(r: ChannelReport, options: HtmlOptions = {}): string {
  const thumbs = options.thumbnails ?? {};
  const date = options.date ?? today();
  const lang = options.lang ?? reportLang(r);
  const { t } = translator(lang);
  const s = r.summary;
  const level = r.overall.level;
  const read = [
    [String(s.read.videosListed), t("html.read.listed")],
    [String(s.read.videosChecked), t("html.read.checked")],
    [String(s.read.transcripts), t("html.read.scripts")],
    ...(s.read.comments ? [[String(s.read.comments), t("html.read.comments")]] : []),
  ];
  const rows = creatorOrder(r.signals)
    .map((x) => `<div class="row"><div class="lab">${esc(x.title)}<small>${esc(whatWeSaw(x, t))}</small></div><span class="chip ${result(x.level, t)[1]}">${esc(chipText(x.level, t))}</span></div>`)
    .join("");
  const signal = (id: string) => r.signals.find((x) => x.id === id);
  const fixNote = (id: string) => {
    const x = signal(id);
    const note = x ? trustNote(x, t) : "";
    return note ? `<p class="trust">${esc(note)}</p>` : "";
  };
  const suggest = onlySuggestions(r);
  const fixes = r.topFixes.length
    ? `<h2>${suggest ? t("report.worthDoing") : r.topFixes.length === 1 ? t("html.fixOne") : t("html.fixN", { n: r.topFixes.length })}</h2><p class="lead">${suggest ? t("html.worthLead") : t("html.fixLead")}</p><div class="fixes">${r.topFixes
        .map(
          (f, i) =>
            `<div class="fix"><input type="checkbox" id="fix${i}" data-fix="${i}"><label for="fix${i}"><h3>${f.rank}. ${esc(f.title)} <em>${esc(chipText(f.level, t))}</em></h3></label><p>${esc(f.fix)}</p>${signal(f.signalId) ? `<p class="area">${esc(t("report.policyArea", { area: signal(f.signalId)!.policyArea }))}</p>` : ""}${fixNote(f.signalId)}<div class="vids">${f.evidence.map((e) => evidenceHtml(e, thumbs)).join("")}</div></div>`,
        )
        .join("")}</div><p class="acts"><button class="btn ghost" id="copyfix" type="button">${t("html.copyChecklist")}</button> <span class="toast" id="fixtoast" role="status"></span></p>`
    : `<h2>${t("html.nothingFirst")}</h2><div class="calm"><b>${level === "skipped" ? t("html.tooLittle") : t("report.nothingToFix")}</b><span>${level === "skipped" ? esc(r.overall.summary) : t("html.runAgain")}</span></div>`;
  const table = creatorOrder(r.signals)
    .map((x) => `<tr><td>${esc(x.title)}</td><td><span class="tag ${result(x.level, t)[1]}">${esc(chipText(x.level, t))}</span></td><td>${esc(whatWeSaw(x, t))}</td></tr>`)
    .join("");
  const data = reportData(r, date, t);
  // Inside a <script> block only "<" can end it early, so it is escaped as <.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  // What .md and .json save: the same files as `--format md` and `--format json`, in this copy's language.
  const files = JSON.stringify({ name: fileStem(r), md: channelReportMarkdown(r, lang), json: r }).replace(/</g, "\\u003c");
  return `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(t("html.pageTitle", { title: r.channel.title }))}</title>
<style>
${REPORT_CSS}</style></head>
<body data-v="${level}">
<header class="top">
<div class="field"><div class="ch">${esc(r.channel.title)}<small>${esc(t("html.checkedOn", { date, version: r.version }))}</small></div>
<h1>${headlineHtml(r, t)}</h1>${fixFirstHtml(r, t)}${partialHtml(r, t, level === "pass" || level === "skipped" ? r.overall.summary : "")}${level === "pass" || level === "skipped" ? `<p style="margin:0;max-width:36ch">${esc(r.overall.summary)}</p>` : ""}
${s.rulesMeasured ? `<div class="count"><b>${s.rulesFlagged}</b><span>${t("html.card.ofRules", { n: s.rulesMeasured })}.${s.rulesFlagged ? " " + t("html.namesVideos") : ""}</span></div>` : ""}<p class="checked"><a href="#every">${esc(checkedLine(r, t))}</a></p></div>
<div class="rules"><h3>${t("html.rulesHeading")}</h3>${rows}</div>
</header>
<section class="read" aria-label="${t("html.whatRead")}">${read.map(([a, b]) => `<div><b>${esc(a!)}</b><span>${esc(b!)}</span></div>`).join("")}</section>
<p class="source">${s.read.apiKey ? esc(t("html.read.sourceApi", { listed: s.read.videosListed, checked: s.read.videosChecked })) : `${esc(t("html.read.sourcePublic", { listed: s.read.videosListed, checked: s.read.videosChecked }))} <a href="${API_KEY_HOW_URL}" target="_blank" rel="noopener">${esc(t("html.read.keyHow"))}</a>`}</p>
<main>
<section class="band"><div class="wrap">${fixes}${lookFirstHtml(r, t, thumbs)}${level === "review" || level === "fail" ? `<details class="after"><summary>${t("report.ifDemonetized")}</summary><ul>${AFTER_DEMONETIZATION_KEYS.map((k) => `<li>${esc(t(k))}</li>`).join("")}</ul></details>` : ""}</div></section>
<section class="band" id="every"><div class="wrap"><h2>${t("report.everyRule")}</h2><p class="lead">${t("html.everyLead")}</p>
<div class="tbl"><table><thead><tr><th>${t("report.col.check")}</th><th>${t("report.col.status")}</th><th>${t("report.col.saw")}</th></tr></thead><tbody>${table}</tbody></table></div>
<p class="note">${t("report.calibrationNote")}</p>
<details><summary>${t("html.limitsSummary")}</summary><ul>${r.limits.map((l) => `<li>${esc(l)}</li>`).join("")}</ul></details></div></section>
<section class="band share-band"><div class="wrap"><h2>${t("html.share.heading")}</h2><p class="lead">${t("html.share.lead")}</p>
<div class="share"><canvas id="card" width="1200" height="630" aria-label="${t("html.share.preview")}"></canvas>
<div><fieldset><legend>${t("html.share.legend")}</legend>
<label class="opt"><input type="checkbox" id="o-name" checked> ${t("html.share.name")}</label>
<label class="opt"><input type="checkbox" id="o-read" checked> ${t("html.share.read")}</label>
<label class="opt"><input type="checkbox" id="o-rules" checked> ${t("html.share.rules")}</label>
<label class="opt"><input type="checkbox" id="o-fix" checked> ${onlySuggestions(r) ? t("html.share.improve") : t("html.share.fix")}</label></fieldset>
<div class="acts posts" role="group" aria-label="${t("html.share.postTo")}"><span class="postto">${t("html.share.postTo")}</span>${NETWORKS.map((n) => `<button class="btn ghost" id="post-${n}" data-net="${n}" type="button">${NETWORK_NAME[n]}</button>`).join("")}</div>
<p class="note">${t("html.share.postHint")}</p>
<p class="toast" id="sharetoast" role="status"></p>
<div class="guide" id="pasteguide" hidden><p class="gt" id="guidetitle"></p><ol><li id="guidestep"></li><li id="guidepaste"></li></ol><button class="btn" id="guideopen" type="button" hidden></button></div>
<p class="note">${t("html.share.note")}</p></div></div></div></section>
</main>
<footer><div class="wrap">${esc(t("html.footer", { version: r.version }))} · <a href="${HOW_WE_CHECK_URL}" target="_blank" rel="noopener">${esc(t("html.howWeCheck"))}</a></div></footer>
<script type="application/json" id="data">${json}</script>
<script type="application/json" id="files">${files}</script>
<script>
{
const D=JSON.parse(document.getElementById("data").textContent);
const $=id=>document.getElementById(id);
const store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v?localStorage.setItem(k,v):localStorage.removeItem(k)}catch(e){}}};
// In the extension the report runs in a sandboxed frame, where downloads and the clipboard are blocked without an error.
// The extension page answers "pending" at once and then does the work; with no answer, this page tries on its own.
const viaParent=msg=>new Promise(res=>{if(window.parent===window)return res(null);const id=String(Math.random()).slice(2);let took=false;const on=e=>{if(e.source!==window.parent||!e.data||e.data.unslopReply!==id)return;if(e.data.result==="pending"){took=true;return}removeEventListener("message",on);res(e.data.result)};addEventListener("message",on);window.parent.postMessage(Object.assign({unslopAsk:id},msg),"*");setTimeout(()=>{if(!took){removeEventListener("message",on);res(null)}},800)});
const copyLocal=t=>navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t).then(()=>true,()=>false):Promise.resolve(false);
const copy=(t,el)=>viaParent({copy:t}).then(r=>r===null?copyLocal(t):r==="copied").then(ok=>{el.textContent=ok?${q(t("html.js.copied"))}:${q(t("html.js.copyBlocked"))}});
// "Post to": copy the card as one image (a paste then adds one picture), then open that network's new post.
const COMPOSE=${JSON.stringify(COMPOSE)},NETNAME=${JSON.stringify(NETWORK_NAME)};
const PAUSE=${OPEN_PAUSE_MS};
const composeUrl=(n,t)=>COMPOSE[n].endsWith("=")?COMPOSE[n]+encodeURIComponent(t):COMPOSE[n];
const postLocal=async(n,b,txt,name)=>{let copied=false;try{await navigator.clipboard.write([new ClipboardItem({"image/png":b})]);copied=true}catch(e){}let saved=false;if(!copied){try{const u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);saved=true}catch(e){}}await new Promise(r=>setTimeout(r,PAUSE));const w=window.open(composeUrl(n,txt),"_blank");if(!w)return"blocked";w.opener=null;return copied?"posted":saved?"saved-opened":"opened"};
const POSTED=(r,n)=>{const net=NETNAME[n];return r==="posted"?${jsText(t, "html.js.posted", { net: "net" })}:r==="saved-opened"?${jsText(t, "html.js.savedOpened", { net: "net" })}:r==="opened"?${jsText(t, "html.js.openedOnly", { net: "net" })}:r==="blocked"?${jsText(t, "html.js.popupBlocked", { net: "net" })}:""};
document.querySelectorAll("[data-fix]").forEach(b=>{const k=D.key+":fix"+b.dataset.fix;b.checked=store.get(k)==="1";b.closest(".fix").classList.toggle("done",b.checked);b.addEventListener("change",()=>{store.set(k,b.checked?"1":"");b.closest(".fix").classList.toggle("done",b.checked)})});
if($("copyfix"))$("copyfix").addEventListener("click",()=>copy(D.fixes.join("\\n"),$("fixtoast")));
// Download: .md and .json are the CLI's files, .html is this page, .pdf is the print window.
// In the extension's sandboxed frame the page asks the extension to save the file; opened as a file, it saves it itself.
const MIME={md:"text/markdown",json:"application/json",html:"text/html"};
const fileBody=f=>{const F=JSON.parse($("files").textContent);return f==="md"?F.md:f==="json"?JSON.stringify(F.json,null,2)+"\\n":"<!DOCTYPE html>\\n"+document.documentElement.outerHTML};
const saveLocal=(f,body)=>{try{const F=JSON.parse($("files").textContent),u=URL.createObjectURL(new Blob([body],{type:MIME[f]+";charset=utf-8"})),a=document.createElement("a");a.href=u;a.download="unslop-"+F.name+"."+f;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);return"saved"}catch(e){return"failed"}};
if($("dl")){const dl=$("dl");dl.querySelectorAll("[data-dl]").forEach(b=>b.addEventListener("click",()=>{const f=b.dataset.dl;dl.open=false;$("dltoast").textContent="";if(f==="pdf"){window.print();return}const body=f==="html"?null:fileBody(f);viaParent({save:{format:f,body}}).then(r=>r===null?saveLocal(f,body===null?fileBody(f):body):r).then(r=>{if(r==="failed")$("dltoast").textContent=${q(t("html.dl.failed"))}})}));
document.addEventListener("click",e=>{if(dl.open&&!dl.contains(e.target))dl.open=false});dl.addEventListener("keydown",e=>{if(e.key==="Escape"&&dl.open){dl.open=false;dl.querySelector("summary").focus()}})}
// On paper the folded sections are open, so the PDF holds everything; they fold again after.
addEventListener("beforeprint",()=>document.querySelectorAll("details:not([open])").forEach(d=>{d.open=true;d.dataset.printOpened="1"}));
addEventListener("afterprint",()=>document.querySelectorAll("details[data-print-opened]").forEach(d=>{d.open=false;delete d.dataset.printOpened}));
${cardJs(t)}
const opt=k=>$("o-"+k).checked;
const draw=()=>drawCard($("card"),D,opt);
["name","read","rules","fix"].forEach(k=>$("o-"+k).addEventListener("change",draw));
const postText=()=>{const l=[(opt("name")?D.name:${q(t("html.myChannel"))})+": "+D.verdict+"."];if(opt("read"))l.push(${jsText(t, "html.card.checked", { n: "D.read.videos" })}+(D.read.scripts?${jsText(t, "html.card.scripts", { n: "D.read.scripts" })}:"")+(D.read.comments?${jsText(t, "html.post.comments", { n: "D.read.comments" })}:"")+".");if(opt("fix")&&D.fixing.length)l.push((D.improving?${jsText(t, "html.card.improving", { list: 'D.fixing.join(", ")' })}:${jsText(t, "html.card.fixing", { list: 'D.fixing.join(", ")' })})+".");l.push(${q(t("html.post.footer"))});return l.join("\\n")};
const KEY=/Mac|iPhone|iPad/.test(navigator.platform||navigator.userAgent)?"⌘V":"Ctrl+V";
const guide=n=>{const net=NETNAME[n];$("guidetitle").textContent=${jsText(t, "html.guide.title", { net: "net" })};$("guidestep").textContent=n==="facebook"?${q(t("html.guide.fb"))}:${q(t("html.guide.box"))};const parts=(${jsText(t, "html.guide.paste", { key: '"%KEY%"' })}).split("%KEY%");const li=$("guidepaste");li.textContent=parts[0];const k=document.createElement("kbd");k.textContent=KEY;li.append(k,parts[1]||"");$("pasteguide").hidden=false};
// When the browser did not let the tab open on its own (the pause outlasted the click), a fresh press opens it.
let openNet=null;
const showOpen=n=>{openNet=n;const net=NETNAME[n],b=$("guideopen");b.textContent=${jsText(t, "html.guide.open", { net: "net" })};b.hidden=false};
const openLocal=(n,txt)=>{const w=window.open(composeUrl(n,txt),"_blank");if(!w)return"blocked";w.opener=null;return"opened"};
$("guideopen").addEventListener("click",()=>{const n=openNet;if(!n)return;const txt=postText(),el=$("sharetoast");viaParent({open:{net:n,text:txt}}).then(r=>r===null?openLocal(n,txt):r).then(r=>{const net=NETNAME[n];if(r==="opened"){$("guideopen").hidden=true;el.textContent=""}else el.textContent=${jsText(t, "html.js.popupStillBlocked", { net: "net" })}})});
for(const n of Object.keys(COMPOSE)){const btn=$("post-"+n);if(btn)btn.addEventListener("click",()=>{const el=$("sharetoast");el.textContent="";$("pasteguide").hidden=true;$("guideopen").hidden=true;$("card").toBlob(b=>{if(!b){el.textContent=${q(t("html.js.saveBlocked"))};return}const txt=postText(),name="unslop-"+D.date+".png";guide(n);el.textContent=POSTED("posted",n);viaParent({post:{net:n,png:b,text:txt,filename:name}}).then(r=>r===null?postLocal(n,b,txt,name):r).then(r=>{if(r==="posted")return;if(r==="blocked"){showOpen(n);el.textContent=POSTED(r,n);return}$("pasteguide").hidden=true;el.textContent=POSTED(r,n)})},"image/png")})}
draw();
}
</script>
</body></html>
`;
}

/**
 * The compact report shown inline in an agent (MCP Apps): the verdict field, one row per rule,
 * the fixes with their videos, and the actions. Same wording and data as the full report.
 */
/** The inline channel view, in every language with a switch. */
export function renderChannelFragment(r: ChannelReport, options: HtmlOptions = {}): string {
  return bilingualFragment((lang) => channelFragment(inLang(r, lang), { ...options, lang }), options.lang ?? reportLang(r));
}

function channelFragment(r: ChannelReport, options: HtmlOptions = {}): string {
  const thumbs = options.thumbnails ?? {};
  const s = r.summary;
  const { t } = translator(options.lang ?? reportLang(r));
  const rows = creatorOrder(r.signals)
    .map((x) => `<div class="row"><div class="lab">${esc(x.title)}</div><span class="chip ${result(x.level, t)[1]}">${esc(chipText(x.level, t))}</span></div>`)
    .join("");
  const fixes = r.topFixes.length
    ? `<ol class="mfix">${r.topFixes.map((f) => `<li><b>${esc(f.title)}</b> <em class="chip ${result(f.level, t)[1]}">${esc(chipText(f.level, t))}</em><p>${esc(f.fix)}</p><div class="vids">${f.evidence.slice(0, 2).map((e) => evidenceHtml(e, thumbs)).join("")}</div></li>`).join("")}</ol>`
    : `<p class="mcalm">${t("report.nothingToFix")} ${t("html.notGuarantee")}</p>`;
  return `<div class="mtop"><div class="field"><div class="ch">${esc(r.channel.title)}</div><h1>${headlineHtml(r, t)}</h1>${fixFirstHtml(r, t)}${partialHtml(r, t)}${s.rulesMeasured ? `<div class="count"><b>${s.rulesFlagged}</b><span>${t("html.card.ofRules", { n: s.rulesMeasured })}</span></div>` : ""}</div><div class="rules">${rows}</div></div>
<div class="mbody">${fixes}<div class="acts"><button class="btn" id="open" type="button">${t("html.openFull")}</button><button class="btn ghost" id="save" type="button">${t("html.saveCard")}</button>${r.topFixes.length ? `<button class="btn ghost" id="copyfix" type="button">${t("html.copyChecklist")}</button>` : ""}<span class="toast" id="toast" role="status"></span></div>
<p class="note">${t("html.fragmentNote")}</p></div>`;
}

/** Extra rules for the compact inline view. */
export const FRAGMENT_CSS = `.mtop{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr)}
.partial{margin:0 0 12px;padding:8px 12px;border-radius:8px;background:rgba(0,0,0,.12)}
.mtop .field{padding:20px}.mtop .rules{padding-right:20px}.mtop h1{font-size:26px}.mtop .count b{font-size:56px}.mtop .rules{padding:10px 18px}.mtop .row{padding:5px 0}
.mbody{padding:16px 20px}.mfix{margin:0 0 14px;padding-left:20px}.mfix li{margin:0 0 12px}.mfix p{margin:4px 0 6px}.mfix em{font-style:normal}
.mcalm{margin:0 0 14px;font-weight:600}
@media(max-width:600px){.mtop{grid-template-columns:minmax(0,1fr)}}`;
