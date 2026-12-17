import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { originOfActivation, revealCenter } from "../assets/js/page-transition.js";

describe("where the next page grows from", () => {
  test("a mouse or touch click grows from the click", () => {
    assert.deepEqual(originOfActivation({ clientX: 120, clientY: 340, detail: 1 }, { left: 0, top: 0, width: 10, height: 10 }), { x: 120, y: 340 });
  });

  test("a key press grows from the middle of the link", () => {
    assert.deepEqual(originOfActivation({ clientX: 0, clientY: 0, detail: 0 }, { left: 100, top: 200, width: 60, height: 40 }), { x: 130, y: 220 });
  });

  test("a remembered origin becomes pixel positions", () => {
    assert.deepEqual(revealCenter(JSON.stringify({ x: 120.4, y: 340.6 })), { x: "120px", y: "341px" });
  });

  test("with nothing remembered, or something unreadable, it grows from the middle", () => {
    const middle = { x: "50%", y: "50%" };
    assert.deepEqual(revealCenter(null), middle);
    assert.deepEqual(revealCenter("not json"), middle);
    assert.deepEqual(revealCenter(JSON.stringify({ x: "a", y: 3 })), middle);
  });
});
