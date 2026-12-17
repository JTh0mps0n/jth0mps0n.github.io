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
  { front: 6, rear: 7, top: "10%", side: "left", offset: "-124px", turn: -24, size: 96 },
  { front: 3, rear: 9, top: "30%", side: "right", offset: "-112px", turn: 18, size: 88 },
  { front: 4, rear: 5, top: "54%", side: "left", offset: "-108px", turn: 14, size: 84 },
  { front: 1, rear: 8, top: "78%", side: "right", offset: "-120px", turn: -16, size: 96 },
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

export function dominoScatter() {
  const tiles = SCATTER.map(({ side, offset, top, turn, size, ...tile }) =>
    dominoTile(tile, ` style="top:${top};${side}:${offset};width:${size}px;--turn:${turn}deg"`),
  ).join("\n");
  return `<div class="domino-scatter" aria-hidden="true">\n${tiles}\n</div>`;
}
