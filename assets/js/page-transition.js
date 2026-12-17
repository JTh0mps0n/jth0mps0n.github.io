const ORIGIN_KEY = "page-reveal-origin";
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

function rememberOrigin(event) {
  const link = event.target.closest?.("a[href]");
  if (!link || link.origin !== location.origin) return;
  sessionStorage.setItem(ORIGIN_KEY, JSON.stringify(originOfActivation(event, link.getBoundingClientRect())));
}

function placeReveal(event) {
  if (!event.viewTransition) return;
  const { x, y } = revealCenter(sessionStorage.getItem(ORIGIN_KEY));
  sessionStorage.removeItem(ORIGIN_KEY);
  document.documentElement.style.setProperty(ROOT_X, x);
  document.documentElement.style.setProperty(ROOT_Y, y);
}

if (typeof document !== "undefined") {
  document.addEventListener("click", rememberOrigin);
  addEventListener("pagereveal", placeReveal);
}
