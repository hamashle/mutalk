import assert from "node:assert/strict";
import test from "node:test";
import { prepareSpeechText } from "../src/text.js";

test("prepareSpeechText makes Discord-specific text readable", () => {
  assert.equal(
    prepareSpeechText(
      "  <@123> これ見て https://example.com <#456> <:wave:789> ",
      160,
    ),
    "メンション これ見て URL チャンネル wave",
  );
});

test("prepareSpeechText limits the spoken length", () => {
  assert.equal(prepareSpeechText("あいうえお", 3), "あいう");
});
