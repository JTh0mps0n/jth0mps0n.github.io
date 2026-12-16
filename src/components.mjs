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

function phoneArt(app) {
  return `
  <span class="app-card__art" aria-hidden="true">
    <span class="phone">
      <span class="phone__screen">
        <video class="phone__video" src="${esc(app.demoVideo)}" poster="${esc(app.demoPoster)}" muted loop playsinline preload="metadata" tabindex="-1"></video>
      </span>
    </span>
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

export function appPage(app, descriptionHtml) {
  return `<article class="wrap app-page">
  <header class="app-hero">
    <img class="app-hero__icon" src="${esc(app.iconLarge)}" width="144" height="144" alt="">
    <div class="app-hero__text">
      <p class="label mono">${appStatus(app)}</p>
      <h1>${esc(app.name)}</h1>
      <p class="app-hero__tagline">${esc(app.tagline)}</p>
      <div class="app-hero__actions">
        ${storeButton(app)}
      </div>
    </div>
  </header>

  <div class="prose">
    ${descriptionHtml}
  </div>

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
