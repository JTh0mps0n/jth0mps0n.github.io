import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPages, loadSite } from "./src/pages.mjs";
import { renderDocument } from "./src/layout.mjs";

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const GENERATED_PATHS = ["index.html", "404.html", "apps"];

export function renderSite({ site, apps }, year = new Date().getFullYear()) {
  return buildPages({ site, apps }).map((page) => ({
    path: page.path,
    html: renderDocument({ site, page, body: page.body, year }),
  }));
}

export function filePathFor(outputDir, pagePath) {
  const relative = pagePath.endsWith("/") ? `${pagePath}index.html` : pagePath;
  return join(outputDir, relative);
}

export function writeSite(outputDir, rendered) {
  for (const name of GENERATED_PATHS) rmSync(join(outputDir, name), { recursive: true, force: true });
  for (const { path, html } of rendered) {
    const file = filePathFor(outputDir, path);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rendered = renderSite(loadSite());
  writeSite(REPO_ROOT, rendered);
  console.log(`Built ${rendered.length} pages:\n${rendered.map((page) => `  ${page.path}`).join("\n")}`);
}
