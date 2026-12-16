# Policy map

What Unslop checks, mapped to what YouTube has published. Read on 2026-12-06 from the English help pages. The pages change, and this file is a paraphrase, so open the page before relying on a line here.

Licensed CC BY 4.0.

## The short version

YouTube's published policies do not ban faceless channels, AI voices, AI visuals or AI avatar presenters. The same rules apply to an on-camera creator who uses AI for scripts, b-roll or dubbing. What loses monetization is a channel whose videos are interchangeable, that leans on a repeated emotional formula, or that borrows material without adding anything significant. The [policy page](https://support.google.com/youtube/answer/1311392) says that when automated tools or templates are used, the final product must still show the creator's creative vision and provide educational or entertainment value.

## Policies and where Unslop covers them

| Policy (current heading) | Core idea | Applies to | Unslop |
|---|---|---|---|
| [Generic or Repetitive Content](https://support.google.com/youtube/answer/1311392) | Looks template-made, or feels repetitive after several videos in a row from the same channel | Channel | `title-templating`, `thumbnail-similarity`, `visual-reuse`, `script-repetition`, `mass-production`; judgment `interchangeable-videos` (hosted); script gate `script.repetition` |
| [Reused content](https://support.google.com/youtube/answer/1311392) | Repurposes existing content without significant original commentary, substantive modification, or educational or entertainment value. Applies even with permission; separate from copyright | Channel as a whole | script gate `script.verbatim`; cut gate `cut.reuse`, `cut.rights`; judgment `reused-content` (hosted) |
| [Unsatisfying or Off-putting Content](https://support.google.com/youtube/answer/1311392) | Emotionally manipulative formulas, mimicking existing formats until videos feel interchangeable, shock for views, deceptive imagery | Channel | pitch gate; judgments `shock-formula` (hosted), `information-novelty` (hosted), `pitch-no-deception`, `script-promise-payoff` |
| [AI Personas Related to Sensitive Topics](https://support.google.com/youtube/answer/1311392) | AI persona presenting as a human expert giving health, legal, financial or political advice | Channel | `sensitive-persona`; script gate `script.fake-expert` |
| [Spam policy](https://support.google.com/youtube/answer/2801973) | Includes automated or synthetic mass-production, scraped content, detection evasion and malicious clickbait. Can lead to suspension of monetization or termination | Video and channel | `mass-production`; judgments `title-promise` (hosted), `script-packaging-delivers`, `cut-own-voice-and-look` |
| [Disclosing use of GenAI content](https://support.google.com/youtube/answer/14328491) | Realistic AI-generated or altered content must be disclosed at upload | Video | cut gate `cut.disclosure`, `cut.likeness`, `cut.avatar`, `cut.voice-clone`; judgment `ai-disclosure` (hosted) |

Channel judgment items marked (hosted) are answered only in the planned hosted version; the local channel check reports what code measures.

"Inauthentic content" was the name of the first policy between July 2025 and mid-2026. The page now uses the headings above.

## What reviewers look at

The policy page says reviewers cannot check every video and may focus on a channel's main theme, most viewed videos, newest videos, biggest proportion of watch time, video metadata (titles, thumbnails, descriptions) and About section. It calls these examples only.

Unslop samples the newest videos plus the most viewed older ones for that reason. Watch time is only visible to the channel owner, so it is left to the `interchangeable-videos` (hosted) judgment item.

## What is not known

Being clear about this is the point of the project.

- **There are no published numbers.** No count of videos, no similarity percentage, no upload frequency. Every threshold in Unslop is our own choice and is configurable.
- **YouTube does not say which videos caused a decision.** Reasons creators give for losing monetization (title patterns, thumbnail layouts, one AI voice) are their own guesses.
- **Title and thumbnail patterns have no official example of their own.** The page only says metadata is something reviewers may look at. So title templating and look-alike thumbnails are flags in Unslop, never a verdict by themselves.
- **A report is an estimate against published policy.** It is never a statement about what YouTube will do.

## Common beliefs with no support in the published policy

- "Showing your face makes a channel safe." The reused content policy lists the creator being visible as one way to show the content is yours. It is not a requirement, and nothing says it protects against the other policies.
- "An AI voice is the risk." The policy's own allowed examples include AI used for scripts and visuals in service of an original story. The Spam policy's mass-production example is a combination: the same music, repetitive AI imagery and AI-read scripts across many videos.
- "Turning on the AI label hurts monetization." The disclosure page says disclosure alone does not limit a video's audience or its eligibility to earn. The Spam policy adds that disclosure is not a free pass either.
- "Add a fixed percentage of commentary and you are fine." No percentage appears anywhere.
- "AI pictures or an AI voice get a channel demonetized." YouTube's VP of Trust and Safety said on the Inside YouTube podcast in July 2026 (sources under the next section) that the policies are "agnostic to any tools" used to make the content. In a public count of channels demonetized in November and December 2026, AI use was visible or stated on 28% of them, while 68% used one title template with a word or number swapped ([BuildTuber](https://buildtuber.com/blog/youtube-demonetization-study-265-channels)). That count covers creators who complained in public, so it shows what the decisions looked like, not how likely one is.
- "Enough viewer reports get a channel demonetized." The same interview: the number of flags a video or channel gets "has nothing to do with" how a channel is evaluated for the Partner Program. This is why viewer complaints carry the lowest weight in Unslop.
- "Uploading less often keeps a channel safe." The policy names no upload frequency, and creators posting twice a month report being demonetized for repetitive content. A high pace multiplies a repeated pattern; it is not the pattern. Unslop flags upload bursts, and treats daily batches as a note.
- "YouTube will say which video was the problem." It does not. In its public replies YouTube says "a significant portion of your channel" and names no video, which matches the policy page: a review looks at the channel as a whole.

## After a channel loses monetization

What YouTube has published about the process, which every channel report that needs fixing repeats in short:

- **No video is named.** Start with what a reviewer looks at first: the newest and most viewed videos and the metadata. A report's evidence lists those videos.
- **The reason matters for what to do.** Reused content is about whether the work is yours, so an appeal can show how the videos were made. Generic or repetitive, and unsatisfying or off-putting, are about the channel as a whole: YouTube asks creators to change the content, and remove what does not meet the policy, before applying again.
- **One appeal, then a wait.** A suspension can be appealed once, within 21 days. If the appeal fails, the channel can apply again after the waiting period shown in YouTube Studio (YouTube says 90 days after a suspension; creators report that the button sometimes opens earlier).
- **Related channels wait too.** The monetization policy says not to "apply to YPP with related channels during your suspension period". In replies to creators, YouTube has kept channels paid through the same AdSense account out of the program until the suspended channel is readmitted.

Sources: [YouTube channel monetization policies](https://support.google.com/youtube/answer/1311392); Matt Halprin, YouTube's VP of Trust and Safety, with Rene Ritchie on the Inside YouTube podcast, 16 July 2026 ([Mashable](https://me.mashable.com/digital-culture/74065/youtube-reveals-which-ai-slop-videos-cant-make-money), [TechCrunch](https://techcrunch.com/2026/07/20/youtube-clarifies-policies-around-ai-slop-and-upsetting-videos/)); a TeamYouTube reply on a related-channel suspension in the [YouTube Community](https://support.google.com/youtube/thread/449154674).

## AI avatar presenters

Nothing in the published policy bans a synthetic presenter. Three published rules bear on one:

- **Sensitive topics.** An AI persona that presents itself as a human expert giving health, legal, financial or political advice cannot monetize (`sensitive-persona`, judgment `persona-authenticity` (hosted)).
- **Real people.** The disclosure page requires disclosure when content makes a real person appear to say or do something they did not. It lists cloning your own voice as exempt; it does not list a video twin of yourself. `cut.avatar` blocks an avatar of someone else without recorded permission or without disclosure, and warns for an undisclosed twin of yourself.
- **Repetition.** An avatar reading near-identical scripts is treated like any other templated channel (`script-repetition`).

## Out of scope for now

Community Guidelines beyond spam (violent or graphic content, harassment, medical and election misinformation, child safety, impersonation), advertiser-friendly guidelines for individual videos, what a thumbnail shows (only how alike a channel's thumbnails are is measured), external links, and copyright. These matter, and they are candidates for later versions.
