import { K, SH } from "@/lib/scenes/types"

/** Deterministic indexed array lookup helper. */
export const at = (a: ArrayLike<number>, i: number) => a[i] as number

export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

/** Convert raster cell coordinate to logical unit coordinate. */
export const unit = (cell: number) => (cell + 0.5) / K - 0.5

/** Convert logical unit coordinate to rounded cell coordinate. */
export const cell = (u: number) => Math.round(u * K)

/** Seeded deterministic PRNG (Mulberry32). */
export function random(seed: number) {
  let a = seed | 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export const noise = (x: number, y: number) => {
  const xi = Math.floor(x)
  const yi = Math.floor(y)
  const u = smooth(0, 1, x - xi)
  const v = smooth(0, 1, y - yi)
  return lerp(
    lerp(hash(xi, yi), hash(xi + 1, yi), u),
    lerp(hash(xi, yi + 1), hash(xi + 1, yi + 1), u),
    v,
  )
}

export const fbm = (x: number, y: number) =>
  noise(x, y) * 0.55 + noise(x * 2.1, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3) * 0.15

/** Smooth polyline contour specified as flat `[x0, y0, x1, y1, ...]`. */
export const ridge = (p: number[]) => (x: number) => {
  let i = 0
  while (i < p.length - 4 && x > at(p, i + 2)) i += 2
  const x0 = at(p, i)
  const x1 = at(p, i + 2)
  const k = smooth(x0, x1, x) * 0.35 + clamp((x - x0) / (x1 - x0), 0, 1) * 0.65
  return lerp(at(p, i + 1), at(p, i + 3), k)
}

/** Treeline spire silhouette modulation. */
export const spires = (x: number, pitch: number, lo: number, hi: number, seed: number) => {
  let best = 0
  const n0 = Math.floor(x / pitch)
  for (let n = n0 - 1; n <= n0 + 1; n++) {
    const c = (n + 0.5 + (hash(n, seed) - 0.5) * 0.7) * pitch
    const ht = lerp(lo, hi, hash(n, seed + 7) ** 1.6)
    best = Math.max(best, ht * (1 - Math.abs(x - c) / (pitch * 0.85)))
  }
  return best
}

/** Approximate great-circle distance in kilometers for offline geo matching. */
export function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export const LANDSCAPE_UNITS_H = SH / K
