import assert from "node:assert/strict";
import { test } from "node:test";
import { clampIndex, indexAtScroll } from "../assets/js/app-carousel.js";

test("an index stays inside the slides", () => {
  assert.equal(clampIndex(-1, 6), 0);
  assert.equal(clampIndex(0, 6), 0);
  assert.equal(clampIndex(3, 6), 3);
  assert.equal(clampIndex(6, 6), 5);
  assert.equal(clampIndex(99, 6), 5);
});

test("the slide nearest the scroll position is the current one", () => {
  assert.equal(indexAtScroll(0, 322), 0);
  assert.equal(indexAtScroll(150, 322), 0);
  assert.equal(indexAtScroll(170, 322), 1);
  assert.equal(indexAtScroll(644, 322), 2);
  assert.equal(indexAtScroll(1500, 322), 5);
});

test("a zero step does not divide by zero", () => {
  assert.equal(indexAtScroll(500, 0), 0);
});
