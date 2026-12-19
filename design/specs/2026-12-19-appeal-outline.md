# Appeal outline

Issue: #30 (evidence pack for appeals), narrowed to the appeal video.

Status: proposed, waiting for the maintainer's approval.

PRD: new requirement R10 "Appeal outline" (to be added to docs/PRD.md and the Notion PRD on approval). It serves the PRD's problem 2 ("the decision comes with no evidence") and builds on R9 (videos to look at first). It stays inside G2 (deterministic, no model call) and G3 (no false alarms on allowed content), and changes no result. It adds this narrower item to Now in ROADMAP.md; the broader "Evidence pack export" item stays in Later (a roadmap order change, so level 2).

## Why

Creators who lose monetization for "generic or repetitive content" or "reused content" post the same story on X every day this month: the appeal was rejected within hours, the appeal video was never watched, and they did not know what to show. Several hand-made channels (history animation, still-image podcasts) were flagged. Common advice on X is wrong in ways that cost them the one appeal: "delete the videos you think caused it" (YouTube says the channel is assessed in its current state and asks creators not to delete videos before appealing) and "send a written appeal".

YouTube's own page ([Appeal a YouTube Partner Program suspension](https://support.google.com/youtube/answer/9564590)) says what an appeal video must do: under 5 minutes, unlisted, a new upload on the channel being appealed, the channel URL in the first 30 seconds, refer to specific parts of the monetization policies with examples, focus on the channel as a whole, and show how the content was filmed and edited. Vietnamese is a supported language. One appeal per decision, within 21 days of suspension (7 days when a suspension is only scheduled).

Unslop already knows which policy areas its findings point at and which videos to look at first. It can turn that into an outline for the appeal video, so the creator spends their one appeal on what the measured signals point at.

## What it shows

A new section in the channel report, after "If this channel has already lost monetization", only when the result is **Needs fixing**:

> **If you appeal: an outline for your appeal video**
> YouTube asks for a video under 5 minutes that shows how you make your videos. This outline follows what the findings above point at. It does not tell you whether an appeal will succeed.
>
> 1. **First 30 seconds:** say your channel URL.
> 2. **For each policy area the findings point at** (at most 3, in the order of "Fix these first"): name the policy, then show your process for the videos listed under "Videos to look at first". What to show depends on the finding:
>    - Same script, new topic: your research notes and the drafts of two of those scripts, and how each video's argument differs.
>    - Same title pattern / look-alike thumbnails: how you choose each video's subject, and the design files of two thumbnails.
>    - Mass-produced uploads: your production schedule, and how long one video takes from research to upload.
>    - Reused footage / still frames: where the footage or images come from (licences, your own shots), and the editing timeline of one video.
>    - Expert persona on a sensitive topic: who you are, your credentials or sources, and how the video says so.
>    - Viewer complaints: if you changed something after them, what you changed (the line never assumes a change was made).
> 3. **The channel as a whole:** two or three recent videos that show the same process.
> 4. **Before you submit:** unlisted, new upload, under 5 minutes, no appeal text in the description, narration in a supported language (Vietnamese and English included) or English subtitles that are not auto-generated. Do not delete videos before appealing: YouTube reviews the channel as it is.

- Each line comes from a fixed message per rule (EN and VI), filled with the report's own titles and video names. No model writes anything.
- Only rules that fired appear in step 2. Every measured rule that can fire has a message (the six above, which cover title templating, thumbnail similarity, mass production, visual reuse, still frames, script repetition, sensitive persona and viewer complaints). "Signs of real human work" is a note and never fires, so it never appears. A test checks that every rule id that can fire has a message in both languages.
- Wording never promises an outcome (PROMISE_WORDS test) and never suggests hiding, deleting or changing videos to pass a review. Fixing the channel stays in "Fix these first".
- Markdown and HTML (a collapsed `<details>` like the after-demonetization block). JSON: `appealOutline: { policyAreas: [{ area, rules: [id], videos: [ref] }] }`, additive. Not in draft checks.
- The deadlines and format come from YouTube's page above (read on 2026-12-19; its wording: "Video only (you should not put any appeal info in the description)", "feature English subtitles that aren't auto-generated", "you shouldn't delete videos before submitting your appeal"); the implementation PR checks each line against the page again; the section links to it, and the facts live in one message per language so a change is one edit.

## How

1. `src/appeal.ts` (new): builds the outline from `topFixes`, `signals` (policy areas) and `videosToLookAt`. Pure function, no network.
2. `src/report.ts`, `src/report-html.ts`: render it; messages in `src/messages/en.ts` and `vi.ts`; `src/explain.ts` gets one entry.
3. `src/checks/`, `src/gate/` and `src/config.ts` do not change.

## False alarms it must not create

- No section for **No flags** or **Not enough data**: a creator with no findings is not told to appeal.
- It must not read as "YouTube flagged these videos": the lead sentence says it follows Unslop's findings.
- Tests (fictional fixtures, test first): a Needs fixing channel gets the outline with only its fired rules in step 2; a No flags and a Not enough data channel get none; every rule message exists in EN and VI; no promise words in either language; the golden allowed cases get no outline; JSON is additive.

## Calibration gate

Output only: flag counts must not change on the calibration sample (offline snapshots, as for #209). The PR also states how many Needs fixing channels get the outline (all of them, by design).

## Approval level

Level 2 (new report section and a roadmap order change). The maintainer approves this spec in the project chat; the implementation PR follows.
