# Plan: videos to look at first

Spec: design/specs/2026-12-19-videos-to-look-at-first.md (approved by the maintainer on 2026-12-19). Issue: #203.

1. Types. `SignalResult.videos?: Evidence[]`; `ChannelReport.videosToLookAt?: VideoToLookAt[]`. Test: typecheck.
2. Ranking, pure function `videosToLookAt` in `src/look-first.ts`. Tests first in `test/look-first.test.ts`: two rules, one not weak, list a video; two weak rules do not; one Low risk rule does not; one High risk rule does; a rule citing a video twice counts once; human-signals never counts; order (High first, then rule count, then newest); at most 5; fix line skips findings without fix text.
3. Checks fill `videos` with every matched video and its detail: titles (template members, duplicates), thumbnails (look-alike group), production (bursts and the busiest days that set the flag; daily batches and boilerplate descriptions are note-only since #156 and are left out), footage (videos at or above the review share), stills (slideshow-like videos), scripts (both videos of each pair at or above review), persona (every hit), comments (videos with complaints at or above minPerVideo). Test: a video outside a rule's evidence sample is still in `videos`.
4. Channel report. `src/channel.ts` builds the list after the verdict, only when the result is Needs fixing; `videos` is removed from the public signals so the JSON grows only by `videosToLookAt`. Tests: templated example channel lists videos; No flags and Not enough data have none; verdicts and counts unchanged (golden set).
5. Output. Markdown and HTML section after "Fix these first", English and Vietnamese messages, `src/explain.ts` paragraph. Tests: the Markdown and HTML show the section and the "YouTube does not say" sentence in both languages.
6. Verify and measure. typecheck, test, build, example CLI; offline calibration metrics before and after (flag counts unchanged), and how many Needs fixing channels get a list.

## Notes from review

- One finding per rule per video, on purpose: when a video is in several script pairs, the list keeps the closest pair (pairs are sorted by similarity), so each video has one short line per rule.
- Calibration: the live 240/240 run cannot be repeated from the cloud (YouTube's bot check), so the gate ran offline on the saved snapshots of the same channels (v061-api, 480) plus the 120 earlier ones: 0 of 600 channels change.
