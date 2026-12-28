// ArrowDB dynamic spine model.
//
// One model for every bow. For bows shot with fingers (recurves and longbows)
// it merges ArrowDB's beam model with the empirical corrections of Stu Miller's
// Dynamic Spine Calculator (see js/stumiller.js, an exact port of that
// spreadsheet), and its coefficients are fitted on three sets of data:
//  - Stu Miller's results on 3,000 random recurve and longbow set-ups;
//  - the Easton target chart for recurves with carbon limbs (88 cells,
//    25" to 32" arrows, 21 to 73 lb), for competition limbs;
//  - arrows that tune well on a Border CV2 super-recurve (44 lb, 30" draw).
// Compound bows keep ArrowDB's original model, calibrated on manufacturer charts.
//
// Physical basis (see the "How it works" section of finder.html for references):
//  - During the power stroke the string pushes the nock with a force that scales
//    with the draw weight. The shaft behaves like a slender column loaded
//    axially; its tendency to flex is governed by the ratio between that load
//    and its bending stiffness EI (Klopsteg 1943, Pekalski 1990,
//    Kooi & Sparenberg 1997, Park 2013).
//  - Static spine (ASTM F2031: 1.94 lb at the centre of a 28" span) is a
//    deflection, so EI is proportional to 1 / spine.
//  - Required stiffness grows with shaft length to a power between Euler
//    buckling (2) and static bending (3); the fit gives 2.45 (2.5 for compounds).
//  - Mass at the front of the shaft (point + insert) must be accelerated through
//    the shaft, which increases the compressive load: heavier points make an
//    arrow act weaker. A heavier arrow overall takes more energy from the bow
//    and loads the shaft more (Stu Miller's total weight term).
//  - Fingers bows: the arrow has to bend around the riser. The further the
//    strike plate is inside the string line (cut past centre), the stiffer the
//    shaft must be: Stu Miller's strike plate table, added in pounds. Larger
//    diameter shafts act stiffer (Stu Miller's diameter term).
//
// Result: an "equivalent bow weight" and, for any shaft, a fit ratio
// (actual static spine / ideal static spine). 1.00 is a perfect match,
// < 1 means the arrow acts stiffer than ideal, > 1 weaker.

import { STU_STRINGS, strikeAdjustment } from './stumiller.js';

export const BOW_TYPES = {
  // Recurves and longbows have one profile per limb type.
  // k: efficiency factor applied to the draw weight (fitted, see above).
  // brace: typical brace height (in) for that bow type, reference of the power stroke.
  recurve_competition:  { k: 1.062, brace: 8.75, tolerance: [0.12, 0.08], fingers: true },
  recurve_super:        { k: 0.856, brace: 8.75, tolerance: [0.12, 0.08], fingers: true },
  recurve_standard:     { k: 0.843, brace: 7.75, tolerance: [0.12, 0.08], fingers: true },
  longbow_self:         { k: 0.789, brace: 7.0,  tolerance: [0.15, 0.08], fingers: true },
  longbow_standard:     { k: 0.808, brace: 7.5,  tolerance: [0.15, 0.08], fingers: true },
  longbow_carbon:       { k: 0.857, brace: 7.5,  tolerance: [0.15, 0.08], fingers: true },
  compound:             { k: 1.22,  brace: 6.5,  tolerance: [0.20, 0.08], fingers: false },
};

export const CAM_FACTORS = { soft: 0.94, medium: 1.0, hard: 1.08 };
// String material and strand count (Stu Miller): a lighter string is faster.
export const STRING_FACTORS = STU_STRINGS;
// Strike plate positions offered (in from the string centreline, < 0: cut past centre).
export { STU_STRIKES as STRIKE_POSITIONS } from './stumiller.js';

// Fitted coefficients of the fingers-bow model.
const FINGERS = {
  strike: 0.625,     // share of Stu Miller's strike plate table (lb) that is kept
  diameter: 1.24,    // x Stu Miller's diameter term: 30 lb per inch from 11/32"
  length: 2.45,      // length exponent
  front: 1.52,       // front mass exponent
  mass: 0.66,        // total arrow weight exponent
};
const REF_DIAMETER = 11 / 32;
// Outer diameter assumed when the catalogue does not give one (typical carbon shaft).
const DEFAULT_DIAMETER = 0.25;
const REF_TOTAL = 350;
// AMO pounds x ASTM spine: spine (lb) = 26 / deflection under 2 lb on a 26" span,
// and Stu Miller's AMO deflection = ASTM deflection x 0.825.
const AMO_ASTM = 26000 / 0.825;

// ---------- Measured arrow speed ----------
// Typical speed of an ordinary bow of each type: draw weight (lb), draw length
// (in), arrow weight (gr) and speed (fps), at the type's reference brace height.
// vm: virtual mass (gr), the part of the energy kept by the limbs and string
// (Klopsteg 1943): arrow energy = bow energy x m / (m + vm).
// These are indicative values: adjust them here as real measurements come in.
const SPEED_REF = {
  recurve_competition:  { weight: 45, draw: 28, mass: 450, fps: 190, vm: 80, string: 'ff16' },
  recurve_super:        { weight: 45, draw: 28, mass: 450, fps: 200, vm: 80, string: 'ff16' },
  recurve_standard:     { weight: 45, draw: 28, mass: 450, fps: 175, vm: 100, string: 'ff16' },
  longbow_self:         { weight: 45, draw: 28, mass: 450, fps: 160, vm: 160, string: 'b50' },
  longbow_standard:     { weight: 45, draw: 28, mass: 450, fps: 165, vm: 150, string: 'b50' },
  longbow_carbon:       { weight: 45, draw: 28, mass: 450, fps: 180, vm: 150, string: 'ff16' },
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

// Compound model: calibrated so that 60 lb peak, 28" arrow, reference build => about 350.
const C = 600 * 40;
const REF_LENGTH = 28;
const LENGTH_EXPONENT = 2.5;
const FRONT_EXPONENT = 1.5;
const REF_DRAW = 28;
// Reference build of the front mass share.
const REF_BUILD = { gpi: 7.5, point: 100, insert: 0, nock: 8, fletching: 6 };

// Share of the arrow mass that sits in front of the shaft's middle, as seen by the shaft.
function frontShare({ gpi, length, point, insert, nock, fletching }) {
  const shaft = gpi * length;
  const front = point + insert + shaft / 2;
  return front / (shaft + point + insert + nock + fletching);
}
const REF_FRONT = frontShare({ ...REF_BUILD, length: REF_LENGTH });

/**
 * Equivalent bow weight for a given arrow build, with each factor exposed.
 * bow: { type, drawWeight, drawLength, braceHeight, cam, string, strike, formFactor, speed, speedMass }
 * build: { gpi, length, point, insert, nock, fletching, diameter?, wood? }
 * factors: multipliers; offsets: pounds added before the arrow factors (fingers bows).
 */
export function equivalentWeight(bow, build) {
  const t = BOW_TYPES[bow.type];
  const factors = [['bowType', t.k]];
  const offsets = [];
  if (t.fingers) {
    factors.push(['string', STRING_FACTORS[bow.string] ?? 1]);
    if (bow.formFactor) factors.push(['form', 1 + 0.015 * bow.formFactor]);
  } else {
    factors.push(['cam', CAM_FACTORS[bow.cam] ?? 1]);
  }
  // Power stroke: a longer stroke accelerates the arrow for longer. AMO draw
  // length is measured to the pivot point + 1.75", brace height to the pivot.
  const stroke = Math.max(10, bow.drawLength - 1.75 - bow.braceHeight);
  const refStroke = REF_DRAW - 1.75 - t.brace;
  factors.push(['powerStroke', Math.sqrt(stroke / refStroke)]);
  const measured = speedCorrection(bow);
  if (measured) factors.push(['speed', measured.factor]);
  let weight = factors.reduce((w, [, f]) => w * f, bow.drawWeight);
  const share = frontShare(build) / REF_FRONT;
  if (t.fingers) {
    offsets.push(['strike', FINGERS.strike * strikeAdjustment(bow.strike ?? -0.1875)]);
    const dia = build.diameter > 0 ? build.diameter : DEFAULT_DIAMETER;
    offsets.push(['diameter', -FINGERS.diameter * 30 * (dia - REF_DIAMETER)]);
    weight = offsets.reduce((w, [, v]) => w + v, weight);
    const { total } = arrowMetrics(bow, build);
    const arrow = [['frontMass', share ** FINGERS.front], ['arrowMass', (total / REF_TOTAL) ** FINGERS.mass]];
    factors.push(...arrow);
    weight = arrow.reduce((w, [, f]) => w * f, weight);
  } else {
    factors.push(['frontMass', share ** FRONT_EXPONENT]);
    weight *= share ** FRONT_EXPONENT;
  }
  return { weight, factors, offsets };
}

/** Ideal static spine for a build (spine = deflection in 1/1000 in, ASTM F2031). */
export function idealSpine(bow, build) {
  const eq = equivalentWeight(bow, build);
  let spine;
  if (BOW_TYPES[bow.type].fingers) {
    // Stu Miller counts a wooden shaft 0.9" longer than its length.
    const length = build.length + (build.wood ? 0.9 : 0);
    spine = AMO_ASTM / eq.weight / Math.pow(length / REF_LENGTH, FINGERS.length);
  } else {
    spine = C / eq.weight / Math.pow(build.length / REF_LENGTH, LENGTH_EXPONENT);
  }
  return { spine, ...eq };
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
