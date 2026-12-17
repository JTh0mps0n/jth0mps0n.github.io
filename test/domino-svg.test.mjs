import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { dominoAccents, dominoTile } from "../src/domino-svg.mjs";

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

describe("domino accents", () => {
  test("a section with accents gets turned, placed tiles hidden from assistive technology", () => {
    const accents = dominoAccents("features");
    assert.equal(countOf(accents, /<svg/g), 2);
    assert.equal(countOf(accents, /data-place="/g), 2);
    assert.equal(countOf(accents, /--turn:/g), 2);
    assert.equal(countOf(accents, /aria-hidden="true"/g), 2);
  });

  test("a section without accents gets none", () => {
    assert.equal(dominoAccents("nowhere"), "");
  });
});
