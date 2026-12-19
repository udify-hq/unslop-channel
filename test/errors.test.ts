import assert from "node:assert/strict";
import { test } from "node:test";
import { errorText } from "../src/errors.ts";

// Node's fetch throws a bare TypeError("fetch failed") when the connection drops; the cause holds the reason (#194).
test("a dropped connection reads as a plain network problem, with the cause", () => {
  const err = new TypeError("fetch failed", { cause: Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }) });
  const text = errorText(err);
  assert.doesNotMatch(text, /^fetch failed$/);
  assert.match(text, /Could not reach YouTube/);
  assert.match(text, /ECONNRESET/);
  assert.match(text, /run the check again/);
});

test("a timeout without a code still names its cause", () => {
  const err = new TypeError("fetch failed", { cause: new Error("Connect Timeout Error") });
  assert.match(errorText(err), /Connect Timeout Error/);
});

test("other errors keep their own message", () => {
  assert.equal(errorText(new Error("No YouTube channel found for @x.")), "No YouTube channel found for @x.");
  assert.equal(errorText("plain"), "plain");
});
