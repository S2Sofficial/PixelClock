import { hash, ridge, smooth, unit } from "@/lib/scenes/math"
import { SceneBuilder } from "@/lib/scenes/primitives"
import { CW, K, M, type SceneSpec } from "@/lib/scenes/types"

export const WEST_SOUTH_INDIA_SCENES: SceneSpec[] = [
  {
    id: "mumbai-marine-sealink",
    name: "Mumbai · Sea Link & Marine Drive",
    region: "Maharashtra",
    country: "IN",
    category: "india-landmark",
    subtitle: "Cable-stayed Sea Link, Nariman skyline & Queen's Necklace",
    urban: true,
    keywords: [
      "mumbai",
      "bombay",
      "bandra",
      "marine drive",
      "navi mumbai",
      "thane",
      "worli",
      "maharashtra",
    ],
    lat: 19.076,
    lon: 72.8777,
    radiusKm: 60,
    build() {
      const d = new SceneBuilder()
      d.applyWater(75, "sea", 1.45)
      d.fillTerrain({
        far: ridge([-10, 68, 80, 69, 150, 67]),
      })

      // Nariman Point / Marine Drive Art-Deco coastal skyline (right side kept below temp digits).
      d.towerU(102, 75, 9, 25, 2.0, false, 0.85)
      d.towerU(112, 75, 11, 31, 2.25, true, 0.9)
      d.towerU(124, 75, 12, 27, 1.95, false, 0.85)

      // Bandra-Worli cable-stayed Sea Link spanning Mahim Bay.
      d.suspensionBridgeU({
        x0: 0,
        x1: 108,
        deckY: 66,
        towers: [34, 68],
        towerH: 22,
        cables: "fan",
        deckTone: 2.1,
      })

      // Coastal Marine Drive tetrapods & Queen's Necklace curve road foreground.
      d.roadU(96, 8.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push(
        { y: 65.2, h: 2.5, lanes: 1, density: 6, speed: 18, style: "expressway" },
        { y: 95.5, h: 6, lanes: 2, density: 8, speed: -16, style: "city" },
      )
      d.dynamic.boats.push(
        { x: 22, y: 83, kind: "ferry", driftSpeed: 1.5, dir: 1 },
        { x: 86, y: 85, kind: "yacht", driftSpeed: 1.2, dir: -1 },
      )
      return d.finish()
    },
  },
  {
    id: "pune-sahyadri-tech",
    name: "Pune · Sahyadri & Shaniwar Express",
    region: "Maharashtra",
    country: "IN",
    category: "india-city",
    subtitle: "Flat-topped Sahyadri mesas, fortified bastion, IT & highway",
    urban: true,
    keywords: ["pune", "lonavala", "nashik", "satara", "kolhapur", "aurangabad", "nagpur"],
    lat: 18.5204,
    lon: 73.8567,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      // Flat volcanic Sahyadri basalt mesa silhouette on horizon.
      d.fillTerrain({
        far: ridge([
          -10, 58, 12, 46, 38, 46, 52, 60, 74, 59, 88, 49, 112, 49, 126, 61, 150, 60,
        ]),
        mid: ridge([-10, 70, 55, 72, 150, 68]),
        near: ridge([-10, 82, 150, 82]),
        peaks: [25, 100],
        stopUnitY: 108,
      })

      // Shaniwar Wada massive stone bastion walls & wooden spiked Dilli Darwaza gate.
      d.masonryU(10, 62, 44, 21, M.SIDE, 1.35, 0.25)
      for (let bx = 10; bx < 54; bx += 3) d.rectU(bx, 60.2, 1.6, 2, M.SIDE, 1.45)
      d.archOpeningU(32, 83, 9, 13, M.WOOD, 0.65, true)
      d.minaretU(14, 83, 5, 22, M.SIDE, 1.3, 1, false)
      d.minaretU(50, 83, 5, 22, M.SIDE, 1.3, 1, false)

      // Modern Hinjewadi / Magarpatta IT park glass skyline right.
      d.towerU(76, 82, 12, 28, 2.0, false, 0.85)
      d.towerU(91, 82, 15, 34, 2.25, true, 0.9)
      d.towerU(109, 82, 13, 29, 2.05, false, 0.8)
      d.broadTree(64, 84, 7.5, 5, 211)

      d.roadU(93, 10.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push(
        { y: 90.5, h: 4.5, lanes: 2, density: 7, speed: 18, style: "expressway" },
        { y: 95.5, h: 4.5, lanes: 2, density: 7, speed: -17, style: "city" },
      )
      return d.finish()
    },
  },
  {
    id: "ahmedabad-sabarmati",
    name: "Ahmedabad · Sabarmati & Atal Bridge",
    region: "Gujarat",
    country: "IN",
    category: "india-city",
    subtitle: "Sabarmati riverfront arches, Atal footbridge & evening traffic",
    urban: true,
    keywords: ["ahmedabad", "gandhinagar", "surat", "vadodara", "rajkot", "gujarat", "bhavnagar"],
    lat: 23.0225,
    lon: 72.5714,
    radiusKm: 110,
    build() {
      const d = new SceneBuilder()
      d.applyWater(77, "river", 1.5)
      d.fillTerrain({
        far: ridge([-10, 67, 65, 66, 150, 68]),
      })

      // Left Sidi Saiyyed / Adalaj carved lattice pavilion motif & skyline.
      d.masonryU(8, 56, 30, 21, M.WALL, 2.15, 0.18)
      d.archOpeningU(18, 77, 6, 11, M.GLASS, 0.45, true)
      d.archOpeningU(29, 77, 6, 11, M.GLASS, 0.45, true)
      d.towerU(100, 77, 13, 28, 2.05, false, 0.85)
      d.towerU(115, 77, 11, 24, 1.95, false, 0.85)

      // Distinct geometric Atal Pedestrian Steel Ribbed Footbridge over Sabarmati!
      d.rectU(40, 68, 58, 2.5, M.WALL, 2.2)
      for (let rx = 44; rx <= 94; rx += 5) {
        for (let k = 0; k < 10; k++) {
          d.putU(rx + k * 0.4, 68 - Math.sin((k / 10) * Math.PI) * 6, M.ROOF, 0.45)
        }
      }

      // Playful tiny Gujarat sky kites gliding steadily above horizon.
      for (const [kx, ky] of [
        [28, 43],
        [44, 37],
        [60, 44],
      ] as [number, number][]) {
        d.putU(kx, ky, M.GLOW, 2.8)
        d.putU(kx + 0.5, ky - 0.5, M.GLOW, 2.9)
        d.putU(kx - 0.5, ky + 0.5, M.ROOF, 0.4)
      }

      // Riverfront boulevard avenue foreground.
      d.roadU(96, 8, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 7, speed: 15, style: "city" })
      d.dynamic.boats.push({ x: 66, y: 83, kind: "rowboat", driftSpeed: 1.0, dir: 1 })
      return d.finish()
    },
  },
  {
    id: "goa-beach-palms",
    name: "Goa · Palm Cove & Aguada Light",
    region: "Goa",
    country: "IN",
    category: "india-nature",
    subtitle: "Coconut palm shoreline, Aguada lighthouse beam & surf",
    urban: false,
    keywords: ["goa", "panaji", "baga", "calangute", "madgaon", "gokarna", "mangaluru", "udupi"],
    lat: 15.2993,
    lon: 74.124,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(74, "sea", 1.35)
      // Gently sloping sandy cove & rocky headland left.
      const headland = ridge([-10, 56, 26, 56, 52, 72, 92, 75, 130, 71, 150, 69])
      d.fillTerrain({
        far: ridge([-10, 66, 30, 62, 70, 72, 128, 67, 150, 66]),
        mid: headland,
        near: ridge([-10, 68, 42, 73, 150, 74]),
        arid: true,
      })

      // Aguada whitewashed bastion wall & tall coastal lighthouse on headland (`ux: 18..28`).
      d.masonryU(12, 57, 22, 10, M.WALL, 2.25, 0.2)
      d.rectU(20, 42, 5, 16, M.WALL, 2.85)
      d.rectU(19.5, 39.5, 6, 2.8, M.GLOW, 3.1) // Beacon lantern room
      d.domeU(22.5, 39.5, 3, 2.2, M.ROOF, 0.5, 0.25, true)

      // Leaning tropical coconut palms along golden sandy cove.
      d.palm(58, 74, 18, 3.5)
      d.palm(70, 75, 15, -2.5)
      d.palm(112, 73, 20, -3.5)
      d.palm(125, 72, 16, 3)

      d.dynamic.beacons.push({ x: 22.5, y: 40.5, reach: 44, speed: 0.7 })
      d.dynamic.boats.push(
        { x: 86, y: 84, kind: "trawler", driftSpeed: 1.4, dir: -1 },
        { x: 48, y: 90, kind: "yacht", driftSpeed: 1.8, dir: 1 },
      )
      return d.finish()
    },
  },
  {
    id: "jaisalmer-thar-desert",
    name: "Jaisalmer · Sonar Quila & Dunes",
    region: "Rajasthan",
    country: "IN",
    category: "india-nature",
    subtitle: "Golden fort citadel, Thar sand dunes & camel caravan",
    urban: false,
    keywords: [
      "jaisalmer",
      "jodhpur",
      "bikaner",
      "thar",
      "barmer",
      "kutch",
      "bhuj",
      "desert",
    ],
    lat: 26.9157,
    lon: 70.9083,
    radiusKm: 170,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 62, 24, 59, 68, 63, 114, 56, 150, 61]),
        mid: ridge([-10, 69, 45, 74, 96, 65, 150, 70]),
        near: ridge([-10, 82, 34, 79, 82, 87, 134, 80, 150, 83]),
        arid: true,
        treeSpires: { mid: false, near: false },
        stopUnitY: 108,
      })

      // Wind-sculpted crisp dune crests across foreground.
      for (let x = 0; x < CW; x++) {
        const ux = unit(x)
        const crest1 = 79 + Math.sin(ux * 0.055) * 4.5
        const crest2 = 94 + Math.cos(ux * 0.048 + 1) * 5.2
        for (let y = Math.round(crest1 * K); y < 216; y++) {
          const uy = unit(y)
          const sunlit1 = uy >= crest1 && uy < crest1 + 5
          const sunlit2 = uy >= crest2 && uy < crest2 + 6
          if (sunlit2) {
            d.put(x, y, M.WALL, 2.25 - (uy - crest2) * 0.14, 0.7)
          } else if (sunlit1) {
            d.put(x, y, M.NEAR, 1.85 - (uy - crest1) * 0.1, 0.6)
          }
        }
      }

      // Golden Sandstone Sonar Quila hill citadel on mid-right crest.
      d.masonryU(80, 50, 44, 15, M.WALL, 2.15, 0.2)
      for (const bx of [82, 92, 102, 112, 121]) {
        d.minaretU(bx, 65, 5, 17, M.WALL, 2.25, 1, false)
        d.domeU(bx, 48, 2.8, 2.8, M.WALL, 2.4, 1.45, true)
      }
      d.palm(22, 72, 12, 2)
      d.dynamic.animals.push(
        { x: 32, y: 81, kind: "camel", range: 26, speed: 2.1, seed: 7 },
        { x: 56, y: 94, kind: "camel", range: 24, speed: 1.9, seed: 19 },
      )
      return d.finish()
    },
  },
  {
    id: "bengaluru-metro-gardens",
    name: "Bengaluru · Vidhana & Namma Metro",
    region: "Karnataka",
    country: "IN",
    category: "india-city",
    subtitle: "Vidhana Soudha dome, tech skyline, Namma Metro & rain trees",
    urban: true,
    keywords: [
      "bengaluru",
      "bangalore",
      "whitefield",
      "electronic city",
      "koramangala",
      "indiranagar",
      "karnataka",
    ],
    lat: 12.9716,
    lon: 77.5946,
    radiusKm: 65,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 67, 65, 65, 150, 67]),
        near: ridge([-10, 82, 150, 82]),
        stopUnitY: 108,
      })

      // Neo-Dravidian granite Vidhana Soudha facade + grand central dome (left-mid).
      d.masonryU(10, 56, 46, 26, M.WALL, 2.05, 0.2)
      for (let cx = 14; cx <= 52; cx += 5.5) d.archOpeningU(cx, 82, 2.6, 11, M.GLASS, 0.4, false)
      d.domeU(33, 56, 7, 9, M.WALL, 2.45, 1.5, true)
      d.domeU(15, 56, 3.2, 4, M.WALL, 2.2, 1.4, true)
      d.domeU(51, 56, 3.2, 4, M.WALL, 2.2, 1.4, true)

      // Modern UB City & Outer Ring Road tech towers right + Cubbon Park rain trees.
      d.towerU(76, 82, 12, 33, 2.1, true, 0.9)
      d.towerU(91, 82, 14, 38, 2.3, true, 0.9)
      d.towerU(108, 82, 12, 29, 1.95, false, 0.85)
      d.towerU(122, 82, 11, 25, 1.85, false, 0.8)
      d.broadTree(64, 83, 8.5, 5, 301)

      // Elevated Namma Metro viaduct + dense Bangalore avenue traffic.
      d.viaductU(71, 24, 100)
      d.roadU(93, 11, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.trains.push({
        y: 69.5,
        xMin: -34,
        xMax: 172,
        speed: 20,
        cars: 4,
        direction: -1,
        style: "metro",
      })
      d.dynamic.roads.push(
        { y: 90, h: 4.5, lanes: 2, density: 8, speed: 15, style: "city" },
        { y: 96, h: 4.5, lanes: 2, density: 8, speed: -14, style: "city" },
      )
      return d.finish()
    },
  },
  {
    id: "hyderabad-charminar",
    name: "Hyderabad · Charminar & Sagar",
    region: "Telangana",
    country: "IN",
    category: "india-landmark",
    subtitle: "Four-minaret Charminar, Hussain Sagar & Tank Bund cars",
    urban: true,
    keywords: [
      "hyderabad",
      "secunderabad",
      "charminar",
      "hitec",
      "gachibowli",
      "telangana",
      "warangal",
    ],
    lat: 17.385,
    lon: 78.4867,
    radiusKm: 90,
    build() {
      const d = new SceneBuilder()
      d.applyWater(78, "lake", 1.5)
      d.fillTerrain({
        far: ridge([-10, 68, 45, 64, 95, 66, 150, 67]),
      })

      // Monumental central Charminar stone square with 4 corner minarets & central arches.
      d.masonryU(48, 53, 30, 25, M.WALL, 2.25, 0.18)
      d.archOpeningU(63, 78, 12, 16, M.SIDE, 0.85, true)
      d.archOpeningU(63, 78, 7, 11, M.GLASS, 0.45, true)
      for (const bx of [52, 56, 70, 74]) {
        d.archOpeningU(bx, 62, 2.2, 4.5, M.GLASS, 0.4, true)
      }
      d.minaretU(47, 78, 3.6, 36, M.WALL, 2.35, 3, true)
      d.minaretU(79, 78, 3.6, 36, M.WALL, 2.35, 3, true)
      d.minaretU(53, 76, 2.8, 31, M.WALL, 2.05, 2, true)
      d.minaretU(73, 76, 2.8, 31, M.WALL, 2.05, 2, true)

      // Distant HITEC towers on right lakeside bank.
      d.towerU(102, 78, 12, 28, 2.0, false, 0.85)
      d.towerU(117, 78, 13, 31, 2.15, true, 0.9)
      d.broadTree(22, 78, 7, 5, 315)

      // Foreground Tank Bund avenue crossing below Hussain Sagar reflection.
      d.roadU(96, 8.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 7, speed: 16, style: "city" })
      d.dynamic.boats.push({ x: 32, y: 83, kind: "yacht", driftSpeed: 1.4, dir: 1 })
      return d.finish()
    },
  },
  {
    id: "chennai-marina",
    name: "Chennai · Marina Coast & Gopuram",
    region: "Tamil Nadu",
    country: "IN",
    category: "india-landmark",
    subtitle: "Marina Beach lighthouse, Kapaleeshwarar gopuram & Bay surf",
    urban: true,
    keywords: [
      "chennai",
      "madras",
      "marina",
      "mahabalipuram",
      "puducherry",
      "pondicherry",
      "madurai",
      "coimbatore",
      "trichy",
      "tamil nadu",
    ],
    lat: 13.0827,
    lon: 80.2707,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(77, "sea", 1.35)
      d.fillTerrain({
        far: ridge([-10, 68, 70, 69, 150, 70]),
        near: ridge([-10, 75, 150, 75]),
      })

      // Tall iconic triangular Marina Beach Lighthouse left-mid casting night beacon.
      d.rectU(22, 41, 6, 35, M.WALL, 2.5)
      for (let sy = 44; sy < 74; sy += 6) d.rectU(22, sy, 6, 2.5, M.SIDE, 1.35)
      d.rectU(21, 37.5, 8, 3.5, M.GLOW, 3.0)
      d.domeU(25, 37.5, 3.8, 2.5, M.ROOF, 0.45, 0.25, true)

      // Stepped Kapaleeshwarar Dravidian Temple Gopuram & coastal palms.
      d.gopuramU(54, 76, 20, 30, 2.0)
      d.palm(84, 76, 17, 3)
      d.palm(96, 76, 19, -2)
      d.towerU(110, 76, 11, 24, 1.9, false, 0.85)
      d.towerU(123, 76, 11, 22, 1.85, false, 0.8)

      // Kamarajar Salai Marina promenade road along foreground edge.
      d.roadU(96, 8, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.beacons.push({ x: 25, y: 39, reach: 46, speed: 0.85 })
      d.dynamic.roads.push({ y: 95.5, h: 6, lanes: 2, density: 7, speed: -16, style: "city" })
      d.dynamic.boats.push({ x: 76, y: 84, kind: "trawler", driftSpeed: 1.5, dir: 1 })
      return d.finish()
    },
  },
  {
    id: "kochi-alleppey",
    name: "Kochi · Backwaters & Fishing Nets",
    region: "Kerala",
    country: "IN",
    category: "india-nature",
    subtitle: "Chinese cantilevered nets, coconut palms & kettuvallam houseboat",
    urban: false,
    keywords: [
      "kochi",
      "cochin",
      "alleppey",
      "alappuzha",
      "trivandrum",
      "thiruvananthapuram",
      "kerala",
      "kozhikode",
      "thrissur",
      "kumarakom",
    ],
    lat: 9.9312,
    lon: 76.2673,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(72, "lake", 1.55)
      d.fillTerrain({
        far: ridge([-10, 66, 55, 65, 115, 64, 150, 67]),
        mid: ridge([-10, 69, 45, 71, 95, 68, 150, 69]),
      })

      // Iconic Fort Kochi cantilevered Chinese timber fishing nets (`Cheena Vala`) on left shore.
      for (const [baseX, reach] of [
        [14, 17],
        [32, 15],
      ] as [number, number][]) {
        // Upright fulcrum pier.
        d.rectU(baseX - 1, 61, 2, 12, M.WOOD, 0.35)
        // Diagonal cantilevered boom arms jutting over water + counterweight stones.
        for (let s = 0; s <= reach; s++) {
          d.putU(baseX + s * 0.85, 63 - s * 0.48, M.WOOD, 0.35)
          d.putU(baseX - s * 0.35, 63 + s * 0.32, M.WOOD, 0.5)
        }
        // Dipped spider net funnel resting near water edge.
        const tipX = baseX + reach * 0.85
        const tipY = 63 - reach * 0.48
        for (let sx = -4; sx <= 4; sx++) {
          const dropY = tipY + 12 - Math.abs(sx) * 0.6
          d.putU(tipX + sx, dropY, M.SIDE, 0.7)
          if (Math.abs(sx) === 4) {
            for (let sy = tipY; sy <= dropY; sy += 0.5) d.putU(tipX + sx, sy, M.ROOF, 0.35)
          }
        }
      }

      // Lush Kerala coconut groves & thatched bank shrine.
      d.palm(78, 70, 20, -3)
      d.palm(88, 71, 22, 2.5)
      d.palm(102, 70, 18, -2)
      d.palm(118, 70, 21, 3.5)
      d.palm(128, 71, 17, -2.5)
      d.stampVillageHut(94, 72, 12, 8)

      d.fillReeds({ density: 0.45, rushUnits: [6, 12, 1.5, 130, 13, -1.5] })
      d.dynamic.boats.push(
        { x: 56, y: 83, kind: "houseboat", driftSpeed: 1.5, dir: 1 },
        { x: 24, y: 90, kind: "rowboat", driftSpeed: 0.8, dir: -1 },
      )
      return d.finish()
    },
  },
  {
    id: "mysuru-palace",
    name: "Mysuru · Illuminated Amba Palace",
    region: "Karnataka",
    country: "IN",
    category: "india-landmark",
    subtitle: "Indo-Saracenic scalloped arches, festive lights & garden avenue",
    urban: true,
    keywords: ["mysuru", "mysore", "mandya", "hassan", "hampi", "chamundi"],
    lat: 12.2958,
    lon: 76.6394,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 58, 18, 49, 44, 61, 100, 65, 150, 64]),
        near: ridge([-10, 84, 150, 84]),
        peaks: [18],
        stopUnitY: 108,
      })

      // Grand symmetrical Mysore Palace facade bathed in twinkling dusk lights!
      d.masonryU(20, 64, 98, 21, M.WALL, 2.2, 0.18)
      d.masonryU(42, 56, 54, 9, M.WALL, 2.3, 0.16)
      for (let ax = 25; ax <= 113; ax += 6) {
        d.archOpeningU(ax, 85, 3.6, 8, M.GLASS, 0.45, true)
      }
      // Illuminated festive fairy bulb outlines along cornices!
      for (let lx = 21; lx <= 116; lx += 3) {
        d.putU(lx, 64, M.GLOW, 3.0)
        if (lx >= 42 && lx <= 95) d.putU(lx, 56, M.GLOW, 3.0)
      }
      // Central tall pyramidal gold tower dome + flanking Indo-Saracenic domes.
      d.domeU(69, 54, 8, 11, M.WALL, 2.75, 1.65, true)
      for (const dx of [28, 46, 92, 110]) d.domeU(dx, 64, 3.8, 5, M.WALL, 2.55, 1.55, true)

      d.broadTree(9, 85, 6.5, 4.5, 391)
      d.broadTree(129, 85, 6.5, 4.5, 392)
      d.roadU(94, 8.5, { lanes: 2, lamps: true })
      d.fillCurb(104.8)
      d.dynamic.cityGlow = true
      d.dynamic.roads.push({ y: 94, h: 6, lanes: 2, density: 6, speed: 14, style: "town" })
      return d.finish()
    },
  },
  {
    id: "munnar-western-ghats",
    name: "Munnar · Nilgiri Tea & Wind Hills",
    region: "Kerala / Tamil Nadu",
    country: "IN",
    category: "india-nature",
    subtitle: "Rolling velvet tea estates, silver-oak groves & wind turbines",
    urban: false,
    keywords: [
      "munnar",
      "coorg",
      "kodagu",
      "ooty",
      "udagamandalam",
      "kodaikanal",
      "wayanad",
      "chikmagalur",
      "nilgiri",
      "mahabaleshwar",
    ],
    lat: 10.0889,
    lon: 77.0595,
    radiusKm: 95,
    build() {
      const d = new SceneBuilder()
      d.applyWater(108, "none")
      d.fillTerrain({
        far: ridge([-10, 56, 22, 47, 52, 53, 86, 46, 122, 51, 150, 55]),
        mid: ridge([-10, 62, 34, 59, 76, 66, 114, 58, 150, 62]),
        near: ridge([-10, 74, 48, 70, 96, 76, 150, 71]),
        peaks: [22, 86],
        stopUnitY: 108,
      })

      // Contour sculpted tea plantation waves across all lower hills.
      for (let x = 0; x < CW; x++) {
        const ux = unit(x)
        const baseY = 72 + Math.sin(ux * 0.07) * 3.5
        for (let y = Math.round(baseY * K); y < 216; y++) {
          const uy = unit(y)
          const stripe = Math.sin((uy - Math.sin(ux * 0.05) * 3) * 1.4)
          if (stripe > 0.1) d.put(x, y, M.TREE, 0.38 + (hash(x >> 1, y) - 0.5) * 0.2, 0.35)
        }
      }

      // Tall silver-oak shade trees dotted along hilltops.
      d.plantPines([
        14, 65, 13, 3.2, 30, 63, 15, 3.5, 42, 65, 11, 2.8, 108, 63, 15, 3.6, 124, 64, 13, 3.2,
      ])

      // Graceful Western Ghats wind turbine masts rising from ridge crests!
      for (const [tx, topY, botY] of [
        [66, 47, 68],
        [94, 51, 69],
      ] as [number, number, number][]) {
        for (let y = Math.round(topY * K); y < Math.round(botY * K); y++) {
          d.put(Math.round(tx * K), y, M.WALL, 2.55)
          d.put(Math.round(tx * K) + 1, y, M.SIDE, 1.55)
        }
        d.dynamic.wheels.push({ cx: tx, cy: topY, r: 9.5, kind: "turbine", speed: 1.5 })
      }
      d.fillReeds({
        topFn: (u) => 105 - smooth(35, -5, u) * 5 - smooth(105, 145, u) * 5,
        density: 0.35,
        rushUnits: [],
      })
      return d.finish()
    },
  },
]
