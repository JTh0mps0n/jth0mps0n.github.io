const TYPE_DELAY_MS = 95;
const ERASE_DELAY_MS = 55;
const HOLD_MS = 1700;
const GAP_MS = 380;
const ROLE_SELECTOR = "[data-roles]";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function typedPrefixes(word) {
  return Array.from({ length: word.length }, (_, index) => word.slice(0, index + 1));
}

export function erasedPrefixes(word) {
  return Array.from({ length: word.length }, (_, index) => word.slice(0, word.length - index - 1));
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function show(element, prefixes, delay) {
  for (const prefix of prefixes) {
    element.textContent = prefix;
    await wait(delay);
  }
}

async function typeRoles(element, roles) {
  let index = 0;
  for (;;) {
    await wait(HOLD_MS);
    await show(element, erasedPrefixes(roles[index]), ERASE_DELAY_MS);
    await wait(GAP_MS);
    index = (index + 1) % roles.length;
    await show(element, typedPrefixes(roles[index]), TYPE_DELAY_MS);
  }
}

if (typeof document !== "undefined") {
  const element = document.querySelector(ROLE_SELECTOR);
  const roles = element?.dataset.roles.split(",").filter(Boolean) ?? [];
  if (roles.length > 1 && !matchMedia(REDUCED_MOTION_QUERY).matches) typeRoles(element, roles);
}
