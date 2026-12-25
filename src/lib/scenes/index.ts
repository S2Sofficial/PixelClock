import { EAST_CENTRAL_INDIA_SCENES } from "@/lib/scenes/packEastCentralIndia"
import { NORTH_INDIA_SCENES } from "@/lib/scenes/packNorthIndia"
import { RURAL_GLOBAL_AESTHETIC_SCENES } from "@/lib/scenes/packRuralGlobalAesthetic"
import { WEST_SOUTH_INDIA_SCENES } from "@/lib/scenes/packWestSouthIndia"
import { distanceKm } from "@/lib/scenes/math"
import type { SceneCategory, ScenePreference, SceneSpec } from "@/lib/scenes/types"
import type { WeatherCondition } from "@/lib/settings"

export * from "@/lib/scenes/types"
export { renderDynamicElements } from "@/lib/scenes/dynamic"

/**
 * Full modular catalog of 44 dithered pixel scenes.
 * India landmarks and major cities lead the registry; rural retreats, biome vibes,
 * and iconic global cities cover any coordinate cleanly offline.
 */
export const SCENE_CATALOG: SceneSpec[] = [
  ...NORTH_INDIA_SCENES,
  ...EAST_CENTRAL_INDIA_SCENES,
  ...WEST_SOUTH_INDIA_SCENES,
  ...RURAL_GLOBAL_AESTHETIC_SCENES,
]

const SCENE_MAP = new Map<string, SceneSpec>(SCENE_CATALOG.map((s) => [s.id, s]))

export const DEFAULT_OFFLINE_SCENE_ID = "aesthetic-lake-cottage"

export function getSceneById(id: string | null | undefined): SceneSpec {
  if (id && SCENE_MAP.has(id)) return SCENE_MAP.get(id) as SceneSpec
  return SCENE_MAP.get(DEFAULT_OFFLINE_SCENE_ID) as SceneSpec
}

export const SCENE_CATEGORY_LABELS: Record<SceneCategory, string> = {
  "india-landmark": "India Monuments & Heritage",
  "india-city": "India Metros & Skylines",
  "india-nature": "India Mountains, Lakes & Coasts",
  "india-industrial": "India Mines & Steel Plants",
  "india-rural": "Rural & Wildlife Sanctuaries",
  aesthetic: "Regional Climate & Vibes",
  "global-landmark": "World Cities",
}

export interface SceneResolutionResult {
  scene: SceneSpec
  source: "manual" | "landmark" | "nearby" | "rural" | "climate" | "offline-default"
}

export interface ResolveSceneInput {
  preference: ScenePreference
  provideLocation: boolean
  locationName?: string
  lat?: number
  lon?: number
  tempC?: number
  condition?: WeatherCondition
}

const RURAL_RE = /\b(village|gram|gaon|tehsil|taluka|panchayat|farm|khet|hamlet|rural|kasba)\b/i
const WILDLIFE_RE = /\b(forest|sanctuary|wildlife|national\s+park|reserve|tiger|safari)\b/i
const COASTAL_RE = /\b(port|bay|beach|island|coast|harbour|harbor|cove|lighthouse|dwarka|andaman)\b/i
const DESERT_RE = /\b(desert|dune|thar|kutch|sahara|oasis|arid)\b/i

/**
 * Selects the best matching pixel-art background panel for the active location & climate.
 * Contributors can add new cities simply by adding entries to one of the pack files.
 */
export function resolveSceneForContext(input: ResolveSceneInput): SceneResolutionResult {
  const pref = input.preference?.trim()
  if (pref && pref !== "auto" && SCENE_MAP.has(pref)) {
    return { scene: getSceneById(pref), source: "manual" }
  }

  if (!input.provideLocation) {
    return { scene: getSceneById(DEFAULT_OFFLINE_SCENE_ID), source: "offline-default" }
  }

  const rawName = (input.locationName ?? "").trim()
  const norm = rawName.toLowerCase()
  const lat = input.lat
  const lon = input.lon

  // 1. Check wildlife sanctuary & rural village elevation/Himalaya context before generic village keywords,
  //    while still letting explicit landmark cities (e.g. "New Delhi", "Rishikesh") win first.
  let bestKeywordScene: SceneSpec | null = null
  let bestKeywordLen = 0
  if (norm) {
    for (const scene of SCENE_CATALOG) {
      if (scene.category === "india-rural") continue
      for (const kw of scene.keywords) {
        if (norm.includes(kw) && kw.length > bestKeywordLen) {
          bestKeywordLen = kw.length
          bestKeywordScene = scene
        }
      }
    }
  }
  if (bestKeywordScene) {
    return { scene: bestKeywordScene, source: "landmark" }
  }

  // 2. Rural / Sanctuary explicit names get tranquil rural/animal nature scenes instead of cars.
  if (WILDLIFE_RE.test(rawName)) {
    return { scene: getSceneById("rural-forest-wildlife"), source: "rural" }
  }
  if (RURAL_RE.test(rawName)) {
    const isHimalayan =
      lat !== undefined && lon !== undefined && lat >= 28 && lat <= 37 && lon >= 73 && lon <= 97
    return {
      scene: getSceneById(isHimalayan ? "rural-himalayan-hamlet" : "rural-indian-village"),
      source: "rural",
    }
  }

  // 2b. Specific rural sanctuaries/hamlets by proper place name (e.g. "Kaziranga", "Tawang", "Spiti").
  if (norm) {
    for (const scene of SCENE_CATALOG) {
      if (scene.category !== "india-rural") continue
      for (const kw of scene.keywords) {
        if (norm.includes(kw) && kw.length > bestKeywordLen) {
          bestKeywordLen = kw.length
          bestKeywordScene = scene
        }
      }
    }
  }
  if (bestKeywordScene) {
    return { scene: bestKeywordScene, source: "rural" }
  }

  // 3. Offline proximity match by latitude/longitude against regional hubs.
  if (lat !== undefined && lon !== undefined && Number.isFinite(lat) && Number.isFinite(lon)) {
    let bestNearby: SceneSpec | null = null
    let bestDist = Infinity
    for (const scene of SCENE_CATALOG) {
      if (scene.radiusKm <= 0) continue
      const d = distanceKm(lat, lon, scene.lat, scene.lon)
      if (d <= scene.radiusKm && d < bestDist) {
        bestDist = d
        bestNearby = scene
      }
    }
    if (bestNearby) {
      return { scene: bestNearby, source: "nearby" }
    }
  }

  // 4. Aesthetic climatic & regional fallbacks for any place without a named monument.
  if (COASTAL_RE.test(rawName)) {
    return { scene: getSceneById("aesthetic-coastal-harbor"), source: "climate" }
  }
  if (DESERT_RE.test(rawName)) {
    return { scene: getSceneById("aesthetic-arid-dunes"), source: "climate" }
  }

  if (input.condition === "snow" || (input.tempC !== undefined && input.tempC <= 1) || (lat !== undefined && Math.abs(lat) >= 57)) {
    return { scene: getSceneById("aesthetic-alpine-tundra"), source: "climate" }
  }

  const inAridBelt =
    lat !== undefined &&
    lon !== undefined &&
    ((lat >= 19 && lat <= 32 && lon >= 66 && lon <= 75) || (lat >= 16 && lat <= 34 && lon >= 36 && lon <= 62))
  if ((input.tempC !== undefined && input.tempC >= 37 && input.condition !== "rain" && input.condition !== "storm") || inAridBelt) {
    return { scene: getSceneById("aesthetic-arid-dunes"), source: "climate" }
  }

  if ((input.condition === "rain" || input.condition === "storm") && (lat === undefined || Math.abs(lat) <= 25)) {
    return { scene: getSceneById("aesthetic-rainforest-monsoon"), source: "climate" }
  }

  // Urban skyline with moving evening/day cars is the default for cities without a landmark.
  return { scene: getSceneById("aesthetic-urban-skyline"), source: "climate" }
}
