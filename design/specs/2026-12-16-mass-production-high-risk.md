# Mass production: upload bursts alone stop at Low risk

Issue: #172.

Status: approved by the maintainer on 2026-12-16 in the project chat (option A).

PRD: the "Mass production" row (upload bursts, 5+ uploads in a day; Generic or Repetitive Content, Spam; measured; High risk). The row stays. What changes is the highest severity it can return.

## Why

`checkProduction` (`src/checks/production.ts`) sets its strength from `burstShare`, the share of sampled uploads that came less than 10 minutes after the one before. It is Low risk from 0.1 and High risk from 0.3. Nothing else is needed for High risk.

AGENTS.md says a signal may be High risk only after calibration shows it does not flag legitimate channels. The calibration of 2026-12-16 (`v07-reasons`) shows that it does:

- **ALS Cyborg** (Brad Smith), reinstated by YouTube the same day with an apology: burstShare 0.34, 8 uploads in one day. The bursts are Shorts (32 to 55 seconds: scripture readings, short personal clips) posted a minute apart. Over the whole upload history (366 videos) the share is 0.37, so this is how the creator posts, not a one-off.
- **One monetized control** (a car-review channel): burstShare 0.52, four long videos a minute apart each day.

On every channel in the three calibration samples that reaches High risk, mass-production is the only rule that flags. So the High risk result rests on bursts alone.

## Can a second measure tell them apart?

Every channel at High risk across the three samples (60 matched pairs, 480 unpaired API channels, 89 channels with a stated reason), measured on the same 30-video sample the check uses. Raw data and scripts stay outside the repository (`calibration/v07-reasons/issue-172/`).

| Channel | Group | burstShare | Burst uploads that are Shorts | Days with a burst | First to last burst (days) | burstShare, whole history |
|---|---|---|---|---|---|---|
| ALS Cyborg | reinstated | 0.34 | 10 of 10 | 3 | 2 | 0.37 |
| car reviews | monetized | 0.52 | 0 of 15 | 5 | 4.1 | 0.30 |
| N1 (pairs) | demonetized | 0.72 | 0 of 21 | 3 | 244 | 0.72 |
| N2 (pairs) | demonetized | 0.38 | 11 of 11 | 2 | 14 | 0.38 |
| N3 (API) | demonetized | 0.48 | 14 of 14 | 2 | 1.1 | 0.78 |
| N4 (API) | demonetized | 0.31 | 9 of 9 | 2 | 27.5 | 0.17 |
| DR1 | Generic or Repetitive | 0.45 | 5 of 13 | 2 | 158 | 0.62 |
| DR2 (doubtful match) | Generic or Repetitive | 0.34 | 10 of 10 | 4 | 40 | 0.15 |
| DO1 | Off-putting | 0.31 | 8 of 8 | 8 | 47 | 0.31 |

- **Shorts or long videos:** no. Most demonetized bursts are Shorts too.
- **Number of burst days, or the whole history instead of the sample:** no.
- **How long the bursts last (first to last burst at least 7 days):** removes both legitimate channels and keeps 6 of the 7 demonetized ones. But it works only because the newest 25 uploads of both legitimate channels fall inside a week. A content farm posting 10 videos a day would escape it the same way, and on the whole history ALS Cyborg still bursts (0.37). It is a side effect of the sample, not a property of the channel, so this spec does not propose it.
- **Another rule on the same channel:** none of the nine has a second flag.

Batch posting by one person and batch posting by a content farm look the same in upload times. YouTube's policy is about the content being mass-produced or repetitive, which upload times can only hint at.

## What changes (recommended: option A)

**A. Upload bursts are Low risk at most.** In `checkProduction`, the strength never goes below 41 (the lowest Low risk strength, as `viewer-complaints` does). The note still gives the share of uploads that came minutes apart, and `metrics.burstShare` stays.

- `config.thresholds.massProduction.failShare` stays and keeps shaping the strength between Low risk cuts, but no longer leads to High risk. Its comment says so.
- `src/explain.ts` and the `explain.mass-production.how` and `.fp` messages (en and vi) say the rule is Low risk at most and why (a creator who batch-uploads looks the same as a content farm in upload times).
- `CALIBRATION["mass-production"]` keeps the "backed" label: it still flags demonetized channels more often than monetized ones.
- After merge: PRD row severity becomes Low risk, ROADMAP and the Notion pages are updated.

Other options, for the record:

- **B. High risk only with a second measured flag** on the same channel (title templating, thumbnail similarity or script repetition). Today the numbers are the same as A (none of the nine has one), but it adds a dependency between rules, and those rules are themselves not calibrated yet.
- **C. Keep High risk only when the bursts span at least 7 days.** See above: rests on a side effect of the sample.

## Effect (calibration gate)

Re-run on 2026-12-16 with the changed code on all three samples (before and after from the same snapshots, `calibration/v07-reasons/issue-172/before-*.jsonl` and `after-*.jsonl`); the counts match the ones first worked out from the recorded metrics.

| Data | Flagged N / M, before and after | High risk N / M, before | High risk N / M, after |
|---|---|---|---|
| 60 matched pairs | 5 / 1, unchanged | 2 / 0 | 0 / 0 |
| 480 unpaired channels | 20 / 6, unchanged | 2 / 1 | 0 / 0 |
| 89 with a stated reason, 240 controls | 7 demonetized, 1 reinstated / 6, unchanged | 3, 1 / 1 | 0, 0 / 0 |

No channel stops being flagged. The seven demonetized and two legitimate channels that were High risk become Low risk. On all nine, the overall result goes from High risk to Low risk, because mass-production was their only flag. The cost is that no rule can make a channel High risk from upload times alone.

## False positives it must not produce

- A creator who posts several Shorts a minute apart, every few days (the ALS Cyborg shape, as a fictional fixture): Low risk, not High risk. New test, written first.
- A channel with bursts on almost every upload (burstShare 0.9): Low risk, still flagged, with the bursts in the evidence. Regression test.
- A channel that posts at a normal pace: no flag, unchanged.

## Tests first

- New fictional test for the first case above; watch it fail on `main` (High risk today).
- The templated example was the only High risk channel the tests used, and it was High risk only through mass-production. Tests about how High risk is shown now use `test/fixtures/high-risk-channel.json`: the same fictional channel with an expert claim on a health topic in 4 of 12 descriptions, High risk through the sensitive-persona policy rule.
- Existing tests or golden cases that expect High risk from mass-production are changed to Low risk, and the pull request lists them.
- The golden set stays clean.
