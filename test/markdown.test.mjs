import assert from "node:assert/strict";
import { test } from "node:test";
import { markdownToHtml } from "../src/markdown.mjs";

test("renders headings by level", () => {
  assert.equal(markdownToHtml("# One\n\n## Two"), "<h1>One</h1>\n<h2>Two</h2>");
});

test("joins consecutive lines into one paragraph", () => {
  assert.equal(markdownToHtml("first line\nsecond line"), "<p>first line second line</p>");
});

test("renders bullet lists and closes them at a blank line", () => {
  assert.equal(markdownToHtml("- a\n- b\n\nafter"), "<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n<p>after</p>");
});

test("renders bold text and links inside paragraphs and list items", () => {
  assert.equal(
    markdownToHtml("- **Bold.** See [the docs](https://example.com/a)."),
    '<ul>\n<li><strong>Bold.</strong> See <a href="https://example.com/a">the docs</a>.</li>\n</ul>',
  );
});

test("escapes HTML in text", () => {
  assert.equal(markdownToHtml("Scan & Score <b>"), "<p>Scan &amp; Score &lt;b&gt;</p>");
});

test("a list directly after a paragraph starts a new block", () => {
  assert.equal(markdownToHtml("intro\n- item"), "<p>intro</p>\n<ul>\n<li>item</li>\n</ul>");
});

test("empty input renders nothing", () => {
  assert.equal(markdownToHtml(""), "");
});
