import assert from "node:assert/strict";
import { test } from "node:test";
import { captionsToText } from "../src/ingest/files.ts";
import { fetchChannel, parseChannelRef, parseFeed, parseIsoDuration } from "../src/ingest/youtube.ts";

const ID = "UCfictional0000000000000";
const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns:yt="http://www.youtube.com/xml/schemas/2015" xmlns:media="http://search.yahoo.com/mrss/" xmlns="http://www.w3.org/2005/Atom">
 <yt:channelId>${ID.slice(2)}</yt:channelId>
 <title>Tidepool Atlas</title>
 <entry>
  <yt:videoId>abcdefghijk</yt:videoId>
  <title>Why Is the Sea Salty &amp; Rivers Are Not?</title>
  <published>2026-08-03T15:00:00+00:00</published>
  <media:group>
   <media:description>Line one
Sources: https://journal.example/1</media:description>
   <media:community><media:statistics views="1234"/></media:community>
  </media:group>
 </entry>
</feed>`;

test("channel references: id, url and handle", () => {
  assert.deepEqual(parseChannelRef(ID), { id: ID });
  assert.deepEqual(parseChannelRef(`https://www.youtube.com/channel/${ID}/videos`), { id: ID });
  assert.deepEqual(parseChannelRef("@tidepool.atlas"), { handle: "tidepool.atlas" });
  assert.deepEqual(parseChannelRef("https://youtube.com/@tidepool"), { handle: "tidepool" });
  assert.deepEqual(parseChannelRef("tidepool"), { handle: "tidepool" });
  assert.deepEqual(parseChannelRef("https://www.youtube.com/watch?v=abcdefghijk&t=10s"), { videoId: "abcdefghijk" });
  assert.deepEqual(parseChannelRef("https://youtu.be/abcdefghijk"), { videoId: "abcdefghijk" });
  assert.deepEqual(parseChannelRef("https://www.youtube.com/shorts/abcdefghijk"), { videoId: "abcdefghijk" });
  assert.deepEqual(parseChannelRef("https://www.youtube.com/c/TidepoolAtlas"), { pageUrl: "https://www.youtube.com/c/TidepoolAtlas" });
  assert.throws(() => parseChannelRef("not a channel!"), /Cannot read/);
});

test("the public feed is parsed without a key", () => {
  const s = parseFeed(FEED);
  assert.equal(s.channel.id, ID);
  assert.equal(s.source, "rss");
  assert.equal(s.videos[0]!.title, "Why Is the Sea Salty & Rivers Are Not?");
  assert.equal(s.videos[0]!.views, 1234);
  assert.match(s.videos[0]!.description!, /Sources:/);
});

test("a Short in the public feed is known as a Short even without its length", () => {
  // The feed gives no lengths. When the upload history cannot be read, the feed's /shorts/ link is the only sign.
  const feed = FEED.replace(
    "</feed>",
    ` <entry>
  <yt:videoId>shortvideo1</yt:videoId>
  <title>Could You Have Two Hearts?</title>
  <link rel="alternate" href="https://www.youtube.com/shorts/shortvideo1"/>
  <published>2026-08-04T15:00:00+00:00</published>
  <media:group><media:description>#shorts</media:description></media:group>
 </entry>
</feed>`,
  ).replace("<published>2026-08-03", '<link rel="alternate" href="https://www.youtube.com/watch?v=abcdefghijk"/>\n  <published>2026-08-03');
  const s = parseFeed(feed);
  assert.equal(s.videos[0]!.short, undefined);
  assert.equal(s.videos[1]!.short, true);
});

test("no-key mode reads only the feed; key mode reads only the official API", async () => {
  const seen: string[] = [];
  const feedFetcher = async (url: string) => (seen.push(url), { ok: true, status: 200, text: async () => FEED });
  const a = await fetchChannel(ID, { fetcher: feedFetcher });
  assert.equal(a.videos.length, 1);
  assert.deepEqual(seen, [`https://www.youtube.com/feeds/videos.xml?channel_id=${ID}`]);

  const calls: string[] = [];
  const apiFetcher = async (url: string) => {
    calls.push(url);
    const body = url.includes("/channels?")
      ? { items: [{ id: ID, snippet: { title: "Tidepool Atlas", description: "About us" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] }
      : url.includes("/playlistItems?")
        ? { items: [{ contentDetails: { videoId: "abcdefghijk" } }] }
        : { items: [{ id: "abcdefghijk", snippet: { title: "T", publishedAt: "2026-08-03T15:00:00Z" }, contentDetails: { duration: "PT8M20S" } }] };
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  };
  const b = await fetchChannel("@tidepool", { apiKey: "k", fetcher: apiFetcher });
  assert.equal(b.source, "youtube-data-api");
  assert.equal(b.videos[0]!.durationSeconds, 500);
  assert.equal(b.channel.about, "About us");
  assert.ok(calls.every((u) => u.startsWith("https://www.googleapis.com/youtube/v3/")));
});

test("key mode: a channel with no public uploads gives an empty list, not an API error (#198)", async () => {
  const apiFetcher = (playlistStatus: number) => async (url: string) => {
    if (url.includes("/channels?"))
      return { ok: true, status: 200, text: async () => JSON.stringify({ items: [{ id: ID, snippet: { title: "Empty" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] }) };
    if (url.includes("/playlistItems?"))
      return { ok: false, status: playlistStatus, text: async () => JSON.stringify({ error: { message: playlistStatus === 404 ? "The playlist cannot be found." : "Quota exceeded." } }) };
    throw new Error(`unexpected call ${url}`);
  };
  const s = await fetchChannel("@empty", { apiKey: "k", fetcher: apiFetcher(404) });
  assert.equal(s.videos.length, 0);
  assert.equal(s.channel.title, "Empty");
  await assert.rejects(fetchChannel("@empty", { apiKey: "k", fetcher: apiFetcher(403) }), /HTTP 403/);

  // A 404 on a later page is a real error, not an empty channel.
  const laterPage = async (url: string) => {
    if (url.includes("/channels?"))
      return { ok: true, status: 200, text: async () => JSON.stringify({ items: [{ id: ID, snippet: { title: "Empty" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] }) };
    if (url.includes("/playlistItems?") && !url.includes("pageToken="))
      return { ok: true, status: 200, text: async () => JSON.stringify({ items: [], nextPageToken: "p2" }) };
    return { ok: false, status: 404, text: async () => JSON.stringify({ error: { message: "The playlist cannot be found." } }) };
  };
  await assert.rejects(fetchChannel("@empty", { apiKey: "k", fetcher: laterPage }), /HTTP 404/);
});

// A key must not see less of the channel than no key: the uploads list is read to the same depth, the whole history
// up to 2000 videos (#196). Here a channel with 120 uploads, served 50 to a page.
test("key mode lists the whole upload history by default, like no-key mode", async () => {
  const all = Array.from({ length: 120 }, (_, i) => `vid${String(i).padStart(8, "0")}`);
  const apiFetcher = async (url: string) => {
    const u = new URL(url);
    let body: unknown;
    if (u.pathname.endsWith("/channels")) body = { items: [{ id: ID, snippet: { title: "Tidepool Atlas" }, contentDetails: { relatedPlaylists: { uploads: "UUx" } } }] };
    else if (u.pathname.endsWith("/playlistItems")) {
      const start = Number(u.searchParams.get("pageToken") ?? 0);
      const next = start + 50;
      body = { items: all.slice(start, next).map((videoId) => ({ contentDetails: { videoId } })), ...(next < all.length ? { nextPageToken: String(next) } : {}) };
    } else body = { items: u.searchParams.get("id")!.split(",").map((id) => ({ id, snippet: { title: id, publishedAt: "2026-08-03T15:00:00Z" }, contentDetails: { duration: "PT8M20S" } })) };
    return { ok: true, status: 200, text: async () => JSON.stringify(body) };
  };
  const s = await fetchChannel(ID, { apiKey: "k", fetcher: apiFetcher });
  assert.equal(s.videos.length, 120);
  const capped = await fetchChannel(ID, { apiKey: "k", fetcher: apiFetcher, maxVideos: 60 });
  assert.equal(capped.videos.length, 60);
});

test("durations and captions", () => {
  assert.equal(parseIsoDuration("PT1H2M3S"), 3723);
  assert.equal(captionsToText("1\n00:00:01,000 --> 00:00:02,000\nHello <i>there</i>\n\n2\n00:00:02,000 --> 00:00:03,000\nfriend\n"), "Hello there friend");
});

test("a video link or @handle is resolved with one page read; a channel ID needs none", async () => {
  const seen: string[] = [];
  const fetcher = async (url: string) => {
    seen.push(url);
    const body = url.includes("/feeds/") ? FEED : url.includes("watch?v=") ? `{"channelId":"${ID}"}` : `<link rel="canonical" href="https://www.youtube.com/channel/${ID}">`;
    return { ok: true, status: 200, text: async () => body };
  };
  await fetchChannel("https://youtu.be/abcdefghijk", { fetcher });
  assert.deepEqual(seen, ["https://www.youtube.com/watch?v=abcdefghijk", `https://www.youtube.com/feeds/videos.xml?channel_id=${ID}`]);
  seen.length = 0;
  await fetchChannel("@tidepool", { fetcher });
  assert.equal(seen[0], "https://www.youtube.com/@tidepool");
  seen.length = 0;
  await fetchChannel(ID, { fetcher });
  assert.equal(seen.length, 1);
});

test("without a key the About text is read from the public channel page (#51)", async () => {
  const { parseChannelAbout } = await import("../src/ingest/youtube.ts");
  const about = "Tidepool Atlas explains the sea, one question at a time.\nWritten and narrated by Mara Lind (a fictional host).";
  const page = `<link rel="canonical" href="https://www.youtube.com/channel/${ID}"><script>var ytInitialData = {"metadata":{"channelMetadataRenderer":{"title":"Tidepool Atlas","description":${JSON.stringify(about)},"externalId":"${ID}"}}};</script>`;
  assert.equal(parseChannelAbout(page), about);
  assert.equal(parseChannelAbout("<html>no data</html>"), undefined);

  // A handle: the page is already read to find the channel ID, so the About text costs no extra request.
  const seen: string[] = [];
  const fetcher = async (url: string) => (seen.push(url), { ok: true, status: 200, text: async () => (url.includes("/feeds/") ? FEED : page) });
  const a = await fetchChannel("@tidepool", { fetcher });
  assert.equal(a.channel.about, about);
  assert.equal(seen.length, 2);

  // A channel ID: one more page, read only when asked (always, with the real fetcher).
  seen.length = 0;
  const b = await fetchChannel(ID, { fetcher, about: true });
  assert.equal(b.channel.about, about);
  assert.deepEqual(seen, [`https://www.youtube.com/feeds/videos.xml?channel_id=${ID}`, `https://www.youtube.com/channel/${ID}`]);

  // A refused channel page leaves the About text unknown and the check goes on.
  const refused = async (url: string) => (url.includes("/feeds/") ? { ok: true, status: 200, text: async () => FEED } : { ok: false, status: 429, text: async () => "" });
  const c = await fetchChannel(ID, { fetcher: refused, about: true });
  assert.equal(c.channel.about, undefined);
  assert.equal(c.videos.length, 1);
});
