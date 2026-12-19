# How Unslop works

[Back to the README](../README.md)

Unslop checks a channel and each video draft against YouTube's published monetization policies. This page explains what it checks, how it avoids false alarms, and what it will never do. The full map of every check to its policy, with sources, is in [policy-map.md](policy-map.md).

## The six YouTube policies it checks

YouTube names the reasons a channel loses monetization. Unslop checks your channel and drafts against each one.

| YouTube policy | Fine | Not fine | What Unslop does |
|---|---|---|---|
| [**Generic or Repetitive Content**](https://support.google.com/youtube/answer/1311392) | A shared intro and outro; a series or review channel where each video has its own focus | Near-identical videos, one story template over and over, mass-produced AI content from generic templates | Measures script repetition, title templates and batch uploads across your channel |
| [**Reused content**](https://support.google.com/youtube/answer/1311392) | Reviews, reactions and re-edited footage with your commentary | Clip compilations with little narration, reading out someone else's article, near-verbatim re-uploads. Applies even with permission | Measures the share of outside footage you did not transform, and text read verbatim from a source |
| [**Unsatisfying or Off-putting Content**](https://support.google.com/youtube/answer/1311392) | Using AI to illustrate a story you invented | Manipulative emotional formulas, shock-value AI clips, realistic fake footage of real people or disasters | Checks the pitch for a real angle and that the video delivers what the title promises; reviewer rubric for shock formulas |
| [**AI Personas Related to Sensitive Topics**](https://support.google.com/youtube/answer/1311392) | An AI avatar hosting cooking or history videos | An AI "doctor", "lawyer" or "financial advisor" posing as a real expert | Flags expert claims on health, legal, financial and political topics |
| [**AI Disclosure**](https://support.google.com/youtube/answer/14328491) | Stylized animation; AI help with scripts, titles and thumbnails | Undisclosed realistic synthetic content; a real person made to say what they did not | Blocks a cut with undisclosed realistic content, a cloned voice or an avatar of a real person without permission |
| [**Spam**](https://support.google.com/youtube/answer/2801973) | Regular uploads you made yourself | Mass automated production, scraped content, evading detection, deceptive clickbait | Flags burst uploads and many uploads in one day (boilerplate descriptions are a note only); never suggests a way to evade detection |

YouTube publishes no numbers for any of these: no similarity percentage, no video count, no upload limit. Unslop's thresholds are its own, are open, and are labelled as estimates. The full map with sources is in [docs/policy-map.md](policy-map.md).

## Why you can trust the result

**Only what code measures.** Anything that can be counted is counted by code, and the channel check reports nothing else. Questions that need a reviewer ("does this video add anything new?") are planned for the hosted version. The video gate still lists its own judgment items for the draft's reviewer, shown apart from measured checks.

**Built to avoid false alarms.** Surface patterns are easy to misread, so:

- A channel where most titles start with "Why" passes. A shared frame made only of function words is not a template; one question per video is what the policy allows.
- Repeated titles alone are only a flag. They count against you only when the scripts behind them repeat too, and they are cleared when the scripts differ.
- Look-alike thumbnails are only a flag too, never High risk, and they are cleared the same way. The same font, colours and logo on a different picture each time is branding and passes: only thumbnails that are nearly the same picture are grouped.
- A shared intro and outro is ignored.
- Uniform video length is reported and never scored.
- Signing every title with your channel name is branding, not a template.
- A link only counts as a source when it points to an outside reference for that video. Shop, social and "watch next" links, your own site, and the same link pasted under every video do not earn credit.
- Licensed stock footage with your own narration over it is not counted as reused.
- An AI voice, AI visuals or an AI avatar presenter is not a flag. Unslop is not an AI detector; the policies are about the content, not the tool.
- Only rules checked by code can fail a channel or block a draft. In a draft check, answers to the reviewer questions (yours, a reviewer's or an agent's) are shown beside the result and never change it. In the one-stage commands (`check pitch|script|cut`) a judgment can raise a warning, never a block.

Every one of these has a test with fictional data in `test/`.

**Tested against YouTube's own examples.** [`golden/`](../golden/) holds one fictional case for each example YouTube publishes as allowed (the same intro and outro, a series with recurring characters, a product review channel, clips in a critical review, AI used to visualize your own story, and more). Every one must come back with no flags, or the build fails. The published not-allowed examples that code can check, such as an AI "doctor", must be flagged.

**Checked on real channels.** Unslop has been run on 10 real channels so far: 9 public AI channels across three styles (AI avatar presenters, AI-generated video, and stock or reused footage) and 1 of our own. The check of version 0.1.1 turned up no new false positives. The thumbnail check in version 0.2.0 was tried on 54 more public channels, AI-made and on-camera: none reached the flag, the largest group of look-alike thumbnails was 5 of 15, and an on-camera channel that uses one brand layout for every thumbnail stayed at 3 of 15. The channels are not named here, because a report is for the channel's owner and not a public verdict on someone else's work.

**It tells you when nothing is wrong.** If no rule fires, the report says "No flags" and stops. It does not invent fixes to look useful.

**It quotes, it does not guess.** Every finding names the videos, titles or lines it counted. It never guesses whether AI made something.

**Open thresholds.** `npx unslop-channel explain` prints how each signal is computed, its thresholds and its known false positives. Override any of them per channel in `unslop.config.yaml`.

**Honest about the evidence.** YouTube publishes no numeric thresholds, so every threshold here is our own and is labelled that way. `explain` also states how strong the basis in published policy is for each signal: strong for script repetition, weak for title patterns.

**Honest about limits.** The report says "alignment with the published policy". It never says "safe" or "probability of demonetization". Only YouTube decides monetization, and "No flags" is not a guarantee.

## What it will not do

- Generate videos, scripts, voices or thumbnails.
- "Humanize" a script to slip past AI detectors. Every suggested fix adds real value: a source, a new angle, original footage, an honest disclosure.
- Download video or audio, sign in to an account, forge a verification token, rotate proxies or pose as another app. Captions are read the way a viewer reads them: from the public page, in a real browser on your machine. When that is refused, Unslop stops and says so.
- Predict revenue, RPM or virality.

## Prior art

Unslop borrows ideas, not text, from other anti-slop projects: audit before changing anything and say so when the work is already good ([heydamir/unslop](https://github.com/heydamir/unslop)), hard rules that block versus judgment that only advises ([Nutlope/hallmark](https://github.com/Nutlope/hallmark)), quote each pattern found instead of guessing who wrote it ([petergyang/no-ai-slop](https://github.com/petergyang/no-ai-slop)), a deterministic detector with no model and no key ([pbakaus/impeccable](https://github.com/pbakaus/impeccable)), and a filter that removes problems without dictating style ([miqdadbadjuber/anti-slop](https://github.com/miqdadbadjuber/anti-slop)).
