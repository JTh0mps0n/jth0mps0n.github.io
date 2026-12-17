import assert from "node:assert/strict";
import { test } from "node:test";
import { followVisibility, startDemo, stopDemo } from "../assets/js/app-cards.js";

function fakeCard() {
  const classes = new Set();
  return { classes, classList: { add: (name) => classes.add(name), remove: (name) => classes.delete(name) } };
}

function fakeVideo(playResult = Promise.resolve()) {
  return { currentTime: 3.2, paused: true, play() { this.paused = false; return playResult; }, pause() { this.paused = true; } };
}

test("starting the demo rewinds the clip, plays it and marks the card as playing", () => {
  const card = fakeCard();
  const video = fakeVideo();
  startDemo(card, video);
  assert.equal(video.currentTime, 0);
  assert.equal(video.paused, false);
  assert.ok(card.classes.has("is-playing"));
});

test("stopping the demo pauses the clip and clears the playing mark", () => {
  const card = fakeCard();
  const video = fakeVideo();
  startDemo(card, video);
  stopDemo(card, video);
  video.currentTime = 12;
  stopDemo(card, video);
  assert.equal(video.paused, true);
  assert.equal(video.currentTime, 0);
  assert.ok(!card.classes.has("is-playing"));
});

test("if the browser refuses to play, the card goes back to showing the icon", async () => {
  const card = fakeCard();
  startDemo(card, fakeVideo(Promise.reject(new Error("blocked"))));
  await new Promise((resolve) => setImmediate(resolve));
  assert.ok(!card.classes.has("is-playing"));
});

test("a browser whose play() returns nothing is handled", () => {
  const card = fakeCard();
  const video = { currentTime: 1, play() {}, pause() {} };
  startDemo(card, video);
  assert.ok(card.classes.has("is-playing"));
});

test("scrolling the card into view plays the clip and scrolling away stops it", () => {
  const card = fakeCard();
  const video = fakeVideo();
  followVisibility(card, video, { isIntersecting: true });
  assert.equal(video.paused, false);
  assert.ok(card.classes.has("is-playing"));
  followVisibility(card, video, { isIntersecting: false });
  assert.equal(video.paused, true);
  assert.equal(video.currentTime, 0);
  assert.ok(!card.classes.has("is-playing"));
});
