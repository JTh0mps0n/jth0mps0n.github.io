import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { filePathFor, renderSite } from "../build.mjs";
import { loadSite } from "../src/pages.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

test("the committed pages match a fresh build (run `npm run build` if this fails)", () => {
  for (const { path, html } of renderSite(loadSite())) {
    const file = filePathFor(REPO_ROOT, path);
    assert.ok(existsSync(file), `${path} has not been built`);
    assert.equal(readFileSync(file, "utf8"), html, `${path} is out of date`);
  }
});
