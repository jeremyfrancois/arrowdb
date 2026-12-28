// Stu Miller's Dynamic Spine Calculator (rev. 12/25/10-V2), ported from the
// formulas of his Excel workbook so its results can be used in the arrow finder.
//
// The calculator compares two numbers, both in "dynamic spine pounds":
//  - the dynamic spine the bow requires (cell I13 of the workbook);
//  - the dynamic spine of an arrow build (cell J5).
// They should be within about 2 lb of each other; brace height and strike plate
// do the rest of the tuning. Spines in pounds follow the AMO convention:
// 26 / deflection (in) under 2 lb at the centre of a 26" span.
//
// Cell references are given next to each formula to make checking against the
// workbook easy. The model is meant for bows shot with fingers (longbows and
// recurves); it has no compound settings.

// Bow efficiency classes (column D of the bow list, generic entries).
export const STU_BOWS = {
  selfLongbow: 0.97,   // all-wood bow, straight-limbed longbow
  drLongbow: 1.00,     // deflex/reflex longbow, modern materials
  recurve: 1.04,
  perfRecurve: 1.07,   // performance recurve / horsebow: carbon or foam-core limbs
};

// String material (table P51:R57).
export const STU_STRINGS = {
  b50: 1, ff6: 1.15, ff8: 1.125, ff10: 1.1, ff12: 1.075, ff14: 1.05, ff16: 1.025,
};

// Strike plate positions offered by the workbook (P35:P50), in inches from the
// string centreline: negative = cut past centre, positive = not cut to centre.
export const STU_STRIKES = [-3 / 16, -1 / 8, -1 / 16, 0, 1 / 16, 1 / 8, 3 / 16, 1 / 4, 5 / 16, 3 / 8, 7 / 16, 1 / 2, 9 / 16, 5 / 8, 3 / 4, 7 / 8];

// Strike plate position -> dynamic spine added to the requirement (S23:T113).
// The workbook looks the position up with an approximate VLOOKUP: the largest
// position not above the input is used.
const STRIKE_POS = [
  -0.1875, -0.17625, -0.165, -0.155, -0.145, -0.135, -0.125, -0.1188, -0.1126, -0.1067,
  -0.1008, -0.0945, -0.0882, -0.0819, -0.0756, -0.06905, -0.0625, -0.05645, -0.0504, -0.0441,
  -0.0378, -0.0315, -0.0252, -0.0189, -0.0126, -0.0063, 0, 0.0105, 0.021, 0.0315,
  0.042, 0.05225, 0.0625, 0.07062, 0.07875, 0.08663, 0.0945, 0.1025, 0.1105, 0.11775,
  0.125, 0.1355, 0.146, 0.1565, 0.167, 0.17725, 0.1875, 0.194, 0.2005, 0.20675,
  0.213, 0.21925, 0.2255, 0.23175, 0.238, 0.244, 0.25, 0.266, 0.282, 0.29725,
  0.3125, 0.32875, 0.345, 0.36, 0.375, 0.3905, 0.406, 0.42175, 0.4375, 0.45375,
  0.47, 0.485, 0.5, 0.516, 0.532, 0.54725, 0.5625, 0.59375, 0.625, 0.6458,
  0.6666, 0.6874, 0.7082, 0.7291, 0.75, 0.7708, 0.7916, 0.8125, 0.8334, 0.8542, 0.875,
];
// The added spine falls by 0.5 lb per row, from +18 lb at -3/16".
const strikeSpine = i => 18 - 0.5 * i;

export function strikeAdjustment(pos) {
  let i = 0;
  while (i + 1 < STRIKE_POS.length && STRIKE_POS[i + 1] <= pos + 1e-9) i++;
  return strikeSpine(i);
}

// ASTM static spine (1/1000 in, 1.94 lb on 28") -> AMO deflection (in, 2 lb on 26").
// The workbook converts with a factor of 0.825 (column E of the shaft list).
export const ASTM_TO_AMO = 0.825;
const REF_DIAMETER = 11 / 32;

const log = (x, base) => Math.log(x) / Math.log(base);

/**
 * Draw weight at the archer's draw length (I13). When the weight is already
 * measured at that draw length, ratedDraw = drawLength and nothing changes.
 */
function weightAtDraw(w, ratedDraw, draw) {
  return w + (draw - ratedDraw) * (3 + (log(w / (241 - w) + 2.4, 1.138) - 7.59) * 3);
}

/**
 * Dynamic spine (lb) the bow requires (cell I13).
 * bow: { stuBow, drawWeight, ratedDraw?, drawLength?, stuString, strike, formFactor }
 */
export function stuRequired(bow) {
  const eff = STU_BOWS[bow.stuBow] ?? 1;
  const string = STU_STRINGS[bow.stuString] ?? 1;
  const form = Number(bow.formFactor) || 0;
  const ratedDraw = bow.ratedDraw ?? bow.drawLength ?? 28;
  const weight = weightAtDraw(bow.drawWeight, ratedDraw, bow.drawLength ?? ratedDraw);
  const strike = strikeAdjustment(bow.strike ?? 0);
  const required = eff * weight * string * (1 + 0.015 * form) + strike;
  return { required, weight, eff, string, form: 1 + 0.015 * form, strike };
}

/**
 * Dynamic spine (lb) of an arrow build (cells P21, J5).
 * shaft: { amo (AMO deflection, in) | spine (ASTM), gpi, diameter (outer, in), wood? }
 * build: { length (BOP, in), point, insert, nock, fletching, footLength?, footWeight? }
 */
export function stuDynamic(shaft, build) {
  const amo = shaft.amo ?? (shaft.spine / 1000) * ASTM_TO_AMO;
  const { length, point, insert = 0, nock, fletching, footLength = 0, footWeight = 0 } = build;
  const total = shaft.gpi * length + point + insert + fletching + nock + footWeight; // L5
  const { lengthFactor, massFactor } = buildFactors(shaft, build);
  const base = 26 / (amo * lengthFactor * massFactor); // P21
  const diameterTerm = ((shaft.diameter ?? REF_DIAMETER) - REF_DIAMETER) * 30; // P22
  const dynamic = base + (base * 9.5 - total) * 0.025 + diameterTerm; // J5
  return { dynamic, base, total, lengthFactor, massFactor, diameterTerm };
}

function buildFactors(shaft, build) {
  const { length, point, insert = 0, nock, fletching, footLength = 0, footWeight = 0 } = build;
  // Shaft length relative to 29", 2.8 times stronger than proportional; wooden
  // shafts count 0.9" longer.
  const lengthFactor = 1 + ((length - 29 + (shaft.wood ? 0.9 : 0) - footLength) / 29) * 2.8;
  // Front mass relative to a 125 gr point (minus the 10 gr that sit in the reference build),
  // offset by what sits at the back of the arrow.
  const front = point + insert + footWeight + footLength * shaft.gpi - 125 - fletching + 10 - nock;
  const massFactor = 1 + (front / 125) * 0.4;
  return { lengthFactor, massFactor };
}

/**
 * Static spine a shaft must have for its dynamic spine to equal `required`:
 * the inverse of stuDynamic. Returns AMO pounds and the ASTM spine.
 */
export function stuStaticFor(required, shaft, build) {
  const total = shaft.gpi * build.length + build.point + (build.insert || 0) + build.fletching + build.nock + (build.footWeight || 0);
  const { lengthFactor, massFactor } = buildFactors(shaft, build);
  const diameterTerm = ((shaft.diameter ?? REF_DIAMETER) - REF_DIAMETER) * 30;
  const base = (required + 0.025 * total - diameterTerm) / 1.2375;
  const amo = 26 / (base * lengthFactor * massFactor);
  return { lb: 26 / amo, spine: (amo / ASTM_TO_AMO) * 1000 };
}

// The workbook says the two numbers should be within ~2 lb. Beyond 4 lb, the
// gap is more than brace height and strike plate can usually make up.
export const STU_TOLERANCE = 2;

/** Rating in the same shape as spine.js rate(), plus the dynamic spines. */
export function stuRate(bow, shaft, build) {
  const req = stuRequired(bow);
  const dyn = stuDynamic(shaft, build);
  const diff = dyn.dynamic - req.required; // > 0: the arrow is stiffer than required
  const ideal = stuStaticFor(req.required, shaft, build);
  const ratio = shaft.spine / ideal.spine; // > 1: weaker, as in spine.js
  const abs = Math.abs(diff);
  const grade = abs <= STU_TOLERANCE ? 'good' : abs <= 2 * STU_TOLERANCE ? 'tunable' : 'out';
  return { ...req, ...dyn, diff, ratio, spine: ideal.spine, grade, score: abs / STU_TOLERANCE };
}

/**
 * Initial arrow speed (fps) and kinetic energy (ft-lb), cells O5 and P5.
 * Calibrated by Stu Miller on a shooting machine; read it as a maximum.
 */
export function stuSpeed(bow, total) {
  const w = bow.drawWeight;
  const ratedDraw = bow.ratedDraw ?? bow.drawLength ?? 28;
  const draw = bow.drawLength ?? ratedDraw;
  const weight = w + (draw - ratedDraw) * (3 + Math.log10(w / (100 - w)) * 3);
  const eff = STU_BOWS[bow.stuBow] ?? 1;
  const string = STU_STRINGS[bow.stuString] ?? 1;
  const fps = 200 / Math.log10(total / (eff * weight * (string - 0.05))) - 20;
  return { fps, energy: (total / 451080) * fps * fps, gpp: total / weight };
}
