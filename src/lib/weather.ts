import { fromWeatherCode, type PixelWeatherHour } from "@/lib/chatcn-pixel-weather"
import { OFFLINE_CITIES, type OfflineCity } from "@/lib/cities"
import type {
  CachedForecast,
  CachedHour,
  LocationMode,
  ManualWeather,
  TempUnit,
  WeatherCondition,
} from "@/lib/settings"

export const cToF = (c: number) => (c * 9) / 5 + 32
export const fToC = (f: number) => ((f - 32) * 5) / 9

export function formatTempValue(tempC: number, unit: TempUnit): number {
  return unit === "F" ? Math.round(cToF(tempC)) : Math.round(tempC)
}

function parseClockHour(value: string, fallback: number): number {
  const match = value.match(/(\d{1,2}):(\d{2})/)
  if (!match) return fallback
  const h = Number(match[1])
  const m = Number(match[2])
  if (!Number.isFinite(h) || !Number.isFinite(m)) return fallback
  return h + m / 60
}

/**
 * Generates a realistic 24-hour diurnal curve offline from a single manual temperature and condition.
 */
export function buildManualForecast(manual: ManualWeather): {
  hourly: CachedHour[]
  sunrise: string
  sunset: string
} {
  const rise = parseClockHour(manual.sunrise, 6.2)
  const peak = 15
  const amplitude = manual.condition === "cloudy" || manual.condition === "rain" || manual.condition === "storm"
    ? 1.5
    : 2.6

  const hourly: CachedHour[] = Array.from({ length: 24 }, (_, hour) => {
    // Gentle diurnal curve centered close to the user's chosen manual temperature.
    const phase = ((hour - peak) / 24) * Math.PI * 2
    const wave = Math.cos(phase)
    const slightDip = hour < rise ? -0.4 : 0
    const tempC = Math.round((manual.tempC + wave * amplitude * 0.55 + slightDip) * 10) / 10
    return {
      tempC,
      condition: manual.condition,
      intensity: manual.intensity,
    }
  })

  return {
    hourly,
    sunrise: manual.sunrise || "06:12",
    sunset: manual.sunset || "19:48",
  }
}

export function toPixelWeatherHours(hourly: CachedHour[], unit: TempUnit): PixelWeatherHour[] {
  return hourly.map((entry) => ({
    temp: unit === "F" ? cToF(entry.tempC) : entry.tempC,
    condition: entry.condition,
    intensity: entry.intensity,
  }))
}

export function formatCoords(lat: number, lon: number): string {
  const ns = lat >= 0 ? "N" : "S"
  const ew = lon >= 0 ? "E" : "W"
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`
}

/** Finds the closest built-in city without any network call. */
export function findNearestOfflineCity(lat: number, lon: number): OfflineCity | null {
  let best: OfflineCity | null = null
  let bestDist = Infinity
  for (const city of OFFLINE_CITIES) {
    const dLat = city.lat - lat
    const dLon = ((city.lon - lon + 540) % 360) - 180
    const dist = dLat * dLat + dLon * dLon
    if (dist < bestDist) {
      bestDist = dist
      best = city
    }
  }
  // Roughly within ~250km (~2.2 degrees)
  return best && bestDist <= 5.5 ? best : null
}

export function filterOfflineCities(query: string, limit = 8): OfflineCity[] {
  const q = query.trim().toLowerCase()
  if (!q) return OFFLINE_CITIES.slice(0, limit)
  return OFFLINE_CITIES.filter(
    (c) => c.name.toLowerCase().includes(q) || c.country.toLowerCase().includes(q),
  ).slice(0, limit)
}

interface OpenMeteoResponse {
  hourly?: {
    temperature_2m?: number[]
    weather_code?: number[]
  }
  daily?: {
    sunrise?: string[]
    sunset?: string[]
  }
}

export async function fetchLiveForecast(
  lat: number,
  lon: number,
  locationName: string,
  source: LocationMode,
): Promise<CachedForecast> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat.toFixed(4))}` +
    `&longitude=${encodeURIComponent(lon.toFixed(4))}` +
    `&hourly=temperature_2m,weather_code&daily=sunrise,sunset&timezone=auto&forecast_days=1`

  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 8000)

  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) {
      throw new Error(`Weather service returned HTTP ${res.status}.`)
    }
    const data = (await res.json()) as OpenMeteoResponse
    const temps = data.hourly?.temperature_2m
    const codes = data.hourly?.weather_code
    if (!Array.isArray(temps) || !Array.isArray(codes) || temps.length < 24) {
      throw new Error("Unexpected forecast format from weather service.")
    }

    const hourly: CachedHour[] = temps.slice(0, 25).map((temp, i) => {
      const code = typeof codes[i] === "number" ? codes[i] : 0
      const mapped = fromWeatherCode(code)
      return {
        tempC: typeof temp === "number" && Number.isFinite(temp) ? temp : 0,
        condition: mapped.condition as WeatherCondition,
        intensity: mapped.intensity,
      }
    })

    return {
      hourly,
      sunrise: data.daily?.sunrise?.[0] ?? "06:12",
      sunset: data.daily?.sunset?.[0] ?? "19:48",
      locationName,
      lat,
      lon,
      source,
      fetchedAt: Date.now(),
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("Weather request timed out (offline or slow connection).")
    }
    throw err instanceof Error ? err : new Error("Unable to fetch forecast.")
  } finally {
    clearTimeout(timeoutId)
  }
}

interface GeocodingResponse {
  results?: Array<{
    name: string
    country_code?: string
    latitude: number
    longitude: number
  }>
}

export async function searchCitiesOnline(query: string): Promise<OfflineCity[]> {
  const q = query.trim()
  if (q.length < 2) return []
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 7000)
  try {
    const res = await fetch(url, { signal: controller.signal })
    if (!res.ok) return []
    const data = (await res.json()) as GeocodingResponse
    return (data.results ?? []).map((item) => ({
      name: item.name,
      country: item.country_code ?? "",
      lat: item.latitude,
      lon: item.longitude,
    }))
  } finally {
    clearTimeout(timeoutId)
  }
}

export function getBrowserCoordinates(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Geolocation is not supported in this browser."))
      return
    }
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        })
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(new Error("Location permission was denied. Enable it in browser settings or pick a city manually."))
        } else if (error.code === error.POSITION_UNAVAILABLE) {
          reject(new Error("Current location is unavailable. Try selecting a city manually."))
        } else if (error.code === error.TIMEOUT) {
          reject(new Error("Location request timed out."))
        } else {
          reject(new Error(error.message || "Failed to determine location."))
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    )
  })
}

export function formatRelativeTime(timestamp: number): string {
  const diffMin = Math.max(0, Math.round((Date.now() - timestamp) / 60000))
  if (diffMin < 1) return "just now"
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHr = Math.round(diffMin / 60)
  if (diffHr < 24) return `${diffHr}h ago`
  return `${Math.round(diffHr / 24)}d ago`
}

export function formatLiveClock(date: Date, clock: 12 | 24, showSeconds: boolean): string {
  const h = date.getHours()
  const m = String(date.getMinutes()).padStart(2, "0")
  const s = String(date.getSeconds()).padStart(2, "0")
  if (clock === 24) {
    return showSeconds ? `${String(h).padStart(2, "0")}:${m}:${s}` : `${String(h).padStart(2, "0")}:${m}`
  }
  const h12 = h % 12 || 12
  const suffix = h < 12 ? "am" : "pm"
  return showSeconds ? `${h12}:${m}:${s} ${suffix}` : `${h12}:${m} ${suffix}`
}

export function formatClockParts(
  date: Date,
  clock: 12 | 24,
  showSeconds: boolean,
): { hhmm: string; meridiem: string; seconds: string } {
  const h = date.getHours()
  const m = String(date.getMinutes()).padStart(2, "0")
  const s = String(date.getSeconds()).padStart(2, "0")
  if (clock === 24) {
    return {
      hhmm: `${String(h).padStart(2, "0")}:${m}`,
      meridiem: "",
      seconds: showSeconds ? `:${s}` : "",
    }
  }
  const h12 = h % 12 || 12
  return {
    hhmm: `${h12}:${m}`,
    meridiem: h < 12 ? "am" : "pm",
    seconds: showSeconds ? `:${s}` : "",
  }
}

export function formatShortDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
  })
}
