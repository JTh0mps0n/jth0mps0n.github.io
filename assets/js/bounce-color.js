const SKY = "#FFEAAD";
const GROUND = "#028F76";

// Scrolling past either end reveals the page's backdrop, so it matches whichever end is nearer.
export function backdropColor(scrollY, maxScrollY) {
  return scrollY < maxScrollY / 2 ? SKY : GROUND;
}

function paintBackdrop() {
  const root = document.documentElement;
  root.style.backgroundColor = backdropColor(window.scrollY, root.scrollHeight - window.innerHeight);
}

if (typeof document !== "undefined") {
  paintBackdrop();
  addEventListener("scroll", paintBackdrop, { passive: true });
  addEventListener("resize", paintBackdrop);
}
