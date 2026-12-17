const CAROUSEL_SELECTOR = ".app-carousel";
const TRACK_SELECTOR = ".app-carousel__track";
const BAR_SELECTOR = ".app-carousel__bar";
const BUTTON_SELECTOR = ".app-carousel__button";
const DOT_SELECTOR = ".app-carousel__dots button";
const CURRENT_ATTRIBUTE = "aria-current";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function clampIndex(index, count) {
  return Math.max(0, Math.min(count - 1, index));
}

export function indexAtScroll(scrollLeft, step) {
  return step > 0 ? Math.round(scrollLeft / step) : 0;
}

function wireCarousel(carousel) {
  const track = carousel.querySelector(TRACK_SELECTOR);
  const bar = carousel.querySelector(BAR_SELECTOR);
  const [previous, next] = carousel.querySelectorAll(BUTTON_SELECTOR);
  const dots = [...carousel.querySelectorAll(DOT_SELECTOR)];
  const slides = [...track.children];
  const step = () => (slides.length > 1 ? slides[1].offsetLeft - slides[0].offsetLeft : track.clientWidth);
  let current = 0;

  const show = (index) => {
    current = index;
    dots.forEach((dot, position) => {
      if (position === index) dot.setAttribute(CURRENT_ATTRIBUTE, "true");
      else dot.removeAttribute(CURRENT_ATTRIBUTE);
    });
    previous.disabled = index === 0;
    next.disabled = index === slides.length - 1;
  };

  const goTo = (index) => {
    const target = clampIndex(index, slides.length);
    const behavior = matchMedia(REDUCED_MOTION_QUERY).matches ? "auto" : "smooth";
    track.scrollTo({ left: target * step(), behavior });
  };

  track.addEventListener("scroll", () => show(clampIndex(indexAtScroll(track.scrollLeft, step()), slides.length)), { passive: true });
  previous.addEventListener("click", () => goTo(current - 1));
  next.addEventListener("click", () => goTo(current + 1));
  dots.forEach((dot, position) => dot.addEventListener("click", () => goTo(position)));
  track.addEventListener("keydown", (event) => {
    const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!direction) return;
    event.preventDefault();
    goTo(current + direction);
  });

  show(0);
  bar.hidden = false;
}

if (typeof document !== "undefined") {
  document.querySelectorAll(CAROUSEL_SELECTOR).forEach(wireCarousel);
}
