# Command line guide

[Back to the README](../README.md)

Everything the `unslop-channel` command can do. Node 22.18 or later; nothing to install beyond `npx`.

## The report

A one-page report. This one is for a fictional channel that reuses one outline and swaps the planet:

```text
# Unslop channel check: Cosmic Countdown (fictional example)

Needs fixing · 4 low risk · 4 of 5 measured rules flagged · 12 videos, 12 transcripts

Fix first: Same script, new topic

## Fix these first

1. Same script, new topic (Low risk, measured): Write each script from its own research
   instead of filling a fixed outline. Start with the pairs listed as evidence.
   - "Top 10 Facts About Mars ..." and "Top 7 Facts About Venus ..."
     (100% of 5-word phrases shared, names and numbers hidden)
2. Same title pattern (Low risk, measured): Give each video its own question or claim in the title ...
3. Mass-produced uploads (Low risk, measured): Space uploads out ...
   - "Top 7 Facts About Venus ..." (published 4 min after "Top 10 Facts About Mars ...")
```

In a terminal, `npx unslop-channel check @yourchannel` writes this report as one HTML file in the current folder and opens it in your browser: the verdict, the fixes as a checklist with the videos behind each, every check with its status in plain words, and a share card you fill yourself (channel name, what was checked, each rule, what you are fixing). Nothing is uploaded; the file opens offline. `--no-open` skips opening it; `--format md|json` or `--out` keeps the old behaviour for scripts and agents, except that `--format html --out file` in a terminal also opens the file (`--no-open` stops that). Nothing opens when the output goes to a pipe. `--deep` reads the transcript of every closely checked video instead of about 12, for about a minute more.

The report is also in Vietnamese: `--lang vi` (or `lang: vi` in `unslop.config.yaml`, or `lang` on the MCP tools). Only the words change; the result is the same. The HTML report holds both languages with an EN | VI switch at the top, and `--lang` picks the one shown first. JSON keeps its English field names and values.

Try it yourself, offline:

```bash
npx unslop-channel check --from examples/channels/templated-channel.json
npx unslop-channel check --from examples/channels/original-channel.json
```

## Channel check

*"Is this channel at risk of losing monetization?"*

```bash
npx unslop-channel check @handle                      # whole upload history, no key
npx unslop-channel check https://youtu.be/VIDEO_ID    # a video link works too
npx unslop-channel check @handle --feed-only          # newest ~15 videos, fewest requests
YOUTUBE_API_KEY=... npx unslop-channel check @handle  # video list from the official API
npx unslop-channel check @handle --transcripts ./transcripts --format html --out report.html
```

Transcripts need no setup. Your own files always win. For the rest, Unslop picks about 12 videos spread over the channel's whole history and reads their public captions: directly where YouTube still serves them, otherwise from the "Show transcript" panel of the public video page, opened in the Chrome already installed on your machine, hidden, with a temporary profile that is deleted afterwards. Add `--show-browser` to watch it, `--no-browser` or `--no-transcripts` to turn it off. When no transcript can be read, the script line says "Not measured" and why. It is never reported as "No flags".

| Signal | Policy area | Type |
|---|---|---|
| Title templating | Generic or Repetitive Content | measured |
| Look-alike thumbnails: one layout reused across videos | Generic or Repetitive Content | measured |
| Reused footage: the same shots in several videos, measured on preview frames | Reused Content, Generic or Repetitive Content | measured |
| Script repetition: on your transcripts, or on public captions of about 12 videos spread over the history | Generic or Repetitive Content | measured |
| Mass-production patterns: upload bursts, many uploads in one day (daily batches and boilerplate descriptions are notes; Low risk at most) | Generic or Repetitive Content, Spam policy | measured |
| Expert persona on health, legal, financial or political topics | AI Personas Related to Sensitive Topics | hard rule |
| Viewer complaints in public comments (lowest weight) | What viewers say, not a policy test | measured |
| Signs of real human work: cited sources, corrections, About page. The report names the channel's genre (factual, story, music) and only asks factual channels for sources | Bonus; a note on factual channels without sources, never scored down | measured |

You can paste an `@handle`, a channel ID (`UC...`), any channel URL, or a link to one of the channel's videos.

Results lead with counts ("9 of 12 recent titles share one template") and a result: **No flags**, **Needs fixing** or **Not enough data**. Each rule that fired is **High risk** or **Low risk**, and the headline counts them ("Needs fixing · 1 high risk, 2 low risk"). Low risk still needs fixing: it says how much evidence and calibration back the finding, not that it can be ignored. Only calibrated rules checked by code can be high risk. There is no score: on 59 popularity-matched pairs of demonetized and monetized channels a single 0-100 number did not tell them apart, so the report leads with what was found and what to fix. The result is set by the most serious flag, not an average, because one policy area is enough to lose monetization. Every rule says how far calibration backs it: **Backed by calibration** (mass-production today), **Early signal** (look-alike thumbnails), **Policy rule** (expert persona), **Not calibrated yet** (the others), or **Being calibrated** (still frames, reported only). The Markdown and JSON reports print this label; the HTML report and the browser extension instead show one status per check ("Low risk · Worth fixing") and add "New check, may be wrong." only to a flag from a rule calibration does not back yet. A weak signal standing alone (titles, thumbnails, reused footage, viewer complaints) is shown as a note and does not set the result: it counts when the scripts repeat too, or when two weak signals are flagged together. A channel with fewer than 5 videos gets "Not enough data", never "No flags", and so does a clean result when fewer than two transcripts were read, because script repetition, the strongest signal, could not be compared.

YouTube says its reviewers may focus on a channel's newest and most viewed videos, so that is the sample Unslop takes. Unslop checks long videos only: Shorts (3 minutes or less) are left out of the sample and of every rule, their pages are not read, and the report says how many were left out. To check Shorts as well, set `shorts.checked: true` in `unslop.config.yaml`: a channel with at least 5 Shorts and 5 long videos is then checked as two parts, each with its own sample (its 15 newest plus 5 most viewed). See [docs/policy-map.md](policy-map.md) for how every check maps to a published policy, and for what is not known.

## Video gate

*"Is this video original enough to make?"* Point `check` at whatever exists. Nothing to fill in, and it never asks a question:

```bash
npx unslop-channel check drafts/my-video                 # a folder with the script
npx unslop-channel check my-script.docx                  # .md, .txt, .docx, .srt or .vtt
npx unslop-channel check https://youtu.be/<unlisted-id>  # an unlisted upload, compared with your channel
```

The first line says which check ran and why (`Draft check: drafts/my-video is a folder`); `--draft` or a bare `--channel` forces it (`--channel` followed by an @handle or a channel link names the channel to compare a draft with instead). A Google Doc works once downloaded as `.docx`. Local files are read in place and never sent anywhere.

The title comes from the script's first heading or line (`--title` changes it), and links in the script become its source list. Each stage runs when there is enough to check, and the others say **Not checked** and what would let them run:

| Stage | Runs when | High risk when |
|---|---|---|
| Idea | you give `--idea` or `--vs <competing video>` (or a `pitch.yaml`) | never on missing input; a vague idea or advantage is Low risk |
| Script | there is a script | it reads a quoted source out word for word, or poses as a doctor or lawyer. An earlier script with the subject swapped (`--previous scripts/`, or the channel's own videos for an unlisted link) is Low risk until calibration backs it |
| Cut | you state facts about the video (or a `manifest.yaml`) | a real person's voice or face is cloned without permission, outside material has no license, or realistic synthetic content is not disclosed |

Name your channel (`--channel @handle`, or `channel.handle` in `unslop.config.yaml`) and a local draft is also compared with your recent videos: the same outline with the subject swapped is Low risk, never High risk until calibration backs it. The script is checked against its title too: a "Top 10" title over seven numbered items, or a title naming something the script never mentions, is Low risk. With a script, the draft is also compared with competing videos on the same topic: the `--vs` links you give, or else the top long videos from other channels that YouTube's public search page shows for the title (`--no-search` or `fetch.search: false` turns this off). A script that reads a competitor's narration word for word is Low risk. Passages in quotation marks, or on lines that start with `Quote:` or `>`, are left out while they stay under 40% of the script; above that nothing is left out. The search sends the draft's title (taken from the script if you did not give one) to YouTube from your machine, so an unannounced working title leaves your machine; use `--no-search` or `--vs` if that matters. It is one public page request of the same kind as the no-key channel reads: paced, waited out only on a "too many requests" answer, and named in the report's limits. If the draft is already published on your channel and you pass `--channel`, that published video is not left out of the outline comparison. A separate **Ads on this video** section says whether the draft is likely to get limited ads under YouTube's advertiser-friendly guidelines (English only for now). It is a word and topic check, not a prediction, and it never changes the result.

What the tool cannot know (an AI voice clone, a real person's face on an avatar, outside footage, the synthetic content label, missing sources) is listed as **notes**: what applies if it is true. A note never changes the result. State a fact to hide its note and let the rules check it: `--voice human|ai|cloned`, `--presenter none|self|ai-avatar|real-person`, `--footage none|stock|third-party`, `--ai-label on|off`, or the same keys under `draft:` in `unslop.config.yaml` for the whole channel.

In a terminal the report opens as a page: your script with its times, the passages also found in an earlier script, figures without a source and stock phrases marked where they are, what is your own, and up to three fixes, each with its time and the earlier video it matches. Check the same draft again after editing and the page opens with what changed since the first check (kept on this computer without the script text; `--fresh` starts over, `--no-cache` keeps nothing). Through an agent, the agent also answers the 10 questions for a reviewer; its answers are labelled and never change the result.

The result is **No flags**, **Needs fixing** or **Not enough data**, with each finding marked **High risk** or **Low risk**. With `--exit-code` the command exits with 0 for No flags or Not enough data, 1 when it needs fixing with low risk only and 2 when any finding is high risk, so it also works in CI. Without that flag a finished run always exits 0, and 3 means the run itself failed. There is no "pass": "No flags" means none of the checked rules fired, which is not a guarantee. The one-stage commands from earlier versions (`init`, then `check pitch|script|cut <folder>` with `pitch.yaml`, `sources.csv` and `manifest.yaml`) still work and still block on missing input, for CI that relies on it.
