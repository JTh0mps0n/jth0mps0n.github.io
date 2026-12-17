import { pipColor, pipPositions, pipRadiusFraction } from "../assets/js/domino.js";

const HALF = 60;
const TILE_HEIGHT = HALF;
const TILE_WIDTH = HALF * 2;
const CORNER = 12;
const OUTLINE_WIDTH = 3;
const OUTLINE = "rgba(0,0,0,0.7)";
const FACE = "#FFFFED";
const PIP_INSET = HALF * 0.08;
const PIP_AREA = HALF - PIP_INSET * 2;
const DIVIDER_FRACTION = 0.72;

// Tiles are placed by the page's styles; a place names the spot within its section.
const ACCENTS = {
  hero: [
    { front: 6, rear: 7, place: "hero", turn: -24 },
    { front: 2, rear: 5, place: "hero-right", turn: 22 },
  ],
  features: [
    { front: 3, rear: 9, place: "features-top", turn: -18 },
    { front: 4, rear: 5, place: "features-side", turn: 14 },
  ],
  data: [{ front: 1, rear: 8, place: "data", turn: -16 }],
  links: [{ front: 0, rear: 6, place: "links", turn: 12 }],
};


function round(value) {
  return Number(value.toFixed(2));
}

function pips(count, left) {
  const radius = PIP_AREA * pipRadiusFraction(count);
  return pipPositions(count)
    .map(({ x, y }) => `<circle cx="${round(left + PIP_INSET + x * PIP_AREA)}" cy="${round(PIP_INSET + y * PIP_AREA)}" r="${round(radius)}" fill="${pipColor(count)}"/>`)
    .join("");
}

export function dominoTile({ front, rear }, attributes = "") {
  const inset = OUTLINE_WIDTH / 2;
  const dividerTop = (TILE_HEIGHT * (1 - DIVIDER_FRACTION)) / 2;
  return `<svg class="domino" viewBox="0 0 ${TILE_WIDTH} ${TILE_HEIGHT}" aria-hidden="true" focusable="false"${attributes}>
<rect x="${inset}" y="${inset}" width="${TILE_WIDTH - OUTLINE_WIDTH}" height="${TILE_HEIGHT - OUTLINE_WIDTH}" rx="${CORNER}" fill="${FACE}" stroke="${OUTLINE}" stroke-width="${OUTLINE_WIDTH}"/>
<line x1="${HALF}" y1="${round(dividerTop)}" x2="${HALF}" y2="${round(TILE_HEIGHT - dividerTop)}" stroke="${OUTLINE}" stroke-width="${OUTLINE_WIDTH}"/>
${pips(rear, 0)}${pips(front, HALF)}
</svg>`;
}

export function dominoAccents(section) {
  return (ACCENTS[section] ?? [])
    .map(({ place, turn, ...tile }) => dominoTile(tile, ` data-place="${place}" style="--turn:${turn}deg"`))
    .join("\n");
}
