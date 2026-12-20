import { thumbnailUrl } from "./ingest/thumbnails.ts";
import type { ChannelReport } from "./types.ts";

/** Base64 without Buffer, so the browser extension can embed thumbnails too. */
function base64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/**
 * Thumbnails of the videos a report names, as JPEG data URIs, so the HTML report opens with no
 * network request. Read once, when the report is written. A thumbnail that fails is left out.
 * Browser-safe: the CLI, the MCP server and the extension panel all call it with their own image fetcher.
 */
export async function reportThumbnails(report: ChannelReport, fetcher: (url: string) => Promise<Uint8Array | null>): Promise<Record<string, string>> {
  const refs = [...report.topFixes.flatMap((f) => f.evidence.map((e) => e.ref)), ...(report.videosToLookAt ?? []).map((v) => v.ref)];
  const ids = [...new Set(refs.flatMap((ref) => ref.split(" + ")).filter((ref) => /^[\w-]{11}$/.test(ref)))].slice(0, 12);
  const out: Record<string, string> = {};
  await Promise.all(
    ids.map(async (id) => {
      try {
        const bytes = await fetcher(thumbnailUrl(id));
        if (bytes && bytes.length < 200_000 && bytes[0] === 0xff && bytes[1] === 0xd8) out[id] = `data:image/jpeg;base64,${base64(bytes)}`;
      } catch {
        // Offline or blocked: the report shows a plain box instead.
      }
    }),
  );
  return out;
}
