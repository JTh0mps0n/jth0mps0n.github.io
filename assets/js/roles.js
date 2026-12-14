const ROLE_ROTATE_INTERVAL_MS = 2400;
const ROLE_SELECTOR = "[data-roles]";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function startRoleRotation(element) {
  const roles = element.dataset.roles.split(",").filter(Boolean);
  if (roles.length < 2) return;

  let index = 0;
  setInterval(() => {
    index = (index + 1) % roles.length;
    element.textContent = roles[index];
    element.classList.remove("roles-enter");
    void element.offsetWidth;
    element.classList.add("roles-enter");
  }, ROLE_ROTATE_INTERVAL_MS);
}

const rolesElement = document.querySelector(ROLE_SELECTOR);
if (rolesElement && !matchMedia(REDUCED_MOTION_QUERY).matches) {
  startRoleRotation(rolesElement);
}
