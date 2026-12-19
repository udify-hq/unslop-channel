# Videos to look at first

Issue: #203.

Status: approved by the maintainer on 2026-12-19 (project chat, decision card).

PRD: new requirement R9 "Videos to look at first" (to be added to docs/PRD.md and the Notion PRD on approval). It serves the PRD's problem 2, "The decision comes with no evidence: a channel that loses monetization is not told which videos caused it", and stays inside G2 (deterministic, no model call) and G3 (no false alarms on allowed content). It does not change R7 (findings first, no score).

## Why

Demonetized creators say the same thing on X every week: YouTube names no video, so they delete videos at random or appeal without knowing what to change. Unslop already names videos inside each finding, but:

- each rule shows only a sample of 3 to 5 videos, so a video that several rules point at is easy to miss;
- the creator has to read every finding and add it up themselves.

## What it shows

A new section in the channel report, right after "Fix these first", only when the result is **Needs fixing**:

> **Videos to look at first**
> These are the videos the findings above point at most often. YouTube does not say which videos it looked at; this list is only where Unslop's measured signals point.
>
> 1. *Video title* (link)
>    - Mass-produced uploads: published 0 minutes after "Previous video title".
>    - Look-alike thumbnails: same layout as 4 other recent videos.
>    - What to do: the fix line of each finding, once.
> 2. ...

- At most 5 videos.
- Order: videos cited by a High risk finding first, then by the number of Low risk findings that cite them, then newest first.
- A video is listed only when one High risk finding cites it, or at least **two different rules** that fired cite it and at least one of them is not a weak signal. Weak signals are the ones that are only a note when they stand alone (PRD principle 3), taken from the existing `WEAK_BASIS` set in `src/channel.ts` so the two never drift: `title-templating`, `thumbnail-similarity`, `visual-reuse`, `still-frames`, `viewer-complaints`, so two weak signals never list a video by themselves. One rule counts once per video, even when it cites the video twice (both videos of a script-repetition pair, or a video in two bursts). One Low risk finding alone does not list a video (it is already in that finding). If no video qualifies, the section is left out.
- Counted: only findings that fired (High risk or Low risk). Notes, Info and "Signs of real human work" are never counted (its evidence is good evidence, such as "cites sources").
- Each video says what was found **in that video**, one line per finding: the finding's name and what it saw there (the same per-video detail the finding already has, such as "published 0 minutes after …" or "shares 62% of its script with …"), then one "What to do" line that gives the fix of each finding named (a finding with no fix text is left out of that line; if none has one, the line is left out). The maintainer asked for this on 2026-12-19: "chỉ rõ lỗi gì" (say exactly what the problem is). For this, `videos` carries a short detail per video, not only the id (see How).
- Never a score or a count of points, in the report's language.
- JSON: `videosToLookAt: [{ ref, title, url, high: boolean, findings: [{ rule, detail, fix }] }]`. HTML: the same list under "Fix these first". The JSON field is additive: existing fields keep their names and shape. Draft checks: not shown (a draft is one video).

## How

1. Each check that fires already knows every video it matched, but keeps only a sample as evidence. Add an optional `videos?: Evidence[]` to `SignalResult` (`src/types.ts`): every video the rule matched, each with the same short detail the sample evidence uses. Checks fill it where they have a per-video match: titles (template members), thumbnails (look-alike group), production (bursts, same-day batches, boilerplate descriptions), visual reuse, still frames, script repetition (both videos of a pair), sensitive persona, viewer complaints. A check without a per-video match leaves it empty and is not counted.
2. `src/channel.ts` builds the list from `videos` after the result is computed. It reads results only; it never changes a level, a severity or the verdict.
3. `src/report.ts`, `src/report-html.ts`, the JSON output and the messages in `src/messages/en.ts` and `vi.ts` show it. `src/explain.ts` gets one paragraph on how the list is built.

No network or model call. `src/config.ts` does not change.

## False alarms it must not create

- It must never present a video as "the one YouTube flagged". The sentence above says so in both languages, and the section is not shown for **No flags** or **Not enough data**.
- It must not make a weak rule look stronger: a video named by one Low risk finding only is not listed.
- Tests (fictional fixtures, test first):
  - a channel where one video is cited by two Low risk findings, one of them not in `WEAK_BASIS` (for example `mass-production` and `title-templating`), lists it; a video cited by one Low risk finding does not appear;
  - a video cited only by two weak signals (look-alike thumbnails and title templating) does not appear;
  - one rule that cites a video twice counts once;
  - a video a rule matched but left out of its 3 to 5 sample evidence is still listed (this is why `videos` exists);
  - a High risk finding lists its videos first;
  - "Signs of real human work" evidence never lists a video;
  - a No flags and a Not enough data channel have no section;
  - the golden set: every verdict and flag count is unchanged (the change is output only).

## Calibration gate

Output only, so flag counts must not change: the implementation PR states the calibration and canary flag counts before and after from a real run (today: calibration N 46/240, M 39/240; canary N 2/10, M 0/9). It also reports, on the calibration sample, how many Needs fixing channels get a list and the median list length, so the maintainer can see how often the section shows.

## Approval level

Level 2 (a new report section, and checks gain an output field). The maintainer approves this spec in the project chat; the PR follows.
