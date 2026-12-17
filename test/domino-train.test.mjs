import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { TRAIN, WAVE_EDGE, createSchedule, createWaveCurve, distanceBehindEngine, isNearScreen, trainLength, trainSpeed } from "../assets/js/domino-train.js";

const SIZE = { width: 400, height: 300 };
const CLOSE = 0.5;

describe("wave curve", () => {
  const curve = createWaveCurve(WAVE_EDGE, SIZE);

  test("starts at the left drop and ends at the right drop", () => {
    const start = curve.pointAtDistance(0);
    const end = curve.pointAtDistance(curve.length);
    assert.ok(Math.abs(start.x) < CLOSE);
    assert.ok(Math.abs(start.y - SIZE.height * WAVE_EDGE.leftDrop) < CLOSE);
    assert.ok(Math.abs(end.x - SIZE.width) < CLOSE);
    assert.ok(Math.abs(end.y - SIZE.height * WAVE_EDGE.rightDrop) < CLOSE);
  });

  test("is longer than the straight line between its ends", () => {
    assert.ok(curve.length > SIZE.width);
  });

  test("moves left to right at a steady pace", () => {
    let previous = curve.pointAtDistance(0);
    for (let distance = 20; distance <= curve.length; distance += 20) {
      const current = curve.pointAtDistance(distance);
      assert.ok(current.x > previous.x, `x at ${distance}`);
      assert.ok(Math.abs(Math.hypot(current.x - previous.x, current.y - previous.y) - 20) < 1, `step at ${distance}`);
      previous = current;
    }
  });

  test("carries straight on past either end", () => {
    const before = curve.pointAtDistance(-60);
    const start = curve.pointAtDistance(0);
    assert.ok(before.x < start.x);
    assert.ok(Math.abs(Math.hypot(before.x - start.x, before.y - start.y) - 60) < CLOSE);
    assert.equal(before.angle, start.angle);
    const after = curve.pointAtDistance(curve.length + 60);
    assert.ok(after.x > SIZE.width);
  });

  test("tilts downhill positively and uphill negatively", () => {
    assert.ok(curve.pointAtDistance(0).angle > 0);
    assert.ok(curve.pointAtDistance(curve.length * 0.55).angle < 0);
  });
});

describe("train layout", () => {
  test("a longer train is longer by one car and one coupling each", () => {
    const perCar = TRAIN.carWidth * TRAIN.scale + TRAIN.coupling;
    assert.ok(Math.abs(trainLength(3) - trainLength(2) - perCar) < 1e-9);
  });

  test("the engine is first and each car sits one car length behind the last", () => {
    const perCar = TRAIN.carWidth * TRAIN.scale + TRAIN.coupling;
    assert.equal(distanceBehindEngine(0), 0);
    assert.ok(distanceBehindEngine(1) > 0);
    assert.ok(Math.abs(distanceBehindEngine(3) - distanceBehindEngine(2) - perCar) < 1e-9);
  });

  test("the train goes faster on wider screens, within limits", () => {
    assert.equal(trainSpeed(100), TRAIN.minSpeed);
    assert.equal(trainSpeed(100000), TRAIN.maxSpeed);
    assert.ok(trainSpeed(1200) > trainSpeed(500));
  });

  test("pieces are drawn only near the rail", () => {
    const curve = createWaveCurve(WAVE_EDGE, SIZE);
    assert.ok(isNearScreen(0, curve));
    assert.ok(isNearScreen(-TRAIN.edgeMargin, curve));
    assert.ok(!isNearScreen(-TRAIN.edgeMargin * 3, curve));
    assert.ok(!isNearScreen(curve.length + TRAIN.edgeMargin * 3, curve));
  });
});

describe("schedule", () => {
  const railLength = 500;
  const speed = 25;
  const schedule = createSchedule(railLength, speed);

  test("the engine starts off screen and the first trip is trip 0", () => {
    assert.equal(schedule.engineDistance(0), -TRAIN.edgeMargin);
    assert.equal(schedule.trip(0), 0);
  });

  test("the engine advances at the train's speed", () => {
    assert.equal(schedule.engineDistance(2) - schedule.engineDistance(0), 2 * speed);
  });

  test("a trip leaves room for the longest train to clear the rail before the next starts", () => {
    assert.ok(schedule.interval * speed >= railLength + trainLength(TRAIN.maxCars) + 2 * TRAIN.edgeMargin - 1e-9);
    assert.equal(schedule.trip(schedule.interval + 0.1), 1);
    assert.ok(Math.abs(schedule.engineDistance(schedule.interval + 1) - (speed - TRAIN.edgeMargin)) < 1e-6);
  });
});
