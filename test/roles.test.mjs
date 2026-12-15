import assert from "node:assert/strict";
import { test } from "node:test";
import { erasedPrefixes, hesitation, humanDelay, typedPrefixes } from "../assets/js/roles.js";
import { spokenList } from "../src/components.mjs";

test("typing a word reveals one more letter at a time", () => {
  assert.deepEqual(typedPrefixes("apps"), ["a", "ap", "app", "apps"]);
});

test("erasing a word removes one letter at a time down to empty", () => {
  assert.deepEqual(erasedPrefixes("apps"), ["app", "ap", "a", ""]);
});

test("a one-letter word types and erases in a single step", () => {
  assert.deepEqual(typedPrefixes("a"), ["a"]);
  assert.deepEqual(erasedPrefixes("a"), [""]);
});

test("an empty word has nothing to type or erase", () => {
  assert.deepEqual(typedPrefixes(""), []);
  assert.deepEqual(erasedPrefixes(""), []);
});

test("a spoken list joins with commas and a final 'and'", () => {
  assert.equal(spokenList(["apps", "games", "tools"]), "apps, games and tools");
  assert.equal(spokenList(["apps", "games"]), "apps and games");
  assert.equal(spokenList(["apps"]), "apps");
  assert.equal(spokenList([]), "");
});

test("a human delay stays within the jitter band around the base", () => {
  assert.equal(humanDelay(100, 0.5, () => 0.5), 100);
  assert.equal(humanDelay(100, 0.5, () => 0), 50);
  assert.equal(humanDelay(100, 0.5, () => 1), 150);
});

test("a human delay with no jitter is exactly the base", () => {
  assert.equal(humanDelay(120, 0, () => 0.9), 120);
});

test("real random delays never leave the band", () => {
  for (let run = 0; run < 500; run += 1) {
    const delay = humanDelay(140, 0.45);
    assert.ok(delay >= 77 && delay <= 203, `delay ${delay} out of band`);
  }
});

test("a hesitation happens only on the lowest random values", () => {
  assert.equal(hesitation(() => 0.01), 260);
  assert.equal(hesitation(() => 0.5), 0);
});
