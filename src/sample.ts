import type { Config } from "./config.ts";
import type { Video } from "./types.ts";

export type VideoFormat = "shorts" | "long";

/** How Shorts are told apart from long videos and sampled on their own (#46). */
export interface ShortsConfig {
  /** A video of at most this many seconds is a Short: YouTube's limit for a Short since October 2024. */
  maxSeconds: number;
  /** The channel is checked as two parts only when each format has at least this many uploads. */
  minPerFormat: number;
  /** Per part: how many of the newest videos of that format are sampled. */
  recentVideos: number;
  /** Per part: how many of the most viewed older videos of that format are added. */
  mostViewedVideos: number;
  /**
   * Shorts are checked at all. Off by default since 2026-12-16 (maintainer's call): a check is about long videos only,
   * and Shorts are left out of every sample and rule. Their pages, frames, transcripts and comments are not read.
   */
  checked: boolean;
}

export const DEFAULT_SHORTS: ShortsConfig = { maxSeconds: 180, minPerFormat: 5, recentVideos: 15, mostViewedVideos: 5, checked: false };

export interface Sample {
  newest: Video[];
  mostViewed: Video[];
}

type SampleConfig = Pick<Config, "recentVideos" | "mostViewedVideos"> & { shorts?: ShortsConfig };

/**
 * The videos a check looks at: the newest ones plus the most viewed older ones.
 * YouTube says its reviewers may focus on a channel's newest and most viewed videos.
 */
export function sampleVideos(videos: Video[], config: Pick<Config, "recentVideos" | "mostViewedVideos">): Sample {
  const byDate = [...videos].sort((a, b) => (Date.parse(b.publishedAt ?? "") || 0) - (Date.parse(a.publishedAt ?? "") || 0));
  const newest = byDate.slice(0, config.recentVideos);
  const mostViewed = [...videos]
    .filter((v) => typeof v.views === "number" && !newest.includes(v))
    .sort((a, b) => b.views! - a.views! || a.id.localeCompare(b.id))
    .slice(0, config.mostViewedVideos);
  return { newest, mostViewed };
}

/** A Short is a video of at most maxSeconds. A video of unknown length counts as long. */
export function formatOf(v: Video, shorts: ShortsConfig = DEFAULT_SHORTS): VideoFormat {
  // A known length decides. Without one, the feed's /shorts/ link does.
  if (typeof v.durationSeconds === "number") return v.durationSeconds <= shorts.maxSeconds ? "shorts" : "long";
  return v.short ? "shorts" : "long";
}

/** The videos a check looks at: every upload, or only the long ones when Shorts are not checked. */
export function checkedVideos(videos: Video[], shorts: ShortsConfig = DEFAULT_SHORTS): Video[] {
  return shorts.checked ? videos : videos.filter((v) => formatOf(v, shorts) === "long");
}

/** The uploads of each format, or null when Shorts are not checked or one format has too few uploads to be checked on its own. */
export function splitFormats(videos: Video[], shorts: ShortsConfig = DEFAULT_SHORTS): Record<VideoFormat, Video[]> | null {
  if (!shorts.checked) return null;
  const parts: Record<VideoFormat, Video[]> = { shorts: [], long: [] };
  for (const v of videos) parts[formatOf(v, shorts)].push(v);
  return parts.shorts.length >= shorts.minPerFormat && parts.long.length >= shorts.minPerFormat ? parts : null;
}

/**
 * What a channel check samples: the whole channel as today, and when both formats are there, each format on its own (#46).
 * margin adds that many videos to every newest and most viewed count, for a reader that wants a spare.
 */
export function samplePlan(videos: Video[], config: SampleConfig, margin = 0): { whole: Sample; parts?: Record<VideoFormat, Sample> } {
  const shorts = config.shorts ?? DEFAULT_SHORTS;
  videos = checkedVideos(videos, shorts);
  const whole = sampleVideos(videos, { recentVideos: config.recentVideos + margin, mostViewedVideos: config.mostViewedVideos + margin });
  const split = splitFormats(videos, shorts);
  if (!split) return { whole };
  const per = { recentVideos: shorts.recentVideos + margin, mostViewedVideos: shorts.mostViewedVideos + margin };
  return { whole, parts: { shorts: sampleVideos(split.shorts, per), long: sampleVideos(split.long, per) } };
}

/** Every video some part of the check looks at, once each, newest first in each part. This is what ingestion reads in full. */
export function sampledVideos(videos: Video[], config: SampleConfig, margin = 0): Video[] {
  const plan = samplePlan(videos, config, margin);
  const all = [plan.whole, ...(plan.parts ? [plan.parts.long, plan.parts.shorts] : [])].flatMap((s) => [...s.newest, ...s.mostViewed]);
  return [...new Set(all)];
}
