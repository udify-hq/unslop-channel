# Off-putting content: repeated distress formulas

Issue: #171.

Status: proposed, waiting for the maintainer's approval. Recommendation: do not add a rule. Record the result and close the issue, or keep it open for a better measure (see the last section).

PRD: none yet. This would be a new row under "Unsatisfying or Off-putting Content", which has no measured rule today. Principle 1 applies: only a calibrated code rule may be High risk.

## Why

Of 265 public TeamYouTube replies about channel monetization (20 November to 3 December 2026), 109 (41%) cite "Unsatisfying or off-putting" content. YouTube's own examples for this policy are:

- distressing themes (violence, loss) repeated without a story;
- a series of animals in danger that are then rescued;
- unrelated AI clips stitched together to shock;
- realistic fake images of celebrity deaths or disasters.

The product covers this policy area only through judgment items in the video gate.

## The measure that was tried

The trial used a fixed English word list. Six groups, applied to the title (and the first 300 characters of the description) of the 20 newest and 10 most viewed videos:

- suffering: abused, starving, trapped, abandoned, homeless...
- death: died, killed, murder, funeral...
- humiliation and revenge: humiliated, mocked, betrayed, kicked out, revenge...
- rich and poor reversal: millionaire, billionaire, CEO, waiter, maid, "turns out"...
- rescue: rescued, saved, stray, puppy...
- shock: shocking, horrifying, disaster, "caught on camera"...

It counted three things: the share of titles with any hit, the share with the most common group, and the share with two groups in one title (the "humiliated waiter turns out to be the owner" formula).

## What the calibration shows

Calibration on channels demonetized with a stated reason, 2026-12-16. Results are kept outside the repository.

| Measure | Told off-putting (32) | Told repetitive (41) | Reinstated (9) | Monetized (240) |
|---|---|---|---|---|
| 30% or more of titles hit the list | 2 (6%) | 4 (10%) | 0 | 12 (5%) |
| One group in 30% or more of titles | 1 | 2 | 0 | 7 |
| Two groups in one title, 20% or more of titles | 0 | 0 | 0 | 0 |
| AUC of the title hit share, against monetized | 0.45 | 0.47 | 0.69 | |

Same outline across a channel's own scripts was also tried, using the gate's outline match (#90). It does not separate either: AUC 0.50 against monetized.

Monetized story and documentary channels use these words as often as channels told they are off-putting. A word list cannot tell a true-crime documentary from a staged rescue series. The reinstated channels score higher than the monetized ones (folklore, horror and Bible stories), which is exactly the false positive goal G3 forbids.

## Decision asked of the maintainer

1. **Recommended: no rule.** Record this result in the PRD's known gaps: "Off-putting content has no measured rule. A distress word list did not separate it (2026-12-16)". Close #171.
2. **Note only.** Add a line to the report: "N of 30 titles use distress or shock words". It is never a flag, has no level and no calibration label, and is English only. Its value to a creator is low, and it risks reading as an accusation on legitimate story channels.

## What might work later

These are outside this spec. Each would need its own spec and the same calibration sample.

- **Thumbnails.** The policy examples are visual: a shocking opening image, fake disaster stills. They need the frames that this run could not read.
- **Promise against delivery.** The title promises something that the transcript never reaches. This is close to the script structure work in #25.
- **A larger, same-niche control group.** Story channels told off-putting, compared with monetized story channels only.

## False positives it must not produce (if option 2 is chosen)

- A sourced true-crime channel: the note appears and nothing else changes. Golden case.
- A Bible-story channel, like the one that was reinstated: same.
- A news channel covering disasters: same.
