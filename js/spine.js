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
  // k: dynamic factor relative to an Olympic recurve shot with fingers.
  // ref: typical brace height (in) and point weight (gr) for that bow type.
  olympic:     { k: 1.00, brace: 8.75, point: 110, tolerance: [0.08, 0.08], fingers: true },
  barebow:     { k: 1.03, brace: 8.5,  point: 150, tolerance: [0.08, 0.08], fingers: true },
  hyper:       { k: 1.08, brace: 8.75, point: 110, tolerance: [0.08, 0.08], fingers: true },
  trad_recurve:{ k: 1.06, brace: 7.75, point: 125, tolerance: [0.10, 0.10], fingers: true },
  longbow:     { k: 1.00, brace: 7.0,  point: 125, tolerance: [0.10, 0.10], fingers: true },
  compound:    { k: 1.22, brace: 6.5,  point: 100, tolerance: [0.20, 0.08], fingers: false },
};

export const CAM_FACTORS = { soft: 0.94, medium: 1.0, hard: 1.08 };
export const STRING_FACTORS = { dacron: 0.95, modern: 1.0 };
// Traditional bows that are not cut to centre need an arrow that bends more around the riser.
export const CENTERSHOT_FACTORS = { past: 1.0, center: 0.97, before: 0.92 };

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
 * bow: { type, drawWeight, drawLength, braceHeight, cam, string, centershot }
 * build: { gpi, length, point, insert, nock, fletching }
 */
export function equivalentWeight(bow, build) {
  const t = BOW_TYPES[bow.type];
  const factors = [];
  factors.push(['bowType', t.k]);
  if (bow.type === 'compound') factors.push(['cam', CAM_FACTORS[bow.cam] ?? 1]);
  if (bow.type === 'trad_recurve' || bow.type === 'longbow') {
    factors.push(['string', STRING_FACTORS[bow.string] ?? 1]);
    factors.push(['centershot', CENTERSHOT_FACTORS[bow.centershot] ?? 1]);
  }
  // Power stroke: a longer stroke accelerates the arrow for longer. AMO draw
  // length is measured to the pivot point + 1.75", brace height to the pivot.
  const stroke = Math.max(10, bow.drawLength - 1.75 - bow.braceHeight);
  const refStroke = REF_DRAW - 1.75 - t.brace;
  factors.push(['powerStroke', Math.sqrt(stroke / refStroke)]);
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
