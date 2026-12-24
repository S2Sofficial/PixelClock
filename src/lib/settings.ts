export type WeatherCondition =
  | "clear"
  | "partly-cloudy"
  | "cloudy"
  | "rain"
  | "storm"
  | "snow"
  | "wind"
  | "fog"

export type LocationMode = "auto" | "manual"
export type WindowStacking = "normal" | "always-on-top"
export type TempUnit = "C" | "F"
export type ClockFormat = 12 | 24
export type ThemePreference = "system" | "dark" | "light"

export interface WindowBounds {
  left: number
  top: number
  width: number
  height: number
}

export interface WidgetPosition {
  x: number
  y: number
}

export interface ManualLocation {
  name: string
  country?: string
  lat: number
  lon: number
}

export interface ManualWeather {
  /** Mid-day reference temperature in Celsius (converted on display when unit is F). */
  tempC: number
  condition: WeatherCondition
  intensity: number
  sunrise: string
  sunset: string
  /** When true, freezing temps auto-switch to snow and warm temps switch back unless overridden manually. */
  autoCondition: boolean
}

export interface CachedHour {
  tempC: number
  condition: WeatherCondition
  intensity: number
}

export interface CachedForecast {
  hourly: CachedHour[]
  sunrise: string
  sunset: string
  locationName: string
  lat: number
  lon: number
  source: LocationMode
  fetchedAt: number
}

export interface AppSettings {
  settingsVersion: number
  /** Privacy/offline toggle: when false, no geolocation or weather API requests are made. */
  provideLocation: boolean
  locationMode: LocationMode
  manualLocation: ManualLocation
  /** Show the location name in the card header when location is enabled. */
  showLocationName: boolean
  /** Optional custom label when location is off or hidden. Empty shows live time. */
  customLabel: string
  /** Fetch live forecast from Open-Meteo when provideLocation is true; caches locally for offline use. */
  liveWeather: boolean
  unit: TempUnit
  clock: ClockFormat
  showSeconds: boolean
  /** Settings UI appearance: follows browser/system dark or light mode by default. */
  theme: ThemePreference
  /** Matches PixelWeather `ground` prop. Default false so there is no outer colored box. */
  showGround: boolean
  /** Borderless floating widget injected over web pages with true transparency & dithered shadow. */
  pageWidgetEnabled: boolean
  pageWidgetPos: WidgetPosition | null
  /** Card width in px for the borderless page widget. */
  pageWidgetWidth: number
  /** "always-on-top" opens Document PiP window; "normal" uses a detached popup window that other windows can cover. */
  windowStacking: WindowStacking
  /** Automatically open the floating window when the browser launches. */
  autoStart: boolean
  /** Automatically save & restore the floating window's previous position and size. */
  rememberPosition: boolean
  savedBounds: WindowBounds | null
  manualWeather: ManualWeather
  /** When true, the slider tracks the current system hour automatically. */
  followCurrentTime: boolean
  /** Background forecast refresh interval (minutes) when online & location is enabled. */
  refreshIntervalMin: number
}

export const SETTINGS_VERSION = 2
export const SETTINGS_KEY = "pixelWeatherSettings"
export const CACHE_KEY = "pixelWeatherCachedForecast"
export const FLOATING_WINDOW_ID_KEY = "pixelWeatherFloatingWindowId"
export const DEFAULT_WINDOW_SIZE = { width: 360, height: 398 }
export const MIN_WINDOW_SIZE = { width: 260, height: 260 }

export const DEFAULT_SETTINGS: AppSettings = {
  settingsVersion: SETTINGS_VERSION,
  provideLocation: false,
  locationMode: "manual",
  manualLocation: {
    name: "Bergen",
    country: "NO",
    lat: 60.3913,
    lon: 5.3221,
  },
  showLocationName: true,
  customLabel: "",
  liveWeather: true,
  unit: "C",
  clock: 12,
  showSeconds: false,
  theme: "system",
  showGround: false,
  pageWidgetEnabled: false,
  pageWidgetPos: null,
  pageWidgetWidth: 320,
  windowStacking: "normal",
  autoStart: false,
  rememberPosition: true,
  savedBounds: null,
  manualWeather: {
    tempC: 16,
    condition: "partly-cloudy",
    intensity: 0.4,
    sunrise: "06:12",
    sunset: "19:48",
    autoCondition: true,
  },
  followCurrentTime: true,
  refreshIntervalMin: 30,
}

export const WEATHER_CONDITIONS: Array<{ value: WeatherCondition; label: string }> = [
  { value: "clear", label: "Clear" },
  { value: "partly-cloudy", label: "Partly cloudy" },
  { value: "cloudy", label: "Cloudy" },
  { value: "fog", label: "Fog" },
  { value: "wind", label: "Windy" },
  { value: "rain", label: "Rain" },
  { value: "storm", label: "Storm" },
  { value: "snow", label: "Snow" },
]

/**
 * Derives physically sensible weather condition & intensity when `autoCondition` is enabled.
 * Respects manual overrides once `autoCondition` is false.
 */
export function applyLogicalTempWeather(prev: ManualWeather, nextTempC: number): ManualWeather {
  const next: ManualWeather = { ...prev, tempC: nextTempC }
  if (!prev.autoCondition) return next

  if (nextTempC <= 0) {
    const coldRatio = Math.min(1, Math.max(0, Math.abs(nextTempC) / 25))
    next.condition = "snow"
    next.intensity = Math.round((0.45 + coldRatio * 0.45) * 20) / 20
    return next
  }

  if (nextTempC > 3 && prev.condition === "snow") {
    next.condition = nextTempC >= 34 ? "clear" : "partly-cloudy"
    next.intensity = 0.4
    return next
  }

  if (nextTempC >= 36 && (prev.condition === "fog" || prev.condition === "cloudy")) {
    next.condition = "clear"
    return next
  }

  return next
}

export function hasChromeStorage(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.storage?.local)
}

export function normalizeBounds(bounds: Partial<WindowBounds> | null | undefined): WindowBounds | null {
  if (!bounds) return null
  const left = typeof bounds.left === "number" && Number.isFinite(bounds.left) ? Math.round(bounds.left) : null
  const top = typeof bounds.top === "number" && Number.isFinite(bounds.top) ? Math.round(bounds.top) : null
  const width =
    typeof bounds.width === "number" && Number.isFinite(bounds.width)
      ? Math.max(MIN_WINDOW_SIZE.width, Math.round(bounds.width))
      : DEFAULT_WINDOW_SIZE.width
  const height =
    typeof bounds.height === "number" && Number.isFinite(bounds.height)
      ? Math.max(MIN_WINDOW_SIZE.height, Math.round(bounds.height))
      : DEFAULT_WINDOW_SIZE.height
  if (left === null || top === null) return null
  return { left, top, width, height }
}

function normalizePos(pos: Partial<WidgetPosition> | null | undefined): WidgetPosition | null {
  if (!pos) return null
  if (typeof pos.x !== "number" || !Number.isFinite(pos.x)) return null
  if (typeof pos.y !== "number" || !Number.isFinite(pos.y)) return null
  return { x: Math.round(pos.x), y: Math.round(pos.y) }
}

function mergeSettings(raw: Partial<AppSettings> | undefined): AppSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SETTINGS }
  const isV1 = typeof raw.settingsVersion !== "number" || raw.settingsVersion < SETTINGS_VERSION
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    settingsVersion: SETTINGS_VERSION,
    showGround: isV1 ? false : Boolean(raw.showGround),
    pageWidgetWidth:
      typeof raw.pageWidgetWidth === "number" && Number.isFinite(raw.pageWidgetWidth)
        ? Math.min(460, Math.max(224, Math.round(raw.pageWidgetWidth)))
        : DEFAULT_SETTINGS.pageWidgetWidth,
    pageWidgetPos: normalizePos(raw.pageWidgetPos),
    manualLocation: {
      ...DEFAULT_SETTINGS.manualLocation,
      ...(raw.manualLocation ?? {}),
    },
    manualWeather: {
      ...DEFAULT_SETTINGS.manualWeather,
      ...(raw.manualWeather ?? {}),
      autoCondition: raw.manualWeather?.autoCondition ?? true,
    },
    savedBounds: normalizeBounds(raw.savedBounds),
  }
}

export async function loadSettings(): Promise<AppSettings> {
  if (hasChromeStorage()) {
    const result = await chrome.storage.local.get(SETTINGS_KEY)
    const raw = result[SETTINGS_KEY] as Partial<AppSettings> | undefined
    const merged = mergeSettings(raw)
    if (raw && (!raw.settingsVersion || raw.settingsVersion < SETTINGS_VERSION)) {
      await chrome.storage.local.set({ [SETTINGS_KEY]: merged })
    }
    return merged
  }
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return mergeSettings(raw ? (JSON.parse(raw) as Partial<AppSettings>) : undefined)
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  const payload = { ...settings, settingsVersion: SETTINGS_VERSION }
  if (hasChromeStorage()) {
    await chrome.storage.local.set({ [SETTINGS_KEY]: payload })
    return
  }
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(payload))
  } catch {
    // Ignore storage quota errors in fallback mode.
  }
}

export async function patchSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await loadSettings()
  const next = mergeSettings({
    ...current,
    ...patch,
    manualLocation: patch.manualLocation
      ? { ...current.manualLocation, ...patch.manualLocation }
      : current.manualLocation,
    manualWeather: patch.manualWeather
      ? { ...current.manualWeather, ...patch.manualWeather }
      : current.manualWeather,
  })
  await saveSettings(next)
  return next
}

export async function loadCachedForecast(): Promise<CachedForecast | null> {
  if (hasChromeStorage()) {
    const result = await chrome.storage.local.get(CACHE_KEY)
    const cached = result[CACHE_KEY] as CachedForecast | undefined
    return cached && Array.isArray(cached.hourly) && cached.hourly.length >= 24 ? cached : null
  }
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const cached = JSON.parse(raw) as CachedForecast
    return cached && Array.isArray(cached.hourly) && cached.hourly.length >= 24 ? cached : null
  } catch {
    return null
  }
}

export async function saveCachedForecast(forecast: CachedForecast | null): Promise<void> {
  if (hasChromeStorage()) {
    if (forecast) {
      await chrome.storage.local.set({ [CACHE_KEY]: forecast })
    } else {
      await chrome.storage.local.remove(CACHE_KEY)
    }
    return
  }
  try {
    if (forecast) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(forecast))
    } else {
      localStorage.removeItem(CACHE_KEY)
    }
  } catch {
    // Ignore storage errors in fallback mode.
  }
}

export function subscribeSettings(onChange: (settings: AppSettings) => void): () => void {
  if (hasChromeStorage()) {
    const listener = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName !== "local" || !changes[SETTINGS_KEY]) return
      onChange(mergeSettings(changes[SETTINGS_KEY].newValue as Partial<AppSettings> | undefined))
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }
  const onStorage = (e: StorageEvent) => {
    if (e.key !== SETTINGS_KEY) return
    try {
      onChange(mergeSettings(e.newValue ? (JSON.parse(e.newValue) as Partial<AppSettings>) : undefined))
    } catch {
      onChange({ ...DEFAULT_SETTINGS })
    }
  }
  window.addEventListener("storage", onStorage)
  return () => window.removeEventListener("storage", onStorage)
}

export function subscribeCachedForecast(onChange: (forecast: CachedForecast | null) => void): () => void {
  if (hasChromeStorage()) {
    const listener = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName !== "local" || !changes[CACHE_KEY]) return
      const next = changes[CACHE_KEY].newValue as CachedForecast | undefined
      onChange(next && Array.isArray(next.hourly) && next.hourly.length >= 24 ? next : null)
    }
    chrome.storage.onChanged.addListener(listener)
    return () => chrome.storage.onChanged.removeListener(listener)
  }
  return () => {}
}
