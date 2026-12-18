import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, before, describe, test } from "node:test";
import { fileURLToPath } from "node:url";
import { filePathFor, renderSite, writeSite } from "../build.mjs";
import { escapeHtml } from "../src/html.mjs";
import { loadSite } from "../src/pages.mjs";

const REPO_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const APP_ADS_LINE = "google.com, pub-7379095069323956, DIRECT, f08c47fec0942fa0";
const REQUIRED_PATHS = ["/", "/404.html", "/apps/mexican-train/", "/apps/mexican-train/privacy/"];
const ATTRIBUTE_LINKS = /(?:href|src|poster)="([^"]+)"/g;
const EXTERNAL = /^(?:https?:|mailto:|data:|#)/;

function resolveLocal(outputDir, link) {
  const path = link.split("#")[0].split("?")[0];
  if (path === "") return null;
  const candidates = [filePathFor(outputDir, path), join(REPO_ROOT, path)];
  if (path.endsWith("/")) candidates.push(join(REPO_ROOT, path, "index.html"));
  return candidates.find(existsSync) ?? null;
}

describe("built site", () => {
  let outputDir;
  let data;
  let pages;

  before(() => {
    outputDir = mkdtempSync(join(tmpdir(), "site-"));
    data = loadSite();
    pages = renderSite(data);
    writeSite(outputDir, pages);
  });

  after(() => rmSync(outputDir, { recursive: true, force: true }));

  test("produces every required page", () => {
    for (const path of REQUIRED_PATHS) {
      assert.ok(existsSync(filePathFor(outputDir, path)), `missing page ${path}`);
    }
  });

  test("every internal link and asset resolves to a file", () => {
    for (const { path, html } of pages) {
      for (const [, link] of html.matchAll(ATTRIBUTE_LINKS)) {
        if (EXTERNAL.test(link)) continue;
        assert.ok(resolveLocal(outputDir, link), `${path} links to missing ${link}`);
      }
    }
  });

  test("no page carries leftover front matter", () => {
    for (const { path, html } of pages) assert.doesNotMatch(html, /<p>---|<p>layout:/, `${path} has front matter text`);
  });

  test("each page has a title, description and canonical address on the site", () => {
    for (const { path, html } of pages) {
      assert.match(html, /<title>[^<]+<\/title>/, `${path} title`);
      assert.match(html, /<meta name="description" content="[^"]+">/, `${path} description`);
      assert.ok(html.includes(`<link rel="canonical" href="${data.site.url}${path}">`), `${path} canonical`);
    }
  });

  test("the home page lists every app as a card and loads the roles script", () => {
    const home = readFileSync(filePathFor(outputDir, "/"), "utf8");
    for (const app of data.apps) {
      assert.ok(home.includes(`href="/apps/${app.id}/"`), `no card for ${app.id}`);
    }
    assert.ok(home.includes('<script type="module" src="/assets/js/roles.js"></script>'));
    assert.ok(home.includes(`data-roles="${data.site.home.roles.join(",")}"`));
  });

  test("the hero heading reads as one sentence to screen readers while the word is typed", () => {
    const home = readFileSync(filePathFor(outputDir, "/"), "utf8");
    assert.match(home, /<h1 aria-label="I make apps, games and tools">/);
    assert.match(home, /class="roles"[^>]*aria-hidden="true"/);
    assert.doesNotMatch(home, /people enjoy using/);
  });

  test("an app card plays its demo clip only when the app has one", () => {
    const [app] = data.apps;
    const card = (override) => renderSite({ ...data, apps: [{ ...app, ...override }] }).find((page) => page.path === "/").html;
    const withClip = card({});
    assert.match(withClip, /<span class="phone">[\s\S]*<video class="phone__video" src="\/assets\/video\/mexican-train\/demo\.mp4" poster="\/assets\/video\/mexican-train\/poster\.jpg" muted loop playsinline/);
    assert.ok(withClip.includes('src="/assets/js/app-cards.js"'));
    assert.match(withClip, /class="app-card app-card--demo app-card--dominoes"/);
    assert.match(withClip, /--screen: #FDE7A1;/);
    assert.match(withClip, /<li class="scroller__item scroller__item--wide">/);
    assert.doesNotMatch(card({ demoVideo: "", demoPoster: "" }), /<video|app-card--demo|scroller__item--wide/);
  });

  test("an app without a store URL shows a disabled button, and with one links to it", () => {
    const [app] = data.apps;
    const without = renderSite({ ...data, apps: [{ ...app, appStoreUrl: "" }] }).find((page) => page.path === `/apps/${app.id}/`);
    assert.match(without.html, /button-disabled/);
    const withUrl = renderSite({ ...data, apps: [{ ...app, appStoreUrl: "https://apps.apple.com/app/id1" }] }).find((page) => page.path === `/apps/${app.id}/`);
    assert.match(withUrl.html, /href="https:\/\/apps\.apple\.com\/app\/id1"/);
    assert.doesNotMatch(withUrl.html, /button-disabled/);
  });

  test("an app's title breaks onto its own lines on the card and the page, while still reading as one name", () => {
    const [app] = data.apps;
    const title = /Mexican Train <span class="title-line">Scan &amp; Score<\/span>/;
    assert.match(readFileSync(filePathFor(outputDir, "/"), "utf8"), new RegExp(`<strong class="app-card__name">${title.source}`));
    assert.match(readFileSync(filePathFor(outputDir, `/apps/${app.id}/`), "utf8"), new RegExp(`<h1>${title.source}`));
  });

  test("the app page shows the description and specs, a feature carousel and a data note", () => {
    const [app] = data.apps;
    const content = JSON.parse(readFileSync(join(REPO_ROOT, `src/content/${app.id}/page.json`), "utf8"));
    const html = readFileSync(filePathFor(outputDir, `/apps/${app.id}/`), "utf8");
    assert.match(html, /<h1>Mexican Train <span class="title-line">Scan &amp; Score<\/span><\/h1>/);
    assert.ok(html.includes(escapeHtml(app.description)), "description missing");
    for (const spec of content.specs) assert.ok(html.includes(`<dt>${spec.label}</dt><dd>${escapeHtml(spec.value)}</dd>`), `spec missing: ${spec.label}`);
    assert.match(html, /<section class="app-block" aria-labelledby="app-data">[\s\S]*href="\/apps\/mexican-train\/privacy\/"/);
  });

  test("the feature carousel has one labelled slide per feature, with its screen and numbered count", () => {
    const [app] = data.apps;
    const { features } = JSON.parse(readFileSync(join(REPO_ROOT, `src/content/${app.id}/page.json`), "utf8"));
    const html = readFileSync(filePathFor(outputDir, `/apps/${app.id}/`), "utf8");
    const total = features.items.length;
    assert.equal(html.split('role="group" aria-roledescription="slide"').length - 1, total);
    assert.match(html, /<section class="app-block app-carousel" aria-labelledby="app-features" aria-roledescription="carousel">/);
    features.items.forEach((item, index) => {
      assert.ok(html.includes(`aria-label="${index + 1} of ${total}"`), `slide ${index + 1} label`);
      assert.ok(html.includes(`<h3>${escapeHtml(item.title)}</h3>`), `slide title: ${item.title}`);
      for (const image of item.images ?? [item.image]) {
        assert.ok(html.includes(`/assets/img/apps/${app.id}/screens/${image}.jpg`), `slide image: ${image}`);
        assert.ok(existsSync(join(REPO_ROOT, "assets/img/apps", app.id, "screens", `${image}.jpg`)), `image file: ${image}`);
      }
    });
    assert.ok(html.includes("01 / 06"), "count is zero-padded");
    assert.match(html, /<div class="app-carousel__bar" hidden>/);
    assert.ok(html.includes('src="/assets/js/app-carousel.js"'));
  });

  test("an app with a theme gets its body class, stylesheet, scripts, browser color and dominoes", () => {
    const [app] = data.apps;
    assert.equal(app.theme, "dominoes");
    const html = readFileSync(filePathFor(outputDir, `/apps/${app.id}/`), "utf8");
    assert.match(html, /<body class="theme-dominoes">/);
    assert.ok(html.includes('<link rel="stylesheet" href="/assets/css/theme-dominoes.css">'));
    assert.ok(html.includes('src="/assets/js/domino-train.js"'));
    assert.match(html, /<meta name="theme-color" content="#FFEAAD">/);
    assert.ok(!html.includes("domino-chain"));
    for (const place of ["hero", "hero-right", "features-top", "features-side", "data", "links"]) assert.ok(html.includes(`data-place="${place}"`), place);
  });

  test("the privacy policy shares the app's theme and links back to the app page", () => {
    const [app] = data.apps;
    const html = readFileSync(filePathFor(outputDir, `/apps/${app.id}/privacy/`), "utf8");
    assert.match(html, /<body class="theme-dominoes">/);
    assert.ok(html.includes('<link rel="stylesheet" href="/assets/css/theme-dominoes.css">'));
    assert.ok(html.includes('src="/assets/js/domino-train.js"'));
    assert.match(html, new RegExp(`<a class="prose__back mono" href="/apps/${app.id}/">`));
  });

  test("the app page links to the feedback form", () => {
    const [app] = data.apps;
    const html = readFileSync(filePathFor(outputDir, `/apps/${app.id}/`), "utf8");
    assert.ok(html.includes(`<a href="${app.feedbackUrl}">Feedback`));
  });

  test("on wide screens every second slide mirrors the first: the phone moves to the other side", () => {
    const stylesheet = readFileSync(join(REPO_ROOT, "assets/css/site.css"), "utf8");
    assert.match(stylesheet, /\.app-slide:nth-child\(even\) \{ grid-template-columns: 1fr 300px; \}/);
    assert.match(stylesheet, /\.app-slide:nth-child\(even\) \.app-slide__art \{ order: 2; \}/);
  });

  test("every page opts in to page transitions, so a link between any two pages animates", () => {
    const stylesheet = readFileSync(join(REPO_ROOT, "assets/css/site.css"), "utf8");
    assert.match(stylesheet, /@view-transition\s*\{\s*navigation:\s*auto;\s*\}/);
    for (const path of ["/", "/apps/mexican-train/", "/apps/mexican-train/privacy/", "/404.html"]) {
      const html = readFileSync(filePathFor(outputDir, path), "utf8");
      assert.ok(html.includes('href="/assets/css/site.css"'), `${path} loads the stylesheet with the opt-in`);
      assert.ok(html.includes('src="/assets/js/page-transition.js"'), `${path} records where the click came from`);
    }
  });

  test("the home page's app card wears the app's theme without changing the page's own look", () => {
    const html = readFileSync(filePathFor(outputDir, "/"), "utf8");
    assert.ok(html.includes('<link rel="stylesheet" href="/assets/css/theme-dominoes.css">'));
    assert.match(html, /class="app-card app-card--demo app-card--dominoes"/);
  });

  test("pages without a theme keep the site's own look", () => {
    for (const path of ["/", "/404.html"]) {
      const html = readFileSync(filePathFor(outputDir, path), "utf8");
      assert.match(html, /<body>/, path);
      assert.ok(!html.includes("theme-dominoes\""), path);
      assert.ok(!html.includes("domino-chain"), path);
      assert.ok(html.includes('name="theme-color" content="#f5f7fb"'), path);
    }
  });

  test("themed pages load the script that matches the bounce color to the nearer page end", () => {
    const html = readFileSync(filePathFor(outputDir, "/apps/mexican-train/"), "utf8");
    assert.ok(html.includes('src="/assets/js/bounce-color.js"'));
    assert.ok(!readFileSync(filePathFor(outputDir, "/"), "utf8").includes("bounce-color.js"));
  });

  test("the site's address is the custom domain GitHub Pages serves it from", () => {
    const customDomain = readFileSync(join(REPO_ROOT, "CNAME"), "utf8").trim();
    assert.equal(data.site.url, `https://${customDomain}`);
  });

  test("the theme's files exist", () => {
    for (const file of ["assets/css/theme-dominoes.css", "assets/js/domino-train.js", "assets/img/wave-footer.svg", "assets/fonts/nunito.woff2"]) {
      assert.ok(existsSync(join(REPO_ROOT, file)), file);
    }
  });

  test("a feature with two screens shows them as an overlapping pair of framed phones", () => {
    const [app] = data.apps;
    const html = readFileSync(filePathFor(outputDir, `/apps/${app.id}/`), "utf8");
    assert.match(html, /<div class="screen-pair"><div class="screen-frame"><img src="[^"]*history-list\.jpg"[^>]*><\/div><div class="screen-frame"><img src="[^"]*history-players\.jpg"/);
    assert.match(html, /<div class="screen-frame"><img src="[^"]*scan\.jpg"/);
  });

  test("the app page shows the phone and loops its clip only when the app has one", () => {
    const [app] = data.apps;
    const page = (override) => renderSite({ ...data, apps: [{ ...app, ...override }] }).find((entry) => entry.path === `/apps/${app.id}/`).html;
    const withClip = page({});
    assert.match(withClip, /<div class="app-phone" aria-hidden="true"><span class="phone">[\s\S]*<video class="phone__video" src="\/assets\/video\/mexican-train\/demo\.mp4"/);
    assert.ok(withClip.includes('src="/assets/js/app-demo.js"'));
    assert.match(withClip, /--screen: #FDE7A1;/);
    const without = page({ demoVideo: "", demoPoster: "" });
    assert.doesNotMatch(without, /<video|app-phone|app-demo\.js/);
  });

  test("the LinkedIn link appears only when an address is configured", () => {
    const home = (site) => renderSite({ ...data, site }).find((page) => page.path === "/").html;
    assert.doesNotMatch(home({ ...data.site, linkedinUrl: "" }), /LinkedIn/);
    assert.match(home({ ...data.site, linkedinUrl: "https://www.linkedin.com/in/example" }), /LinkedIn/);
  });

  test("the privacy policy keeps every sentence of its source", () => {
    const source = readFileSync(join(REPO_ROOT, "src/content/mexican-train/privacy.md"), "utf8");
    const html = readFileSync(filePathFor(outputDir, "/apps/mexican-train/privacy/"), "utf8");
    const visible = html.replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/\s+/g, " ");
    const sourceSentences = source
      .replace(/\*\*/g, "")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
      .replace(/^#+\s+/gm, "")
      .replace(/^-\s+/gm, "")
      .split(/\n+/)
      .map((line) => line.trim().replace(/\s+/g, " "))
      .filter(Boolean);
    for (const sentence of sourceSentences) assert.ok(visible.includes(sentence), `missing: ${sentence}`);
  });

  test("app-ads.txt is served from the repository root, unchanged", () => {
    assert.equal(readFileSync(join(REPO_ROOT, "app-ads.txt"), "utf8").trim(), APP_ADS_LINE);
  });
});
