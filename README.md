# jth0mps0n.github.io

Justin Thompson's developer site, served with GitHub Pages: a home page, a page for each app, and `app-ads.txt` at the root.

## Structure

| Path | What it is |
|---|---|
| `index.html` | Home: hero with rotating roles and the apps scroller |
| `apps/<app>/index.md` | One page per app, using the `app` layout |
| `apps/<app>/privacy/index.md` | That app's privacy policy |
| `_data/apps.yml` | The list of apps; the scroller and app pages read it |
| `_data/nav.yml` | Header links |
| `_layouts/`, `_includes/` | Page templates and shared pieces |
| `assets/` | Stylesheet, scripts, self-hosted fonts, app icons |
| `app-ads.txt` | Served as-is at the site root for AdMob |

The look is one stylesheet, `assets/css/site.css`; its colors and fonts are the variables at the top.

## Adding an app

1. Add the icon at `assets/img/apps/<app>/icon-256.png` and `icon-512.png`.
2. Add an entry to `_data/apps.yml` (copy the existing one). Leave `app_store_url` empty until the listing is live; the page and card then say "coming soon".
3. Add `apps/<app>/index.md` with `layout: app` and `app: <id>`, and the description as its body.
4. Add `apps/<app>/privacy/index.md` with `layout: page`.

## Preview locally

```
bundle exec jekyll serve
```

with a `Gemfile` that provides `jekyll` (version 4) and `webrick`. GitHub builds the site itself when `main` changes.
