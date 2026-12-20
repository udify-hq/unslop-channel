# Unslop: AI Channel Check

[Tiếng Việt](docs/readme/README.vi.md)

[![Available in the Chrome Web Store](https://img.shields.io/chrome-web-store/v/eahlahhpecnhpkpndoepdiffhmiondaj?style=flat-square&label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj) [![npm version](https://img.shields.io/npm/v/unslop-channel?style=flat-square)](https://www.npmjs.com/package/unslop-channel) [![npm downloads](https://img.shields.io/npm/dm/unslop-channel?style=flat-square)](https://www.npmjs.com/package/unslop-channel) [![CI](https://img.shields.io/github/actions/workflow/status/udify-hq/unslop-channel/ci.yml?branch=main&style=flat-square&label=CI)](https://github.com/udify-hq/unslop-channel/actions/workflows/ci.yml) [![license](https://img.shields.io/badge/license-Apache--2.0-blue?style=flat-square)](LICENSE) [![unslop-channel MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/udify-hq/unslop-channel/badges/score.svg)](https://glama.ai/mcp/servers/udify-hq/unslop-channel)

**Find out which videos could cost your YouTube channel its monetization, and what to fix first.**

A free check for faceless and AI-assisted channels. One click, no sign-up. It reads public YouTube pages, and your results stay on your computer.

**[➜ Add to Chrome, it's free](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj)** · Edge works too · [Firefox](docs/extension.md#firefox)

[![Unslop checking a fictional channel: click Check this channel on the channel page, and the side panel shows Needs fixing, Fix first: Same script, new topic, with the two videos that share their script](https://raw.githubusercontent.com/udify-hq/unslop-channel/main/assets/demo.gif)](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj)

## YouTube doesn't ban AI. It demonetizes repetition, and it won't tell you which video.

YouTube allows AI voices, AI visuals, AI avatars and faceless channels. What it refuses to pay for is content that feels mass-produced: the same script with a new topic, one title template over and over, clips reused without adding anything. When that happens, YouTube rarely says which videos caused it.

Unslop does. It checks your channel against YouTube's published policies and points at the exact videos to look at.

## What you get

- **Where you stand, in plain words.** *No flags*, *Needs fixing* or *Not enough data*, with each problem marked High risk or Low risk.
- **The exact videos behind every flag.** Not "your content is repetitive", but *"Top 10 Facts About Mars" and "Top 7 Facts About Venus" share 100% of their phrasing.*
- **The three fixes that matter most,** in order, each with the videos to start from.
- **Videos to look at first.** When a channel needs fixing, up to 5 videos the findings point at most, each with what was found on it and what to do.
- **A check for your next video before you publish it.** Give it a script or draft and see whether it repeats your past videos or a competitor's (with your AI agent or the command line).
- **English or Vietnamese,** with the same result in both.

![Three Unslop side panels: Needs fixing on a fictional templated channel, No flags on a fictional original channel, and the same Needs fixing result in dark mode](https://raw.githubusercontent.com/udify-hq/unslop-channel/main/assets/extension-states.png)

## Start in 30 seconds

**1. In your browser (easiest).** [Add Unslop to Chrome](https://chromewebstore.google.com/detail/unslop-channel-check/eahlahhpecnhpkpndoepdiffhmiondaj), open any YouTube channel and click **Check this channel**. Works in Edge too; Firefox installs from a zip ([guide](docs/extension.md)).

**2. With your AI agent** (if you use Claude Code, Codex or Cursor). Paste this into Claude Code, Codex, Cursor or any agent:

```text
Install the channel-check and video-gate skills from https://github.com/udify-hq/unslop-channel, then check my channel @yourchannel.
```

**3. In a terminal** (for developers). One command, and the report opens in your browser:

```bash
npx unslop-channel check @yourchannel
npx unslop-channel check my-script.docx    # check a draft before you publish
```

## What it checks

The six policies YouTube names when a channel loses monetization, each linked to the policy itself:

| YouTube policy | Fine | A problem |
|---|---|---|
| [Repetitive content](https://support.google.com/youtube/answer/1311392) | A shared intro and outro, a series with its own focus each time | The same script or title template with the topic swapped |
| [Reused content](https://support.google.com/youtube/answer/1311392) | Reviews and reactions with your commentary | Clip compilations, reading someone else's article aloud |
| [Off-putting content](https://support.google.com/youtube/answer/1311392) | AI used to illustrate a story you wrote | Shock-value clips, manipulative formulas |
| [AI personas on sensitive topics](https://support.google.com/youtube/answer/1311392) | An AI avatar hosting cooking or history | An AI "doctor" or "financial advisor" posing as an expert |
| [AI disclosure](https://support.google.com/youtube/answer/14328491) | AI help with scripts, titles and thumbnails | Realistic synthetic content left unlabelled |
| [Spam](https://support.google.com/youtube/answer/2801973) | Regular uploads you made yourself | Mass automated uploads, scraped content |

[How each check works →](docs/how-it-works.md)

## Why creators can trust it

- **Free and private.** Runs on your computer. No account, no tracking, nothing to set up. [Your data →](docs/your-data.md)
- **Not an AI detector.** An AI voice, AI visuals or an AI avatar is never a flag. The policies are about the content, not the tool.
- **Honest when nothing is wrong.** If no rule fires, the report says *No flags* and stops. It does not invent fixes to look useful.
- **Measured, not guessed.** Every result is computed by code and quotes the videos it counted. The same data always gives the same result.
- **Tested on YouTube's own examples.** Every example YouTube says is allowed must come back clean before a new version is released. Checked on real channels too.

## Questions

<details>
<summary><strong>Will this guarantee my channel gets monetized?</strong></summary>

No. Only YouTube decides monetization, and *No flags* means none of the checked rules fired, not a guarantee. Unslop shows how your channel lines up with YouTube's published policies and where to start fixing.

</details>

<details>
<summary><strong>Will it flag my channel for using an AI voice or AI images?</strong></summary>

No. YouTube allows both, so Unslop does too. It looks at whether videos are repetitive, reused or misleading, whoever or whatever made them.

</details>

<details>
<summary><strong>I'm already demonetized, or still waiting to apply. Does it help?</strong></summary>

Yes, in both cases. It shows which videos to fix or remove before you apply or appeal, and *Not enough data* tells you when there are too few videos (under 5) or transcripts to judge yet.

</details>

<details>
<summary><strong>Does it check Shorts?</strong></summary>

It checks long videos by default and says how many Shorts it left out. With the command line, Shorts can be checked too ([how](docs/cli.md#channel-check)).

</details>

<details>
<summary><strong>Do I need an API key or an account?</strong></summary>

No. Unslop reads public pages. A free YouTube Data API key is optional: with one, the video list comes from the official API instead of public pages ([how to get one](docs/api-key.md)).

</details>

<details>
<summary><strong>Is my channel data sent anywhere?</strong></summary>

No. The check runs on your computer and its requests go only to YouTube and Google's YouTube API. Nothing is uploaded to us or anyone else. Details in [Your data](docs/your-data.md) and the [extension privacy policy](PRIVACY.md).

</details>

<details>
<summary><strong>Does it make videos or rewrite scripts to slip past YouTube?</strong></summary>

No. Every fix adds real value: a source, a new angle, your own footage, an honest disclosure. Unslop never suggests a way to evade detection.

</details>

## For agents and developers

<details>
<summary><strong>Claude Code, Codex, Cursor, MCP</strong></summary>

Claude Code:

```text
/plugin marketplace add udify-hq/unslop-channel
/plugin install unslop-channel@unslop
```

Agents that read Agent Skills (Codex, Grok, Cursor, Gemini CLI and others):

```bash
npx skills@latest add udify-hq/unslop-channel
```

Any MCP client:

```json
{
  "mcpServers": {
    "unslop-channel": { "command": "npx", "args": ["-y", "unslop-channel", "mcp"] }
  }
}
```

Tools: `audit_channel`, `check_video_draft`, `compare_scripts`, `explain_signal`. All read-only. Full guide: [docs/agents.md](docs/agents.md).

</details>

- [Command line guide](docs/cli.md): every option, the video gate, exit codes for CI
- [How it works](docs/how-it-works.md): checks, false-alarm guards, calibration
- [Policy map](docs/policy-map.md): every check mapped to a published YouTube policy
- [Roadmap](ROADMAP.md) · [Contributing](CONTRIBUTING.md)

Got a flag you think is wrong? [Tell us](https://github.com/udify-hq/unslop-channel/issues/new?template=wrong-call.md). Confirmed wrong calls become test cases.

Code: [Apache-2.0](LICENSE). Rubrics in `skills/*/references/`: CC BY 4.0. Not affiliated with, endorsed by or sponsored by YouTube or Google. The example channels, videos and sources in this repository are fictional.
