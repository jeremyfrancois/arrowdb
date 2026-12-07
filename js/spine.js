// ArrowDB dynamic spine model.
//
// An original, documented model. It is NOT a reimplementation of Stu Miller's
// spreadsheet or of any commercial calculator.
//
// Physical basis (see the "How it works" section of finder.html for references):
//  - During the power stroke the string pushes the nock with a force that scales
//    with the draw weight. The shaft behaves like a slender column loaded
//    axially; its tendency to flex is governed by the ratio between that load
//    and its bending stiffness EI (Klopsteg 1943, Pekalski 1990,
//    Kooi & Sparenberg 1997, Park 2013).
//  - Static spine (ASTM F2031: 1.94 lb at the centre of a 28" span) is a
//    deflection, so EI is proportional to 1 / spine.
//  - Euler buckling gives a critical load proportional to EI / L^2; static
//    bending is proportional to L^3. We use L^2.5: Williams (Bristol, 2025),
//    using Park's beam model, found that manufacturer charts recommend arrows
//    that are too stiff for long shafts.
//  - Mass at the front of the shaft (point + insert) must be accelerated through
//    the shaft, which increases the compressive load: heavier points make an
//    arrow act weaker.
//  - The overall constant and the bow-type factors are calibrated against
//    manufacturer selection charts at their reference set-up.
//
// Result: an "equivalent bow weight" and, for any shaft, a fit ratio
// (actual static spine / ideal static spine). 1.00 is a perfect match,
// < 1 means the arrow acts stiffer than ideal, > 1 weaker.

export const BOW_TYPES = {
  // Recurves and longbows have one profile per limb type.
  // k: dynamic factor relative to a competition recurve shot with fingers.
  // ref: typical brace height (in) and point weight (gr) for that bow type.
  recurve_competition:  { k: 1.00, brace: 8.75, point: 110, tolerance: [0.08, 0.08], fingers: true },
  recurve_super:        { k: 1.08, brace: 8.75, point: 110, tolerance: [0.08, 0.08], fingers: true },
  recurve_standard:     { k: 1.06, brace: 7.75, point: 125, tolerance: [0.10, 0.10], fingers: true },
  longbow_standard:     { k: 1.00, brace: 7.0,  point: 125, tolerance: [0.10, 0.10], fingers: true },
  // Carbon longbow limbs: speed from two measured competition bows (42# 425 gr 175 fps, 41# 480 gr 170 fps);
  // k follows the energy ratio to the standard longbow at equal string.
  longbow_carbon:       { k: 1.13, brace: 7.0,  point: 125, tolerance: [0.10, 0.10], fingers: true },
  compound:             { k: 1.22, brace: 6.5,  point: 100, tolerance: [0.20, 0.08], fingers: false },
};

export const CAM_FACTORS = { soft: 0.94, medium: 1.0, hard: 1.08 };
export const STRING_FACTORS = { dacron: 0.95, modern: 1.0 };
// Traditional bows that are not cut to centre need an arrow that bends more around the riser.
export const CENTERSHOT_FACTORS = { past: 1.0, center: 0.97, before: 0.92 };

// ---------- Measured arrow speed ----------
// Typical speed of an ordinary bow of each type: draw weight (lb), draw length
// (in), arrow weight (gr) and speed (fps), at the type's reference brace height.
// vm: virtual mass (gr), the part of the energy kept by the limbs and string
// (Klopsteg 1943): arrow energy = bow energy x m / (m + vm).
// These are indicative values: adjust them here as real measurements come in.
const SPEED_REF = {
  recurve_competition:  { weight: 40, draw: 28, mass: 300, fps: 205, vm: 80 },
  recurve_super:        { weight: 40, draw: 28, mass: 300, fps: 213, vm: 80 },
  recurve_standard:     { weight: 45, draw: 28, mass: 450, fps: 180, vm: 100, string: 'modern' },
  longbow_standard:     { weight: 45, draw: 28, mass: 450, fps: 165, vm: 150, string: 'dacron' },
  longbow_carbon:       { weight: 45, draw: 28, mass: 450, fps: 180, vm: 150, string: 'modern' },
  compound:             { weight: 70, draw: 30, mass: 350, fps: 320, vm: 70, cam: 'medium' },
};
export const SPEED_LIMITS = { speed: [80, 400], speedMass: [150, 1200] };
const SPEED_CLAMP = [0.75, 1.3];

// The same cam and string factors as the spine model: once a speed is measured
// they cancel out, so the measurement replaces those estimates.
function efficiency(type, { cam, string }) {
  return (type === 'compound' ? CAM_FACTORS[cam] : STRING_FACTORS[string]) ?? 1;
}

/** Speed (fps) expected from an ordinary bow with this set-up, for an arrow of `mass` grains. */
export function expectedSpeed(bow, mass) {
  const r = SPEED_REF[bow.type];
  const stroke = Math.max(10, bow.drawLength - 1.75 - bow.braceHeight);
  const refStroke = r.draw - 1.75 - BOW_TYPES[bow.type].brace;
  const energy = (bow.drawWeight / r.weight) * (stroke / refStroke)
    * (efficiency(bow.type, bow) / efficiency(bow.type, r));
  return r.fps * Math.sqrt((energy * (r.mass + r.vm)) / (mass + r.vm));
}

/**
 * Correction from a measured speed, or null when speed and arrow weight are not both usable.
 * For a given arrow and power stroke, the mean force on the arrow is proportional to its
 * kinetic energy, so the load on the shaft scales with (measured / expected speed)^2.
 */
export function speedCorrection(bow) {
  const within = (v, [lo, hi]) => v >= lo && v <= hi;
  if (!within(bow.speed, SPEED_LIMITS.speed) || !within(bow.speedMass, SPEED_LIMITS.speedMass)) return null;
  const expected = expectedSpeed(bow, bow.speedMass);
  const raw = (bow.speed / expected) ** 2;
  const factor = Math.min(SPEED_CLAMP[1], Math.max(SPEED_CLAMP[0], raw));
  return { expected, factor, clamped: factor !== raw };
}

// Calibration constant: Olympic recurve, 40 lb on the fingers, 28" arrow,
// reference build => ideal static spine of 600 (Easton target chart region).
const C = 600 * 40;
const REF_LENGTH = 28;
const LENGTH_EXPONENT = 2.5;
const FRONT_EXPONENT = 1.5;
const REF_DRAW = 28;
// Typical target recurve build used by the calibration anchor.
const REF_BUILD = { gpi: 7.5, point: 100, insert: 10, nock: 8, fletching: 6 };

// Share of the arrow mass that sits in front of the shaft's middle, as seen by the shaft.
function frontShare({ gpi, length, point, insert, nock, fletching }) {
  const shaft = gpi * length;
  const front = point + insert + shaft / 2;
  return front / (shaft + point + insert + nock + fletching);
}
const REF_FRONT = frontShare({ ...REF_BUILD, length: REF_LENGTH });

/**
 * Equivalent bow weight for a given arrow build, with each factor exposed.
 * bow: { type, drawWeight, drawLength, braceHeight, cam, string, centershot, speed, speedMass }
 * build: { gpi, length, point, insert, nock, fletching }
 */
export function equivalentWeight(bow, build) {
  const t = BOW_TYPES[bow.type];
  const factors = [];
  factors.push(['bowType', t.k]);
  if (bow.type === 'compound') factors.push(['cam', CAM_FACTORS[bow.cam] ?? 1]);
  if (bow.type !== 'compound') {
    factors.push(['string', STRING_FACTORS[bow.string] ?? 1]);
    factors.push(['centershot', CENTERSHOT_FACTORS[bow.centershot] ?? 1]);
  }
  // Power stroke: a longer stroke accelerates the arrow for longer. AMO draw
  // length is measured to the pivot point + 1.75", brace height to the pivot.
  const stroke = Math.max(10, bow.drawLength - 1.75 - bow.braceHeight);
  const refStroke = REF_DRAW - 1.75 - t.brace;
  factors.push(['powerStroke', Math.sqrt(stroke / refStroke)]);
  const measured = speedCorrection(bow);
  if (measured) factors.push(['speed', measured.factor]);
  factors.push(['frontMass', Math.pow(frontShare(build) / REF_FRONT, FRONT_EXPONENT)]);
  const weight = factors.reduce((w, [, f]) => w * f, bow.drawWeight);
  return { weight, factors };
}

/** Ideal static spine for a build (spine = deflection in 1/1000 in, ASTM F2031). */
export function idealSpine(bow, build) {
  const { weight, factors } = equivalentWeight(bow, build);
  const spine = C / weight / Math.pow(build.length / REF_LENGTH, LENGTH_EXPONENT);
  return { spine, weight, factors };
}

/** Fit ratio and rating of an actual shaft. */
export function rate(bow, build, actualSpine) {
  const ideal = idealSpine(bow, build);
  const ratio = actualSpine / ideal.spine;
  const [stiffTol, weakTol] = BOW_TYPES[bow.type].tolerance;
  let grade;
  if (ratio < 1 - 2 * stiffTol || ratio > 1 + 2 * weakTol) grade = 'out';
  else if (ratio < 1 - stiffTol || ratio > 1 + weakTol) grade = 'tunable';
  else grade = 'good';
  // Distance normalised by the tolerance on the relevant side: 0 = perfect, 1 = edge of "good".
  const score = ratio < 1 ? (1 - ratio) / stiffTol : (ratio - 1) / weakTol;
  return { ...ideal, ratio, grade, score };
}

/** Total weight (gr), FOC (%) and grains per pound. */
export function arrowMetrics(bow, build) {
  const { gpi, length, point, insert, nock, fletching } = build;
  const shaft = gpi * length;
  const total = shaft + point + insert + nock + fletching;
  // Positions measured from the nock throat (in). Points and inserts sit at the
  // front of the shaft; fletching centred ~2" from the nock.
  const moment = shaft * (length / 2) + (point + insert) * (length - 0.5) + nock * 0 + fletching * 2;
  const balance = moment / total;
  const foc = ((balance - length / 2) / length) * 100;
  return { total, foc, gpp: total / bow.drawWeight, shaft };
}

// ---------- Wooden shafts ----------
// Wooden shafts are sold by outer diameter and by AMO spine in pounds, in 5 lb
// groups: spine (lb) = 26 / deflection (in) under 2 lb at the centre of a 26" span.
// The ideal static spine of the model (ASTM: 1.94 lb, 28" span) is converted
// with beam theory: deflection is proportional to load x span^3.
export const WOOD_DIAMETERS = {
  // Outer diameter in 64ths of an inch; usual spine range (lb) and typical gpi
  // of a cedar / pine shaft of that diameter (indicative, varies with species).
  '20': { label: '5/16"', inch: 20 / 64, range: [25, 50], gpi: 8.5 },
  '22': { label: '11/32"', inch: 22 / 64, range: [40, 70], gpi: 11 },
  '23': { label: '23/64"', inch: 23 / 64, range: [55, 90], gpi: 12.5 },
};
const AMO_PER_ASTM = (2 / 1.94) * (26 / 28) ** 3; // deflection ratio between the two tests
const WOOD_K = (26 * 1000) / AMO_PER_ASTM; // lb x ASTM spine, about 31500

/** Wooden shaft spine needed (lb), its 5 lb group and the diameters that cover it. */
export function woodSpine(bow, build, dia) {
  const ideal = idealSpine(bow, build);
  const lb = WOOD_K / ideal.spine;
  const low = Math.floor(lb / 5) * 5;
  const d = WOOD_DIAMETERS[dia];
  const inRange = !d || (lb >= d.range[0] && lb <= d.range[1]);
  const suits = Object.keys(WOOD_DIAMETERS).filter(k => lb >= WOOD_DIAMETERS[k].range[0] && lb <= WOOD_DIAMETERS[k].range[1]);
  return { ...ideal, lb, group: [low, low + 5], inRange, suits };
}
