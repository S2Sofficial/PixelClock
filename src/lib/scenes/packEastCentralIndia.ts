import { clamp, fbm, hash, lerp, noise, ridge, smooth, unit } from "@/lib/scenes/math"
import { SceneBuilder } from "@/lib/scenes/primitives"
import { CW, K, M, type SceneSpec } from "@/lib/scenes/types"

export const EAST_CENTRAL_INDIA_SCENES: SceneSpec[] = [
  {
    id: "dhanbad-coal-mines",
    name: "Dhanbad · Jharia Coal Mines",
    region: "Jharkhand",
    country: "IN",
    category: "india-industrial",
    subtitle: "Terraced coal seams, pit-head winding tower & haulers",
    urban: false,
    keywords: [
      "dhanbad",
      "jharia",
      "bokaro",
      "asansol",
      "raniganj",
      "singrauli",
      "korba",
      "neyveli",
      "coal",
      "mine",
    ],
    lat: 23.7957,
    lon: 86.4304,
    radiusKm: 80,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 62, 35, 58, 82, 61, 130, 56, 150, 60]),
        mid: ridge([-10, 66, 55, 65, 150, 66]),
        stopUnitY: 108,
      })

      // Open-cast terraced Jharia coal seam benches carved deep horizontally across terrain.
      const benches = [68, 74, 80, 86, 100]
      for (let b = 0; b < benches.length - 1; b++) {
        const y0 = benches[b] as number
        const y1 = benches[b + 1] as number
        for (let x = 0; x < CW; x++) {
          const ux = unit(x)
          const wobble = Math.sin(ux * 0.14 + b) * 1.3 + (noise(ux / 4, b) - 0.5) * 1.2
          const topY = Math.round((y0 + wobble) * K)
          const botY = Math.round((y1 + wobble * 0.8) * K)
          const isCoalSeam = b % 2 === 1
          for (let y = Math.max(0, topY); y < Math.min(216, botY); y++) {
            const band = isCoalSeam ? 0.45 + (hash(x >> 1, y) - 0.5) * 0.25 : 1.32 - b * 0.12
            d.put(x, y, isCoalSeam ? M.ROOF : M.MID, band, -0.35)
          }
        }
      }

      // Tall steel Pit-Head Winding Tower (Headframe) & coal sorting bunker at mid-right.
      const hx = 92
      const baseTop = 69
      // Steel hoist lattice A-frame legs descending to shaft house at y=69.
      for (let y = Math.round(39 * K); y <= Math.round(baseTop * K); y++) {
        const f = (y / K - 39) / (baseTop - 39)
        const lx = Math.round((hx - 2 - f * 7) * K)
        const rx = Math.round((hx + 2 + f * 7) * K)
        d.put(lx, y, M.ROOF, 0.45)
        d.put(lx + 1, y, M.SIDE, 1.0)
        d.put(rx, y, M.ROOF, 0.45)
        d.put(rx - 1, y, M.SIDE, 0.9)
        // Diagonal steel lattice bracing every 6 cells.
        if (y % 6 === 0) {
          for (let bx = lx + 1; bx < rx; bx++) d.put(bx, y, M.SIDE, 0.7)
        }
      }
      // Shaft house & elevated coal conveyor chute running left to silo hopper.
      d.masonryU(18, 56, 20, 14, M.SIDE, 1.05, 0.25)
      d.rectU(21, 58, 4, 4, M.GLOW, 2.5) // Loading bay lamp
      for (let ux = 38; ux <= 84; ux += 0.5) {
        const cy = lerp(58, 66, (ux - 38) / 46)
        d.putU(ux, cy, M.ROOF, 0.35)
        d.putU(ux, cy + 1, M.SIDE, 0.95)
      }
      d.masonryU(83, 62, 18, 8, M.SIDE, 0.95, 0.25)
      d.rectU(86, 64, 4, 3, M.GLASS, 0.45)

      // Distant kiln smokestack & dust haze plumes.
      d.rectU(48, 49, 3, 18, M.SIDE, 0.85)
      d.dynamic.wheels.push({ cx: hx, cy: 39.5, r: 5.2, kind: "mine-pulley", speed: 1.8 })
      d.dynamic.smoke.push({ ux: 49.5, uy: 48, count: 10, rise: 14, spread: 4.5 })

      // Heavy coal hauler trucks & tippers along haulage bench road.
      d.roadU(93, 9, { lanes: 1, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.roads.push({
        y: 93,
        h: 6,
        lanes: 1,
        density: 5,
        speed: 11,
        style: "industrial",
      })
      return d.finish()
    },
  },
  {
    id: "jamshedpur-steel-plant",
    name: "Jamshedpur · Steel Plant & Works",
    region: "Jharkhand",
    country: "IN",
    category: "india-industrial",
    subtitle: "Blast furnaces, twin cooling towers & steam plumes",
    urban: false,
    keywords: [
      "jamshedpur",
      "tatanagar",
      "tata steel",
      "rourkela",
      "bhilai",
      "durgapur",
      "visakhapatnam steel",
      "steel",
      "ranchi",
    ],
    lat: 22.8046,
    lon: 86.2029,
    radiusKm: 90,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 63, 45, 57, 100, 61, 150, 58]),
        mid: ridge([-10, 74, 150, 74]),
        near: ridge([-10, 82, 150, 82]),
        stopUnitY: 108,
      })

      // Monumental Steel Blast Furnaces & hot stoves (left-mid).
      for (const bx of [22, 36]) {
        d.masonryU(bx - 5, 48, 10, 34, M.SIDE, 1.15, 0.25)
        d.domeU(bx, 48, 5, 4, M.ROOF, 1.0, 0.5, true)
        // Diagonal downcomer gas pipes.
        for (let s = 0; s < 14; s++) {
          d.putU(bx + 4 + s * 0.4, 46 + s, M.ROOF, 0.45)
        }
        // Molten furnace hearth glow openings!
        d.rectU(bx - 2.5, 72, 5, 4, M.GLOW, 3.0)
      }
      // Skip hoist conveyor climbing diagonally into blast furnace top.
      for (let s = 0; s <= 22; s++) {
        d.putU(6 + s * 0.7, 81 - s * 1.45, M.ROOF, 0.35)
        d.putU(6 + s * 0.7, 82 - s * 1.45, M.SIDE, 0.9)
      }

      // Towering tall smokestack chimneys.
      for (const [cx, topU] of [
        [51, 38],
        [58, 42],
      ] as [number, number][]) {
        d.rectU(cx - 1.5, topU, 3, 82 - topU, M.SIDE, 1.15)
        d.rectU(cx - 1.5, topU + 3, 3, 2, M.WALL, 2.3) // Safety band
      }

      // Twin iconic Hyperbolic Cooling Towers billowing bright steam plumes.
      for (const cx of [78, 102]) {
        const botY = 82 * K
        const topY = 47 * K
        for (let y = topY; y < botY; y++) {
          const v = (y - topY) / (botY - topY) // 0 top .. 1 base
          // Hyperbolic waist narrowest around v = 0.28.
          const waist = 1 - 0.32 * Math.sin(clamp((1 - Math.abs(v - 0.28) * 1.5), 0, 1) * Math.PI * 0.5)
          const half = Math.round(9.5 * K * waist)
          const px = Math.round(cx * K)
          for (let dx = -half; dx <= half; dx++) {
            const e = dx / Math.max(1, half)
            d.put(px + dx, y, e > 0.25 ? M.SIDE : M.WALL, lerp(2.15, 0.85, clamp((e + 0.5) / 1.5, 0, 1)), -e)
          }
        }
      }

      // Rolling mill shed with saw-tooth skylight roof & molten doorway.
      d.masonryU(114, 65, 22, 17, M.SIDE, 1.2, 0.25)
      d.rectU(120, 74, 8, 5, M.GLOW, 2.95)

      // Jubilee Park framing trees at far edges + plant rail freight corridor + avenue road.
      d.broadTree(5, 83, 5.5, 4, 52)
      d.roadU(93, 9, { lanes: 1, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.smoke.push(
        { ux: 51, uy: 37, count: 12, rise: 16, spread: 4.5 },
        { ux: 78, uy: 46, count: 14, rise: 18, spread: 7, steam: true },
        { ux: 102, uy: 46, count: 14, rise: 18, spread: 7, steam: true },
      )
      d.dynamic.trains.push({
        y: 84,
        xMin: -30,
        xMax: 168,
        speed: 14,
        cars: 4,
        direction: -1,
        style: "local",
      })
      d.dynamic.roads.push({
        y: 93,
        h: 5.5,
        lanes: 1,
        density: 5,
        speed: 13,
        style: "industrial",
      })
      return d.finish()
    },
  },
  {
    id: "kolkata-howrah",
    name: "Kolkata · Howrah Bridge",
    region: "West Bengal",
    country: "IN",
    category: "india-landmark",
    subtitle: "Cantilever steel bridge, Hooghly ferries & evening bridge traffic",
    urban: true,
    keywords: ["kolkata", "calcutta", "howrah", "hooghly", "bengal", "west bengal", "salt lake"],
    lat: 22.5726,
    lon: 88.3639,
    radiusKm: 65,
    build() {
      const d = new SceneBuilder()
      d.applyWater(76, "river", 1.5)
      d.fillTerrain({
        far: ridge([-10, 66, 65, 65, 150, 67]),
      })

      // Distant Victoria Memorial dome & Strand skyline silhouettes on shore.
      d.masonryU(108, 61, 24, 15, M.WALL, 1.9, 0.2)
      d.domeU(120, 61, 5.2, 6, M.WALL, 2.35, 1.45, true)
      d.masonryU(6, 59, 18, 17, M.SIDE, 1.4, 0.2)

      // Grand Cantilever Steel Truss Howrah Bridge spanning across the Hooghly!
      const deckY = 67 * K
      const tL = 32 * K
      const tR = 106 * K
      const topY = 41 * K
      // Bridge piers.
      for (const tx of [tL, tR]) {
        d.rectCells(tx - 5, deckY, tx + 6, 80 * K, M.WALL, 1.65)
        for (let y = topY; y < deckY; y++) {
          d.put(tx - 2, y, M.ROOF, 0.35)
          d.put(tx - 1, y, M.SIDE, 1.15)
          d.put(tx + 1, y, M.ROOF, 0.35)
          d.put(tx + 2, y, M.SIDE, 1.05)
        }
        d.rectCells(tx - 4, topY - 2, tx + 5, topY + 2, M.ROOF, 0.5)
      }
      // Deck girder.
      d.rectCells(0, deckY - 1, CW, deckY + 4, M.ROAD, 0.45)
      d.rectCells(0, deckY + 4, CW, deckY + 6, M.ROOF, 0.75)

      // Characteristic sweeping diamond cantilever upper chords & truss struts.
      for (let x = 0; x < CW; x++) {
        let archH = 0
        if (x < tL) {
          archH = lerp(6 * K, topY, smooth(0, tL, x))
        } else if (x > tR) {
          archH = lerp(6 * K, topY, smooth(CW, tR, x))
        } else {
          // Central suspended truss dip between twin cantilever towers.
          const u = (x - tL) / Math.max(1, tR - tL)
          archH = lerp(topY, 55 * K, Math.sin(u * Math.PI) ** 0.7)
        }
        const topChord = Math.round(x < tL || x > tR ? lerp(deckY - 8, topY, x < tL ? x / tL : (CW - x) / (CW - tR)) : archH)
        d.put(x, topChord, M.ROOF, 0.35)
        d.put(x, topChord + 1, M.SIDE, 0.9)
        if (x % 7 === 0) {
          for (let vy = topChord + 2; vy < deckY - 1; vy++) {
            d.put(x, vy, M.ROOF, 0.55)
          }
        }
        if (x % 14 === 0 && topChord < deckY - 4) {
          // Diagonal X-brace.
          for (let s = 0; s < Math.min(14, deckY - topChord); s++) {
            const fy = Math.round(lerp(topChord + 2, deckY - 2, s / 14))
            d.put(x + s, fy, M.SIDE, 0.75)
          }
        }
      }

      d.dynamic.cityGlow = true
      // Yellow taxis & trams crossing Howrah Bridge deck + Hooghly ferries below!
      d.dynamic.roads.push({ y: 66.2, h: 3.5, lanes: 1, density: 7, speed: 16, style: "city" })
      d.dynamic.boats.push(
        { x: 52, y: 84, kind: "ferry", driftSpeed: 2.2, dir: 1 },
        { x: 88, y: 92, kind: "rowboat", driftSpeed: 1.0, dir: -1 },
      )
      return d.finish()
    },
  },
  {
    id: "darjeeling-tea-hills",
    name: "Darjeeling · Toy Train & Kanchenjunga",
    region: "West Bengal",
    country: "IN",
    category: "india-nature",
    subtitle: "Snow peaks, emerald tea gardens & puffing steam toy train",
    urban: false,
    keywords: ["darjeeling", "kalimpong", "kurseong", "siliguri", "gangtok", "sikkim"],
    lat: 27.041,
    lon: 88.2663,
    radiusKm: 90,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 50, 15, 36, 36, 26, 56, 39, 76, 48, 102, 41, 126, 49, 150, 54]),
        mid: ridge([-10, 59, 44, 65, 92, 57, 150, 62]),
        near: ridge([-10, 74, 60, 78, 118, 72, 150, 69]),
        peaks: [36, 102],
        snowline: 16,
        stopUnitY: 108,
      })

      // Tea garden stepped hedgerow rows sweeping along the hillside (`uy: 78..106`).
      for (let x = 0; x < CW; x++) {
        const ux = unit(x)
        for (let y = 78 * K; y < 216; y++) {
          const uy = unit(y)
          const curve = uy + Math.sin(ux * 0.08) * 3.5
          const hedge = Math.sin(curve * 1.45) > 0.15
          if (hedge) d.put(x, y, M.TREE, 0.36 + (fbm(ux / 2, uy / 2) - 0.5) * 0.25, 0.3)
        }
      }

      // Curved masonry Batasia viaduct bridge carrying the Himalayan Toy Train across mid slope.
      d.rectU(0, 73, 138, 3.5, M.WALL, 1.75)
      for (let ax = 8; ax <= 130; ax += 14) d.archOpeningU(ax, 82, 7, 7, M.SIDE, 0.85, false)

      d.plantPines([
        10, 72, 15, 3.8, 18, 72, 12, 3.2, 118, 71, 14, 3.6, 128, 70, 18, 4.4,
      ])
      d.fillReeds({
        topFn: (u) => 105.5 - smooth(35, -5, u) * 5 - smooth(105, 145, u) * 5,
        density: 0.3,
        rushUnits: [],
      })
      d.dynamic.trains.push({
        y: 71.2,
        xMin: -28,
        xMax: 166,
        speed: 11,
        cars: 3,
        direction: 1,
        style: "toy-steam",
      })
      return d.finish()
    },
  },
  {
    id: "cherrapunji-falls",
    name: "Shillong · Cherrapunji Falls",
    region: "Meghalaya",
    country: "IN",
    category: "india-nature",
    subtitle: "Plateau cliffs, cascading monsoon waterfalls & root bridge",
    urban: false,
    keywords: ["cherrapunji", "sohra", "shillong", "meghalaya", "kohima", "imphal", "aizawl"],
    lat: 25.2702,
    lon: 91.7323,
    radiusKm: 130,
    build() {
      const d = new SceneBuilder()
      d.applyWater(83, "lake", 1.35)
      const cliffLeft = ridge([-10, 39, 32, 41, 46, 74, 80, 82, 110, 71, 134, 52, 150, 48])
      d.fillTerrain({
        far: ridge([-10, 43, 55, 52, 108, 46, 150, 49]),
        mid: cliffLeft,
        peaks: [32, 134],
      })

      // Lush Khasi jungle canopy crowning the plateau top & side slopes.
      d.broadTree(14, 42, 9, 4, 81)
      d.broadTree(29, 43, 8, 4, 82)
      d.broadTree(126, 54, 9, 5, 83)
      d.plantPines([56, 82, 11, 2.8, 102, 81, 13, 3.2])

      // Arched natural Living Root Bridge across emerald pool inlet (`ux: 80..114`).
      for (let x = 82 * K; x <= 112 * K; x++) {
        const u = (x / K - 82) / 30
        const spanY = Math.round((76 - Math.sin(u * Math.PI) * 5) * K)
        d.put(x, spanY, M.WOOD, 1.35)
        d.put(x, spanY + 1, M.WOOD, 0.55)
        d.put(x, spanY - 2, M.TREE, 0.25) // Twisted mossy vine rail
      }

      d.fillReeds({ density: 0.65, rushUnits: [8, 15, 2, 128, 14, -2] })
      d.dynamic.waterfalls.push(
        { x0: 21, x1: 27, y0: 42, y1: 83 },
        { x0: 31, x1: 34, y0: 44, y1: 83 },
      )
      return d.finish()
    },
  },
  {
    id: "bhubaneswar-puri",
    name: "Puri · Kalinga Temple Coast",
    region: "Odisha",
    country: "IN",
    category: "india-landmark",
    subtitle: "Carved Kalinga shikhara, Konark wheel & Bay surf",
    urban: false,
    keywords: ["puri", "bhubaneswar", "konark", "cuttack", "odisha", "orissa", "chilika"],
    lat: 19.8135,
    lon: 85.8312,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(80, "sea", 1.3)
      d.fillTerrain({
        far: ridge([-10, 68, 55, 69, 150, 71]),
        near: ridge([-10, 76, 65, 79, 150, 78]),
      })

      // Tall carved Jagannath / Lingaraj temple Shikhara spire + Jagamohana mandapa halls.
      d.shikharaU(40, 78, 18, 42, 2.05)
      d.masonryU(52, 62, 18, 16, M.WALL, 1.85, 0.22)
      // Tiered Pidha pyramid roof over Jagamohana hall.
      for (let tier = 0; tier < 5; tier++) {
        d.rectU(53 + tier * 1.4, 60 - tier * 1.8, 16 - tier * 2.8, 1.9, M.SIDE, 1.4)
      }
      // Stone Konark chariot wheel silhouette near palm grove.
      const wx = 18 * K
      const wy = 73 * K
      const wr = 5.5 * K
      for (let a = 0; a < 48; a++) {
        const th = (a / 48) * Math.PI * 2
        d.put(Math.round(wx + Math.cos(th) * wr), Math.round(wy + Math.sin(th) * wr), M.WALL, 1.95)
        if (a % 6 === 0) {
          for (let s = 1; s < wr; s++) {
            d.put(Math.round(wx + Math.cos(th) * s), Math.round(wy + Math.sin(th) * s), M.SIDE, 1.3)
          }
        }
      }

      d.palm(88, 79, 18, 3)
      d.palm(102, 78, 21, -2.5)
      d.palm(122, 80, 16, 4)
      d.dynamic.boats.push({ x: 96, y: 89, kind: "trawler", driftSpeed: 1.5, dir: -1 })
      return d.finish()
    },
  },
  {
    id: "patna-golghar",
    name: "Patna · Golghar & Ganga",
    region: "Bihar",
    country: "IN",
    category: "india-city",
    subtitle: "Beehive Golghar granary, Gandhi Setu bridge & riverfront",
    urban: true,
    keywords: ["patna", "gaya", "bodh gaya", "bhagalpur", "muzaffarpur", "bihar", "nalanda"],
    lat: 25.5941,
    lon: 85.1376,
    radiusKm: 110,
    build() {
      const d = new SceneBuilder()
      d.applyWater(77, "river", 1.5)
      d.fillTerrain({ far: ridge([-10, 68, 70, 66, 150, 68]) })

      // Iconic beehive Golghar dome with crisp external spiral stairway notches.
      d.domeU(38, 77, 16, 26, M.WALL, 2.35, 1.45, false)
      d.rectU(35, 50, 6, 3, M.WALL, 2.6)
      for (let j = 0; j < 20; j++) {
        const sy = 75 - j * 1.15
        const sx = 24 + (j / 20) * 14
        d.rectU(sx, sy, 3.2, 1.1, M.SIDE, 0.85)
      }

      // Multi-span Mahatma Gandhi Setu Ganga bridge stretching rightwards across river.
      d.rectU(64, 65, 74, 2.8, M.WALL, 1.75)
      for (let px = 72; px <= 132; px += 15) {
        d.rectU(px - 1.2, 67, 2.4, 12, M.SIDE, 1.15)
        d.archOpeningU(px + 7.5, 77, 11, 8, M.SKY, 0, false)
      }
      d.broadTree(14, 78, 7, 5, 91)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 65, h: 3, lanes: 1, density: 6, speed: 15, style: "town" })
      d.dynamic.boats.push({ x: 54, y: 88, kind: "ferry", driftSpeed: 1.5, dir: 1 })
      return d.finish()
    },
  },
  {
    id: "guwahati-brahmaputra",
    name: "Guwahati · Brahmaputra River",
    region: "Assam",
    country: "IN",
    category: "india-nature",
    subtitle: "Nilachal hillside temple, Umananda island & river ferries",
    urban: false,
    keywords: ["guwahati", "assam", "dispur", "tezpur", "dibrugarh", "brahmaputra"],
    lat: 26.1445,
    lon: 91.7362,
    radiusKm: 110,
    build() {
      const d = new SceneBuilder()
      d.applyWater(74, "river", 1.5)
      d.fillTerrain({
        far: ridge([-10, 56, 25, 49, 60, 59, 98, 50, 126, 46, 150, 53]),
        mid: ridge([-10, 66, 30, 71, 85, 69, 116, 61, 150, 65]),
        peaks: [25, 126],
      })

      // Kamakhya beehive domes crowning Nilachal Hill on right.
      d.domeU(118, 56, 5.5, 8, M.WALL, 2.35, 1.45, true)
      d.domeU(126, 58, 3.8, 5.5, M.WALL, 2.15, 1.35, true)

      // Rocky Umananda Peacock Island mid-river (`ux: 46..66`).
      d.fillTerrain({
        mid: ridge([38, 76, 50, 66, 62, 67, 74, 76]),
        peaks: [50],
      })
      d.shikharaU(55, 67, 6, 11, 2.1)
      d.broadTree(47, 70, 5.5, 3.5, 102)
      d.palm(63, 71, 12, 2.5)
      d.plantPines([14, 73, 13, 3.2, 22, 73, 10, 2.6, 102, 73, 12, 3.0, 132, 72, 16, 3.8])

      d.fillReeds({ density: 0.55, rushUnits: [8, 13, 1.5, 132, 11, -1.5] })
      d.dynamic.boats.push(
        { x: 32, y: 84, kind: "ferry", driftSpeed: 1.9, dir: 1 },
        { x: 86, y: 88, kind: "rowboat", driftSpeed: 0.9, dir: -1 },
      )
      return d.finish()
    },
  },
  {
    id: "bhopal-indore-lakes",
    name: "Bhopal · Upper Lake & Malwa Arches",
    region: "Madhya Pradesh",
    country: "IN",
    category: "india-city",
    subtitle: "Bhojtal promenade, sandstone Malwa pavilion & sailboats",
    urban: true,
    keywords: ["bhopal", "indore", "jabalpur", "gwalior", "ujjain", "madhya pradesh", "raipur"],
    lat: 23.2599,
    lon: 77.4126,
    radiusKm: 130,
    build() {
      const d = new SceneBuilder()
      d.applyWater(73, "lake", 1.55)
      d.fillTerrain({
        far: ridge([-10, 61, 24, 55, 64, 63, 106, 58, 150, 62]),
        mid: ridge([-10, 69, 45, 70, 95, 67, 150, 68]),
      })

      // Sandstone Rajwada / Taj-ul-Masajid domes & waterfront pavilions.
      d.masonryU(88, 55, 38, 17, M.WALL, 2.05, 0.2)
      for (let ax = 93; ax <= 121; ax += 7) d.archOpeningU(ax, 72, 3.6, 7.5, M.GLASS, 0.4, true)
      d.domeU(107, 55, 5.5, 6.5, M.WALL, 2.55, 1.55, true)
      d.minaretU(86, 72, 3, 22, M.WALL, 2.25, 2, true)
      d.minaretU(128, 72, 3, 22, M.WALL, 2.25, 2, true)

      d.broadTree(18, 71, 8, 5, 118)
      d.broadTree(36, 72, 6, 4, 119)
      d.broadTree(66, 72, 5.5, 4, 120)

      // Promenade embankment road across far bottom bank (`uy: 93..102`).
      d.roadU(96, 8, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.boats.push(
        { x: 42, y: 81, kind: "yacht", driftSpeed: 1.6, dir: 1 },
        { x: 76, y: 84, kind: "rowboat", driftSpeed: 1.0, dir: -1 },
      )
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 6, speed: 15, style: "city" })
      return d.finish()
    },
  },
]
