import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { backdropColor } from "../assets/js/bounce-color.js";

const SKY = "#FFEAAD";
const GROUND = "#028F76";

describe("the backdrop shown when scrolling past the page ends", () => {
  test("at the top, and when bounced above it, it is the sky", () => {
    assert.equal(backdropColor(0, 2000), SKY);
    assert.equal(backdropColor(-80, 2000), SKY);
  });

  test("in the upper half it stays the sky", () => {
    assert.equal(backdropColor(999, 2000), SKY);
  });

  test("in the lower half, at the bottom and when bounced below it, it is the wave's ground", () => {
    assert.equal(backdropColor(1000, 2000), GROUND);
    assert.equal(backdropColor(2000, 2000), GROUND);
    assert.equal(backdropColor(2090, 2000), GROUND);
  });

  test("a page that fits the screen shows the ground only after bouncing past its end", () => {
    assert.equal(backdropColor(0, 0), GROUND);
  });
});
