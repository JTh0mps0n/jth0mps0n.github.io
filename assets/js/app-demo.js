const DEMO_SELECTOR = ".app-phone video";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function startLoop(video) {
  video.play()?.catch(() => {});
}

if (typeof document !== "undefined" && !matchMedia(REDUCED_MOTION_QUERY).matches) {
  document.querySelectorAll(DEMO_SELECTOR).forEach(startLoop);
}
