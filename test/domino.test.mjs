import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { PARKED_ENDS, consistEnds, dominoesOf, pipColor, pipPositions, pipRadiusFraction } from "../assets/js/domino.js";

const MAX_PIPS = 12;
const MIN_CARS = 2;
const MAX_CARS = 5;

describe("pip layouts", () => {
  test("every count from blank to twelve has that many pips, inside the half", () => {
    for (let count = 0; count <= MAX_PIPS; count += 1) {
      const positions = pipPositions(count);
      assert.equal(positions.length, count, `count ${count}`);
      for (const { x, y } of positions) assert.ok(x > 0 && x < 1 && y > 0 && y < 1, `count ${count} at ${x},${y}`);
    }
  });

  test("a count outside blank to twelve has no pips", () => {
    assert.deepEqual(pipPositions(-1), []);
    assert.deepEqual(pipPositions(13), []);
  });

  test("crowded faces use smaller pips", () => {
    assert.ok(pipRadiusFraction(12) < pipRadiusFraction(7));
    assert.ok(pipRadiusFraction(7) < pipRadiusFraction(6));
    assert.equal(pipRadiusFraction(1), pipRadiusFraction(6));
  });

  test("each count from one to twelve has its own pip color; blank is navy", () => {
    const colors = new Set(Array.from({ length: MAX_PIPS }, (_, index) => pipColor(index + 1)));
    assert.equal(colors.size, MAX_PIPS);
    assert.equal(pipColor(0), "#1A2238");
  });
});

describe("train consist", () => {
  test("a trip's train is the same every time it is drawn", () => {
    assert.deepEqual(consistEnds(42), consistEnds(42));
  });

  test("a train has two to five dominoes, each end a count from blank to twelve", () => {
    for (let seed = 0; seed < 200; seed += 1) {
      const ends = consistEnds(seed);
      const cars = ends.length - 1;
      assert.ok(cars >= MIN_CARS && cars <= MAX_CARS, `seed ${seed} has ${cars} cars`);
      for (const end of ends) assert.ok(Number.isInteger(end) && end >= 0 && end <= MAX_PIPS);
    }
  });

  test("different trips pull different trains", () => {
    const trains = new Set(Array.from({ length: 20 }, (_, seed) => consistEnds(seed).join(",")));
    assert.ok(trains.size > 10);
  });

  test("each domino's rear end matches the next domino's front end", () => {
    const dominoes = dominoesOf([6, 12, 3, 9]);
    assert.deepEqual(dominoes, [
      { front: 6, rear: 12 },
      { front: 12, rear: 3 },
      { front: 3, rear: 9 },
    ]);
    assert.deepEqual(dominoesOf(PARKED_ENDS).length, 3);
  });
});
