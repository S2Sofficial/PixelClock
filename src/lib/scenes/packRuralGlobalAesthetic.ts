import { hash, ridge, smooth, unit } from "@/lib/scenes/math"
import { SceneBuilder } from "@/lib/scenes/primitives"
import { CW, K, M, SH, type SceneSpec } from "@/lib/scenes/types"

export const RURAL_GLOBAL_AESTHETIC_SCENES: SceneSpec[] = [
  {
    id: "rural-indian-village",
    name: "Rural Village · Banyan, Hut & Cows",
    region: "Countryside India",
    country: "IN",
    category: "india-rural",
    subtitle: "Spreading banyan tree, clay village hut, fields & grazing cows",
    urban: false,
    keywords: [
      "village",
      "rural",
      "gram",
      "gaon",
      "tehsil",
      "taluka",
      "panchayat",
      "farm",
      "khet",
      "countryside",
    ],
    lat: 25.4,
    lon: 79.5,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 66, 35, 63, 95, 65, 150, 62]),
        mid: ridge([-10, 72, 60, 73, 150, 70]),
        near: ridge([-10, 79, 55, 81, 150, 78]),
        stopUnitY: 108,
      })

      // Furrowed golden mustard / green paddy fields spanning lower valley (`uy: 82..106`).
      for (let x = 0; x < CW; x++) {
        const ux = unit(x)
        for (let y = 83 * K; y < SH; y++) {
          const uy = unit(y)
          const row = ((Math.floor(uy * 0.9) + Math.floor(ux * 0.04)) % 2 === 0) ? 0.14 : -0.1
          d.put(x, y, M.NEAR, 1.18 + row + (hash(x >> 1, y) - 0.5) * 0.25, 0.25)
        }
      }

      // Grand spreading Indian Banyan tree on left meadow + tall toddy palms.
      d.broadTree(30, 81, 16, 10, 404)
      d.palm(10, 79, 18, 2.5)
      d.palm(122, 80, 17, -2)

      // Cozy rural clay & thatch huts + warm hearth smoke plume.
      d.stampVillageHut(78, 82, 21, 13)
      d.stampVillageHut(100, 83, 14, 9.5)
      d.dynamic.smoke.push({ ux: 93, uy: 68.5, count: 9, rise: 14, spread: 4 })

      // Peaceful cows & goats grazing across green pastures (no highway traffic).
      d.dynamic.animals.push(
        { x: 48, y: 92, kind: "cow", range: 16, speed: 1.6, seed: 12 },
        { x: 68, y: 95, kind: "cow", range: 12, speed: 1.3, seed: 28 },
        { x: 106, y: 91, kind: "goat", range: 14, speed: 2.1, seed: 44 },
      )
      d.fillReeds({
        topFn: (u) => 104.5 - smooth(35, -5, u) * 4 - smooth(105, 145, u) * 4,
        density: 0.4,
        rushUnits: [8, 12, 1.5, 129, 12, -1.5],
      })
      return d.finish()
    },
  },
  {
    id: "rural-forest-wildlife",
    name: "Forest Sanctuary · Elephants & Sal",
    region: "Kaziranga / Corbett",
    country: "IN",
    category: "india-rural",
    subtitle: "Sal forest canopy, tall river grasslands & wild elephants",
    urban: false,
    keywords: [
      "kaziranga",
      "corbett",
      "ranthambore",
      "gir",
      "sundarbans",
      "kanha",
      "bandipur",
      "forest",
      "sanctuary",
      "wildlife",
      "national park",
      "reserve",
    ],
    lat: 26.5775,
    lon: 93.1711,
    radiusKm: 70,
    build() {
      const d = new SceneBuilder()
      d.applyWater(82, "river", 1.45)
      d.fillTerrain({
        far: ridge([-10, 62, 35, 58, 90, 61, 150, 57]),
        mid: ridge([-10, 71, 60, 74, 150, 70]),
        near: ridge([-10, 78, 45, 81, 150, 77]),
      })

      // Lush woodland sal & fig canopy trees lining forest stream.
      d.broadTree(16, 77, 10, 6, 501)
      d.broadTree(36, 78, 8, 5, 502)
      d.broadTree(96, 79, 9, 5.5, 503)
      d.broadTree(118, 77, 11, 6, 504)
      d.plantPines([56, 76, 13, 3.2, 66, 76, 10, 2.8, 78, 77, 12, 3.0])

      // Wild elephants & rhino roaming riverbank clearing + forest bird flock.
      d.dynamic.animals.push(
        { x: 46, y: 80, kind: "elephant", range: 18, speed: 1.5, seed: 55 },
        { x: 76, y: 80, kind: "rhino", range: 12, speed: 1.3, seed: 73 },
      )
      d.fillReeds({ density: 0.75, rushUnits: [9, 17, 2, 16, 14, 2, 125, 16, -2, 132, 13, -1.5] })
      return d.finish()
    },
  },
  {
    id: "rural-himalayan-hamlet",
    name: "Hill Hamlet · Step Farms & Yaks",
    region: "Himalayan Foothills",
    country: "IN",
    category: "india-rural",
    subtitle: "Terraced hillside farms, slate mountain homes & grazing yaks",
    urban: false,
    keywords: [
      "hamlet",
      "pahadi",
      "kinnaur",
      "chamba",
      "tawang",
      "ziro",
      "pelling",
      "munsiyari",
      "spiti",
      "kullu",
    ],
    lat: 31.5,
    lon: 77.6,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 51, 24, 38, 48, 30, 74, 47, 106, 40, 150, 52]),
        mid: ridge([-10, 62, 42, 68, 92, 63, 150, 59]),
        near: ridge([-10, 73, 54, 78, 150, 72]),
        peaks: [48, 106],
        snowline: 12,
        stopUnitY: 108,
      })

      // Carved stone-retaining terraced mountain crop benches (`uy: 76..106`).
      for (let t = 0; t < 5; t++) {
        const ty = 78 + t * 5.8
        for (let x = 0; x < CW; x++) {
          const ux = unit(x)
          const wave = Math.sin(ux * 0.08 + t) * 1.8
          d.put(x, Math.round((ty + wave) * K), M.WALL, 1.55)
          d.put(x, Math.round((ty + wave) * K) + 1, M.SIDE, 0.85)
        }
      }

      d.stampVillageHut(88, 76, 17, 11)
      d.stampVillageHut(108, 79, 13, 9)
      d.plantPines([
        8, 74, 15, 3.8, 16, 75, 12, 3.1, 126, 72, 16, 4.0, 133, 75, 11, 2.8,
      ])
      d.dynamic.smoke.push({ ux: 95, uy: 64, count: 8, rise: 14, spread: 4.5 })
      d.dynamic.flags.push({ x0: 14, y0: 61, x1: 38, y1: 65, count: 8 })
      d.dynamic.animals.push(
        { x: 42, y: 88, kind: "yak", range: 16, speed: 1.5, seed: 88 },
        { x: 70, y: 94, kind: "goat", range: 14, speed: 2.0, seed: 99 },
      )
      d.fillReeds({
        topFn: (u) => 105 - smooth(35, -5, u) * 4 - smooth(105, 145, u) * 4,
        density: 0.35,
        rushUnits: [],
      })
      return d.finish()
    },
  },
  {
    id: "aesthetic-lake-cottage",
    name: "Nordic Lake · Cabin Retreat",
    region: "Classic Scenic",
    country: "NO",
    category: "aesthetic",
    subtitle: "Original twin-peak pine fjord, wooden jetty, cabin & rowboat",
    urban: false,
    keywords: [
      "bergen",
      "oslo",
      "nordic",
      "fjord",
      "cabin",
      "cottage",
      "lake",
      "norway",
      "sweden",
      "stockholm",
      "finland",
      "helsinki",
    ],
    lat: 60.3913,
    lon: 5.3221,
    radiusKm: 160,
    build() {
      const d = new SceneBuilder()
      d.applyWater(71, "lake", 1.55)
      d.fillTerrain({
        far: ridge([
          -10, 60, 8, 59, 20, 58, 28, 52.5, 35, 44, 41, 37.5, 47, 31, 54, 37, 61, 46, 70, 53, 82,
          59, 94, 59, 106, 52, 119, 45, 130, 50, 150, 57,
        ]),
        mid: ridge([
          -10, 58, 6, 60.5, 20, 63.5, 36, 65, 52, 67.5, 70, 67.5, 88, 65, 104, 61, 120, 56, 150, 50,
        ]),
        near: ridge([40, 90, 72, 72.5, 82, 70.6, 96, 69, 112, 66, 124, 62, 150, 53]),
        peaks: [47, 119],
        snowline: 7.5,
      })
      d.plantPines([
        113, 68, 17, 4, 119, 67, 21, 5, 126, 67, 18, 4.4, 132, 66, 24, 5.6, 137, 67, 19, 5, 84, 70,
        12, 3, 80, 71, 8, 2.4, 109, 69, 11, 2.8, 122, 69, 12, 3, 129, 70, 11, 3, 116, 70, 9, 2.6,
        77.5, 71, 5, 1.7, 135, 71, 10, 3,
      ])
      d.plantPines(
        [
          1, 69, 7, 2, 5, 70, 5, 1.6, 8, 70, 3.5, 1.2, 23.5, 70, 4, 1.3, 26, 70, 6, 1.8, 30, 70, 9,
          2.4, 35, 70, 7, 2, 39, 70, 4, 1.4, 41.5, 70, 3, 1, 58, 70, 4, 1.2, 60.5, 70, 3, 1,
        ],
        0.1,
      )
      d.stampCottage(89, 71 - 15)
      for (let x = 74 * K; x < 90 * K; x++) {
        d.put(x, 71 * K, M.WOOD, x % 4 === 0 ? 0.5 : 1.6)
        d.put(x, 71 * K + 1, M.WOOD, 0.3)
      }
      for (const u of [74.5, 78, 81.5, 85, 88.5]) {
        for (let j = 2; j < 6; j++) d.put(Math.round(u * K), 71 * K + j, M.WOOD, 0)
      }
      d.fillReeds()
      d.dynamic.boats.push({ x: 51, y: 79, kind: "rowboat", driftSpeed: 0 })
      d.dynamic.smoke.push({ ux: 89 + 16.2, uy: 71 - 15 - 0.6, count: 12, rise: 17, spread: 7 })
      return d.finish()
    },
  },
  {
    id: "aesthetic-urban-skyline",
    name: "Urban City · Skyline & Busy Avenue",
    region: "Urban Vibe",
    country: "",
    category: "aesthetic",
    subtitle: "Glass city towers, streetlamps & moving evening traffic",
    urban: true,
    keywords: [
      "city",
      "metro",
      "downtown",
      "nagpur",
      "chandigarh",
      "vadodara",
      "surat",
      "ludhiana",
      "amritsar",
      "singapore",
      "dubai",
      "seoul",
      "chicago",
      "toronto",
      "sydney",
      "berlin",
    ],
    lat: 21.1458,
    lon: 79.0882,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 67, 50, 65, 110, 66, 150, 64]),
        near: ridge([-10, 82, 150, 82]),
        stopUnitY: 108,
      })

      d.towerU(4, 82, 11, 25, 1.85, false, 0.8)
      d.towerU(17, 82, 13, 35, 2.2, true, 0.88)
      d.towerU(32, 82, 11, 29, 1.9, false, 0.82)
      d.towerU(45, 82, 15, 40, 2.35, true, 0.9)
      d.towerU(62, 82, 12, 31, 1.95, false, 0.82)
      d.towerU(76, 82, 14, 34, 2.15, true, 0.86)
      d.towerU(93, 82, 11, 27, 1.9, false, 0.8)
      d.towerU(106, 82, 13, 29, 2.05, false, 0.84)
      d.towerU(121, 82, 13, 24, 1.85, false, 0.78)
      d.broadTree(30, 84, 5.5, 4, 606)
      d.broadTree(90, 84, 5.5, 4, 607)

      d.roadU(93, 11, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push(
        { y: 90, h: 4.5, lanes: 2, density: 8, speed: 17, style: "city" },
        { y: 96, h: 4.5, lanes: 2, density: 7, speed: -18, style: "city" },
      )
      return d.finish()
    },
  },
  {
    id: "aesthetic-coastal-harbor",
    name: "Coastal Port · Lighthouse & Surf",
    region: "Coastal Vibe",
    country: "",
    category: "aesthetic",
    subtitle: "Harbor breakwater, cliff lighthouse beacon & boats at sea",
    urban: false,
    keywords: [
      "visakhapatnam",
      "vizag",
      "mangalore",
      "kanyakumari",
      "dwarka",
      "diu",
      "daman",
      "port blair",
      "andaman",
      "lakshadweep",
      "harbor",
      "port",
      "coast",
      "island",
      "beach",
      "miami",
      "san francisco",
    ],
    lat: 17.6868,
    lon: 83.2185,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(74, "sea", 1.4)
      d.fillTerrain({
        far: ridge([-10, 62, 24, 56, 60, 68, 108, 63, 150, 65]),
        mid: ridge([-10, 56, 26, 60, 54, 74, 150, 74]),
        peaks: [24],
      })
      // Breakwater cliff lighthouse on left headland.
      d.rectU(16, 42, 6, 18, M.WALL, 2.75)
      d.rectU(16, 48, 6, 4, M.SIDE, 1.35)
      d.rectU(15, 38.5, 8, 3.5, M.GLOW, 3.0)
      d.domeU(19, 38.5, 4, 2.5, M.ROOF, 0.45, 0.25, true)
      d.stampVillageHut(30, 66, 13, 8)
      d.palm(98, 74, 18, -3)
      d.palm(116, 73, 16, 2.5)
      d.dynamic.beacons.push({ x: 19, y: 40, reach: 44, speed: 0.75 })
      d.dynamic.boats.push(
        { x: 64, y: 84, kind: "yacht", driftSpeed: 1.8, dir: 1 },
        { x: 98, y: 89, kind: "trawler", driftSpeed: 1.3, dir: -1 },
      )
      d.fillReeds({ density: 0.25, rushUnits: [] })
      return d.finish()
    },
  },
  {
    id: "aesthetic-arid-dunes",
    name: "Arid Mesas · Sandstone & Oasis",
    region: "Desert Climate",
    country: "",
    category: "aesthetic",
    subtitle: "Flat sandstone mesas, sweeping dunes & palm oasis",
    urban: false,
    keywords: [
      "arid",
      "desert",
      "sahara",
      "cairo",
      "riyadh",
      "phoenix",
      "doha",
      "kutch",
      "jodhpur",
    ],
    lat: 26.2389,
    lon: 73.0243,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 58, 16, 46, 36, 46, 48, 60, 88, 52, 110, 52, 122, 62, 150, 61]),
        mid: ridge([-10, 70, 55, 74, 110, 68, 150, 71]),
        near: ridge([-10, 82, 48, 86, 108, 81, 150, 84]),
        arid: true,
        treeSpires: { mid: false, near: false },
        stopUnitY: 108,
      })
      d.palm(28, 76, 17, 3)
      d.palm(36, 77, 14, -2)
      d.dynamic.animals.push({ x: 74, y: 88, kind: "camel", range: 24, speed: 1.9, seed: 101 })
      return d.finish()
    },
  },
  {
    id: "aesthetic-rainforest-monsoon",
    name: "Tropical Rainforest · Waterfall Mist",
    region: "Monsoon Climate",
    country: "",
    category: "aesthetic",
    subtitle: "Emerald jungle cliffs, cascading waterfall & tropical palms",
    urban: false,
    keywords: ["monsoon", "jungle", "rainforest", "bali", "manaus", "chiang mai", "konkan"],
    lat: 14.0,
    lon: 74.8,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(82, "lake", 1.35)
      d.fillTerrain({
        far: ridge([-10, 48, 28, 42, 66, 65, 112, 54, 150, 51]),
        mid: ridge([-10, 46, 34, 48, 50, 78, 92, 81, 118, 66, 150, 60]),
        peaks: [28, 112],
      })
      d.broadTree(16, 48, 9, 4, 701)
      d.palm(96, 79, 18, -3)
      d.palm(112, 76, 20, 2.5)
      d.broadTree(126, 65, 8, 5, 702)
      d.fillReeds({ density: 0.7, rushUnits: [8, 15, 2, 128, 15, -2] })
      d.dynamic.waterfalls.push({ x0: 24, x1: 31, y0: 47, y1: 82 })
      return d.finish()
    },
  },
  {
    id: "aesthetic-alpine-tundra",
    name: "Arctic Peaks · Glacier & Snow Pines",
    region: "Alpine / Cold Climate",
    country: "",
    category: "aesthetic",
    subtitle: "High glacier spires, snow-heavy conifers & frozen tarn",
    urban: false,
    keywords: ["arctic", "tundra", "glacier", "reykjavik", "anchorage", "sapporo", "alps", "zurich"],
    lat: 64.1466,
    lon: -21.9426,
    radiusKm: 0,
    build() {
      const d = new SceneBuilder()
      d.applyWater(76, "lake", 1.6)
      d.fillTerrain({
        far: ridge([-10, 52, 20, 38, 38, 28, 56, 42, 82, 51, 108, 42, 126, 48, 150, 55]),
        mid: ridge([-10, 64, 45, 69, 98, 62, 150, 58]),
        near: ridge([-10, 73, 55, 75, 150, 70]),
        peaks: [38, 108],
        snowline: 24,
      })
      d.plantPines([
        10, 74, 17, 4.4, 20, 74, 21, 5, 31, 75, 14, 3.6, 114, 72, 18, 4.6, 126, 71, 22, 5.2,
      ])
      d.fillReeds({ density: 0.25, rushUnits: [] })
      return d.finish()
    },
  },
  {
    id: "global-london-thames",
    name: "London · Big Ben & Thames",
    region: "United Kingdom",
    country: "GB",
    category: "global-landmark",
    subtitle: "Elizabeth Tower, Westminster Bridge buses & rotating Eye",
    urban: true,
    keywords: ["london", "uk", "england", "thames", "westminster", "edinburgh", "dublin"],
    lat: 51.5072,
    lon: -0.1276,
    radiusKm: 80,
    build() {
      const d = new SceneBuilder()
      d.applyWater(78, "river", 1.45)
      d.fillTerrain({ far: ridge([-10, 68, 70, 67, 150, 69]) })

      // Houses of Parliament & Big Ben Elizabeth Tower left-mid.
      d.masonryU(10, 64, 32, 14, M.WALL, 1.8, 0.2)
      d.rectU(28, 36, 7, 42, M.WALL, 1.95)
      d.rectU(29.5, 40, 4, 4, M.GLOW, 3.0) // Glowing Big Ben clock face
      d.shikharaU(31.5, 36, 6.5, 9, 1.3) // Gothic spire crown

      // London Eye wheel right mid across Thames.
      d.dynamic.wheels.push({ cx: 108, cy: 56, r: 16, kind: "ferris", speed: 0.45 })
      d.towerU(124, 78, 10, 22, 1.9, false, 0.8)

      // Westminster Bridge road spanning Thames (`uy: 72`) + embankment traffic.
      d.rectU(36, 71, 74, 3, M.WALL, 1.75)
      for (let ax = 46; ax <= 98; ax += 18) d.archOpeningU(ax, 78, 12, 5, M.SKY, 0, false)
      d.roadU(96, 8, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 7, speed: 15, style: "city" })
      d.dynamic.boats.push({ x: 64, y: 83, kind: "ferry", driftSpeed: 1.7, dir: 1 })
      return d.finish()
    },
  },
  {
    id: "global-tokyo-mt-fuji",
    name: "Tokyo · Mt. Fuji & Shinkansen",
    region: "Japan",
    country: "JP",
    category: "global-landmark",
    subtitle: "Snow-capped Mt. Fuji, Chureito pagoda & bullet train",
    urban: true,
    keywords: ["tokyo", "kyoto", "osaka", "fuji", "yokohama", "japan", "shinkansen"],
    lat: 35.6762,
    lon: 139.6503,
    radiusKm: 130,
    build() {
      const d = new SceneBuilder()
      d.applyWater(82, "lake", 1.55)
      d.fillTerrain({
        far: ridge([-10, 62, 14, 57, 36, 37, 46, 28, 56, 28, 66, 37, 90, 58, 150, 62]),
        mid: ridge([-10, 68, 48, 72, 110, 67, 150, 66]),
        peaks: [51],
        snowline: 16,
      })

      // Five-tiered Japanese pagoda silhouette right-mid (`ux: 102`).
      for (let tier = 0; tier < 5; tier++) {
        const tw = 12 - tier * 1.4
        const ty = 71 - tier * 5.2
        d.rectU(102 - tw / 2, ty, tw, 2.2, M.ROOF, 0.35)
        d.rectU(102 - tw * 0.35, ty + 2, tw * 0.7, 3.2, M.WALL, 1.9)
      }
      d.rectU(101.6, 39, 0.8, 7, M.GLOW, 2.6) // Sorin spire finial

      d.towerU(118, 76, 13, 25, 2.0, false, 0.85)
      d.viaductU(75, 24, 82)
      d.dynamic.cityGlow = true
      d.dynamic.trains.push({
        y: 73.5,
        xMin: -36,
        xMax: 174,
        speed: 30,
        cars: 5,
        direction: 1,
        style: "shinkansen",
      })
      d.fillReeds({ density: 0.3, rushUnits: [] })
      return d.finish()
    },
  },
  {
    id: "global-nyc-manhattan",
    name: "New York · Manhattan & Brooklyn Bridge",
    region: "United States",
    country: "US",
    category: "global-landmark",
    subtitle: "Empire spires, Brooklyn suspension cables & city avenue traffic",
    urban: true,
    keywords: ["new york", "nyc", "manhattan", "brooklyn", "boston", "usa"],
    lat: 40.7128,
    lon: -74.006,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(80, "river", 1.4)
      d.fillTerrain({ far: ridge([-10, 69, 70, 69, 150, 70]) })

      // Manhattan art-deco towers left-mid (Empire spire kept cleanly at ux=34).
      d.towerU(6, 80, 10, 26, 1.95, false, 0.85)
      d.towerU(18, 80, 11, 32, 2.1, false, 0.88)
      d.towerU(30, 80, 12, 41, 2.35, true, 0.92)
      d.towerU(44, 80, 11, 34, 2.15, true, 0.88)
      d.towerU(57, 80, 10, 26, 1.9, false, 0.8)

      d.suspensionBridgeU({
        x0: 66,
        x1: 138,
        deckY: 69,
        towers: [84, 118],
        towerH: 18,
        cables: "fan",
        deckTone: 1.95,
      })

      d.roadU(96, 8.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 8, speed: -17, style: "city" })
      d.dynamic.boats.push({ x: 38, y: 84, kind: "ferry", driftSpeed: 1.6, dir: 1 })
      return d.finish()
    },
  },
  {
    id: "global-paris-eiffel",
    name: "Paris · Eiffel Tower & Seine",
    region: "France",
    country: "FR",
    category: "global-landmark",
    subtitle: "Iron lattice Eiffel silhouette, Seine stone bridge & barge",
    urban: true,
    keywords: ["paris", "france", "seine", "eiffel", "lyon", "brussels"],
    lat: 48.8566,
    lon: 2.3522,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(78, "river", 1.5)
      d.fillTerrain({ far: ridge([-10, 68, 70, 67, 150, 69]) })

      // Eiffel Tower parabolic steel lattice centered at cx = 42, uy = 29..78!
      const ex = 42 * K
      const baseY = 78 * K
      const topY = 29 * K
      for (let y = topY; y < baseY; y++) {
        const f = (y - topY) / Math.max(1, baseY - topY) // 0 top .. 1 base
        const half = Math.max(1, Math.round((1 + f ** 2.1 * 12.5) * K))
        const legGap = f > 0.72 ? Math.round((f - 0.72) * 24 * K) : 0
        for (let dx = -half; dx <= half; dx++) {
          if (Math.abs(dx) < legGap) continue
          const isDeck = Math.abs(f - 0.42) < 0.025 || Math.abs(f - 0.68) < 0.03
          const lattice = isDeck || (y + Math.abs(dx)) % 3 === 0 || Math.abs(dx) >= half - 1
          if (lattice) {
            d.put(ex + dx, y, M.ROOF, isDeck ? 0.35 : 0.75 + (dx < 0 ? 0.35 : -0.15))
          }
        }
      }
      d.put(ex, topY - 1, M.GLOW, 3.0)

      // Haussmann Parisian facades & arched Seine bridge on right.
      d.masonryU(68, 56, 36, 15, M.WALL, 2.1, 0.18)
      d.masonryU(106, 54, 24, 17, M.WALL, 1.95, 0.18)
      for (let wx = 73; wx <= 124; wx += 6) d.archOpeningU(wx, 68, 2.6, 4.5, M.GLASS, 0.4, false)
      d.rectU(64, 71, 74, 3, M.WALL, 1.9)
      for (let ax = 76; ax <= 124; ax += 18) d.archOpeningU(ax, 78, 12, 5, M.SKY, 0, false)

      d.roadU(96, 8, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 6, speed: 15, style: "city" })
      d.dynamic.boats.push({ x: 34, y: 84, kind: "ferry", driftSpeed: 1.5, dir: -1 })
      return d.finish()
    },
  },
]
