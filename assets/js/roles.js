const TYPE_DELAY_MS = 140;
const TYPE_JITTER = 0.45;
const ERASE_DELAY_MS = 90;
const ERASE_JITTER = 0.25;
const HESITATION_CHANCE = 0.08;
const HESITATION_MS = 260;
const HOLD_MS = 1900;
const GAP_MS = 500;
const ROLE_SELECTOR = "[data-roles]";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function typedPrefixes(word) {
  return Array.from({ length: word.length }, (_, index) => word.slice(0, index + 1));
}

export function erasedPrefixes(word) {
  return Array.from({ length: word.length }, (_, index) => word.slice(0, word.length - index - 1));
}

export function humanDelay(baseMs, jitter, random = Math.random) {
  return Math.round(baseMs * (1 + (random() * 2 - 1) * jitter));
}

export function hesitation(random = Math.random) {
  return random() < HESITATION_CHANCE ? HESITATION_MS : 0;
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function typeOut(element, word) {
  for (const prefix of typedPrefixes(word)) {
    element.textContent = prefix;
    await wait(humanDelay(TYPE_DELAY_MS, TYPE_JITTER) + hesitation());
  }
}

async function eraseOut(element, word) {
  for (const prefix of erasedPrefixes(word)) {
    element.textContent = prefix;
    await wait(humanDelay(ERASE_DELAY_MS, ERASE_JITTER));
  }
}

async function typeRoles(element, roles) {
  let index = 0;
  for (;;) {
    await wait(HOLD_MS);
    await eraseOut(element, roles[index]);
    await wait(GAP_MS);
    index = (index + 1) % roles.length;
    await typeOut(element, roles[index]);
  }
}

if (typeof document !== "undefined") {
  const element = document.querySelector(ROLE_SELECTOR);
  const roles = element?.dataset.roles.split(",").filter(Boolean) ?? [];
  if (roles.length > 1 && !matchMedia(REDUCED_MOTION_QUERY).matches) typeRoles(element, roles);
}
