import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { dominoScatter, dominoTile } from "../src/domino-svg.mjs";

const countOf = (text, pattern) => (text.match(pattern) ?? []).length;

describe("domino tile", () => {
  test("shows one pip per count on each half", () => {
    assert.equal(countOf(dominoTile({ front: 5, rear: 2 }), /<circle/g), 7);
    assert.equal(countOf(dominoTile({ front: 0, rear: 9 }), /<circle/g), 9);
  });

  test("is decoration hidden from assistive technology", () => {
    assert.match(dominoTile({ front: 1, rear: 1 }), /aria-hidden="true"/);
  });
});

describe("domino scatter", () => {
  test("is hidden decoration with several turned tiles", () => {
    const scatter = dominoScatter();
    assert.match(scatter, /aria-hidden="true"/);
    assert.ok(countOf(scatter, /--turn:/g) >= 3);
  });
});
