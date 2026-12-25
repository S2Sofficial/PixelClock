import { at, clamp, hash, lerp } from "@/lib/scenes/math"
import {
  CW,
  K,
  M,
  SH,
  UNITS,
  type AnimalSpec,
  type BoatSpec,
  type DynamicSceneSpec,
  type RoadTrafficSpec,
  type TrainSpec,
} from "@/lib/scenes/types"

const BOAT_SPRITE = [
  "LL......................RR",
  "LLh....ss......ss.....hhRR",
  ".hhhhhhhhhhhhhhhhhhhhhhhh.",
  "..mmmmmmmmmmmmmmmmmmmmmm..",
  "...hhhhhhhhhhhhhhhhhhhh...",
  "....kkkkkkkkkkkkkkkkkk....",
]

const WINGS_UP = [-4, -3, -3, -2, -2, -1, -1, -1, 0, 0, 1, -1, 2, -1, 3, -2, 4, -3, 0, 1]
const WINGS_DOWN = [-4, 2, -3, 1, -2, 0, -1, 0, 0, 0, 1, 0, 2, 0, 3, 1, 4, 2, 0, 1]

export interface DynamicRenderEnv {
  tone: Float32Array
  mat: Uint8Array
  t: number
  h: number
  night: number
  lamp: number
  lit: number
  rain: number
  snow: number
  wind: number
  sto: number
  mist: number
  earlyLate: number
  waterCellY: number
}

function setTone(tone: Float32Array, x: number, y: number, val: number) {
  if (x >= 0 && x < CW && y >= 0 && y < SH) tone[y * CW + x] = val
}

function drawVehicle(
  tone: Float32Array,
  cx: number,
  by: number,
  dir: 1 | -1,
  kind: "sedan" | "bus" | "auto" | "truck",
  bodyTone: number,
  night: number,
  lamp: number,
) {
  const w = kind === "bus" || kind === "truck" ? 13 : kind === "auto" ? 6 : 9
  const h = kind === "bus" ? 6 : kind === "truck" ? 5 : 4
  const x0 = Math.round(cx - w / 2)
  const y0 = Math.round(by - h)
  for (let dy = 0; dy < h; dy++) {
    for (let dx = 0; dx < w; dx++) {
      // Rounded roof / windshield trim.
      if (dy === 0 && (dx === 0 || dx === w - 1) && kind !== "bus") continue
      const isWin =
        dy === 1 &&
        ((kind === "bus" && dx > 0 && dx < w - 1 && dx % 2 === 1) ||
          (kind === "sedan" && dx >= 2 && dx <= w - 3) ||
          (kind === "truck" && (dir === 1 ? dx >= w - 4 : dx <= 3)))
      const c = isWin ? lerp(0.55, 3.05, lamp) : bodyTone * lerp(1, 0.72, night)
      setTone(tone, x0 + dx, y0 + dy, c)
    }
  }
  // Wheels.
  setTone(tone, x0 + 1, y0 + h - 1, 0.1)
  setTone(tone, x0 + w - 2, y0 + h - 1, 0.1)
  if (lamp > 0.2) {
    // Headlight beam forward + crisp rear taillight!
    const frontX = dir === 1 ? x0 + w : x0 - 1
    const rearX = dir === 1 ? x0 - 1 : x0 + w
    setTone(tone, frontX, y0 + h - 2, 3.25)
    setTone(tone, rearX, y0 + h - 2, 2.2)
    for (let b = 1; b <= 6; b++) {
      const bx = frontX + dir * b
      const fade = (1 - b / 7) * 1.15 * lamp
      setTone(tone, bx, y0 + h - 2, Math.max(tone[Math.min(SH - 1, Math.max(0, y0 + h - 2)) * CW + clamp(bx, 0, CW - 1)] ?? 0, fade + 1.1))
      if (b > 2) setTone(tone, bx, y0 + h - 1, Math.max(tone[Math.min(SH - 1, Math.max(0, y0 + h - 1)) * CW + clamp(bx, 0, CW - 1)] ?? 0, fade * 0.75 + 0.8))
    }
  }
}

function drawRoadTraffic(env: DynamicRenderEnv, road: RoadTrafficSpec) {
  const { tone, t, night, lamp } = env
  const dir: 1 | -1 = road.speed >= 0 ? 1 : -1
  const spd = Math.abs(road.speed)
  const laneOffsets = road.lanes === 2 ? [-1.1, 1.3] : [0]
  for (let l = 0; l < laneOffsets.length; l++) {
    const laneDir: 1 | -1 = l === 0 ? dir : ((-dir) as 1 | -1)
    const count = Math.max(2, Math.round(road.density / road.lanes))
    const span = CW + 40
    for (let v = 0; v < count; v++) {
      const seed = hash(v + 11, Math.round(road.y * 7 + l * 31))
      const raw = ((v / count) * span + t * spd * (0.8 + seed * 0.4) * laneDir) % span
      const x = ((raw + span) % span) - 20
      const y = (road.y + (laneOffsets[l] ?? 0)) * K + (l === 0 ? 0 : 1)
      const kind =
        road.style === "industrial"
          ? "truck"
          : seed > 0.78
            ? "bus"
            : seed > 0.54 && road.style === "city"
              ? "auto"
              : "sedan"
      const bodyTone = kind === "auto" ? 2.5 : kind === "bus" ? 2.3 : kind === "truck" ? 1.55 : 1.85 + seed * 0.85
      drawVehicle(tone, x, y, laneDir, kind, bodyTone, night, lamp)
    }
  }
}

function drawTrain(env: DynamicRenderEnv, tr: TrainSpec) {
  const { tone, t, night, lamp } = env
  const span = (tr.xMax - tr.xMin) * K
  const lead = (((t * tr.speed * K * tr.direction) % span) + span) % span + tr.xMin * K
  const carLen = tr.style === "toy-steam" ? 11 : 15
  const gap = 2
  const totalCars = tr.cars

  for (let c = 0; c < totalCars; c++) {
    const cx = Math.round(lead - tr.direction * c * (carLen + gap))
    const cy = Math.round(tr.y * K)
    if (cx + carLen < 0 || cx >= CW) continue

    const isEngine = c === 0 && tr.style === "toy-steam"
    const ch = isEngine ? 6 : tr.style === "shinkansen" ? 5 : 6
    for (let dy = 0; dy < ch; dy++) {
      for (let dx = 0; dx < carLen; dx++) {
        if (dy === 0 && (dx === 0 || dx === carLen - 1)) continue
        const px = cx + dx
        const isSlopeNose = tr.style === "shinkansen" && c === 0 && dy < 3 && (tr.direction === 1 ? dx > carLen - 4 : dx < 3)
        if (isSlopeNose && dy < 2) continue
        const isWin = dy >= 2 && dy <= 3 && dx % 3 === 1 && dx > 1 && dx < carLen - 2
        const val = isWin ? lerp(0.55, 3.15, Math.max(lamp, 0.35)) : isEngine ? 0.55 : 2.35 * lerp(1, 0.72, night)
        setTone(tone, px, cy - ch + dy, val)
      }
    }
    if (isEngine) {
      // Tiny smokestack & puffing toy-train chimney wisp.
      const sx = tr.direction === 1 ? cx + carLen - 3 : cx + 2
      setTone(tone, sx, cy - ch - 1, 0.35)
      setTone(tone, sx, cy - ch - 2, 0.35)
      for (let p = 0; p < 5; p++) {
        const a = (p / 5 + t * 0.8) % 1
        setTone(tone, Math.round(sx - tr.direction * a * 12), Math.round(cy - ch - 3 - a * 8), 2.5 - a * 1.1)
      }
    }
    if (c === 0 && lamp > 0.15) {
      const hx = tr.direction === 1 ? cx + carLen : cx - 1
      setTone(tone, hx, cy - 2, 3.2)
    }
  }
}

function drawBoat(env: DynamicRenderEnv, b: BoatSpec) {
  const { tone, t, night, lamp, rain, wind } = env
  const dir = b.dir ?? 1
  const drift = b.driftSpeed ? (((t * b.driftSpeed * dir) % 110) + 110) % 110 - 55 : 0
  const bx = Math.round(((b.x + drift + UNITS) % UNITS) * K)
  const bob = Math.max(rain, wind) > 0.35 && Math.sin(t * 5.235 + b.x) > 0 ? 1 : 0
  const by = Math.round(b.y * K) + bob
  const wood = lerp(2.9, 1.5, Math.max(night, env.sto * 0.6))

  if (b.kind === "rowboat" || b.kind === "shikara") {
    const parts: Record<string, number> = {
      h: wood,
      m: wood * 0.55,
      s: wood * 0.75,
      k: 0.2,
      L: lerp(2.6, 1.3, night),
      R: lerp(2.6, 1.3, night),
    }
    const scaleX = b.kind === "shikara" ? 0.9 : 1
    BOAT_SPRITE.forEach((line, j) => {
      for (let k = 0; k < line.length; k++) {
        const part = parts[line[k] as string]
        if (part !== undefined) setTone(tone, bx + Math.round(k * scaleX), by + j, part)
      }
    })
    if (b.kind === "shikara") {
      // Curved silk canopy awning over Kashmiri shikara!
      for (let dx = 7; dx <= 16; dx++) {
        for (let dy = -3; dy < 0; dy++) setTone(tone, bx + dx, by + dy, wood * 0.95)
      }
      setTone(tone, bx + 11, by - 1, lerp(0.5, 3.1, lamp))
    }
    for (let j = 0; j < 3; j++) {
      for (let k = 4 + j; k < 22 - j; k++) {
        const sway = Math.round(Math.sin(t * 5.235 + k * 0.5 + j) * 1.2)
        const px = bx + k + sway
        const py = by + 6 + j
        if (px >= 0 && px < CW && py >= 0 && py < SH && (j < 2 || k % 3)) {
          tone[py * CW + px] = Math.min(tone[py * CW + px] as number, 0.5 + j * 0.3)
        }
      }
    }
    return
  }

  if (b.kind === "houseboat") {
    // Kerala Kettuvallam bamboo-arched houseboat silhouette.
    for (let dx = -14; dx <= 14; dx++) {
      setTone(tone, bx + dx, by + 3, wood * 0.65)
      setTone(tone, bx + dx, by + 4, 0.35)
    }
    // Arched woven bamboo hull roof.
    for (let dx = -10; dx <= 8; dx++) {
      const arch = Math.round((1 - (dx / 10) ** 2) * 5)
      for (let dy = 0; dy <= arch; dy++) {
        const win = dy === 2 && Math.abs(dx) % 5 === 2
        setTone(tone, bx + dx, by + 2 - dy, win ? lerp(0.5, 3.1, lamp) : wood * (0.65 + dy * 0.08))
      }
    }
    return
  }

  if (b.kind === "yacht") {
    // Crisp triangular white sail on gently leaning hull.
    for (let dx = -6; dx <= 6; dx++) setTone(tone, bx + dx, by + 3, wood)
    for (let dx = -4; dx <= 4; dx++) setTone(tone, bx + dx, by + 4, wood * 0.45)
    for (let sy = 0; sy < 11; sy++) {
      const sw = Math.round((sy / 11) * 6)
      for (let dx = 0; dx <= sw; dx++) setTone(tone, bx + dx, by - 9 + sy, 3.0 * lerp(1, 0.72, night))
    }
    return
  }

  // Ferry / Trawler silhouette with lit cabin bridge & smoke stack.
  for (let dx = -11; dx <= 11; dx++) {
    setTone(tone, bx + dx, by + 2, 0.5)
    setTone(tone, bx + dx, by + 3, wood * 0.65)
    setTone(tone, bx + dx, by + 4, 0.25)
  }
  for (let dx = -6; dx <= 5; dx++) {
    for (let dy = -3; dy < 2; dy++) {
      const isWin = dy === -1 && Math.abs(dx) % 3 === 1
      setTone(tone, bx + dx, by + dy, isWin ? lerp(0.6, 3.1, lamp) : wood * 0.9)
    }
  }
  setTone(tone, bx - 4, by - 5, 0.4)
  setTone(tone, bx - 4, by - 6, 0.4)
}

function drawRafter(env: DynamicRenderEnv) {
  const { tone, t, wind, dynamic } = { ...env, dynamic: null }
  void dynamic
  // Called per rafter spec cleanly below.
  void tone
  void t
  void wind
}

function drawSingleRafter(env: DynamicRenderEnv, xMin: number, xMax: number, yBase: number, speed: number) {
  const { tone, t, night } = env
  const span = xMax - xMin
  const u = ((t * speed) % (span * 2) + span * 2) % (span * 2)
  const ux = u < span ? xMin + u : xMax - (u - span)
  const uy = yBase + Math.sin(t * 5.2 + ux * 0.35) * 1.4
  const rx = Math.round(ux * K)
  const ry = Math.round(uy * K)
  const raftTone = lerp(3.05, 1.85, night)

  // Inflatable oval whitewater raft tube.
  for (let dx = -6; dx <= 6; dx++) {
    setTone(tone, rx + dx, ry, raftTone)
    setTone(tone, rx + dx, ry + 1, raftTone * 0.72)
    if (Math.abs(dx) < 5) setTone(tone, rx + dx, ry - 1, raftTone * 0.85)
  }
  // 4 Helmeted rafters sitting along left/right gunwales!
  const stroke = Math.sin(t * 6.5) > 0 ? 1 : -1
  for (const hx of [-4, -1, 2, 5]) {
    setTone(tone, rx + hx, ry - 3, 2.85) // Bright helmet
    setTone(tone, rx + hx, ry - 2, 0.35) // Life jacket torso
    // Dipping animated oar blade splashing into rapids!
    setTone(tone, rx + hx + stroke, ry + 1, 2.2)
    setTone(tone, rx + hx + stroke * 2, ry + 2, 3.15) // White spray droplet
  }
  // Churning stern wake froth behind raft.
  for (let w = 1; w <= 5; w++) {
    const wy = ry + 1 + Math.round(Math.sin(t * 9 + w) * 0.8)
    setTone(tone, rx - 6 - w * 2, wy, 2.95)
  }
}

function drawAnimal(env: DynamicRenderEnv, a: AnimalSpec) {
  const { tone, t, night } = env
  const phase = t * a.speed + a.seed
  const u = (Math.sin(phase * 0.35) * 0.5 + 0.5) * a.range
  const dir = Math.cos(phase * 0.35) >= 0 ? 1 : -1
  const cx = Math.round((a.x + u) * K)
  const fy = Math.round(a.y * K)
  const graze = Math.sin(t * 2.1 + a.seed) > 0.2 ? 1 : 0
  const silhouette = lerp(0.32, 0.12, night)
  const accent = lerp(2.25, 1.35, night)

  if (a.kind === "cow" || a.kind === "yak" || a.kind === "goat") {
    const w = a.kind === "goat" ? 3 : 5
    const h = a.kind === "goat" ? 2 : 3
    for (let dx = -w; dx <= w; dx++) {
      for (let dy = -h - 1; dy <= -2; dy++) {
        setTone(tone, cx + dx, fy + dy, a.kind === "cow" ? accent : silhouette)
      }
    }
    // 4 subtle legs.
    const legSwing = Math.round(Math.sin(t * 4 + a.seed))
    setTone(tone, cx - w + 1, fy - 1, silhouette)
    setTone(tone, cx - w + 2 + legSwing, fy, silhouette)
    setTone(tone, cx + w - 2, fy - 1, silhouette)
    setTone(tone, cx + w - 1 - legSwing, fy, silhouette)
    // Head + horns lowering when grazing.
    const hx = cx + dir * (w + 1)
    setTone(tone, hx, fy - h + graze, a.kind === "cow" ? accent : silhouette)
    setTone(tone, hx + dir, fy - h + graze, silhouette)
    if (a.kind === "yak") {
      // Shaggy wool skirt along belly.
      for (let dx = -w; dx <= w; dx += 2) setTone(tone, cx + dx, fy - 1, silhouette)
    }
    return
  }

  if (a.kind === "camel") {
    // Tall desert camel with rounded hump, neck & slow striding legs.
    for (let dx = -4; dx <= 4; dx++) {
      const hump = Math.max(0, 3 - Math.abs(dx))
      for (let dy = -4 - hump; dy <= -4; dy++) setTone(tone, cx + dx, fy + dy, silhouette)
    }
    // Long curved neck & lifted head.
    for (let s = 0; s < 5; s++) setTone(tone, cx + dir * (4 + Math.floor(s / 2)), fy - 6 - s, silhouette)
    setTone(tone, cx + dir * 7, fy - 10, silhouette)
    const walk = Math.round(Math.sin(t * 2.5 + a.seed))
    for (const lx of [-3, 3]) {
      setTone(tone, cx + lx, fy - 3, silhouette)
      setTone(tone, cx + lx + walk, fy - 2, silhouette)
      setTone(tone, cx + lx + walk, fy - 1, silhouette)
    }
    return
  }

  // Elephant / One-horned Rhino towering silhouette.
  for (let dx = -6; dx <= 6; dx++) {
    for (let dy = -9; dy <= -4; dy++) setTone(tone, cx + dx, fy + dy, silhouette)
  }
  for (const lx of [-5, -2, 2, 5]) {
    for (let dy = -3; dy <= 0; dy++) setTone(tone, cx + lx, fy + dy, silhouette)
  }
  if (a.kind === "elephant") {
    // Swaying trunk & bright ivory tusk!
    const sway = Math.round(Math.sin(t * 2.4 + a.seed))
    for (let s = 0; s < 5; s++) setTone(tone, cx + dir * (7 + sway), fy - 7 + s, silhouette)
    setTone(tone, cx + dir * 7, fy - 5, accent)
  } else {
    // Rhino curved horn.
    setTone(tone, cx + dir * 7, fy - 7, silhouette)
    setTone(tone, cx + dir * 8, fy - 9, accent)
  }
}

export function renderDynamicElements(env: DynamicRenderEnv, spec: DynamicSceneSpec) {
  const { tone, mat, t, h, night, lamp, lit, rain, snow, wind, mist, earlyLate } = env

  // Dawn/dusk birds.
  if (lit * (1 - snow) * earlyLate > 0.4 && spec.birds.length > 0) {
    for (let n = 0; n < spec.birds.length / 2; n++) {
      const px = Math.floor((((at(spec.birds, n * 2) + t * 16.25) % 156) - 9) * K)
      const py = Math.round((at(spec.birds, n * 2 + 1) + Math.sin(t * 2.618 + n) * 1.2) * K)
      const wings = Math.floor(t * 6 + n * 1.7) % 4 < 2 ? WINGS_UP : WINGS_DOWN
      for (let q = 0; q < wings.length; q += 2) {
        const x = px + at(wings, q)
        const y = py + at(wings, q + 1)
        if (x >= 0 && x < CW && y >= 0 && y < SH && (mat[y * CW + x] as number) === M.SKY) {
          tone[y * CW + x] = 0
        }
      }
    }
  }

  // Fluttering Tibetan/Himalayan prayer flags.
  for (const f of spec.flags) {
    for (let s = 0; s < f.count; s++) {
      const u = s / Math.max(1, f.count - 1)
      const fx = Math.round(lerp(f.x0, f.x1, u) * K)
      const sag = 4 * u * (1 - u) * 2.5
      const flutter = Math.sin(t * (3 + wind * 5) + s * 0.9) * (0.6 + wind * 1.3)
      const fy = Math.round((lerp(f.y0, f.y1, u) + sag + flutter) * K)
      setTone(tone, fx, fy, 3.0)
      setTone(tone, fx, fy + 1, s % 2 === 0 ? 2.4 : 0.4)
    }
  }

  // Chimney, industrial kiln & cooling-tower steam smoke plumes.
  for (const sm of spec.smoke) {
    const active = sm.steam ? 0.85 : clamp(lamp * (1 - rain * 0.6) + mist * 0.5 + 0.3, 0, 1)
    if (active <= 0.05) continue
    for (let n = 0; n < sm.count; n++) {
      const a = (n / sm.count + t / 2.4) % 1
      const px = (sm.ux + Math.sin(a * 5 + n) * (0.6 + a * 1.5) + a * (sm.spread + wind * 14)) * K
      const py = (sm.uy - a * sm.rise * (1 - wind * 0.52)) * K
      const rad = (0.5 + a * (sm.steam ? 3.6 : 2.5)) * K
      const x0 = Math.max(0, Math.floor(px - rad))
      const x1 = Math.min(CW - 1, px + rad)
      for (let y = Math.max(0, Math.floor(py - rad)); y <= py + rad; y++) {
        for (let x = x0; x <= x1; x++) {
          if ((x - px) ** 2 + (y - py) ** 2 > rad * rad) continue
          const i = y * CW + x
          if (y < SH && (mat[i] as number) < M.WALL) {
            tone[i] = (tone[i] as number) + (1 - a) * (sm.steam ? 0.85 : 0.6) * active
          }
        }
      }
    }
  }

  // Cascading cliff waterfalls & misty splash base.
  for (const wf of spec.waterfalls) {
    const x0 = Math.round(wf.x0 * K)
    const x1 = Math.round(wf.x1 * K)
    const y0 = Math.round(wf.y0 * K)
    const y1 = Math.round(wf.y1 * K)
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const flow = (y - Math.floor(t * 24) + x * 3) % 5
        const bright = flow < 2 ? 3.1 : 2.05
        setTone(tone, x, y, lerp(bright, bright * 0.72, night))
      }
    }
    // Swirling plunge pool froth at base.
    for (let s = 0; s < 14; s++) {
      const mx = Math.round((x0 + x1) / 2 + Math.sin(t * 3 + s) * ((x1 - x0) * 0.9))
      const my = Math.round(y1 - 1 + Math.cos(t * 4 + s * 1.5) * 2)
      setTone(tone, mx, my, 3.0)
    }
  }

  // Rotating wind turbines, mine pulley wheels & London Eye ferris wheel.
  for (const wh of spec.wheels) {
    const cx = Math.round(wh.cx * K)
    const cy = Math.round(wh.cy * K)
    const rC = Math.round(wh.r * K)
    const ang = t * (wh.speed ?? 1.4) * (1 + wind * 1.8)
    if (wh.kind === "turbine") {
      for (let b = 0; b < 3; b++) {
        const a = ang + (b * Math.PI * 2) / 3
        for (let s = 1; s <= rC; s++) {
          setTone(tone, Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s), 3.0 * lerp(1, 0.75, night))
        }
      }
      setTone(tone, cx, cy, 3.1)
    } else {
      const spokes = wh.kind === "ferris" ? 10 : 6
      for (let p = 0; p < 48; p++) {
        const a = (p / 48) * Math.PI * 2
        setTone(tone, Math.round(cx + Math.cos(a) * rC), Math.round(cy + Math.sin(a) * rC), wh.kind === "ferris" ? lerp(1.9, 2.9, lamp) : 0.45)
      }
      for (let b = 0; b < spokes; b++) {
        const a = ang + (b * Math.PI * 2) / spokes
        for (let s = 1; s < rC; s++) {
          setTone(tone, Math.round(cx + Math.cos(a) * s), Math.round(cy + Math.sin(a) * s), 0.55)
        }
        if (wh.kind === "ferris") {
          setTone(tone, Math.round(cx + Math.cos(a) * rC), Math.round(cy + Math.sin(a) * rC), 3.15)
        }
      }
    }
  }

  // Sweeping lighthouse light beams at twilight/night/storm.
  if (lamp > 0.2) {
    for (const bc of spec.beacons) {
      const bx = bc.x * K
      const by = bc.y * K
      const reach = bc.reach * K
      const sweep = Math.sin(t * bc.speed) * 0.65 // Sweep across water horizon
      const dir = Math.cos(t * bc.speed) >= 0 ? 1 : -1
      for (let s = 2; s <= reach; s++) {
        const spread = Math.max(1, Math.round((s / reach) * 4.5))
        const px = Math.round(bx + dir * s)
        const pyCenter = by + sweep * s * 0.28
        for (let dy = -spread; dy <= spread; dy++) {
          const py = Math.round(pyCenter + dy)
          if (px >= 0 && px < CW && py >= 0 && py < SH) {
            const boost = (1 - s / reach) * (1 - Math.abs(dy) / (spread + 1)) * 1.35 * lamp
            tone[py * CW + px] = Math.min(3.25, (tone[py * CW + px] as number) + boost)
          }
        }
      }
    }
  }

  // Elevated Metro / Shinkansen / Steam Toy Trains.
  for (const tr of spec.trains) drawTrain(env, tr)

  // Moving city / expressway / coal-mine road traffic!
  for (const rd of spec.roads) drawRoadTraffic(env, rd)

  // Grazing rural animals / desert camels / elephants.
  for (const an of spec.animals) drawAnimal(env, an)

  // Waterborne boats, ferries, shikaras, houseboats, rafting.
  for (const bt of spec.boats) drawBoat(env, bt)
  for (const rf of spec.rafters) drawSingleRafter(env, rf.xMin, rf.xMax, rf.yBase, rf.speed)

  // Floating river Aarti oil diyas at dusk/night!
  if (lamp > 0.25) {
    for (const dz of spec.diyas) {
      for (let i = 0; i < dz.count; i++) {
        const fx = ((dz.xMin + ((i * 19.7 + t * 1.4) % (dz.xMax - dz.xMin))) * K) | 0
        const fy = ((lerp(dz.yMin, dz.yMax, (hash(i, 7) * 0.8 + 0.1)) + Math.sin(t * 3 + i) * 0.6) * K) | 0
        const flicker = Math.sin(t * 9 + i * 2) > 0 ? 3.2 : 2.55
        setTone(tone, fx, fy, flicker)
        setTone(tone, fx, fy + 1, 1.4)
      }
    }
  }

  void h
  void drawRafter
}
