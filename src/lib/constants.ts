/**
 * Every tunable number used by the calculators lives here.
 * Adjust these to calibrate TankMates; the tests check behaviour, not exact
 * values, so most tweaks only need a quick `npm test` to confirm nothing broke.
 */

// ---------------------------------------------------------------------------
// Stocking (bioload)
// ---------------------------------------------------------------------------

/**
 * Bioload of one fish = (adultSizeCm / REFERENCE_FISH_LENGTH_CM) ^ SIZE_EXPONENT × bodyMassFactor.
 * So a 5 cm fish with a body mass factor of 1.0 scores exactly 1 "bioload unit".
 */
export const REFERENCE_FISH_LENGTH_CM = 5

/**
 * How steeply bioload grows with length. 1 = linear ("cm per litre" style rules),
 * 3 = proportional to body mass. Waste output rises a little slower than mass,
 * and big fish in aquaria tend to be kept with more room, so 1.7 sits in between.
 * Raise it to make large fish count for more relative to small ones.
 */
export const SIZE_EXPONENT = 1.7

/**
 * Bioload units a tank can carry per litre of actual water, before the surface
 * adjustment. Calibrated so that, for example, a 65 L tank with 10 neon tetras
 * and 6 corydoras sits around 75%, and one adult oscar in 300 L around 50%.
 * Lower it to make the calculator more conservative.
 */
export const CAPACITY_UNITS_PER_LITRE = 0.33

/**
 * Surface area adjustment. For a rectangular tank, surface area per litre
 * depends only on height, so shallower tanks (more gas exchange per litre)
 * get a small bonus and taller ones a small penalty:
 *   factor = (REFERENCE_TANK_HEIGHT_CM / heightCm) ^ SURFACE_AREA_EXPONENT,
 * clamped to [SURFACE_FACTOR_MIN, SURFACE_FACTOR_MAX].
 * Set SURFACE_AREA_EXPONENT to 0 to switch the adjustment off.
 */
export const REFERENCE_TANK_HEIGHT_CM = 40
export const SURFACE_AREA_EXPONENT = 0.25
export const SURFACE_FACTOR_MIN = 0.85
export const SURFACE_FACTOR_MAX = 1.15

// ---------------------------------------------------------------------------
// Filtration
// ---------------------------------------------------------------------------

/** Recommended filter turnover per hour for a lightly stocked tank (5 = 5× tank volume per hour). */
export const BASE_TURNOVER_PER_HOUR = 5

/**
 * Flow assumed when the user doesn't know their filter's rating: a typical filter
 * sold for a tank of that size, as a multiple of the water volume per hour.
 */
export const TYPICAL_FILTER_TURNOVER_PER_HOUR = 6

/**
 * Extra turnover added per 100% of stocking:
 *   recommended flow = volume × BASE_TURNOVER × (1 + STOCKING_TURNOVER_WEIGHT × stocking fraction).
 * With 0.3, a 100% stocked tank needs 6.5× turnover and a 150% stocked tank 7.25×.
 */
export const STOCKING_TURNOVER_WEIGHT = 0.3

/**
 * Live plants take up ammonia and nitrate, doing part of the filter's job.
 * The recommended flow is multiplied by the factor for the tank's plant level,
 * so 0.8 means a heavily planted tank needs 20% less flow.
 */
export const PLANT_FILTRATION_FACTOR = {
  none: 1,
  low: 0.95,
  moderate: 0.9,
  heavy: 0.8,
} as const

/**
 * Share of the box volume taken up by plants and the deeper substrate a planted tank needs.
 * Only applied to the calculated volume; an actual water volume the user enters is used as is.
 */
export const PLANT_VOLUME_DISPLACEMENT = {
  none: 0,
  low: 0.02,
  moderate: 0.05,
  heavy: 0.08,
} as const

// ---------------------------------------------------------------------------
// Result thresholds (percentages)
// ---------------------------------------------------------------------------

/** Stocking bar: green below this, amber from here up to STOCKING_OVER_PERCENT. */
export const STOCKING_CAUTION_PERCENT = 85
/** Stocking bar turns red, and an "overstocked" problem is raised, above this. */
export const STOCKING_OVER_PERCENT = 100

/** Filtration bar: green at or above this. */
export const FILTRATION_GOOD_PERCENT = 100
/** Filtration bar: amber from here up to FILTRATION_GOOD_PERCENT, red below. */
export const FILTRATION_CAUTION_PERCENT = 85

// ---------------------------------------------------------------------------
// Compatibility
// ---------------------------------------------------------------------------

/**
 * A predatory fish is assumed able to eat any tankmate whose adult length is
 * below this fraction of its own adult length (1/3 ≈ 0.33).
 */
export const PREDATION_SIZE_RATIO = 0.33

/**
 * Peaceful fish at least this long (cm) are still likely to pick off shrimp,
 * especially young ones. Predatory or non-peaceful fish are a risk at any size.
 */
export const INVERT_THREAT_MIN_FISH_CM = 8

/**
 * Invertebrates (other than snails) up to this adult length (cm) count as
 * "small" for the shrimp and small invertebrate check.
 */
export const SMALL_INVERT_MAX_CM = 5

// ---------------------------------------------------------------------------
// Input limits
// ---------------------------------------------------------------------------

/** Upper bounds used to sanitise user input and share links. */
export const MAX_DIMENSION_CM = 1000
export const MAX_VOLUME_L = 20000
export const MAX_FILTER_LPH = 50000
export const MAX_FILTERS = 6
export const MAX_QUANTITY = 999
