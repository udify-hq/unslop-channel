# Title templates: what changes from one title to the next

Issue: #170.

Status: approved by the maintainer on 2026-12-16 in the project chat (wording only, no new flags). Amended the same day after the re-measure gate, on the maintainer's choice: the series sentence is neutral and the fix line stays (see "Re-measure gate").

PRD: the "Title templating" row (Generic or Repetitive Content; measured; a note by itself, Low risk at most; basis Weak). Goal G3 (no false alarms on allowed content).

## Why

YouTube's policy allows a recurring format: "series with the same characters, as long as each episode has its own storyline". Its replies to creators describe the opposite as content that "looks like it's made with a template" and whose substance is not "materially varied". Public reports from November and December 2026 say:

- 10 of 11 reinstated channels keep one title pattern, but every video is about a different subject (a different legend, Bible story, designer).
- Creators describe demonetized channels that repeat a title and change only a number ("Survived 100 days", then "200 days").

`checkTitles` (`src/checks/titles.ts`) finds the largest template (`titleClusters`, `repeatedPhrase`) but does not look at what changes inside it.

## What the calibration shows

Calibration on channels demonetized with a stated reason, 2026-12-16: 80 channels with a TeamYouTube reason, 9 reinstated, 240 monetized controls. Results are kept outside the repository.

| Measure, on the 20 newest + 10 most viewed titles | Demonetized (80) | Reinstated (9) | Monetized (240) |
|---|---|---|---|
| Largest template is 40% or more of titles | 10 (12%) | 1 | 44 (18%) |
| Channels with a template of 20% or more | 14 | 0 | 61 |
| Template pairs that differ only by a number | 0 pairs | 0 | 50 pairs (in 9 channels) |
| Channels with title-templating at Low risk (current code) | 1 | 0 | 0 |

Three conclusions:

1. Title templates are as common on monetized faceless channels as on demonetized ones.
2. The "only a number changes" pattern did not appear among the demonetized channels. It appeared only on a few monetized ones. A rule that raises the level for it would flag the wrong group.
3. A trial label for a "named subject" slot used capital letters. It does not work, because most English titles are in Title Case, so nearly every slot looked like a name. The definition below does not use letter case.

## What changes

Only the wording of the title-templating finding changes. The level, the strength and the evidence count stay as they are.

1. **Distinct-subject series.** Inside the largest template, take each title's slot: the words it does not share with the template (LCS against the other titles in the group, numbers masked).
   - If at least 80% of the titles in the group have a slot that has a content word found in no other title of the group, the finding adds one neutral sentence: the titles share a format and each names a different subject. It does not say the format is allowed, because YouTube judges what the videos say, not the titles.
   - The `fix` line stays.
   - `metrics.distinctSlotShare` is added.
2. **Number-only slots.** If the slot is only numbers in at least half the titles, the finding adds one sentence naming the pattern ("the titles differ only by a number").
   - The level does not change.
   - `metrics.numberOnlySlotShare` is added.
3. No threshold, no level cap and no calibration label change. `src/explain.ts` and the `explain.title-templating.how` messages (en, vi) gain one sentence each on the two notes.

The highest severity stays Low risk, and only as today (when titles and scripts repeat together).

## Effect (calibration gate)

Flag counts do not change: demonetized 1, reinstated 0, monetized 0.

## Re-measure gate (2026-12-16)

The slot is the title's words outside the group's frame, which is the words found in at least half of the group's titles. A number always counts as slot. Numbers are masked and letter case is ignored. These results come from the implemented `templateSlots` on the same sample, for channels whose reported template has 3 or more titles:

| | Demonetized | Reinstated | Monetized |
|---|---|---|---|
| Channels with a template of 3+ titles | 44 | 3 | 156 |
| Get the distinct-subject sentence | 32 (73%) | 2 | 93 (60%) |
| Get the number sentence | 3 (7%) | 0 | 10 (6%) |

The distinct-subject sentence does not tell the groups apart. Saying the format is allowed would reassure 32 channels YouTube had just demonetized for repetitive content. So the maintainer chose the neutral sentence and kept the fix line. The number sentence is about as rare on both sides. It is kept because it names the pattern creators report, and it never changes the level.

## False positives it must not produce

- A history channel whose titles are "The Fall of X", each naming a different empire: the neutral series sentence, and the level is unchanged. Unit test.
- A multi-part video ("Part 1", "Part 2"): still not a template. This is a regression test of `smallTemplates`.
- A countdown or list format with changing numbers and changing subjects ("Top 10 Castles in Spain", "Top 7 Castles in Japan"): the slot holds a new subject, so no number-only sentence. Unit test.

## Not in this spec

Any rule that raises the level from what is inside a template. The calibration gives no basis for it.
