export type Temperament = 'peaceful' | 'semi-aggressive' | 'aggressive'

export type SwimLevel = 'top' | 'middle' | 'bottom' | 'all'

export const CATEGORIES = [
  { id: 'tetra', label: 'Tetras & characins' },
  { id: 'rasbora', label: 'Rasboras' },
  { id: 'danio', label: 'Danios & minnows' },
  { id: 'barb', label: 'Barbs' },
  { id: 'rainbowfish', label: 'Rainbowfish' },
  { id: 'livebearer', label: 'Livebearers' },
  { id: 'killifish', label: 'Killifish' },
  { id: 'betta', label: 'Bettas' },
  { id: 'gourami', label: 'Gouramis' },
  { id: 'angelfish', label: 'Angelfish' },
  { id: 'discus', label: 'Discus' },
  { id: 'corydoras', label: 'Corydoras' },
  { id: 'pleco', label: 'Plecos' },
  { id: 'loach', label: 'Loaches' },
  { id: 'catfish', label: 'Other catfish' },
  { id: 'african-cichlid', label: 'African cichlids' },
  { id: 'american-cichlid', label: 'American cichlids' },
  { id: 'dwarf-cichlid', label: 'Dwarf cichlids' },
  { id: 'goldfish', label: 'Goldfish & coldwater' },
  { id: 'other', label: 'Other fish' },
  { id: 'shrimp', label: 'Shrimp' },
  { id: 'snail', label: 'Snails' },
  { id: 'invertebrate', label: 'Other invertebrates' },
] as const

export type Category = (typeof CATEGORIES)[number]['id']

export interface Species {
  /** Stable URL-safe slug, e.g. "neon-tetra". Used in share links, so never rename. */
  id: string
  commonName: string
  scientificName: string
  aliases: string[]
  category: Category
  /** Typical adult length in aquaria, in centimetres. */
  adultSizeCm: number
  /** Bioload multiplier: ~0.2 shrimp, 0.8 slender, 1.0 average, 1.3–1.5 deep bodied, 1.8+ heavy waste. */
  bodyMassFactor: number
  minTankLitres: number
  minTankLengthCm: number
  tempMinC: number
  tempMaxC: number
  phMin: number
  phMax: number
  temperament: Temperament
  finNipper: boolean
  longFinned: boolean
  /** Predatory or opportunistic: will eat fish small enough to fit in its mouth. */
  predatory: boolean
  invertebrate: boolean
  minGroupSize: number
  swimLevel: SwimLevel
  /** Each note is one plain-English sentence, shown as a heads-up when the species is added. */
  notes: string[]
  /** True once the entry has been checked against reliable sources. */
  verified: boolean
}

export type UnitSystem = 'metric' | 'imperial'

/** How heavily the tank is planted with live plants. */
export type PlantLevel = 'none' | 'low' | 'moderate' | 'heavy'

export const PLANT_LEVELS: readonly PlantLevel[] = ['none', 'low', 'moderate', 'heavy']

export interface StockEntry {
  speciesId: string
  quantity: number
}

/** The whole user setup. Always stored in metric; converted only for display. */
export interface TankSetup {
  units: UnitSystem
  lengthCm: number
  widthCm: number
  heightCm: number
  /** Actual water volume in litres, or null to use the volume calculated from dimensions. */
  waterVolumeOverrideL: number | null
  plants: PlantLevel
  /**
   * Flow rate of each filter in litres per hour. null means "not sure": a typical
   * filter for the tank size is assumed (see TYPICAL_FILTER_TURNOVER_PER_HOUR).
   */
  filtersLph: (number | null)[]
  stock: StockEntry[]
}

export type Severity = 'problem' | 'heads-up'

export interface Warning {
  /** Stable key, unique within one result set. */
  id: string
  severity: Severity
  message: string
}

export interface Range {
  min: number
  max: number
}
