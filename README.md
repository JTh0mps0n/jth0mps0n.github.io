# jth0mps0n.github.io

Justin Thompson's developer site, served with GitHub Pages: a home page, a page for each app, and `app-ads.txt` at the root.

## Structure

| Path | What it is |
|---|---|
| `src/site.json`, `src/apps.json` | Home page text, site details and the list of apps |
| `src/content/<app>/` | An app page's content (`page.json`) and its privacy policy (Markdown) |
| `src/*.mjs`, `build.mjs` | The page generator |
| `dev.mjs` | Preview server that rebuilds and reloads the browser (`npm run dev`) |
| `index.html`, `404.html`, `apps/` | Generated pages; do not edit by hand |
| `assets/` | Stylesheet, scripts, self-hosted fonts, app icons |
| `app-ads.txt` | Served as-is at the site root for AdMob |

The look is one stylesheet, `assets/css/site.css`; its colors and fonts are the variables at the top.

Commands, the local-checks rule and how to add an app are in [CLAUDE.md](CLAUDE.md).
