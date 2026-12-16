/**
 * The channel's profile picture in the panel's channel card. The youtube.com tab answers the
 * avatar it already shows as a data: URL; the panel accepts nothing else.
 */
import { test } from "node:test";
import assert from "node:assert";
import {
  activeTabAvatar,
  answerAvatar,
  AVATAR_MAX_BYTES,
  AVATAR_TYPE,
  avatarSizedUrl,
  isAvatarDataUrl,
  isAvatarUrl,
  samePage,
  type AvatarPageDeps,
} from "../extension/channel-avatar-core.ts";

const PAGE = "https://www.youtube.com/@FictionalChannel";
const SRC = "https://yt3.googleusercontent.com/abcDEF123=s160-c-k-c0x00ffffff-no-rj";
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);
const me = { id: "ext-id" };

function deps(overrides: Partial<AvatarPageDeps> = {}): AvatarPageDeps & { fetched: string[]; inits: (RequestInit | undefined)[] } {
  const fetched: string[] = [];
  const inits: (RequestInit | undefined)[] = [];
  return {
    fetched,
    inits,
    href: () => PAGE,
    avatarSrc: () => SRC,
    fetchFn: async (url, init) => {
      fetched.push(url);
      inits.push(init);
      return new Response(JPEG, { headers: { "content-type": "image/jpeg" } });
    },
    sleep: async () => undefined,
    ...overrides,
  };
}

test("only https pictures on YouTube's avatar hosts are fetched", () => {
  assert.equal(isAvatarUrl(SRC), true);
  assert.equal(isAvatarUrl("https://yt3.ggpht.com/ytc/abc=s48-c-k-c0x00ffffff-no-rj"), true);
  for (const bad of [
    "http://yt3.ggpht.com/a",
    "https://yt3.ggpht.com.evil.example/a",
    "https://user@yt3.ggpht.com/a",
    "https://yt3.ggpht.com:8443/a",
    "https://i.ytimg.com/vi/x/default.jpg",
    "https://evil.example/a.jpg",
    "data:image/png;base64,AAAA",
    "",
  ]) {
    assert.equal(isAvatarUrl(bad), false, bad);
  }
});

test("the size suffix is replaced with a small square", () => {
  assert.equal(avatarSizedUrl(SRC), "https://yt3.googleusercontent.com/abcDEF123=s72-c-k-c0x00ffffff-no-rj");
  assert.equal(avatarSizedUrl("https://yt3.ggpht.com/abc"), "https://yt3.ggpht.com/abc");
});

test("a watch page with an added time key is the same page; another video or channel is not", () => {
  assert.equal(samePage("https://www.youtube.com/watch?v=abc&t=12", "https://www.youtube.com/watch?v=abc"), true);
  assert.equal(samePage(`${PAGE}/`, PAGE), true);
  assert.equal(samePage("https://www.youtube.com/watch?v=abd", "https://www.youtube.com/watch?v=abc"), false);
  assert.equal(samePage("https://www.youtube.com/@Other", PAGE), false);
});

test("the tab answers the avatar it shows as a data: URL, fetched without cookies", async () => {
  const page = deps();
  const answer = await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", page);
  assert.deepEqual(answer, { avatar: `data:image/jpeg;base64,${Buffer.from(JPEG).toString("base64")}` });
  assert.deepEqual(page.fetched, [avatarSizedUrl(SRC)]);
  assert.equal(page.inits[0]?.credentials, "omit");
});

test("other message types, other senders and a page that moved on get no answer and no fetch", async () => {
  const page = deps();
  assert.equal(await answerAvatar({ type: "other", url: PAGE }, me, "ext-id", page), undefined);
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, { id: "someone-else" }, "ext-id", page), undefined);
  assert.equal(await answerAvatar({ type: AVATAR_TYPE }, me, "ext-id", page), undefined);
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: "https://www.youtube.com/@Other" }, me, "ext-id", page), undefined);
  assert.deepEqual(page.fetched, []);
});

test("an avatar on another host is not fetched", async () => {
  const page = deps({ avatarSrc: () => "https://evil.example/a.jpg" });
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", page), undefined);
  assert.deepEqual(page.fetched, []);
});

test("the tab waits for an avatar that loads late, then gives up", async () => {
  let looks = 0;
  const late = deps({ avatarSrc: () => (++looks < 3 ? undefined : SRC) });
  assert.ok(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", late));
  looks = 0;
  const never = deps({ avatarSrc: () => { looks += 1; return undefined; } });
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", never), undefined);
  assert.ok(looks > 1 && looks < 20, `looked ${looks} times`);
});

test("a non-image, failed or oversized response is not answered", async () => {
  const html = deps({ fetchFn: async () => new Response("<html>", { headers: { "content-type": "text/html" } }) });
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", html), undefined);
  const failed = deps({ fetchFn: async () => new Response(JPEG, { status: 404, headers: { "content-type": "image/jpeg" } }) });
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", failed), undefined);
  const big = deps({ fetchFn: async () => new Response(new Uint8Array(AVATAR_MAX_BYTES + 1), { headers: { "content-type": "image/jpeg" } }) });
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", big), undefined);
  const offline = deps({ fetchFn: async () => { throw new TypeError("network"); } });
  assert.equal(await answerAvatar({ type: AVATAR_TYPE, url: PAGE }, me, "ext-id", offline), undefined);
});

test("the panel accepts only a base64 image data: URL", () => {
  assert.equal(isAvatarDataUrl("data:image/jpeg;base64,/9j/4AAQ"), true);
  for (const bad of [
    "https://yt3.ggpht.com/a",
    "data:text/html;base64,PGh0bWw+",
    "data:image/svg+xml;base64,PHN2Zz4=",
    'data:image/png;base64,AAAA")',
    "javascript:alert(1)",
    undefined,
    42,
  ]) {
    assert.equal(isAvatarDataUrl(bad), false, String(bad));
  }
});

test("the panel asks the active tab only while it is still on the same page", async () => {
  const sent: unknown[] = [];
  const api = (tabUrl: string, answer: unknown) => ({
    tabs: {
      query: async () => [{ id: 7, url: tabUrl }],
      sendMessage: async (_id: number, message: unknown) => {
        sent.push(message);
        return answer;
      },
    },
  });
  const avatar = "data:image/jpeg;base64,/9j/4AAQ";
  assert.equal(await activeTabAvatar(api(PAGE, { avatar }), PAGE), avatar);
  assert.deepEqual(sent, [{ type: AVATAR_TYPE, url: PAGE }]);
  assert.equal(await activeTabAvatar(api("https://www.youtube.com/@Other", { avatar }), PAGE), undefined);
  assert.equal(await activeTabAvatar(api(PAGE, { avatar: "https://evil.example/a.jpg" }), PAGE), undefined);
  assert.equal(await activeTabAvatar(api(PAGE, undefined), PAGE), undefined);
  const noScript = { tabs: { query: async () => [{ id: 7, url: PAGE }], sendMessage: async () => { throw new Error("Receiving end does not exist"); } } };
  assert.equal(await activeTabAvatar(noScript, PAGE), undefined);
});
