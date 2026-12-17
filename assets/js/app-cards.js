const CARD_SELECTOR = ".app-card";
const VIDEO_SELECTOR = ".phone__video";
const PLAYING_CLASS = "is-playing";
const HOVER_QUERY = "(hover: hover)";
const PLAY_ZONE_MARGIN = "0px 0px -60% 0px";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function startDemo(card, video) {
  video.currentTime = 0;
  const started = video.play();
  card.classList.add(PLAYING_CLASS);
  started?.catch(() => card.classList.remove(PLAYING_CLASS));
}

export function stopDemo(card, video) {
  card.classList.remove(PLAYING_CLASS);
  video.pause();
  video.currentTime = 0;
}

export function followVisibility(card, video, entry) {
  if (entry.isIntersecting) startDemo(card, video);
  else stopDemo(card, video);
}

function wireHover(card, video) {
  const start = () => startDemo(card, video);
  const stop = () => stopDemo(card, video);
  card.addEventListener("mouseenter", start);
  card.addEventListener("mouseleave", stop);
  card.addEventListener("focus", () => card.matches(":focus-visible") && start());
  card.addEventListener("blur", stop);
}

function wireScroll(card, video) {
  const observer = new IntersectionObserver(
    (entries) => entries.forEach((entry) => followVisibility(card, video, entry)),
    { rootMargin: PLAY_ZONE_MARGIN },
  );
  observer.observe(card);
}

function wireCard(card) {
  const video = card.querySelector(VIDEO_SELECTOR);
  if (!video) return;
  if (matchMedia(HOVER_QUERY).matches) wireHover(card, video);
  else wireScroll(card, video);
}

if (typeof document !== "undefined" && !matchMedia(REDUCED_MOTION_QUERY).matches) {
  document.querySelectorAll(CARD_SELECTOR).forEach(wireCard);
}
