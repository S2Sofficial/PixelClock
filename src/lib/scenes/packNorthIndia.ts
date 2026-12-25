import { fbm, noise, ridge, smooth, unit } from "@/lib/scenes/math"
import { SceneBuilder } from "@/lib/scenes/primitives"
import { CW, K, M, type SceneSpec } from "@/lib/scenes/types"

export const NORTH_INDIA_SCENES: SceneSpec[] = [
  {
    id: "agra-taj-mahal",
    name: "Agra · Taj Mahal",
    region: "Uttar Pradesh",
    country: "IN",
    category: "india-landmark",
    subtitle: "White marble dome, 4 minarets & Charbagh pool",
    urban: false,
    keywords: ["agra", "taj", "taj mahal", "uttar pradesh", "mathura", "firozabad"],
    lat: 27.1767,
    lon: 78.0081,
    radiusKm: 90,
    build() {
      const d = new SceneBuilder()
      d.applyWater(75, "pool", 1.5)
      d.fillTerrain({
        far: ridge([-10, 67, 30, 64, 68, 66, 108, 63, 150, 67]),
        mid: ridge([-10, 69, 35, 68, 95, 67, 150, 69]),
        peaks: [30, 108],
      })

      // Elevated marble plinth along Yamuna bank.
      d.masonryU(42, 67, 54, 8, M.WALL, 2.75, 0.16)
      for (let ax = 46; ax <= 92; ax += 6) {
        d.archOpeningU(ax, 74.5, 3.6, 5.2, M.SIDE, 1.35, true)
      }

      // Main mausoleum base facade with central grand iwan pishtaq + chamfered bays.
      d.masonryU(54, 51, 30, 16, M.WALL, 2.88, 0.14)
      d.masonryU(62, 47, 14, 20, M.WALL, 2.95, 0.1) // Raised central pishtaq portal
      d.archOpeningU(69, 67, 9, 14, M.SIDE, 1.15, true)
      d.archOpeningU(69, 67, 5, 9.5, M.GLASS, 0.45, true) // Sanctum warm glow at dusk
      for (const bx of [57.5, 80.5]) {
        d.archOpeningU(bx, 58, 3.2, 5, M.SIDE, 1.2, true)
        d.archOpeningU(bx, 66.5, 3.2, 5.5, M.SIDE, 1.2, true)
      }

      // Onion marble main dome + flanking chhatris.
      d.domeU(69, 47, 9.6, 12.2, M.WALL, 3.0, 1.75, true)
      d.domeU(57.5, 51, 3.4, 4.4, M.WALL, 2.85, 1.65, true)
      d.domeU(80.5, 51, 3.4, 4.4, M.WALL, 2.85, 1.65, true)

      // Four tapered marble minarets with balconies (outer foreground + inner background pair).
      d.minaretU(44, 69, 3.2, 23, M.WALL, 2.85, 3, true)
      d.minaretU(94, 69, 3.2, 23, M.WALL, 2.85, 3, true)
      d.minaretU(50.5, 66, 2.4, 17, M.WALL, 2.55, 2, true)
      d.minaretU(87.5, 66, 2.4, 17, M.WALL, 2.55, 2, true)

      // Charbagh marble fountain walkways flanking the reflecting channel.
      for (const wx of [4, 100]) {
        d.rectU(wx, 75, 34, 33, M.NEAR, 0.92)
      }
      for (const cx of [11, 20, 29, 37, 101, 109, 118, 127]) {
        d.cypress(cx, 75, 16, 4.5)
      }
      // Foreground symmetrical garden paths.
      for (let x = 0; x < CW; x++) {
        const ux = unit(x)
        if (ux < 36 || ux > 102) {
          d.put(x, Math.round(80 * K), M.WALL, 2.1)
          d.put(x, Math.round(81 * K), M.SIDE, 1.3)
        }
      }
      d.cypress(18, 92, 13, 4.2)
      d.cypress(120, 92, 13, 4.2)
      d.dynamic.birds = [30, 32, 25, 34, 108, 36, 114, 34, 120, 38]
      return d.finish()
    },
  },
  {
    id: "delhi-red-fort-qutub",
    name: "New Delhi · Red Fort & Qutub",
    region: "Delhi NCR",
    country: "IN",
    category: "india-landmark",
    subtitle: "Lal Qila ramparts, Qutub Minar & busy Dilli traffic",
    urban: true,
    keywords: [
      "delhi",
      "new delhi",
      "red fort",
      "lal qila",
      "qutub",
      "qutub minar",
      "ncr",
      "connaught",
      "old delhi",
    ],
    lat: 28.6139,
    lon: 77.209,
    radiusKm: 45,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 68, 40, 66, 95, 67, 150, 65]),
        mid: ridge([-10, 76, 65, 75, 150, 76]),
        near: ridge([-10, 82, 70, 81, 150, 82]),
        stopUnitY: 108,
      })

      // Mehrauli heritage grove & towering fluted Qutub Minar (mid-left).
      d.broadTree(13, 81, 8, 5, 3)
      d.minaretU(24, 83, 8.8, 41, M.WALL, 1.95, 5, false)
      // Vertical sandstone fluting lines & flat historic summit platform.
      for (let uy = 44; uy < 83; uy += 1.5) {
        d.putU(23.2, uy, M.SIDE, 1.25)
        d.putU(25.0, uy, M.WALL, 2.25)
      }
      d.domeU(35, 79, 5.2, 5.2, M.WALL, 1.85, 1.15, true) // Alai Darwaza dome
      d.masonryU(30, 76, 10, 7, M.SIDE, 1.45, 0.25)
      d.archOpeningU(35, 83, 4.5, 5.5, M.GLASS, 0.4, true)

      // Red Fort (Lal Qila) crimson sandstone walls, crenelations & Lahori Gate towers (mid-right).
      d.masonryU(54, 67, 82, 16, M.WALL, 1.65, 0.22)
      // Battlements (merlons) along top rampart.
      for (let mx = 54; mx < 135; mx += 2.5) {
        d.rectU(mx, 65.2, 1.4, 2, M.WALL, 1.75)
      }
      // Flanking octagonal towers & Lahori Gate pavilions.
      d.masonryU(79, 56, 22, 27, M.WALL, 1.82, 0.18)
      d.archOpeningU(90, 83, 8, 12, M.SIDE, 0.8, true)
      d.archOpeningU(90, 83, 4.5, 8, M.GLASS, 0.4, true)
      d.minaretU(80, 79, 4.2, 26, M.WALL, 1.78, 2, true)
      d.minaretU(100, 79, 4.2, 26, M.WALL, 1.78, 2, true)
      d.domeU(87, 56, 2.8, 3.6, M.WALL, 2.75, 1.7, true)
      d.domeU(93, 56, 2.8, 3.6, M.WALL, 2.75, 1.7, true)
      d.minaretU(127, 79, 4.5, 22, M.WALL, 1.65, 2, true)

      // Red Fort lush lawn trees & busy Ring / Subhash Marg traffic.
      d.broadTree(47, 84, 7, 5, 14)
      d.roadU(93, 10.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push(
        { y: 90.5, h: 4.5, lanes: 2, density: 8, speed: 15, style: "city" },
        { y: 95.5, h: 4.5, lanes: 2, density: 7, speed: -17, style: "city" },
      )
      return d.finish()
    },
  },
  {
    id: "noida-metro",
    name: "Noida · Aqua Metro & Expressway",
    region: "Uttar Pradesh NCR",
    country: "IN",
    category: "india-city",
    subtitle: "Elevated metro trains, modern towers & expressway",
    urban: true,
    keywords: [
      "noida",
      "greater noida",
      "ghaziabad",
      "gurugram",
      "gurgaon",
      "faridabad",
      "sector 18",
    ],
    lat: 28.5355,
    lon: 77.391,
    radiusKm: 40,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 68, 60, 67, 150, 69]),
        near: ridge([-10, 82, 150, 82]),
        stopUnitY: 108,
      })

      // Noida / NCR corporate & IT high-rise backdrop.
      d.towerU(6, 82, 11, 29, 1.9, false, 0.85)
      d.towerU(18, 82, 14, 38, 2.25, true, 0.9)
      d.towerU(35, 82, 12, 31, 1.85, false, 0.8)
      d.towerU(49, 82, 16, 42, 2.4, true, 0.9)
      d.towerU(68, 82, 11, 27, 1.95, false, 0.8)
      d.towerU(82, 82, 14, 33, 2.1, false, 0.85)
      d.towerU(99, 82, 13, 28, 1.9, false, 0.8)
      d.towerU(115, 82, 15, 31, 2.15, true, 0.85)

      // Green belt neem trees along expressway embankment.
      d.broadTree(32, 84, 5.5, 4, 21)
      d.broadTree(77, 84, 5, 4, 33)

      // Elevated Aqua/Blue Line concrete metro viaduct.
      d.viaductU(71, 22, 100)

      // Wide 2-way Noida-Greater Noida Expressway.
      d.roadU(93, 12, { lanes: 2, lamps: true })
      d.fillCurb(105)
      d.dynamic.cityGlow = true
      d.dynamic.trains.push({
        y: 69.5,
        xMin: -34,
        xMax: 172,
        speed: 22,
        cars: 4,
        direction: 1,
        style: "metro",
      })
      d.dynamic.roads.push(
        { y: 90, h: 4.5, lanes: 2, density: 8, speed: 22, style: "expressway" },
        { y: 96, h: 4.5, lanes: 2, density: 8, speed: -24, style: "expressway" },
      )
      return d.finish()
    },
  },
  {
    id: "uttarakhand-himalayas",
    name: "Uttarakhand · Himalayan Peaks",
    region: "Uttarakhand",
    country: "IN",
    category: "india-nature",
    subtitle: "Snow-clad Nanda Devi ridges, deodar pines & valley pass",
    urban: false,
    keywords: [
      "uttarakhand",
      "dehradun",
      "mussoorie",
      "chamoli",
      "badrinath",
      "kedarnath",
      "joshimath",
      "almora",
      "pithoragarh",
      "ranikhet",
      "auli",
      "gangotri",
      "shimla",
      "manali",
      "dharamshala",
    ],
    lat: 30.3165,
    lon: 78.0322,
    radiusKm: 130,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      const farH = ridge([
        -10, 56, 12, 48, 25, 36, 36, 26, 48, 38, 60, 29, 72, 43, 88, 51, 104, 43, 118, 49, 150, 56,
      ])
      const midH = ridge([-10, 62, 16, 65, 42, 69, 68, 72, 95, 65, 122, 61, 150, 56])
      const nearH = ridge([-10, 81, 32, 77, 68, 84, 102, 79, 150, 74])
      d.fillTerrain({
        far: farH,
        mid: midH,
        near: nearH,
        peaks: [36, 60, 104],
        snowline: 14,
        stopUnitY: 108,
      })

      // Small Garhwali hilltop mandir spire + hillside homes.
      d.shikharaU(96, 69, 7, 13, 2.2)
      d.stampVillageHut(18, 79, 12, 8)

      // Dense tiered deodar pine slopes.
      d.plantPines([
        8, 84, 16, 4.2, 14, 83, 19, 4.8, 26, 86, 14, 3.6, 55, 88, 13, 3.5, 64, 90, 17, 4.4,
        112, 82, 18, 4.5, 121, 80, 21, 5.0, 130, 83, 16, 4.2, 42, 96, 15, 3.8, 84, 95, 16, 4.0,
      ])
      d.dynamic.flags.push({ x0: 88, y0: 59, x1: 104, y1: 61, count: 6 })
      d.dynamic.animals.push({ x: 74, y: 92, kind: "goat", range: 14, speed: 3.5, seed: 5 })
      d.fillReeds({
        topFn: (u) => 104.5 - smooth(45, -5, u) * 5 - smooth(95, 145, u) * 5 + (noise(u / 4, 2) - 0.5) * 1.8,
        density: 0.45,
        rushUnits: [],
      })
      return d.finish()
    },
  },
  {
    id: "nainital-lake",
    name: "Nainital · Naini Lake",
    region: "Uttarakhand",
    country: "IN",
    category: "india-nature",
    subtitle: "Emerald lake bowl, Mall Road lights & sail rowboats",
    urban: false,
    keywords: ["nainital", "bhimtal", "naukuchiatal", "sattal", "haldwani", "kumaon"],
    lat: 29.3919,
    lon: 79.4542,
    radiusKm: 55,
    build() {
      const d = new SceneBuilder()
      d.applyWater(74, "lake", 1.55)
      d.fillTerrain({
        far: ridge([-10, 44, 16, 36, 34, 43, 55, 56, 76, 61, 96, 54, 118, 43, 150, 49]),
        mid: ridge([-10, 56, 22, 62, 50, 68, 76, 69, 102, 63, 128, 54, 150, 50]),
        near: ridge([-10, 68, 30, 72, 100, 72, 150, 65]),
        peaks: [16, 118],
        snowline: 0,
      })

      // Mall Road hillside gabled bungalows curving around the lake basin.
      d.stampCottage(8, 57)
      d.stampVillageHut(36, 69, 13, 8)
      d.towerU(102, 70, 12, 10, 2.25, false, 0.9) // Lakeside Mall Road hotel glowing warm
      d.stampVillageHut(116, 68, 14, 9)

      // Oak & pine ridges framing the lake amphitheater.
      d.plantPines([
        4, 72, 15, 3.6, 52, 73, 10, 2.8, 62, 73, 8, 2.3, 82, 73, 11, 2.9, 92, 72, 14, 3.5, 132, 71, 18, 4.4,
      ])

      // Boating jetty on left + colourful paddle rowboats / yachts gliding on Naini Lake.
      for (let x = 22 * K; x < 34 * K; x++) {
        d.put(x, 74 * K, M.WOOD, 1.5)
        d.put(x, 74 * K + 1, M.WOOD, 0.35)
      }
      d.fillReeds({ density: 0.35, rushUnits: [6, 12, 1.5, 131, 12, -1.5] })
      d.dynamic.boats.push(
        { x: 46, y: 80, kind: "yacht", driftSpeed: 1.8, dir: 1 },
        { x: 86, y: 84, kind: "rowboat", driftSpeed: 1.2, dir: -1 },
        { x: 64, y: 89, kind: "rowboat", driftSpeed: 0.8, dir: 1 },
      )
      return d.finish()
    },
  },
  {
    id: "rishikesh-rafting",
    name: "Rishikesh · Ganga Rafting & Jhula",
    region: "Uttarakhand",
    country: "IN",
    category: "india-nature",
    subtitle: "Whitewater Ganga rapids, Lakshman Jhula & rafting",
    urban: false,
    keywords: [
      "rishikesh",
      "lakshman jhula",
      "ram jhula",
      "haridwar",
      "shivpuri",
      "devprayag",
      "rafting",
    ],
    lat: 30.0869,
    lon: 78.2676,
    radiusKm: 45,
    build() {
      const d = new SceneBuilder()
      d.applyWater(79, "rapids", 1.2)
      const farGorge = ridge([-10, 48, 22, 42, 44, 52, 68, 63, 94, 51, 118, 43, 150, 49])
      const midGorge = ridge([-10, 62, 34, 73, 70, 77, 102, 71, 150, 58])
      d.fillTerrain({
        far: farGorge,
        mid: midGorge,
        peaks: [22, 118],
      })

      // Rocky boulder banks bordering whitewater gorge.
      for (let x = 0; x < CW; x++) {
        const ux = unit(x)
        if (ux < 22 || ux > 114) {
          const rockH = 77 + Math.sin(ux * 0.6) * 2.5
          for (let y = Math.round(rockH * K); y < 86 * K; y++) {
            d.put(x, y, M.MID, 0.75 + (fbm(ux, y / 4) - 0.5) * 0.5)
          }
        }
      }
      // Whitewater foam rocks mid-stream.
      for (const [fx, fy] of [
        [24, 83],
        [45, 92],
        [84, 87],
        [108, 82],
      ] as [number, number][]) {
        d.rectU(fx - 2, fy, 4, 2, M.SIDE, 0.55)
        d.rectU(fx - 3, fy + 1.5, 6, 1.5, M.FOAM, 2.75)
      }

      // Trayambakeshwar-style riverside terraced mandir & ashram ghats on right slope.
      d.shikharaU(118, 69, 9, 16, 2.3)
      d.masonryU(109, 69, 16, 8, M.WALL, 2.45, 0.15)
      for (let s = 0; s < 3; s++) d.rectU(105 + s * 2, 76 + s * 1.4, 20, 1.5, M.SIDE, 1.35)

      // Trees clinging to foothills.
      d.plantPines([
        8, 74, 14, 3.6, 16, 75, 11, 3.0, 98, 75, 10, 2.8, 130, 74, 15, 3.8,
      ])

      // Iconic Lakshman Jhula suspension bridge spanning across the gorge.
      d.suspensionBridgeU({
        x0: 10,
        x1: 126,
        deckY: 63,
        towers: [35, 103],
        towerH: 17,
        cables: "catenary",
        deckTone: 1.9,
      })

      d.fillReeds({
        topFn: (u) => 106 - smooth(24, -6, u) * 7 - smooth(112, 142, u) * 7,
        density: 0.3,
        rushUnits: [],
      })
      d.dynamic.rafters.push({ xMin: 26, xMax: 102, yBase: 86, speed: 6.5 })
      return d.finish()
    },
  },
  {
    id: "varanasi-ghats",
    name: "Varanasi · Ganga Ghats",
    region: "Uttar Pradesh",
    country: "IN",
    category: "india-landmark",
    subtitle: "Stepped stone ghats, temple spires & evening aarti diyas",
    urban: false,
    keywords: ["varanasi", "banaras", "kashi", "prayagraj", "allahabad", "ayodhya", "mathura"],
    lat: 25.3176,
    lon: 82.9739,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(79, "river", 1.5)
      d.fillTerrain({
        far: ridge([-10, 68, 60, 67, 150, 69]),
      })

      // Continuous stone ghat steps climbing back from river water edge (uy = 79 down from buildings at 66).
      for (let step = 0; step < 6; step++) {
        d.rectU(0, 67 + step * 2, 138, 2.2, step % 2 === 0 ? M.WALL : M.SIDE, 1.85 - step * 0.14)
      }
      // Steep stone staircase breaks descending vertically into river.
      for (const sx of [20, 48, 86, 114]) {
        d.rectU(sx, 67, 7, 12, M.SIDE, 1.1)
      }

      // Haveli palaces & carved Nagara shikhara temple clusters along skyline.
      d.masonryU(8, 52, 20, 16, M.WALL, 1.85, 0.2)
      d.archOpeningU(15, 65, 3, 5, M.GLASS, 0.4, true)
      d.archOpeningU(21, 65, 3, 5, M.GLASS, 0.4, true)
      d.shikharaU(34, 67, 9.5, 22, 2.1)
      d.shikharaU(47, 67, 11, 27, 2.3)
      d.masonryU(58, 50, 26, 18, M.WALL, 1.95, 0.2)
      for (const wx of [63, 70, 77]) d.archOpeningU(wx, 62, 3.2, 5, M.GLASS, 0.4, true)
      d.shikharaU(91, 67, 10, 24, 2.15)
      d.masonryU(104, 54, 26, 14, M.WALL, 1.75, 0.2)
      for (const wx of [110, 119]) d.archOpeningU(wx, 63, 3.2, 4.5, M.GLASS, 0.4, true)
      d.shikharaU(124, 67, 8, 17, 1.95)

      // Thatched ghat bamboo umbrellas.
      for (const cx of [14, 41, 74, 100]) {
        d.rectU(cx - 2.2, 70, 4.4, 1.5, M.WOOD, 1.2)
        d.rectU(cx - 0.2, 71.5, 0.5, 3, M.WOOD, 0.5)
      }

      d.dynamic.boats.push(
        { x: 30, y: 84, kind: "rowboat", driftSpeed: 0.7, dir: 1 },
        { x: 94, y: 86, kind: "rowboat", driftSpeed: 0.6, dir: -1 },
      )
      d.dynamic.diyas.push({ xMin: 14, xMax: 124, yMin: 81, yMax: 99, count: 18 })
      return d.finish()
    },
  },
  {
    id: "jaipur-hawa-mahal",
    name: "Jaipur · Hawa Mahal",
    region: "Rajasthan",
    country: "IN",
    category: "india-landmark",
    subtitle: "Pink City honeycomb jharokhas, Nahargarh hill & bazaar traffic",
    urban: true,
    keywords: ["jaipur", "hawa mahal", "pink city", "amer", "udaipur", "ajmer", "kota", "rajasthan"],
    lat: 26.9124,
    lon: 75.7873,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 56, 18, 47, 42, 54, 72, 62, 104, 59, 150, 62]),
        near: ridge([-10, 81, 150, 81]),
        peaks: [18, 104],
        stopUnitY: 108,
      })

      // Nahargarh hilltop fort bastions on left Aravalli ridge.
      d.masonryU(10, 44, 24, 5.5, M.WALL, 1.6, 0.2)
      d.domeU(16, 44, 2.2, 2.4, M.WALL, 1.9, 1.2, true)

      // Iconic 5-tier honeycomb terracotta/pink sandstone Hawa Mahal facade (mid-right).
      const levels: [number, number, number, number][] = [
        [54, 73, 62, 9],
        [58, 64, 54, 8],
        [63, 56, 44, 7.5],
        [68, 49, 34, 6.5],
        [75, 43, 20, 5.5],
      ]
      for (const [bx, by, bw, bh] of levels) {
        d.masonryU(bx, by, bw, bh, M.WALL, 1.88, 0.2)
        // Row of projecting arched jharokha windows & curved bangla domes.
        for (let wx = bx + 3.5; wx < bx + bw - 2; wx += 5.5) {
          d.archOpeningU(wx, by + bh - 1, 2.4, bh * 0.52, M.GLASS, 0.45, true)
        }
        d.domeU(bx + bw / 2, by, 3.2, 2.6, M.WALL, 2.05, 1.35, true)
      }
      // Pink City colonnade bazaar sidewalk beside road.
      d.masonryU(6, 70, 44, 13, M.WALL, 1.72, 0.2)
      for (let ax = 12; ax <= 44; ax += 8) d.archOpeningU(ax, 83, 4.5, 7, M.SIDE, 0.9, true)

      d.roadU(93, 10, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push(
        { y: 90.5, h: 4.5, lanes: 2, density: 7, speed: 14, style: "city" },
        { y: 95.5, h: 4.5, lanes: 2, density: 6, speed: -16, style: "city" },
      )
      return d.finish()
    },
  },
  {
    id: "lucknow-imambara",
    name: "Lucknow · Bara Imambara",
    region: "Uttar Pradesh",
    country: "IN",
    category: "india-landmark",
    subtitle: "Awadhi Rumi Darwaza arches, domes & Hazratganj avenue",
    urban: true,
    keywords: ["lucknow", "kanpur", "awadh", "imambara", "gomti", "gorakhpur"],
    lat: 26.8467,
    lon: 80.9462,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 67, 65, 65, 150, 67]),
        near: ridge([-10, 81, 150, 81]),
        stopUnitY: 108,
      })

      // Rumi Darwaza gateway on mid-left.
      d.masonryU(14, 53, 24, 30, M.WALL, 2.2, 0.2)
      d.archOpeningU(26, 83, 11, 17, M.SIDE, 0.75, true)
      d.domeU(26, 53, 6.5, 6, M.WALL, 2.45, 1.5, true)
      d.minaretU(15, 76, 2.6, 24, M.WALL, 2.25, 2, true)
      d.minaretU(37, 76, 2.6, 24, M.WALL, 2.25, 2, true)

      // Bara Imambara long vaulted Awadhi arcade & lotus domes.
      d.masonryU(48, 61, 80, 22, M.WALL, 2.35, 0.18)
      for (let ax = 54; ax <= 122; ax += 8) {
        d.archOpeningU(ax, 83, 4.5, 11, M.GLASS, 0.45, true)
      }
      d.domeU(88, 61, 7.5, 8, M.WALL, 2.65, 1.65, true)
      d.domeU(66, 61, 4.2, 4.8, M.WALL, 2.5, 1.55, true)
      d.domeU(110, 61, 4.2, 4.8, M.WALL, 2.5, 1.55, true)
      d.broadTree(43, 84, 5.5, 4, 41)

      d.roadU(93, 9.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push(
        { y: 90.5, h: 4.5, lanes: 2, density: 6, speed: 15, style: "city" },
        { y: 95.5, h: 4.5, lanes: 2, density: 5, speed: -15, style: "city" },
      )
      return d.finish()
    },
  },
  {
    id: "srinagar-dal-lake",
    name: "Srinagar · Dal Lake Shikaras",
    region: "Jammu & Kashmir",
    country: "IN",
    category: "india-nature",
    subtitle: "Snowy Pir Panjal peaks, cedar houseboats & gliding shikaras",
    urban: false,
    keywords: ["srinagar", "kashmir", "dal lake", "gulmarg", "pahalgam", "jammu", "anantnag"],
    lat: 34.0837,
    lon: 74.7973,
    radiusKm: 90,
    build() {
      const d = new SceneBuilder()
      d.applyWater(73, "lake", 1.55)
      d.fillTerrain({
        far: ridge([-10, 51, 22, 39, 44, 31, 66, 46, 94, 48, 118, 41, 150, 51]),
        mid: ridge([-10, 62, 40, 65, 92, 62, 150, 56]),
        near: ridge([-10, 70, 55, 72, 150, 66]),
        peaks: [44, 118],
        snowline: 13,
      })

      // Golden Chinar & slender Kashmiri poplar trees along bank.
      d.broadTree(16, 70, 8, 5, 71)
      d.cypress(28, 72, 15, 3.8)
      d.cypress(34, 72, 17, 4.0)
      d.cypress(124, 70, 18, 4.2)

      // Moored carved cedar Kashmiri Houseboat at floating promenade.
      d.rectU(76, 67, 36, 5.5, M.WOOD, 1.35)
      d.rectU(79, 59, 28, 8, M.WALL, 2.35)
      for (let wx = 82; wx <= 103; wx += 5) d.rectU(wx, 61.5, 2.8, 3.2, M.GLASS, 0.45)
      // Sloping gable shingle roof.
      for (let j = 0; j < 7; j++) {
        d.rectCells(77 * K + j, 58 * K - j, 109 * K - j, 58 * K - j + 1, M.ROOF, 0.55)
      }

      d.fillReeds({ density: 0.4, rushUnits: [8, 12, 1.5, 130, 11, -1.5] })
      d.dynamic.boats.push(
        { x: 46, y: 82, kind: "shikara", driftSpeed: 2.0, dir: 1 },
        { x: 24, y: 88, kind: "shikara", driftSpeed: 1.4, dir: -1 },
      )
      return d.finish()
    },
  },
  {
    id: "ladakh-pangong",
    name: "Leh · Ladakh & Pangong Tso",
    region: "Ladakh",
    country: "IN",
    category: "india-nature",
    subtitle: "High-altitude ochre ridges, white stupa & grazing yaks",
    urban: false,
    keywords: ["leh", "ladakh", "pangong", "kargil", "nubra", "spiti", "kaza", "lahaul"],
    lat: 34.1526,
    lon: 77.5771,
    radiusKm: 180,
    build() {
      const d = new SceneBuilder()
      d.applyWater(78, "lake", 1.65)
      d.fillTerrain({
        far: ridge([-10, 48, 22, 34, 46, 37, 68, 49, 98, 42, 122, 46, 150, 52]),
        mid: ridge([-10, 58, 44, 65, 92, 60, 150, 56]),
        near: ridge([-10, 74, 38, 77, 150, 71]),
        peaks: [22, 98, 122],
        snowline: 9,
        arid: true,
        treeSpires: { mid: false, near: false },
      })

      // White stepped Buddhist Stupa / Chorten on left bluff.
      d.rectU(17, 73, 12, 4, M.WALL, 2.8)
      d.rectU(19, 68, 8, 5, M.WALL, 2.9)
      d.domeU(23, 68, 3.6, 4.4, M.WALL, 2.95, 1.85, true)

      // Distant white monastery tiers clinging right hillside.
      d.masonryU(98, 56, 20, 9, M.WALL, 2.7, 0.15)
      d.masonryU(102, 50, 12, 6, M.WALL, 2.85, 0.15)

      d.dynamic.flags.push({ x0: 23, y0: 57, x1: 68, y1: 64, count: 12 })
      d.dynamic.animals.push(
        { x: 108, y: 74, kind: "yak", range: 12, speed: 1.8, seed: 13 },
        { x: 52, y: 75, kind: "yak", range: 8, speed: 1.5, seed: 29 },
      )
      d.fillReeds({
        topFn: (u) => 105 - smooth(25, -5, u) * 5 - smooth(105, 145, u) * 5,
        density: 0.15,
        rushUnits: [],
      })
      return d.finish()
    },
  },
]
