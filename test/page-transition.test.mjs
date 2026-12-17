import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isOverlayClick, originOfActivation, revealCenter, shouldAnimate, styleOf } from "../assets/js/page-transition.js";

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

describe("when a page change animates", () => {
  test("a page's style is its theme class, or none", () => {
    assert.equal(styleOf(["theme-dominoes"]), "theme-dominoes");
    assert.equal(styleOf(["other", "theme-dominoes"]), "theme-dominoes");
    assert.equal(styleOf([]), "");
  });

  test("arriving at a page with a different style animates, in either direction", () => {
    assert.equal(shouldAnimate("", "theme-dominoes"), true);
    assert.equal(shouldAnimate("theme-dominoes", ""), true);
    assert.equal(shouldAnimate("theme-other", "theme-dominoes"), true);
  });

  test("moving between pages that share a style does not", () => {
    assert.equal(shouldAnimate("theme-dominoes", "theme-dominoes"), false);
    assert.equal(shouldAnimate("", ""), false);
  });
});

describe("clicks while a page transition plays", () => {
  const root = { tag: "html" };

  test("a click that lands on the root element is a click on the transition's snapshots", () => {
    assert.equal(isOverlayClick(root, root), true);
  });

  test("a click that lands on a link or any other element is a normal click", () => {
    assert.equal(isOverlayClick({ tag: "a" }, root), false);
  });
});
