import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appCard, appPage, appPath, homePage, privacyPath, proseArticle } from "./components.mjs";
import { markdownToHtml } from "./markdown.mjs";

const SOURCE_DIR = dirname(fileURLToPath(import.meta.url));
const ROLES_SCRIPT = "/assets/js/roles.js";
const NOT_FOUND_BODY = "# Page not found\n\nThat address doesn't lead anywhere. Head back to the [home page](/).";

function readJson(name) {
  return JSON.parse(readFileSync(join(SOURCE_DIR, name), "utf8"));
}

function readContent(appId, name) {
  return readFileSync(join(SOURCE_DIR, "content", appId, name), "utf8");
}

export function loadSite() {
  return { site: readJson("site.json"), apps: readJson("apps.json") };
}

function appPages(app) {
  return [
    {
      path: appPath(app),
      title: app.name,
      description: app.description,
      body: appPage(app, markdownToHtml(readContent(app.id, "description.md"))),
    },
    {
      path: privacyPath(app),
      title: app.privacyTitle,
      description: app.privacyDescription,
      body: proseArticle(markdownToHtml(readContent(app.id, "privacy.md"))),
    },
  ];
}

export function buildPages({ site, apps }) {
  return [
    { path: "/", title: site.homeTitle, scripts: [ROLES_SCRIPT], body: homePage(site, apps) },
    ...apps.flatMap(appPages),
    { path: "/404.html", title: "Page not found", body: proseArticle(markdownToHtml(NOT_FOUND_BODY)) },
  ];
}

export { appCard };
