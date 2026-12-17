const ORIGIN_KEY = "page-reveal-origin";
const STYLE_KEY = "page-style";
const THEME_CLASS_PREFIX = "theme-";
const ROOT_X = "--reveal-x";
const ROOT_Y = "--reveal-y";
const CENTER = { x: "50%", y: "50%" };

// Where the next page grows from: the click, or for a key press the middle of the link.
export function originOfActivation({ clientX, clientY, detail }, linkRect) {
  if (detail === 0 && linkRect) return { x: linkRect.left + linkRect.width / 2, y: linkRect.top + linkRect.height / 2 };
  return { x: clientX, y: clientY };
}

export function revealCenter(stored) {
  if (!stored) return CENTER;
  try {
    const { x, y } = JSON.parse(stored);
    return Number.isFinite(x) && Number.isFinite(y) ? { x: `${Math.round(x)}px`, y: `${Math.round(y)}px` } : CENTER;
  } catch {
    return CENTER;
  }
}

// A page's style is the theme class on its body; pages with none share the site's own style.
export function styleOf(classNames) {
  return [...classNames].find((name) => name.startsWith(THEME_CLASS_PREFIX)) ?? "";
}

// The animation is a new style switching on, so it plays whenever the destination's style differs from the source's.
export function shouldAnimate(fromStyle, toStyle) {
  return fromStyle !== toStyle;
}

// An aborted or skipped transition is expected and must not surface as an uncaught error.
function ignoreOutcome(transition) {
  for (const outcome of [transition.ready, transition.finished, transition.updateCallbackDone]) outcome.catch(() => {});
}

// While a transition plays, the page is shown as snapshots, so a click lands on the root element instead of the link beneath.
export function isOverlayClick(clickTarget, root) {
  return clickTarget === root;
}

let runningTransition = null;

function trackRunning(transition) {
  runningTransition = transition;
  const clear = () => {
    if (runningTransition === transition) runningTransition = null;
  };
  transition.finished.then(clear, clear);
}

function passClickThrough(event) {
  if (!runningTransition || !isOverlayClick(event.target, document.documentElement)) return;
  runningTransition.skipTransition();
  runningTransition = null;
  document.elementFromPoint(event.clientX, event.clientY)?.click();
}

function rememberStyle(event) {
  sessionStorage.setItem(STYLE_KEY, styleOf(document.body.classList));
  if (event.viewTransition) ignoreOutcome(event.viewTransition);
}

// A link that only moves within this page (a hash link) never loads a new page, so it has no reveal to place.
export function leavesPage(linkUrl, currentUrl) {
  return linkUrl.origin !== currentUrl.origin || linkUrl.pathname !== currentUrl.pathname || linkUrl.search !== currentUrl.search;
}

// Only a plain click that navigates this tab should set where the next page grows from.
export function isPlainNavigationClick(event, link) {
  const modified = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey;
  return !modified && event.button === 0 && link.target !== "_blank" && !link.hasAttribute("download");
}

function rememberOrigin(event) {
  const link = event.target.closest?.("a[href]");
  if (!link || link.origin !== location.origin || !isPlainNavigationClick(event, link) || !leavesPage(new URL(link.href), location)) return;
  sessionStorage.setItem(ORIGIN_KEY, JSON.stringify(originOfActivation(event, link.getBoundingClientRect())));
}

function placeReveal(event) {
  const origin = sessionStorage.getItem(ORIGIN_KEY);
  sessionStorage.removeItem(ORIGIN_KEY);
  const transition = event.viewTransition;
  if (!transition) return;
  ignoreOutcome(transition);
  trackRunning(transition);
  if (!shouldAnimate(sessionStorage.getItem(STYLE_KEY) ?? "", styleOf(document.body.classList))) {
    transition.skipTransition();
    return;
  }
  const { x, y } = revealCenter(origin);
  document.documentElement.style.setProperty(ROOT_X, x);
  document.documentElement.style.setProperty(ROOT_Y, y);
}

if (typeof document !== "undefined") {
  document.addEventListener("click", passClickThrough, true);
  document.addEventListener("click", rememberOrigin);
  addEventListener("pageswap", rememberStyle);
  addEventListener("pagereveal", placeReveal);
}
