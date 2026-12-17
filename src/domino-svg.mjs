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

const SCATTER = [
  { front: 6, rear: 12, top: "4%", side: "left", offset: "-70px", turn: -24, size: 96 },
  { front: 3, rear: 9, top: "30%", side: "right", offset: "-64px", turn: 18, size: 88 },
  { front: 10, rear: 5, top: "54%", side: "left", offset: "-56px", turn: 14, size: 84 },
  { front: 1, rear: 8, top: "78%", side: "right", offset: "-72px", turn: -16, size: 96 },
];

const CHAIN_ENDS = [
  [6, 3, 9, 12, 5, 1, 8],
  [4, 10, 2, 7, 11, 0, 6],
  [12, 5, 8, 3, 9, 1, 4],
];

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

// A played line: each tile's right half matches the next tile's left half.
export function dominoChain(index) {
  const ends = CHAIN_ENDS[index % CHAIN_ENDS.length];
  const tiles = ends.slice(0, -1).map((rear, position) => dominoTile({ rear, front: ends[position + 1] })).join("\n");
  return `<div class="domino-chain" aria-hidden="true">\n${tiles}\n</div>`;
}

export function dominoScatter() {
  const tiles = SCATTER.map(({ side, offset, top, turn, size, ...tile }) =>
    dominoTile(tile, ` style="top:${top};${side}:${offset};width:${size}px;--turn:${turn}deg"`),
  ).join("\n");
  return `<div class="domino-scatter" aria-hidden="true">\n${tiles}\n</div>`;
}

export const CHAIN_COUNT = CHAIN_ENDS.length;
