import { dominoChain, dominoScatter } from "./domino-svg.mjs";
import { escapeHtml as esc } from "./html.mjs";
import { icon } from "./icons.mjs";

export function appStatus(app) {
  const availability = app.appStoreUrl ? "on the App Store" : "coming soon";
  return `${esc(app.platform)} &middot; ${availability}`;
}

export function appPath(app) {
  return `/apps/${app.id}/`;
}

export function privacyPath(app) {
  return `${appPath(app)}privacy/`;
}

export function header(site) {
  const links = site.nav.map((item) => `<a href="${esc(item.url)}">${esc(item.title)}</a>`).join("\n      ");
  return `<header class="site-header">
  <div class="wrap site-header__inner">
    <a class="site-header__name" href="/">${esc(site.title)}</a>
    <nav class="site-header__nav mono" aria-label="Main">
      ${links}
    </nav>
  </div>
</header>`;
}

export function socialLinks(site) {
  const entries = [
    { href: site.githubUrl, name: "github", label: "GitHub" },
    { href: site.linkedinUrl, name: "linkedin", label: "LinkedIn" },
    { href: `mailto:${site.email}`, name: "mail", label: "Email" },
  ];
  const items = entries
    .filter((entry) => entry.href)
    .map((entry) => `<li><a href="${esc(entry.href)}">${icon(entry.name)} ${entry.label}</a></li>`)
    .join("\n  ");
  return `<ul class="social-links mono" role="list">\n  ${items}\n</ul>`;
}

export function footer(site) {
  return `<footer class="site-footer">
  <div class="wrap site-footer__inner">
    ${socialLinks(site)}
    <p class="mono site-footer__copy">&copy; ${site.copyrightYear} ${esc(site.title)}</p>
  </div>
</footer>`;
}

function phoneFrame(app) {
  return `<span class="phone">
      <span class="phone__screen">
        <video class="phone__video" src="${esc(app.demoVideo)}" poster="${esc(app.demoPoster)}" muted loop playsinline preload="metadata" tabindex="-1"></video>
      </span>
    </span>`;
}

function phoneArt(app) {
  return `
  <span class="app-card__art" aria-hidden="true">
    ${phoneFrame(app)}
  </span>`;
}

export function appCard(app) {
  const modifier = app.demoVideo ? " app-card--demo" : "";
  const art = app.demoVideo ? phoneArt(app) : "";
  const screenColor = app.demoBackground ? ` --screen: ${esc(app.demoBackground)};` : "";
  return `<a class="app-card${modifier}" href="${appPath(app)}" style="--tint: ${esc(app.tint)}; --ink: ${esc(app.ink)};${screenColor}">
  <span class="app-card__body">
    <img class="app-card__icon" src="${esc(app.iconLarge)}" width="72" height="72" alt="" loading="lazy">
    <strong class="app-card__name">${esc(app.name)}</strong>
    <span class="app-card__tagline">${esc(app.tagline)}</span>
    <span class="app-card__status mono">${appStatus(app)}</span>
  </span>${art}
</a>`;
}

function storeButton(app) {
  if (app.appStoreUrl) {
    return `<a class="button button-primary" href="${esc(app.appStoreUrl)}">${icon("apple")} Download on the App Store</a>`;
  }
  return `<span class="button button-disabled mono" aria-disabled="true">${icon("apple")} App Store &mdash; coming soon</span>`;
}

const FRAMED_SCREEN = { className: "screen-frame", extension: "jpg", height: 954 };
const CUTOUT_ART = { className: "screen-art", extension: "webp", height: 632 };

function screenFrame(app, { image, framed = true }) {
  const { className, extension, height } = framed ? FRAMED_SCREEN : CUTOUT_ART;
  return `<div class="${className}"><img src="/assets/img/apps/${esc(app.id)}/screens/${esc(image)}.${extension}" alt="" width="440" height="${height}" loading="lazy"></div>`;
}

function pad(number) {
  return String(number).padStart(2, "0");
}

function featureCarousel(app, { heading, items }) {
  const slides = items
    .map(
      (item, index) => `<div class="app-slide" role="group" aria-roledescription="slide" aria-label="${index + 1} of ${items.length}">
        <div class="app-slide__art">${screenFrame(app, item)}</div>
        <div class="app-slide__copy">
          <p class="app-slide__count mono">${pad(index + 1)} / ${pad(items.length)}</p>
          <h3>${esc(item.title)}</h3>
          <p>${esc(item.text)}</p>
        </div>
      </div>`,
    )
    .join("\n      ");
  const dots = items
    .map((item, index) => `<button type="button" data-slide="${index}" aria-label="Show: ${esc(item.title)}"${index === 0 ? ' aria-current="true"' : ""}></button>`)
    .join("");
  return `<section class="app-block app-carousel" aria-labelledby="app-features" aria-roledescription="carousel">
    <h2 class="label mono" id="app-features">${esc(heading)}</h2>
    <div class="app-carousel__track" tabindex="0" aria-label="${esc(heading)}">
      ${slides}
    </div>
    <div class="app-carousel__bar" hidden>
      <button type="button" class="app-carousel__button" data-direction="-1" aria-label="Previous feature">${icon("arrow-left")}</button>
      <div class="app-carousel__dots">${dots}</div>
      <button type="button" class="app-carousel__button" data-direction="1" aria-label="Next feature">${icon("arrow-right")}</button>
    </div>
  </section>`;
}

function specList(specs) {
  const entries = specs.map((spec) => `<div><dt>${esc(spec.label)}</dt><dd>${esc(spec.value)}</dd></div>`).join("");
  return `<dl class="app-specs mono">${entries}</dl>`;
}

function plansTable({ heading, columns, rows }) {
  const head = columns.map((column) => `<th scope="col">${esc(column)}</th>`).join("");
  const body = rows
    .map((row) => `<tr><th scope="row">${esc(row.label)}</th>${row.values.map((value) => `<td>${esc(value)}</td>`).join("")}</tr>`)
    .join("\n          ");
  return `<section class="app-block" aria-labelledby="app-plans">
      <h2 class="label mono" id="app-plans">${esc(heading)}</h2>
      <table class="app-plans" aria-labelledby="app-plans">
        <thead><tr><td></td>${head}</tr></thead>
        <tbody>
          ${body}
        </tbody>
      </table>
    </section>`;
}

function dataNote(app, { heading, text }) {
  return `<section class="app-block" aria-labelledby="app-data">
      <h2 class="label mono" id="app-data">${esc(heading)}</h2>
      <p class="app-note">${esc(text)} <a href="${privacyPath(app)}">Read the privacy policy ${icon("arrow")}</a></p>
    </section>`;
}

export function appPage(app, content, { decorated = false } = {}) {
  const phone = app.demoVideo ? `\n    <div class="app-phone" aria-hidden="true">${phoneFrame(app)}</div>` : "";
  const screenColor = app.demoBackground ? ` --screen: ${esc(app.demoBackground)};` : "";
  return `<article class="wrap app-page" style="--ink: ${esc(app.ink)}; --tint: ${esc(app.tint)};${screenColor}">
  ${decorated ? dominoScatter() : ""}
  <header class="app-top">
    <div class="app-top__copy">
      <img class="app-top__icon" src="${esc(app.iconLarge)}" width="96" height="96" alt="">
      <p class="label mono">${appStatus(app)}</p>
      <h1>${esc(app.name)}</h1>
      <p class="app-top__tagline">${esc(app.tagline)}</p>
      <p class="app-top__description">${esc(app.description)}</p>
      ${specList(content.specs)}
      <div class="app-top__actions">${storeButton(app)}</div>
    </div>${phone}
  </header>

  ${decorated ? dominoChain(0) : ""}
  ${featureCarousel(app, content.features)}
  ${decorated ? dominoChain(1) : ""}
  ${plansTable(content.plans)}
  ${decorated ? dominoChain(2) : ""}
  ${dataNote(app, content.data)}
  <nav class="app-links mono" aria-label="${esc(app.name)} links">
    <a href="${privacyPath(app)}">Privacy policy ${icon("arrow")}</a>
    <a href="mailto:${esc(app.supportEmail)}">Support ${icon("arrow")}</a>
  </nav>
</article>`;
}

export function spokenList(items) {
  if (items.length < 2) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

export function homePage(site, apps) {
  const { kicker, headlineLead, roles, lede, appsHeading } = site.home;
  const cards = apps.map((app) => `<li class="scroller__item${app.demoVideo ? " scroller__item--wide" : ""}">${appCard(app)}</li>`).join("\n    ");
  return `<section class="wrap hero">
  <p class="kicker mono">${esc(kicker)}</p>
  <h1 aria-label="${esc(headlineLead)} ${esc(spokenList(roles))}">${esc(headlineLead)} <span class="roles" data-roles="${esc(roles.join(","))}" aria-hidden="true">${esc(roles[0])}</span><span class="caret" aria-hidden="true"></span></h1>
  <p class="hero__lede">${esc(lede)}</p>
  ${socialLinks(site)}
</section>

<section class="apps" id="apps" aria-labelledby="apps-heading">
  <div class="wrap">
    <h2 class="label mono" id="apps-heading">${esc(appsHeading)}</h2>
  </div>
  <ul class="scroller" role="list">
    ${cards}
  </ul>
</section>`;
}

export function proseArticle(bodyHtml) {
  return `<article class="wrap prose">\n${bodyHtml}\n</article>`;
}
