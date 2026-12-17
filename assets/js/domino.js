const NAVY = "#1A2238";
const MAX_PIPS = 12;
const MIN_CARS = 2;
const MAX_CARS = 5;
const SEED_STEP = 0x6d2b79f5;

export const PARKED_ENDS = [6, 12, 3, 9];

// The calculator's pip colors, one per count from 1 to 12.
const PIP_COLORS = [
  "#A8E0FC", "#64C404", "#E84838", "#905800", "#4068FC", "#FCC420",
  "#FC6CF0", "#54F4B4", "#8C6C9C", "#EC9C44", "#784498", "#ACACAC",
];

const NEAR = 0.26;
const MIDDLE = 0.5;
const FAR = 0.74;
const THREE_COLUMNS = [NEAR, MIDDLE, FAR];
const FOUR_COLUMNS = [0.17, 0.39, 0.61, 0.83];
const OUTER_COLUMNS = [0.17, 0.83];
const LARGE_COUNT = 9;
const MEDIUM_COUNT = 6;

const row = (columns, y) => columns.map((x) => ({ x, y }));
const at = (x, y) => ({ x, y });

// Pip positions in the unit square of one half of a domino, for every count from blank to 12.
const LAYOUTS = [
  [],
  [at(MIDDLE, MIDDLE)],
  [at(NEAR, NEAR), at(FAR, FAR)],
  [at(NEAR, NEAR), at(MIDDLE, MIDDLE), at(FAR, FAR)],
  [at(NEAR, NEAR), at(FAR, NEAR), at(NEAR, FAR), at(FAR, FAR)],
  [at(NEAR, NEAR), at(FAR, NEAR), at(MIDDLE, MIDDLE), at(NEAR, FAR), at(FAR, FAR)],
  [...row(THREE_COLUMNS, NEAR), ...row(THREE_COLUMNS, FAR)],
  [...row(THREE_COLUMNS, NEAR), at(MIDDLE, MIDDLE), ...row(THREE_COLUMNS, FAR)],
  [...row(THREE_COLUMNS, NEAR), ...row([NEAR, FAR], MIDDLE), ...row(THREE_COLUMNS, FAR)],
  [...row(THREE_COLUMNS, NEAR), ...row(THREE_COLUMNS, MIDDLE), ...row(THREE_COLUMNS, FAR)],
  [...row(FOUR_COLUMNS, NEAR), ...row(OUTER_COLUMNS, MIDDLE), ...row(FOUR_COLUMNS, FAR)],
  [...row(FOUR_COLUMNS, NEAR), ...row([0.17, MIDDLE, 0.83], MIDDLE), ...row(FOUR_COLUMNS, FAR)],
  [...row(FOUR_COLUMNS, NEAR), ...row(FOUR_COLUMNS, MIDDLE), ...row(FOUR_COLUMNS, FAR)],
];

export function pipPositions(count) {
  return LAYOUTS[count] ?? [];
}

// A pip's radius as a fraction of a half's side; crowded faces use smaller pips.
export function pipRadiusFraction(count) {
  if (count > LARGE_COUNT) return 0.062;
  return count > MEDIUM_COUNT ? 0.075 : 0.08;
}

export function pipColor(count) {
  return count >= 1 && count <= MAX_PIPS ? PIP_COLORS[count - 1] : NAVY;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + SEED_STEP) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

// The pip counts along a trip's train: engine first, each domino spanning two neighbouring places.
export function consistEnds(seed) {
  const random = seededRandom(seed);
  const cars = MIN_CARS + Math.floor(random() * (MAX_CARS - MIN_CARS + 1));
  return Array.from({ length: cars + 1 }, () => Math.floor(random() * (MAX_PIPS + 1)));
}

export function dominoesOf(ends) {
  return ends.slice(1).map((rear, index) => ({ front: ends[index], rear }));
}
