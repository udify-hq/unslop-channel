# Plan: title template slots

Spec: `design/specs/2026-12-16-title-template-slots.md` (approved and amended 2026-12-16). Issue #170.

1. **Re-measure gate (done).** On the calibration sample from 2026-12-16, with the implemented case-free slot (a number always counts as slot):
   - Distinct-subject sentence: demonetized 32 of 44, monetized 93 of 156.
   - Number sentence: demonetized 3, monetized 10.
   - The maintainer chose the neutral sentence and kept the fix line.
2. **Tests first** (`test/titles.test.ts`):
   - A "The Fall of X" history channel: the summary carries the series sentence, `distinctSlotShare` is 1, and the level and fix line are the same as without the change.
   - A "Survived N Days" channel: the summary carries the number sentence, `numberOnlySlotShare` is 1, and the level is unchanged.
   - "Top 10 Castles in Spain" / "Top 7 Castles in Japan": no number sentence.
   - Below three titles in the template: neither metric is reported as more than 0.
   Watch them fail.
3. **Code.**
   - Add `templateSlots(titles, indices)` in `src/checks/titles.ts`.
   - Call it on the reported group in `checkTitles`.
   - Add the two sentences and the two metrics.
   - Level, strength and fix stay as they are.
4. **Messages.**
   - en and vi: `titles.distinctSlots` and `titles.numberSlots`.
   - One sentence each in `explain.title-templating.how`.
5. **Verify.**
   - `npm run typecheck`, `npm test` and `npm run build` pass.
   - The golden set is clean.
   - The example CLI command runs.
   - Re-run the calibration metrics and confirm the flag counts are unchanged (demonetized 1, reinstated 0, monetized 0).
