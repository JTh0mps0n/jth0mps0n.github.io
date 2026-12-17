import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { appPage, appPath, homePage, privacyPath, proseArticle } from "./components.mjs";
import { markdownToHtml } from "./markdown.mjs";

const SOURCE_DIR = dirname(fileURLToPath(import.meta.url));
const HOME_SCRIPTS = ["/assets/js/roles.js", "/assets/js/app-cards.js"];
const CAROUSEL_SCRIPT = "/assets/js/app-carousel.js";
const DEMO_SCRIPT = "/assets/js/app-demo.js";
const THEMES = {
  dominoes: {
    bodyClass: "theme-dominoes",
    styles: ["/assets/css/theme-dominoes.css"],
    scripts: ["/assets/js/domino-train.js", "/assets/js/bounce-color.js"],
    themeColor: "#FFEAAD",
    decorated: true,
  },
};
const NOT_FOUND_BODY = "# Page not found\n\nThat address doesn't lead anywhere. Head back to the [home page](/).";

function readJson(name) {
  return JSON.parse(readFileSync(join(SOURCE_DIR, name), "utf8"));
}

function readContent(appId, name) {
  return readFileSync(join(SOURCE_DIR, "content", appId, name), "utf8");
}

function readPageContent(appId) {
  return JSON.parse(readContent(appId, "page.json"));
}

export function loadSite() {
  return { site: readJson("site.json"), apps: readJson("apps.json") };
}

function appPages(app) {
  const theme = THEMES[app.theme] ?? {};
  const themed = { scripts: theme.scripts, styles: theme.styles, bodyClass: theme.bodyClass, themeColor: theme.themeColor };
  const appScripts = app.demoVideo ? [CAROUSEL_SCRIPT, DEMO_SCRIPT] : [CAROUSEL_SCRIPT];
  return [
    {
      path: appPath(app),
      title: app.name,
      description: app.description,
      ...themed,
      scripts: [...appScripts, ...(theme.scripts ?? [])],
      body: appPage(app, readPageContent(app.id), { decorated: theme.decorated }),
    },
    {
      path: privacyPath(app),
      title: app.privacyTitle,
      description: app.privacyDescription,
      ...themed,
      body: proseArticle(markdownToHtml(readContent(app.id, "privacy.md")), app),
    },
  ];
}

function cardStyles(apps) {
  return [...new Set(apps.flatMap((app) => THEMES[app.theme]?.styles ?? []))];
}

export function buildPages({ site, apps }) {
  return [
    { path: "/", title: site.homeTitle, scripts: HOME_SCRIPTS, styles: cardStyles(apps), body: homePage(site, apps) },
    ...apps.flatMap(appPages),
    { path: "/404.html", title: "Page not found", body: proseArticle(markdownToHtml(NOT_FOUND_BODY)) },
  ];
}
