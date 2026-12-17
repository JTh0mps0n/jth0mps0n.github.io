import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { isOverlayClick, isPlainNavigationClick, leavesPage, originOfActivation, revealCenter, shouldAnimate, styleOf } from "../assets/js/page-transition.js";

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

describe("which clicks set where the next page grows from", () => {
  const link = { target: "", hasAttribute: () => false };
  const click = (overrides) => ({ button: 0, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...overrides });

  test("a plain left click on a link that opens in this tab does", () => {
    assert.equal(isPlainNavigationClick(click({}), link), true);
  });

  test("a click with a modifier key does not, since it opens elsewhere", () => {
    for (const key of ["ctrlKey", "metaKey", "shiftKey", "altKey"]) assert.equal(isPlainNavigationClick(click({ [key]: true }), link), false, key);
  });

  test("a non-primary button, a new-tab link and a download do not", () => {
    assert.equal(isPlainNavigationClick(click({ button: 1 }), link), false);
    assert.equal(isPlainNavigationClick(click({}), { ...link, target: "_blank" }), false);
    assert.equal(isPlainNavigationClick(click({}), { ...link, hasAttribute: (name) => name === "download" }), false);
  });
});

describe("which links load another page", () => {
  const here = new URL("https://example.test/apps/mexican-train/");

  test("a link to another path loads another page", () => {
    assert.equal(leavesPage(new URL("https://example.test/"), here), true);
    assert.equal(leavesPage(new URL("https://example.test/apps/mexican-train/privacy/"), here), true);
  });

  test("a link to another query on the same path does too", () => {
    assert.equal(leavesPage(new URL("https://example.test/apps/mexican-train/?a=1"), here), true);
  });

  test("a link to a place within this page, such as the skip link, does not", () => {
    assert.equal(leavesPage(new URL("https://example.test/apps/mexican-train/#main"), here), false);
    assert.equal(leavesPage(new URL("https://example.test/apps/mexican-train/"), here), false);
  });
});
