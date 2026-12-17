import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { CHAIN_COUNT, dominoChain, dominoScatter, dominoTile } from "../src/domino-svg.mjs";

const countOf = (text, pattern) => (text.match(pattern) ?? []).length;

describe("domino tile", () => {
  test("shows one pip per count on each half", () => {
    assert.equal(countOf(dominoTile({ front: 5, rear: 2 }), /<circle/g), 7);
    assert.equal(countOf(dominoTile({ front: 0, rear: 12 }), /<circle/g), 12);
  });

  test("is decoration hidden from assistive technology", () => {
    assert.match(dominoTile({ front: 1, rear: 1 }), /aria-hidden="true"/);
  });
});

describe("domino chain", () => {
  test("is a hidden row of tiles", () => {
    const chain = dominoChain(0);
    assert.match(chain, /^<div class="domino-chain" aria-hidden="true">/);
    assert.ok(countOf(chain, /<svg/g) >= 4);
  });

  test("each tile's right half matches the next tile's left half", () => {
    const HALF_WIDTH = 60;
    for (let index = 0; index < CHAIN_COUNT; index += 1) {
      const tiles = dominoChain(index)
        .split("</svg>")
        .filter((tile) => tile.includes("<svg"))
        .map((tile) => {
          const centers = [...tile.matchAll(/<circle cx="([0-9.]+)"/g)].map((match) => Number(match[1]));
          return { left: centers.filter((x) => x < HALF_WIDTH).length, right: centers.filter((x) => x >= HALF_WIDTH).length };
        });
      assert.ok(tiles.length >= 4);
      tiles.slice(0, -1).forEach((tile, position) => assert.equal(tile.right, tiles[position + 1].left, `chain ${index}, tile ${position}`));
    }
  });

  test("an index past the last chain starts over", () => {
    assert.equal(dominoChain(CHAIN_COUNT), dominoChain(0));
  });
});

describe("domino scatter", () => {
  test("is hidden decoration with several turned tiles", () => {
    const scatter = dominoScatter();
    assert.match(scatter, /aria-hidden="true"/);
    assert.ok(countOf(scatter, /--turn:/g) >= 3);
  });
});
