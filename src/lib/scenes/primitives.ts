import {
  at,
  cell,
  clamp,
  fbm,
  hash,
  lerp,
  noise,
  random,
  ridge,
  smooth,
  spires,
  unit,
} from "@/lib/scenes/math"
import {
  CW,
  DEFAULT_SHORE,
  K,
  M,
  SH,
  UNITS,
  type BuiltScene,
  type DynamicSceneSpec,
  type WaterSpec,
} from "@/lib/scenes/types"

/**
 * High-level pixel-art drawing builder operating on a shared scene buffer.
 * Keeps individual city panels concise, readable, and easy for contributors to tweak.
 */
export class SceneBuilder {
  readonly mat = new Uint8Array(CW * SH)
  readonly base = new Float32Array(CW * SH)
  readonly turn = new Float32Array(CW * SH)
  readonly bank = new Uint8Array(CW * SH)

  water: WaterSpec = { mode: "lake", topUnit: DEFAULT_SHORE, reflectScale: 1.55 }
  dynamic: DynamicSceneSpec = {
    roads: [],
    trains: [],
    boats: [],
    rafters: [],
    animals: [],
    smoke: [],
    waterfalls: [],
    wheels: [],
    beacons: [],
    diyas: [],
    flags: [],
    birds: [70, 34, 63, 31, 59, 36, 52, 33, 47, 38],
  }

  get waterCellY(): number {
    return this.water.mode === "none" ? SH : clamp(Math.round(this.water.topUnit * K), 0, SH)
  }

  put(x: number, y: number, m: number, b: number, n = 0) {
    if (x < 0 || y < 0 || x >= CW || y >= SH) return
    const i = y * CW + x
    this.mat[i] = m
    this.base[i] = b
    this.turn[i] = n
  }

  putU(ux: number, uy: number, m: number, b: number, n = 0) {
    this.put(cell(ux), cell(uy), m, b, n)
  }

  setBank(x: number, y: number) {
    if (x >= 0 && x < CW && y >= 0 && y < SH) this.bank[y * CW + x] = 1
  }

  /** Fills rectangle in cell coordinates `[x0..x1) x [y0..y1)`. */
  rectCells(x0: number, y0: number, x1: number, y1: number, m: number, b: number, n = 0) {
    const lx0 = Math.max(0, Math.round(x0))
    const lx1 = Math.min(CW, Math.round(x1))
    const ly0 = Math.max(0, Math.round(y0))
    const ly1 = Math.min(SH, Math.round(y1))
    for (let y = ly0; y < ly1; y++) {
      for (let x = lx0; x < lx1; x++) this.put(x, y, m, b, n)
    }
  }

  /** Fills rectangle in unit coordinates. */
  rectU(ux: number, uy: number, uw: number, uh: number, m: number, b: number, n = 0) {
    this.rectCells(ux * K, uy * K, (ux + uw) * K, (uy + uh) * K, m, b, n)
  }

  /** Textured stone or marble facade block with subtle mortar rows & coursing. */
  masonryU(
    ux: number,
    uy: number,
    uw: number,
    uh: number,
    m: number,
    baseTone: number,
    variation = 0.25,
    turn = 0,
  ) {
    const x0 = Math.max(0, Math.round(ux * K))
    const x1 = Math.min(CW, Math.round((ux + uw) * K))
    const y0 = Math.max(0, Math.round(uy * K))
    const y1 = Math.min(SH, Math.round((uy + uh) * K))
    for (let y = y0; y < y1; y++) {
      const course = y % 3 === 0 ? -variation * 0.65 : 0
      for (let x = x0; x < x1; x++) {
        const brick = ((x + ((y / 3) | 0) * 3) % 7 === 0 ? -variation * 0.45 : 0) + (hash(x >> 1, y) - 0.5) * variation * 0.5
        this.put(x, y, m, baseTone + course + brick, turn)
      }
    }
  }

  /** Carved arch opening cut into existing building wall/stone. */
  archOpeningU(cx: number, bottomY: number, width: number, height: number, mFill: number = M.SIDE, tone = 0.35, pointed = true) {
    const rx = (width * K) / 2
    const ry = height * K
    const cxC = cx * K
    const botC = bottomY * K
    const topC = Math.round(botC - ry)
    const archTop = Math.round(botC - ry * 0.52)
    for (let y = Math.max(0, topC); y < Math.min(SH, Math.round(botC)); y++) {
      for (let x = Math.max(0, Math.floor(cxC - rx)); x <= Math.min(CW - 1, Math.ceil(cxC + rx)); x++) {
        const dx = Math.abs(x - cxC) / Math.max(1, rx)
        if (y >= archTop) {
          if (dx <= 1) this.put(x, y, mFill, tone)
        } else {
          const t = (y - topC) / Math.max(1, archTop - topC)
          const half = pointed ? t ** 0.72 : Math.sqrt(Math.max(0, 1 - (1 - t) ** 2))
          if (dx <= half) this.put(x, y, mFill, tone)
        }
      }
    }
  }

  /** Symmetrical bulbous onion or semicircular dome with optional lotus/kalasha finial. */
  domeU(
    cx: number,
    baseY: number,
    rx: number,
    ry: number,
    mLit: number = M.WALL,
    toneLit = 2.85,
    toneDark = 1.65,
    finial = true,
  ) {
    const cxC = cx * K
    const baseC = Math.round(baseY * K)
    const rxC = rx * K
    const ryC = ry * K
    for (let j = 0; j < ryC; j++) {
      const v = j / Math.max(1, ryC - 1) // 0 top .. 1 base
      // Bulbous onion flare in lower third, pointed pinnacle at top.
      const profile =
        v < 0.25
          ? (v / 0.25) ** 0.85 * 0.55
          : 0.55 + Math.sin(((v - 0.25) / 0.75) * Math.PI * 0.76) * 0.45
      const span = Math.round(rxC * profile)
      const y = baseC - ryC + j
      for (let dx = -span; dx <= span; dx++) {
        const e = dx / Math.max(1, span)
        const m = e > 0.22 ? M.SIDE : mLit
        const shade = lerp(toneLit, toneDark, clamp((e + 0.35) / 1.35, 0, 1))
        this.put(Math.round(cxC + dx), y, m, shade, -e * 0.8)
      }
    }
    if (finial) {
      const tipY = baseC - ryC
      for (let s = 1; s <= 7; s++) this.put(Math.round(cxC), tipY - s, mLit, toneLit)
      this.put(Math.round(cxC - 1), tipY - 3, mLit, toneLit)
      this.put(Math.round(cxC + 1), tipY - 3, mLit, toneLit)
    }
  }

  /** Slender tapered minaret / watchtower with stepped balconies & chhatri crown. */
  minaretU(
    cx: number,
    bottomY: number,
    baseWidth: number,
    height: number,
    m: number = M.WALL,
    toneBase = 2.7,
    balconies = 3,
    crown = true,
  ) {
    const cxC = cx * K
    const botC = Math.round(bottomY * K)
    const hC = Math.round(height * K)
    const topC = botC - hC
    const halfBase = (baseWidth * K) / 2
    for (let j = 0; j < hC; j++) {
      const frac = j / Math.max(1, hC - 1)
      const half = Math.max(1, halfBase * lerp(0.55, 1.0, frac))
      const y = topC + j
      const tierStep = balconies > 0 ? Math.round(hC / (balconies + 1)) : hC + 1
      const isBalcony = balconies > 0 && j > 3 && j % tierStep <= 1
      const span = Math.round(half + (isBalcony ? 2 : 0))
      for (let dx = -span; dx <= span; dx++) {
        const shade = dx > 0 ? M.SIDE : m
        const b = isBalcony ? toneBase * 0.45 : dx > 0 ? toneBase * 0.7 : toneBase
        this.put(Math.round(cxC + dx), y, shade, b, dx < 0 ? 0.5 : -0.5)
      }
    }
    if (crown) {
      this.domeU(cx, topC / K, baseWidth * 0.45, baseWidth * 0.65, m, toneBase, toneBase * 0.6, true)
    }
  }

  /** Curvilinear Odisha/North-Indian Nagara temple spire (`shikhara`). */
  shikharaU(cx: number, bottomY: number, width: number, height: number, tone = 1.9) {
    const cxC = cx * K
    const botC = Math.round(bottomY * K)
    const hC = Math.round(height * K)
    const rx = (width * K) / 2
    for (let j = 0; j < hC; j++) {
      const v = j / Math.max(1, hC)
      const taper = 0.22 + (v ** 0.72) * 0.78
      const half = Math.max(1, Math.round(rx * taper))
      const y = botC - hC + j
      const ribShade = j % 3 === 0 ? -0.25 : 0
      for (let dx = -half; dx <= half; dx++) {
        const rib = (Math.abs(dx) % 3 === 0 ? -0.15 : 0.1) + ribShade
        const right = dx > half * 0.25
        this.put(Math.round(cxC + dx), y, right ? M.SIDE : M.WALL, (right ? tone * 0.72 : tone) + rib, -dx / Math.max(1, half))
      }
    }
    // Amalaka disc + kalasha.
    const topY = botC - hC
    for (let dx = -Math.round(rx * 0.34); dx <= Math.round(rx * 0.34); dx++) {
      this.put(Math.round(cxC + dx), topY, M.WALL, tone + 0.25)
    }
    for (let k = 1; k <= 4; k++) this.put(Math.round(cxC), topY - k, M.GLOW, 2.7)
  }

  /** Multi-tiered South Indian stepped pyramid Gopuram gateway tower. */
  gopuramU(cx: number, bottomY: number, width: number, height: number, tone = 1.85) {
    const cxC = cx * K
    const botC = Math.round(bottomY * K)
    const hC = Math.round(height * K)
    const rx = (width * K) / 2
    const tiers = 6
    for (let j = 0; j < hC; j++) {
      const v = j / Math.max(1, hC)
      const tier = Math.floor(v * tiers)
      const tierFrac = (v * tiers) % 1
      const half = Math.max(2, Math.round(rx * lerp(0.28, 1.0, v) + (tierFrac < 0.22 ? 1.5 : 0)))
      const y = botC - hC + j
      for (let dx = -half; dx <= half; dx++) {
        const kudu = tierFrac > 0.3 && tierFrac < 0.8 && Math.abs(dx) % 4 <= 1 ? -0.35 : 0
        const right = dx > half * 0.3
        this.put(Math.round(cxC + dx), y, right ? M.SIDE : M.WALL, (right ? tone * 0.68 : tone) + (tier % 2 ? 0.12 : -0.08) + kudu, -dx / Math.max(1, half))
      }
    }
    // Barrel-vaulted shala roof & kalashas.
    const topY = botC - hC
    const capW = Math.max(3, Math.round(rx * 0.35))
    for (let j = 0; j < 4; j++) {
      for (let dx = -capW + (j < 2 ? 1 : 0); dx <= capW - (j < 2 ? 1 : 0); dx++) {
        this.put(Math.round(cxC + dx), topY - j, M.ROOF, tone * 0.85)
      }
    }
    for (let dx = -capW + 2; dx <= capW - 2; dx += 3) {
      this.put(Math.round(cxC + dx), topY - 5, M.GLOW, 2.8)
    }
  }

  /** Renders water cells below `waterTop` if `water.mode !== "none"`. */
  applyWater(topUnit: number, mode: WaterSpec["mode"] = "lake", reflectScale = 1.55) {
    this.water = { mode, topUnit, reflectScale }
    if (mode === "none") return
    const wy = this.waterCellY
    for (let y = wy; y < SH; y++) {
      for (let x = 0; x < CW; x++) this.put(x, y, M.WATER, 1)
    }
  }

  /** Renders sculpted mountains, foothills, or plains across the horizon up to `stopUnitY`. */
  fillTerrain(opts: {
    far?: (ux: number) => number
    mid?: (ux: number) => number
    near?: (ux: number) => number
    peaks?: readonly number[]
    snowline?: number
    arid?: boolean
    stopUnitY?: number
    treeSpires?: { mid?: boolean; near?: boolean }
    seedOffset?: number
  }) {
    const wy = Math.min(SH, Math.round((opts.stopUnitY ?? this.water.topUnit) * K))
    const so = opts.seedOffset ?? 0
    for (let x = 0; x < CW; x++) {
      const ux = unit(x)
      const far = opts.far
        ? opts.far(ux) + (noise(ux / 3.2, 7 + so) - 0.5) * 3 + (noise(ux / 1.1, 19 + so) - 0.5) * 1.3
        : 999
      const mid = opts.mid
        ? opts.mid(ux) - (opts.treeSpires?.mid !== false ? spires(ux, 1.7, 0.5, 2.8, 91 + so) : 0)
        : 999
      const near = opts.near
        ? opts.near(ux) + (noise(ux / 4, 33 + so) - 0.5) * 1.4 - (opts.treeSpires?.near ? spires(ux, 1.3, 0.1, 1.3, 41 + so) : 0)
        : 999
      const midSlope = opts.mid ? (opts.mid(ux + 3) - opts.mid(ux - 3)) / 6 : 0

      for (let y = 0; y < wy; y++) {
        const uy = unit(y)
        if (uy >= far) {
          const d = uy - far
          const peaks = opts.peaks ?? [47, 119]
          let p = peaks[0] ?? 47
          for (const pk of peaks) if (Math.abs(ux - pk) < Math.abs(ux - p)) p = pk
          const zig =
            (noise(uy / 4.5, p + so) - 0.5) * 13 +
            (noise(ux / 7, uy / 9 + p) - 0.5) * 16 +
            (noise(uy / 1.4, p + 3) - 0.5) * 2.6
          const side = clamp((ux - p + zig - d * 0.15) / 1.8, -1, 1)
          const gully = (fbm(ux / 5 + uy / 7, uy / 11 + so) - 0.5) * 0.8
          const lean = ux < p ? 0.55 : -0.55
          const rib = (noise((ux + uy * lean) / 1.25, uy / 6 + p) - 0.5) * 0.75
          const cap =
            (opts.snowline ?? 0) +
            (noise(ux / 2.1, 51 + so) - 0.5) * 6 +
            (noise((ux + uy * lean) / 0.9, 12 + so) - 0.5) * 4 +
            side * 1.3
          const isSnow = (opts.snowline ?? 0) > 0 && d < cap
          this.put(
            x,
            y,
            M.FAR,
            isSnow ? 2.48 + rib * 0.32 : 1.52 + d * 0.014 + gully * 0.4 + rib * 0.45,
            side * (isSnow ? 1.15 : 0.75) + gully * 0.9 + rib * 0.6,
          )
        }
        if (uy >= mid) {
          const d = uy - mid
          const tex =
            (noise(ux / 1.1, uy * 1.1 + so) - 0.5) * 0.65 +
            (noise(ux * 1.7, uy * 1.4) - 0.5) * 0.35 +
            (d < 1.6 ? -0.22 : 0)
          const face = opts.arid
            ? midSlope * 2.2 + (fbm(ux / 7, uy / 4) - 0.5) * 1.1
            : midSlope * 1.6 + (fbm(ux / 5, uy / 3) - 0.5) * 1.6
          this.put(
            x,
            y,
            M.MID,
            (opts.arid ? 1.45 : 1.12) + clamp(d * 0.025, 0, 0.35) + tex * 0.65,
            clamp(face, -1, 1),
          )
        }
        if (uy >= near) {
          const d = uy - near
          const tex =
            (noise(ux / 1.6, uy / 0.9 + so) - 0.5) * 0.8 + (noise(ux * 1.6, uy * 1.6) - 0.5) * 0.35
          const face = (opts.arid ? 0.4 : 0.25) + (fbm(ux / 6, uy / 3 + 9) - 0.5) * 1.5
          this.put(
            x,
            y,
            M.NEAR,
            (opts.arid ? 1.55 - d * 0.018 : 1.15 - d * 0.028) + tex * 0.55,
            clamp(face, -1, 1),
          )
        }
        if (this.water.mode !== "none" && y >= wy - 1 && (this.mat[y * CW + x] as number) !== M.SKY) {
          this.put(x, y, this.mat[y * CW + x] as number, 0.16)
        }
      }
    }
  }

  /** Tiered conifer / Himalayan deodar pine tree. */
  pine(ux: number, foot: number, uh: number, uw: number, dark = 0) {
    const px = Math.round(ux * K)
    const by = Math.round(foot * K)
    const h = Math.round(uh * K)
    const w = uw * K
    const r = random(px * 131 + h * 17)
    const T = h > 26 ? 6 : 4
    for (let j = 0; j < h; j++) {
      const t = j / Math.max(1, h - 1)
      const tier = (j % T) / T
      const reach = Math.max(0, (t * 0.8 + tier * 0.27 - 0.03) * w)
      const l = Math.round(reach * (0.82 + r() * 0.28))
      const q = Math.round(reach * (0.82 + r() * 0.28))
      for (let k = -l; k <= q; k++) {
        const e = k < 0 ? k / Math.max(1, l) : k / Math.max(1, q)
        const droop = (tier * T - Math.abs(e) * 1.6 + T) % T
        const b = 0.2 - dark + (droop < 1.2 ? 0.34 : 0) + (r() - 0.5) * 0.34
        this.put(px + k, by - h + j, M.TREE, b, e)
      }
    }
    for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) this.put(px + k, by + j - 1, M.TREE, 0)
  }

  /** Batch plant list `[ux, foot, uh, uw, ...]`. */
  plantPines(list: number[], dark = 0) {
    for (let i = 0; i < list.length; i += 4) {
      this.pine(at(list, i), at(list, i + 1), at(list, i + 2), at(list, i + 3), dark)
    }
  }

  /** Slender symmetrical Mughal garden cypress tree. */
  cypress(ux: number, foot: number, uh: number, uw: number) {
    const px = Math.round(ux * K)
    const by = Math.round(foot * K)
    const h = Math.round(uh * K)
    const rx = (uw * K) / 2
    const r = random(px * 97 + h * 13)
    for (let j = 0; j < h; j++) {
      const v = j / Math.max(1, h - 1)
      const w = Math.max(0.5, Math.sin(v * Math.PI * 0.88) ** 0.7 * rx)
      const span = Math.round(w)
      for (let dx = -span; dx <= span; dx++) {
        const edge = dx / Math.max(1, span)
        this.put(px + dx, by - h + j, M.TREE, 0.25 + (edge < 0 ? 0.22 : -0.08) + (r() - 0.5) * 0.22, edge)
      }
    }
    this.put(px, by - 1, M.WOOD, 0.2)
  }

  /** Leaning coastal/Kerala coconut palm with feathery curved fronds. */
  palm(ux: number, foot: number, uh: number, lean = 3, frondScale = 1) {
    const r = random(Math.round(ux * 19 + foot * 7))
    const hC = Math.round(uh * K)
    const x0 = ux * K
    const y0 = foot * K
    let topX = x0
    let topY = y0 - hC
    for (let j = 0; j < hC; j++) {
      const t = j / Math.max(1, hC)
      const cx = Math.round(x0 + lean * K * t * t)
      const cy = Math.round(y0 - j)
      this.put(cx, cy, M.WOOD, j % 3 === 0 ? 0.45 : 0.75, -0.3)
      this.put(cx + 1, cy, M.WOOD, 0.3, 0.4)
      topX = cx
      topY = cy
    }
    // 6 arched fronds.
    const frondAngles = [-2.6, -2.0, -1.25, -0.5, 0.15, 0.75]
    for (const ang of frondAngles) {
      const len = (5.5 + r() * 2.5) * frondScale * K
      for (let s = 1; s <= len; s++) {
        const q = s / len
        const fx = Math.round(topX + Math.cos(ang) * s)
        const fy = Math.round(topY + Math.sin(ang) * s * 0.72 + q * q * 3.5 * K)
        this.put(fx, fy, M.TREE, 0.42 - q * 0.15, Math.cos(ang))
        if (s % 2 === 0 && q > 0.2) {
          this.put(fx, fy + 1, M.TREE, 0.22, Math.cos(ang))
        }
      }
    }
  }

  /** Broad tropical Indian Banyan / Neem / Rain-tree crown silhouette. */
  broadTree(ux: number, foot: number, radius: number, trunkH: number, seed = 11) {
    const r = random(seed + Math.round(ux * 31))
    const cx = Math.round(ux * K)
    const fy = Math.round(foot * K)
    const th = Math.round(trunkH * K)
    const rad = radius * K
    // Gnarled trunk & aerial prop roots.
    for (let j = 0; j < th; j++) {
      const w = j < th * 0.35 ? 2 : 1
      for (let dx = -w; dx <= w; dx++) this.put(cx + dx, fy - j, M.WOOD, dx < 0 ? 0.55 : 0.25)
    }
    // Multi-lobed leafy crown.
    const crownY = fy - th - rad * 0.35
    const lobes = Array.from({ length: 6 }, (_, idx) => ({
      dx: (idx - 2.5) * rad * 0.32 + (r() - 0.5) * rad * 0.25,
      dy: (r() - 0.65) * rad * 0.42,
      rad: rad * (0.52 + r() * 0.32),
    }))
    for (const lobe of lobes) {
      const lx0 = Math.floor(cx + lobe.dx - lobe.rad)
      const lx1 = Math.ceil(cx + lobe.dx + lobe.rad)
      const ly0 = Math.floor(crownY + lobe.dy - lobe.rad * 0.72)
      const ly1 = Math.ceil(crownY + lobe.dy + lobe.rad * 0.55)
      for (let y = ly0; y <= ly1; y++) {
        for (let x = lx0; x <= lx1; x++) {
          const d = Math.hypot((x - (cx + lobe.dx)) / lobe.rad, (y - (crownY + lobe.dy)) / (lobe.rad * 0.68))
          if (d <= 1 + (r() - 0.5) * 0.14) {
            const topEdge = y < crownY + lobe.dy ? 0.35 : -0.05
            const e = (x - cx) / Math.max(1, rad)
            this.put(x, y, M.TREE, 0.32 + topEdge + (hash(x, y) - 0.5) * 0.32, clamp(e, -1, 1))
          }
        }
      }
    }
  }

  /** Multi-storey glass/concrete tower or skyline building with sunlit wall & lit night glass windows. */
  towerU(ux: number, bottomY: number, uw: number, uh: number, tone = 2.0, spire = false, glassDensity = 0.7) {
    const x0 = Math.round(ux * K)
    const x1 = Math.round((ux + uw) * K)
    const bot = Math.round(bottomY * K)
    const top = Math.round((bottomY - uh) * K)
    const split = x0 + Math.max(2, Math.round((x1 - x0) * 0.62))
    for (let y = Math.max(0, top); y < Math.min(SH, bot); y++) {
      const floorLine = (y - top) % 5 === 1 || (y - top) % 5 === 2
      for (let x = Math.max(0, x0); x < Math.min(CW, x1); x++) {
        const winCol = (x - x0) % 3 === 1
        const onSide = x >= split
        if (floorLine && winCol && x > x0 && x < x1 - 1 && y > top + 2 && hash(x >> 1, y >> 2) < glassDensity) {
          this.put(x, y, M.GLASS, 0.35)
        } else {
          this.put(x, y, onSide ? M.SIDE : M.WALL, onSide ? tone * 0.62 : tone, onSide ? -0.6 : 0.6)
        }
      }
    }
    // Roof trim & optional antenna spire.
    for (let x = Math.max(0, x0); x < Math.min(CW, x1); x++) this.put(x, top, M.ROOF, 0.25)
    if (spire) {
      const mx = Math.round((x0 + x1) / 2)
      for (let s = 1; s <= 7; s++) this.put(mx, top - s, M.ROOF, 0.4)
      this.put(mx, top - 8, M.GLOW, 2.8)
    }
  }

  /** Asphalt multi-lane city road with subtle center dashes & roadside streetlights. */
  roadU(uy: number, uh: number, opts?: { lanes?: 1 | 2; lamps?: boolean; divider?: boolean }) {
    const y0 = Math.max(0, Math.round((uy - uh / 2) * K))
    const y1 = Math.min(SH, Math.round((uy + uh / 2) * K))
    const mid = Math.round((y0 + y1) / 2)
    for (let y = y0; y < y1; y++) {
      const shoulder = y === y0 || y === y1 - 1
      for (let x = 0; x < CW; x++) {
        const isDash = (opts?.lanes ?? 2) === 2 && y === mid && Math.floor(x / 6) % 2 === 0
        if (isDash) {
          this.put(x, y, M.WALL, 1.85)
        } else {
          this.put(x, y, M.ROAD, shoulder ? 0.62 : 0.32 + (hash(x, y) - 0.5) * 0.08)
        }
      }
    }
    if (opts?.lamps) {
      for (let lx = 12; lx < UNITS - 8; lx += 22) {
        const px = Math.round(lx * K)
        for (let h = 1; h <= 9; h++) this.put(px, y0 - h, M.ROOF, 0.3)
        this.put(px + 1, y0 - 9, M.ROOF, 0.3)
        this.put(px + 1, y0 - 8, M.GLASS, 0.4)
        this.put(px + 2, y0 - 8, M.GLASS, 0.4)
      }
    }
  }

  /** Elevated metro viaduct across cityscape (`trackY` in units). */
  viaductU(trackY: number, pierSpacing = 22, bottomY = 104) {
    const y0 = Math.round(trackY * K)
    const bot = Math.round(bottomY * K)
    for (let x = 0; x < CW; x++) {
      this.put(x, y0 - 1, M.ROOF, 0.4)
      this.put(x, y0, M.WALL, 1.85)
      this.put(x, y0 + 1, M.WALL, 1.45)
      this.put(x, y0 + 2, M.SIDE, 0.95)
    }
    for (let ux = 10; ux < UNITS - 6; ux += pierSpacing) {
      const cx = Math.round(ux * K)
      // Tapered pier cap.
      for (let dx = -3; dx <= 3; dx++) this.put(cx + dx, y0 + 3, M.SIDE, 1.05)
      for (let y = y0 + 4; y < bot; y++) {
        this.put(cx - 1, y, M.WALL, 1.35)
        this.put(cx, y, M.SIDE, 0.95)
        this.put(cx + 1, y, M.SIDE, 0.72)
      }
    }
  }

  /** Suspension bridge or cable-stayed bridge spanning `(x0..x1)` with vertical/fan cables. */
  suspensionBridgeU(opts: {
    x0: number
    x1: number
    deckY: number
    towers: number[]
    towerH: number
    cables: "catenary" | "fan"
    deckTone?: number
  }) {
    const dY = Math.round(opts.deckY * K)
    const lx0 = Math.max(0, Math.round(opts.x0 * K))
    const lx1 = Math.min(CW - 1, Math.round(opts.x1 * K))
    // Deck & railing.
    for (let x = lx0; x <= lx1; x++) {
      this.put(x, dY - 1, M.WOOD, (opts.deckTone ?? 1.4) * 0.45)
      this.put(x, dY, M.WALL, opts.deckTone ?? 1.55)
      this.put(x, dY + 1, M.SIDE, 0.65)
    }
    const towers = opts.towers.map((u) => Math.round(u * K))
    const topY = Math.round((opts.deckY - opts.towerH) * K)
    for (const tx of towers) {
      for (let y = topY; y <= dY + 10; y++) {
        this.put(tx - 1, y, M.WALL, 1.7)
        this.put(tx, y, M.SIDE, 1.1)
      }
      // Crossbeam cap.
      for (let dx = -2; dx <= 2; dx++) this.put(tx + dx, topY, M.ROOF, 0.5)
      if (yValid(topY - 2)) this.put(tx, topY - 1, M.GLOW, 2.7)
    }
    if (opts.cables === "catenary" && towers.length >= 2) {
      const t0 = towers[0] as number
      const t1 = towers[towers.length - 1] as number
      const sag = Math.round(opts.towerH * K * 0.72)
      for (let x = lx0; x <= lx1; x++) {
        let cy: number
        if (x < t0) {
          const u = clamp((t0 - x) / Math.max(1, t0 - lx0), 0, 1)
          cy = Math.round(lerp(topY, dY - 1, u ** 1.45))
        } else if (x > t1) {
          const u = clamp((x - t1) / Math.max(1, lx1 - t1), 0, 1)
          cy = Math.round(lerp(topY, dY - 1, u ** 1.45))
        } else {
          const u = (x - t0) / Math.max(1, t1 - t0)
          const parabola = 4 * u * (1 - u)
          cy = Math.round(topY + parabola * sag)
        }
        this.put(x, cy, M.ROOF, 0.25)
        if (x % 4 === 0) {
          for (let vy = cy + 1; vy < dY - 1; vy++) this.put(x, vy, M.ROOF, 0.55)
        }
      }
    } else if (opts.cables === "fan") {
      for (const tx of towers) {
        const span = 28 * K
        for (let anchor = -span; anchor <= span; anchor += 5) {
          const ax = clamp(tx + anchor, lx0, lx1)
          const steps = Math.max(Math.abs(ax - tx), Math.abs(dY - topY))
          for (let s = 0; s <= steps; s++) {
            const f = s / Math.max(1, steps)
            const px = Math.round(lerp(tx, ax, f))
            const py = Math.round(lerp(topY + 2, dY - 1, f))
            this.put(px, py, M.WALL, 1.5)
          }
        }
      }
    }
  }

  /** Classic grass/reed foreground silhouette bank. */
  fillReeds(options?: {
    topFn?: (u: number) => number
    rushUnits?: number[]
    density?: number
  }) {
    const top =
      options?.topFn ??
      ((u: number) =>
        105.2 -
        smooth(40, -8, u) * 9 -
        smooth(100, 150, u) * 4 +
        (noise(u / 5, 3) - 0.5) * 2.4 +
        (noise(u / 1.2, 5) - 0.5) * 0.9)
    for (let x = 0; x < CW; x++) {
      for (let y = Math.max(0, Math.round(top(unit(x)) * K)); y < SH; y++) this.setBank(x, y)
    }
    const r = random(8)
    const density = options?.density ?? 1
    const reed = (u: number, uh: number, lean: number, thick = 0): [number, number] => {
      const y0 = Math.round(top(u) * K)
      const h = Math.round(uh * K)
      for (let j = -1; j < h; j++) {
        const xx = Math.round((u + lean * (Math.max(0, j) / Math.max(1, h)) ** 2) * K)
        this.setBank(xx, y0 - j)
        if (j < h * thick) this.setBank(xx + 1, y0 - j)
      }
      return [Math.round((u + lean) * K), y0 - h]
    }
    for (let n = 0; n < Math.round(64 * density); n++) reed(r() * 46, 2.5 + r() * 7.5, (r() - 0.5) * 6, 0.45)
    for (let n = 0; n < Math.round(26 * density); n++) reed(44 + r() * 54, 0.8 + r() * 2, (r() - 0.5) * 2)
    for (let n = 0; n < Math.round(42 * density); n++) reed(97 + r() * 41, 1.5 + r() * 5.5, (r() - 0.5) * 5, 0.4)
    const rushes = options?.rushUnits ?? [
      9, 18, 2, 14, 23, 3, 20, 16, -2, 27, 12, 2, 5, 14, -1.5, 128, 13, -2, 133, 10, 2,
    ]
    for (let i = 0; i < rushes.length; i += 3) {
      const [tx, ty] = reed(at(rushes, i), at(rushes, i + 1), at(rushes, i + 2), 0.6)
      for (let j = 0; j < 10; j++)
        for (let k = -1; k < 2; k++) if (k === 0 || (j > 0 && j < 9)) this.setBank(tx + k, ty + j)
      for (let j = 1; j < 4; j++) this.setBank(tx, ty - j)
    }
  }

  /** Low clean silhouette rail / grass verge at bottom so city roads remain unobstructed. */
  fillCurb(topUnit = 104.5) {
    const r = random(19)
    for (let x = 0; x < CW; x++) {
      const ux = unit(x)
      const edge = topUnit + (noise(ux / 3, 9) - 0.5) * 1.4
      for (let y = Math.round(edge * K); y < SH; y++) this.setBank(x, y)
    }
    for (let i = 0; i < 36; i++) {
      const px = Math.round(r() * CW)
      const by = Math.round(topUnit * K)
      const h = 2 + Math.floor(r() * 5)
      for (let j = 0; j < h; j++) this.setBank(px + (r() > 0.5 ? 1 : 0), by - j)
    }
  }

  /** Classic chatcn A-frame cottage stamped at `(houseUx, houseUy)`. */
  stampCottage(houseUx: number, houseUy: number) {
    const x0 = Math.round(houseUx * K)
    const y0 = Math.round(houseUy * K)
    for (let j = 0; j < 28; j++) {
      for (let i = 0; i < 43; i++) {
        const c = cottageCell(i, j)
        if (c) this.put(x0 + i, y0 + j, c[0], c[1])
      }
    }
  }

  /** Simple rural clay/thatch hut stamped at `(ux, uy)`. */
  stampVillageHut(ux: number, uy: number, wUnits = 18, hUnits = 12) {
    const x0 = Math.round(ux * K)
    const bot = Math.round(uy * K)
    const wC = Math.round(wUnits * K)
    const hC = Math.round(hUnits * K)
    const wallH = Math.round(hC * 0.58)
    const roofH = hC - wallH
    // Mud walls + tiny wood door + glowing doorway lamp.
    for (let y = bot - wallH; y < bot; y++) {
      for (let x = x0 + 2; x < x0 + wC - 2; x++) {
        const rightSide = x > x0 + wC * 0.68
        this.put(x, y, rightSide ? M.SIDE : M.WALL, rightSide ? 1.55 : 2.35)
      }
    }
    const doorX = x0 + Math.round(wC * 0.35)
    for (let y = bot - Math.round(wallH * 0.72); y < bot; y++) {
      for (let dx = -2; dx <= 2; dx++) this.put(doorX + dx, y, M.WOOD, 0.35)
    }
    this.put(doorX + 6, bot - Math.round(wallH * 0.55), M.GLASS, 0.4)
    this.put(doorX + 7, bot - Math.round(wallH * 0.55), M.GLASS, 0.4)
    // Peaked thatch overhang roof.
    for (let j = 0; j < roofH; j++) {
      const f = j / Math.max(1, roofH - 1)
      const inset = Math.round((1 - f) * (wC * 0.35))
      const y = bot - hC + j
      for (let x = x0 + inset; x < x0 + wC - inset; x++) {
        this.put(x, y, M.ROOF, 0.55 + (hash(x, y) - 0.5) * 0.28 + (j === roofH - 1 ? -0.35 : 0))
      }
    }
  }

  finish(): BuiltScene {
    return {
      mat: this.mat,
      base: this.base,
      turn: this.turn,
      bank: this.bank,
      water: this.water,
      dynamic: this.dynamic,
    }
  }
}

function yValid(y: number) {
  return y >= 0 && y < SH
}

function cottageCell(i: number, j: number): [number, number] | null {
  const a = (i + 0.5) / 2
  const b = (j + 0.5) / 2
  if (i >= 29 && i < 33 && j >= 19 && j < 26) return [M.WOOD, i === 32 && j === 22 ? 2.4 : 0.5]
  if (Math.hypot(i - 9.5, j - 12) < 1.6) return [M.GLASS, 0.4]
  for (const wx of [7, 22, 35])
    if (i >= wx && i < wx + 5 && j >= 18 && j < 23)
      return i === wx + 2 || j === 20 ? [M.SIDE, 1.6] : [M.GLASS, 0.4]
  if (b >= 13) return a > 0.4 && a < 20.8 ? [M.ROOF, 0.1] : null
  if (b >= 8) {
    if (a > 1 && a < 9) return [M.WALL, j % 3 === 1 ? 2.5 : 2.85]
    if (a >= 9 && a < 20) return [M.SIDE, j === 16 ? 1.3 : j % 3 === 1 ? 1.85 : 2.25]
    return null
  }
  const gable = (b - 1.6) * 0.8 - Math.abs(a - 5)
  if (gable > 0) return gable < 1 ? [M.ROOF, 0.12] : [M.WALL, 2.75]
  if (b >= 2 && a >= 5 + (b - 1.6) * 0.8 && a < 18.2 + (b - 2) * 0.55) {
    if (b > 7.4) return [M.ROOF, 0.1]
    if (b < 2.6) return [M.ROOF, 1.3]
    if (j % 3 === 0) return [M.ROOF, 0.3]
    if ((i + (Math.floor(j / 3) % 2) * 3) % 6 === 0) return [M.ROOF, 0.35]
    return [M.ROOF, 0.82 + (hash(i >> 1, j) - 0.5) * 0.4]
  }
  if (b < 1 && a > 14.5 && a < 18) return [M.ROOF, 0.35]
  if (b < 4 && a > 15 && a < 17.5) return [M.SIDE, (a < 16.2 ? 2 : 1.2) - (j % 3 === 2 ? 0.35 : 0)]
  return null
}

/** Shared horizontal hill profile helper for scenic consistency. */
export { ridge, clamp, lerp, smooth, noise, fbm, hash, random, unit, cell, CW, SH, K, UNITS }
