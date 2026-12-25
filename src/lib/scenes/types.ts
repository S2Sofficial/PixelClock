/**
 * Modular pixel scene types and layout constants.
 *
 * Canvas geometry stays identical to the core PixelWeather card:
 * 138 x 108 logical units at K = 2 cells/unit (276 x 216 landscape cells above the 24-hour strip).
 */

export const K = 2
export const UNITS = 138
export const DEFAULT_SHORE = 71
export const CW = UNITS * K // 276
export const SH = 108 * K // 216
export const CH = 142 * K // 284

/** Material IDs controlling day/night, sun-angle, glass lamp glow, water reflections, and snow accumulation. */
export const M = {
  SKY: 0,
  FAR: 1,
  MID: 2,
  NEAR: 3,
  TREE: 4,
  WALL: 6,
  SIDE: 7,
  ROOF: 8,
  GLASS: 9,
  WOOD: 10,
  ROAD: 11,
  WATER: 12,
  GLOW: 13,
  FOAM: 14,
} as const

export type MaterialId = (typeof M)[keyof typeof M]

export type SceneCategory =
  | "india-landmark"
  | "india-city"
  | "india-nature"
  | "india-industrial"
  | "india-rural"
  | "global-landmark"
  | "aesthetic"

export type WaterMode = "lake" | "river" | "sea" | "rapids" | "pool" | "none"

export interface WaterSpec {
  mode: WaterMode
  /** Unit Y where water begins (e.g. 71 for lake, 108 for none). */
  topUnit: number
  /** Horizontal reflection squeeze factor (default 1.55). */
  reflectScale?: number
}

export interface RoadTrafficSpec {
  /** Road center Y in logical units. */
  y: number
  /** Road half-height / thickness in units. */
  h: number
  lanes: 1 | 2
  /** Approximate vehicles across the card (3..11). */
  density: number
  /** Pixels per second scale multiplier. */
  speed: number
  /** Urban buses/auto-rickshaws vs mine haulers/trucks. */
  style: "city" | "expressway" | "industrial" | "town"
}

export interface TrainSpec {
  y: number
  xMin: number
  xMax: number
  speed: number
  cars: number
  direction: 1 | -1
  style: "metro" | "toy-steam" | "shinkansen" | "local"
}

export interface BoatSpec {
  x: number
  y: number
  kind: "rowboat" | "shikara" | "houseboat" | "trawler" | "ferry" | "yacht"
  driftSpeed?: number
  dir?: 1 | -1
}

export interface RafterSpec {
  yBase: number
  xMin: number
  xMax: number
  speed: number
}

export interface AnimalSpec {
  x: number
  y: number
  kind: "cow" | "elephant" | "camel" | "yak" | "rhino" | "goat"
  range: number
  speed: number
  seed: number
}

export interface SmokeSpec {
  ux: number
  uy: number
  count: number
  rise: number
  spread: number
  steam?: boolean
}

export interface WaterfallSpec {
  x0: number
  x1: number
  y0: number
  y1: number
}

export interface WheelSpec {
  cx: number
  cy: number
  r: number
  kind: "turbine" | "mine-pulley" | "windmill" | "ferris"
  speed?: number
}

export interface BeaconSpec {
  x: number
  y: number
  reach: number
  speed: number
}

export interface DiyaZoneSpec {
  xMin: number
  xMax: number
  yMin: number
  yMax: number
  count: number
}

export interface FlagStringSpec {
  x0: number
  y0: number
  x1: number
  y1: number
  count: number
}

export interface DynamicSceneSpec {
  roads: RoadTrafficSpec[]
  trains: TrainSpec[]
  boats: BoatSpec[]
  rafters: RafterSpec[]
  animals: AnimalSpec[]
  smoke: SmokeSpec[]
  waterfalls: WaterfallSpec[]
  wheels: WheelSpec[]
  beacons: BeaconSpec[]
  diyas: DiyaZoneSpec[]
  flags: FlagStringSpec[]
  /** Dawn/dusk bird flock base positions [ux, uy, ...]. */
  birds: number[]
  /** Optional lightning rod avoidance / star ceiling tweak. */
  cityGlow?: boolean
}

export interface BuiltScene {
  mat: Uint8Array
  base: Float32Array
  turn: Float32Array
  bank: Uint8Array
  water: WaterSpec
  dynamic: DynamicSceneSpec
}

export interface SceneMetadata {
  id: string
  name: string
  region: string
  country: string
  category: SceneCategory
  subtitle: string
  /** True for urban cities with roads & cars; false for rural/nature/landmark retreats. */
  urban: boolean
  /** Match keywords checked lowercase against location names and search queries. */
  keywords: string[]
  lat: number
  lon: number
  /** Automatic match radius in km when coordinates fall nearby. */
  radiusKm: number
}

export interface SceneSpec extends SceneMetadata {
  build: () => BuiltScene
}

export type ScenePreference = "auto" | string
