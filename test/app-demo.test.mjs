import assert from "node:assert/strict";
import { test } from "node:test";
import { startLoop } from "../assets/js/app-demo.js";

test("starting the loop plays the clip", () => {
  const video = { played: false, play() { this.played = true; return Promise.resolve(); } };
  startLoop(video);
  assert.equal(video.played, true);
});

test("a browser that refuses to play leaves the poster showing without an error", async () => {
  const video = { play: () => Promise.reject(new Error("blocked")) };
  startLoop(video);
  await new Promise((resolve) => setImmediate(resolve));
});

test("a browser whose play returns nothing is tolerated", () => {
  startLoop({ play() {} });
});
