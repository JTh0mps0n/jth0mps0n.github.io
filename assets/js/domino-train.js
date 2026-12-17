import { PARKED_ENDS, consistEnds, dominoesOf, pipColor, pipPositions, pipRadiusFraction } from "./domino.js";

const COLORS = {
  navy: "#1A2238",
  orange: "#FF8C06",
  lightRed: "#EC5B48",
  face: "#FFFFED",
  outline: "rgba(0,0,0,0.7)",
  steam: "255,255,255",
};

// The wave's edge as fractions of the footer, the same curve the app draws.
export const WAVE_EDGE = {
  leftDrop: 0.6,
  rightDrop: 0.55,
  leftInflexionX: 0.4,
  leftInflexionY: 0.67,
  rightInflexionX: 0.6,
  rightInflexionY: 0.5,
};

export const TRAIN = {
  scale: 0.85,
  engineWidth: 76,
  carWidth: 60,
  coupling: 3,
  edgeMargin: 50,
  maxCars: 5,
  frame: { width: 80, height: 64 },
  chimney: { x: 26, y: -55 },
  parkedFraction: 0.5,
  spinDegreesPerSecond: 300,
  minSpeed: 24,
  maxSpeed: 36,
  speedPerPixelOfWidth: 0.025,
};

const STEAM = { puffs: 10, lifetime: 2.2, startDiameter: 8, growth: 20, peakOpacity: 0.75, riseRate: 14, driftRate: 4 };
const CURVE_SAMPLES = 80;
const RADIANS_PER_DEGREE = Math.PI / 180;
const MAX_STEP_SECONDS = 0.1;
const SEED_RANGE = 2 ** 32;
const TRIP_SEED_STEP = 7919;
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

const wheelDiameter = { engine: 16, car: 14 };
const wheelStyle = { rim: 2.5, spoke: 1.8, hub: 0.22 };
const tile = { carWidth: TRAIN.carWidth, side: 30, corner: 6, pipInset: 0.08, divider: 0.72, line: 1.5, bedHeight: 5, bottom: 19, wheelCenterX: 20, wheelCenterY: 10 };
const engine = { wheelPitch: 22, rodSwing: 3 };

function bezier(t, start, first, second, end) {
  const u = 1 - t;
  return {
    x: u * u * u * start.x + 3 * u * u * t * first.x + 3 * u * t * t * second.x + t * t * t * end.x,
    y: u * u * u * start.y + 3 * u * u * t * first.y + 3 * u * t * t * second.y + t * t * t * end.y,
  };
}

function bezierSlope(t, start, first, second, end) {
  const u = 1 - t;
  return {
    x: 3 * u * u * (first.x - start.x) + 6 * u * t * (second.x - first.x) + 3 * t * t * (end.x - second.x),
    y: 3 * u * u * (first.y - start.y) + 6 * u * t * (second.y - first.y) + 3 * t * t * (end.y - second.y),
  };
}

// Distances along the wave edge, so something can travel it at a steady pace. Past either end the
// curve carries straight on along its last direction.
export function createWaveCurve(edge, { width, height }) {
  const start = { x: 0, y: height * edge.leftDrop };
  const first = { x: width * edge.leftInflexionX, y: height * edge.leftInflexionY };
  const second = { x: width * edge.rightInflexionX, y: height * edge.rightInflexionY };
  const end = { x: width, y: height * edge.rightDrop };

  const lengths = [0];
  let previous = start;
  for (let index = 1; index <= CURVE_SAMPLES; index += 1) {
    const current = bezier(index / CURVE_SAMPLES, start, first, second, end);
    lengths.push(lengths[index - 1] + Math.hypot(current.x - previous.x, current.y - previous.y));
    previous = current;
  }
  const length = lengths[CURVE_SAMPLES];

  function parameterAt(distance) {
    const clamped = Math.min(Math.max(distance, 0), length);
    const upper = lengths.findIndex((value) => value >= clamped);
    if (upper <= 0) return 0;
    const span = lengths[upper] - lengths[upper - 1];
    const fraction = span > 0 ? (clamped - lengths[upper - 1]) / span : 0;
    return (upper - 1 + fraction) / CURVE_SAMPLES;
  }

  function pointAtDistance(distance) {
    const t = parameterAt(distance);
    const position = bezier(t, start, first, second, end);
    const slope = bezierSlope(t, start, first, second, end);
    const angle = Math.atan2(slope.y, slope.x) / RADIANS_PER_DEGREE;
    const overshoot = distance < 0 ? distance : Math.max(distance - length, 0);
    const radians = angle * RADIANS_PER_DEGREE;
    return {
      x: position.x + Math.cos(radians) * overshoot,
      y: position.y + Math.sin(radians) * overshoot,
      angle,
    };
  }

  return { length, pointAtDistance };
}

export function trainLength(cars) {
  return (TRAIN.engineWidth + cars * TRAIN.carWidth) * TRAIN.scale + cars * TRAIN.coupling;
}

// How far a piece's middle sits behind the engine's middle; 0 is the engine, 1 the first domino.
export function distanceBehindEngine(index) {
  if (index === 0) return 0;
  const first = ((TRAIN.engineWidth / 2 + TRAIN.carWidth / 2) * TRAIN.scale) + TRAIN.coupling;
  return first + (index - 1) * (TRAIN.carWidth * TRAIN.scale + TRAIN.coupling);
}

export function trainSpeed(width) {
  return Math.min(TRAIN.maxSpeed, Math.max(TRAIN.minSpeed, width * TRAIN.speedPerPixelOfWidth));
}

// One trip covers the rail with room for the longest train to clear it, so a new train never
// starts while the last is still on screen.
export function createSchedule(railLength, speed) {
  const tripLength = railLength + trainLength(TRAIN.maxCars) + 2 * TRAIN.edgeMargin;
  const interval = tripLength / speed;
  return {
    interval,
    trip: (elapsed) => Math.max(0, Math.floor(elapsed / interval)),
    engineDistance: (elapsed) => (elapsed % interval) * speed - TRAIN.edgeMargin,
  };
}

export function isNearScreen(distance, curve) {
  return distance >= -TRAIN.edgeMargin * 2 && distance <= curve.length + TRAIN.edgeMargin * 2;
}

function roundedRect(context, x, y, width, height, radius) {
  context.beginPath();
  if (context.roundRect) context.roundRect(x, y, width, height, radius);
  else context.rect(x, y, width, height);
}

function fillRect(context, color, x, bottom, width, height, radius = 0) {
  context.fillStyle = color;
  roundedRect(context, x, -(bottom + height), width, height, radius);
  context.fill();
}

function drawWheel(context, centerX, centerY, diameter, spin) {
  const radius = diameter / 2;
  context.save();
  context.translate(centerX, centerY);
  context.fillStyle = COLORS.orange;
  context.strokeStyle = COLORS.navy;
  context.lineWidth = wheelStyle.rim;
  context.beginPath();
  context.arc(0, 0, radius, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.fillStyle = COLORS.navy;
  for (let spoke = 0; spoke < 2; spoke += 1) {
    context.save();
    context.rotate((spin + spoke * 90) * RADIANS_PER_DEGREE);
    context.fillRect(-wheelStyle.spoke / 2, -(diameter - 3) / 2, wheelStyle.spoke, diameter - 3);
    context.restore();
  }
  context.beginPath();
  context.arc(0, 0, diameter * wheelStyle.hub / 2, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

// Pieces are drawn upright, facing right, with the origin at the middle of their base.
function drawEngine(context, spin) {
  const left = -TRAIN.engineWidth / 2;
  const rod = Math.cos(spin * RADIANS_PER_DEGREE) * engine.rodSwing;
  fillRect(context, COLORS.navy, left + 28, 8, 46, 30, 4);
  fillRect(context, COLORS.navy, left, 8, 28, 44, 4);
  fillRect(context, COLORS.face, left + 7, 30, 14, 14, 2);
  fillRect(context, COLORS.lightRed, left + 58, 38, 12, 16);
  fillRect(context, COLORS.lightRed, left + 55, 52, 18, 6, 3);
  fillRect(context, COLORS.navy, left + 14 + rod, 6, 46, 3, 1.5);
  for (let index = 0; index < 3; index += 1) {
    const diameter = wheelDiameter.engine;
    drawWheel(context, left + 6 + index * engine.wheelPitch + diameter / 2, -diameter / 2, diameter, spin);
  }
}

function drawPips(context, count, left, top) {
  const area = tile.side * (1 - 2 * tile.pipInset);
  const radius = area * pipRadiusFraction(count);
  context.fillStyle = pipColor(count);
  for (const { x, y } of pipPositions(count)) {
    context.beginPath();
    context.arc(left + x * area, top + y * area, radius, 0, Math.PI * 2);
    context.fill();
  }
}

function drawCar(context, { front, rear }, spin) {
  const top = -(tile.bottom + tile.side);
  const inset = tile.side * tile.pipInset;
  const dividerHalf = tile.line / 2;
  context.fillStyle = COLORS.face;
  context.strokeStyle = COLORS.outline;
  context.lineWidth = tile.line;
  roundedRect(context, -tile.carWidth / 2, top, tile.carWidth, tile.side, tile.corner);
  context.fill();
  context.stroke();
  drawPips(context, rear, -dividerHalf - tile.side + inset, top + inset);
  drawPips(context, front, dividerHalf + inset, top + inset);
  context.fillStyle = COLORS.outline;
  const divider = tile.side * tile.divider;
  context.fillRect(-tile.line / 2, top + (tile.side - divider) / 2, tile.line, divider);
  fillRect(context, COLORS.navy, -TRAIN.carWidth / 2, 14, TRAIN.carWidth, tile.bedHeight);
  drawWheel(context, -tile.wheelCenterX, -tile.wheelCenterY, wheelDiameter.car, spin);
  drawWheel(context, tile.wheelCenterX, -tile.wheelCenterY, wheelDiameter.car, spin);
}

function drawPiece(context, index, dominoes, spot, spin) {
  context.save();
  context.translate(spot.x, spot.y);
  context.rotate(spot.angle * RADIANS_PER_DEGREE);
  context.scale(TRAIN.scale, TRAIN.scale);
  if (index === 0) drawEngine(context, spin);
  else drawCar(context, dominoes[index - 1], spin);
  context.restore();
}

function drawSteam(context, curve, schedule, elapsed) {
  for (let puff = 0; puff < STEAM.puffs; puff += 1) {
    const age = (STEAM.lifetime * puff) / STEAM.puffs;
    const madeAt = elapsed - age;
    if (madeAt < 0) continue;
    const distance = schedule.engineDistance(madeAt);
    if (!isNearScreen(distance, curve)) continue;
    const life = age / STEAM.lifetime;
    const spot = curve.pointAtDistance(distance);
    const radians = spot.angle * RADIANS_PER_DEGREE;
    const chimney = {
      x: TRAIN.chimney.x * TRAIN.scale,
      y: TRAIN.chimney.y * TRAIN.scale,
    };
    const x = spot.x + chimney.x * Math.cos(radians) - chimney.y * Math.sin(radians) - age * STEAM.driftRate;
    const y = spot.y + chimney.x * Math.sin(radians) + chimney.y * Math.cos(radians) - age * STEAM.riseRate;
    context.fillStyle = `rgba(${COLORS.steam},${STEAM.peakOpacity * (1 - life)})`;
    context.beginPath();
    context.arc(x, y, (STEAM.startDiameter + STEAM.growth * life) / 2, 0, Math.PI * 2);
    context.fill();
  }
}

function drawConsist(context, curve, ends, engineDistance, spin) {
  const dominoes = dominoesOf(ends);
  for (let index = 0; index <= dominoes.length; index += 1) {
    const distance = engineDistance - distanceBehindEngine(index);
    if (isNearScreen(distance, curve)) drawPiece(context, index, dominoes, curve.pointAtDistance(distance), spin);
  }
}

export function drawParkedTrain(context, curve) {
  drawConsist(context, curve, PARKED_ENDS, curve.length * TRAIN.parkedFraction, 0);
}

export function drawMovingTrain(context, curve, schedule, elapsed, seed) {
  const trip = schedule.trip(elapsed);
  drawSteam(context, curve, schedule, elapsed);
  drawConsist(context, curve, consistEnds(seed + trip * TRIP_SEED_STEP), schedule.engineDistance(elapsed), elapsed * TRAIN.spinDegreesPerSecond);
}

function startTrain(footer) {
  const canvas = document.createElement("canvas");
  canvas.className = "train";
  canvas.setAttribute("aria-hidden", "true");
  footer.prepend(canvas);
  const context = canvas.getContext("2d");
  const reducedMotion = matchMedia(REDUCED_MOTION).matches;
  const seed = Math.floor(Math.random() * SEED_RANGE);
  let curve;
  let schedule;
  let elapsed = 0;
  let lastFrame = 0;
  let running = false;
  let pendingFrame = 0;
  let visible = false;

  const draw = () => {
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (reducedMotion) drawParkedTrain(context, curve);
    else drawMovingTrain(context, curve, schedule, elapsed, seed);
  };

  const resize = () => {
    const { width, height } = footer.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    curve = createWaveCurve(WAVE_EDGE, { width, height });
    schedule = createSchedule(curve.length, trainSpeed(width));
    draw();
  };

  const frame = (now) => {
    if (!running) return;
    pendingFrame = requestAnimationFrame(frame);
    elapsed += Math.min((now - lastFrame) / 1000, MAX_STEP_SECONDS);
    lastFrame = now;
    draw();
  };

  const update = () => {
    const shouldRun = visible && !document.hidden && !reducedMotion;
    if (shouldRun && !running) {
      running = true;
      lastFrame = performance.now();
      pendingFrame = requestAnimationFrame(frame);
    } else if (!shouldRun) {
      running = false;
      cancelAnimationFrame(pendingFrame);
    }
  };

  new ResizeObserver(resize).observe(footer);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  }).observe(footer);
  document.addEventListener("visibilitychange", update);
  resize();
}

if (typeof document !== "undefined") {
  const footer = document.querySelector(".site-footer");
  if (footer) startTrain(footer);
}
