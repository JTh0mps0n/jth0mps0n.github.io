import assert from "node:assert/strict";
import { test } from "node:test";
import { erasedPrefixes, typedPrefixes } from "../assets/js/roles.js";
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
