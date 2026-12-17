import assert from "node:assert/strict";
import { statSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { cacheHeadersFor, contentTypeFor, injectReloadScript, parseRange, resolveRequestFile } from "../dev.mjs";

const ROOT = "/site";
const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("the root and directory addresses map to their index page", () => {
  assert.equal(resolveRequestFile(ROOT, "/"), join(ROOT, "index.html"));
  assert.equal(resolveRequestFile(ROOT, "/apps/mexican-train/"), join(ROOT, "apps/mexican-train/index.html"));
});

test("a file address maps to that file and ignores the query and fragment", () => {
  assert.equal(resolveRequestFile(ROOT, "/assets/css/site.css?v=2#x"), join(ROOT, "assets/css/site.css"));
});

test("paths that climb out of the root are refused", () => {
  assert.equal(resolveRequestFile(ROOT, "/../secret"), null);
  assert.equal(resolveRequestFile(ROOT, "/assets/../../secret"), null);
  assert.equal(resolveRequestFile(ROOT, "/%2e%2e/secret"), null);
});

test("hidden files and folders such as .git are refused", () => {
  assert.equal(resolveRequestFile(ROOT, "/.git/config"), null);
  assert.equal(resolveRequestFile(ROOT, "/apps/.env"), null);
});

test("a malformed escape sequence is refused instead of throwing", () => {
  assert.equal(resolveRequestFile(ROOT, "/%E0%A4%A"), null);
});

test("content types come from the extension, with a safe fallback", () => {
  assert.equal(contentTypeFor("a.css"), "text/css; charset=utf-8");
  assert.equal(contentTypeFor("A.WOFF2"), "font/woff2");
  assert.equal(contentTypeFor("app-ads.txt"), "text/plain; charset=utf-8");
  assert.equal(contentTypeFor("mystery.xyz"), "application/octet-stream");
});

test("the reload script is added just before the closing body tag", () => {
  const injected = injectReloadScript("<html><body><p>hi</p></body></html>");
  assert.match(injected, /<p>hi<\/p><script>[\s\S]*new EventSource\("\/__reload"\)[\s\S]*<\/script>\n<\/body><\/html>$/);
});

test("a page without a body tag still receives the reload script", () => {
  assert.match(injectReloadScript("<p>hi</p>"), /<p>hi<\/p><script>/);
});

test("a byte range is read as start and end, clamped to the file size", () => {
  assert.deepEqual(parseRange("bytes=0-99", 1000), { start: 0, end: 99 });
  assert.deepEqual(parseRange("bytes=900-5000", 1000), { start: 900, end: 999 });
});

test("an open-ended range runs to the end of the file", () => {
  assert.deepEqual(parseRange("bytes=0-", 1000), { start: 0, end: 999 });
});

test("a suffix range asks for the last bytes", () => {
  assert.deepEqual(parseRange("bytes=-100", 1000), { start: 900, end: 999 });
  assert.deepEqual(parseRange("bytes=-5000", 1000), { start: 0, end: 999 });
});

test("missing, malformed or unsatisfiable ranges give nothing", () => {
  assert.equal(parseRange(undefined, 1000), null);
  assert.equal(parseRange("items=0-5", 1000), null);
  assert.equal(parseRange("bytes=-", 1000), null);
  assert.equal(parseRange("bytes=1000-1200", 1000), null);
  assert.equal(parseRange("bytes=50-10", 1000), null);
});

test("pages are always revalidated and other files are cached by their modified time", () => {
  assert.deepEqual(cacheHeadersFor(join(REPO_ROOT, "index.html")), { "Cache-Control": "no-cache" });
  const stylesheet = join(REPO_ROOT, "assets/css/site.css");
  assert.equal(cacheHeadersFor(stylesheet)["Last-Modified"], statSync(stylesheet).mtime.toUTCString());
});

test("the reload script refreshes styles and scripts before reloading the page", () => {
  assert.match(injectReloadScript("<body></body>"), /cache: "reload"[\s\S]*location\.reload\(\)/);
});

test("a hidden tab closes its reload stream and a shown tab reconnects, so open tabs never exhaust the browser's connections", () => {
  const injected = injectReloadScript("<body></body>");
  assert.match(injected, /visibilitychange/);
  assert.match(injected, /stream\?\.close\(\)/);
  assert.match(injected, /document\.hidden \? disconnect\(\) : connect\(\)/);
});

test("the page reloads only when the reported version differs from the one it last saw", () => {
  assert.match(injectReloadScript("<body></body>"), /seenVersion !== null && seenVersion !== data/);
});
