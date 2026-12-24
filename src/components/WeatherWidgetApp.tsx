import * as React from "react"
import { createPortal } from "react-dom"
import { ExternalLink, Layers, Pin, PinOff, SlidersHorizontal, WifiOff, X } from "lucide-react"
import { Button } from "@/components/ui/chatcn/button"
import { PixelWeather } from "@/components/ui/chatcn/pixel-weather"
import { SettingsDrawer } from "@/components/SettingsDrawer"
import {
  DEFAULT_SETTINGS,
  loadCachedForecast,
  loadSettings,
  patchSettings,
  saveCachedForecast,
  saveSettings,
  subscribeCachedForecast,
  subscribeSettings,
  type AppSettings,
  type CachedForecast,
  type ThemePreference,
  type WindowBounds,
} from "@/lib/settings"
import {
  buildManualForecast,
  fetchLiveForecast,
  findNearestOfflineCity,
  formatCoords,
  formatLiveClock,
  getBrowserCoordinates,
  toPixelWeatherHours,
} from "@/lib/weather"
import {
  applyFloatingWindowBounds,
  getCurrentWindowBounds,
  getViewMode,
  hidePageWidget,
  isDocumentPipSupported,
  openFloatingWindow,
  requestAlwaysOnTopPip,
  resetFloatingWindowBounds,
  saveFloatingWindowBounds,
  setFloatingWindowState,
  syncPageWidget,
  wantsAutoPinHint,
  type DocumentPictureInPictureWindow,
} from "@/lib/windowBridge"
import { cn } from "@/lib/utils"

interface CardMetrics {
  left: number
  top: number
  width: number
  height: number
  ink0: string
  ink2: string
  ink3: string
  sky: string
  ground: string
}

const DEFAULT_METRICS: CardMetrics = {
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  ink0: "rgb(16 57 76)",
  ink2: "rgb(120 196 203)",
  ink3: "rgb(255 246 218)",
  sky: "rgb(21 118 168)",
  ground: "rgb(235 226 192)",
}

const LIVE_CLOCK_TOP =
  "calc(4.83% + max(16.8px, 5.797cqw) + 0.414cqw + max(16.92px, 4.963cqw) + 2px)"

const DARK_MEDIA = "(prefers-color-scheme: dark)"

function subscribeSystemDark(cb: () => void) {
  if (typeof window === "undefined" || !window.matchMedia) return () => {}
  const mq = window.matchMedia(DARK_MEDIA)
  mq.addEventListener("change", cb)
  return () => mq.removeEventListener("change", cb)
}

function readSystemDark(): boolean {
  return typeof window !== "undefined" && Boolean(window.matchMedia?.(DARK_MEDIA).matches)
}

function useResolvedDark(theme: ThemePreference): boolean {
  const systemDark = React.useSyncExternalStore(subscribeSystemDark, readSystemDark, () => false)
  if (theme === "dark") return true
  if (theme === "light") return false
  return systemDark
}

function useLiveNow(timerHost: Window | null): Date {
  const [now, setNow] = React.useState(() => new Date())
  React.useEffect(() => {
    const host = timerHost ?? window
    let timeoutId: number
    const schedule = () => {
      const current = new Date()
      setNow(current)
      const msToNextSecond = 1000 - current.getMilliseconds() + 20
      timeoutId = host.setTimeout(schedule, msToNextSecond)
    }
    const msToNextSecond = 1000 - (Date.now() % 1000) + 20
    timeoutId = host.setTimeout(schedule, msToNextSecond)
    return () => host.clearTimeout(timeoutId)
  }, [timerHost])
  return now
}

export function WeatherWidgetApp() {
  const viewMode = React.useMemo(() => getViewMode(), [])
  const pipSupported = React.useMemo(() => isDocumentPipSupported(), [])
  const [showPinHint, setShowPinHint] = React.useState(() => viewMode === "window" && wantsAutoPinHint())

  const [settings, setSettings] = React.useState<AppSettings>(DEFAULT_SETTINGS)
  const [settingsLoaded, setSettingsLoaded] = React.useState(false)
  const [cachedForecast, setCachedForecast] = React.useState<CachedForecast | null>(null)
  const [settingsOpen, setSettingsOpen] = React.useState(false)
  const [isOnline, setIsOnline] = React.useState(() => navigator.onLine)
  const [isLoadingWeather, setIsLoadingWeather] = React.useState(false)
  const [weatherError, setWeatherError] = React.useState<string | null>(null)
  const [manualHour, setManualHour] = React.useState<number | null>(null)
  const [pipWindow, setPipWindow] = React.useState<DocumentPictureInPictureWindow | null>(null)
  const [notice, setNotice] = React.useState<string | null>(null)

  const unpinningRef = React.useRef(false)
  const stageRef = React.useRef<HTMLDivElement>(null)
  const [metrics, setMetrics] = React.useState<CardMetrics>(DEFAULT_METRICS)

  const now = useLiveNow(pipWindow)
  const currentHour = now.getHours()
  const activeHour = manualHour ?? (settings.followCurrentTime ? currentHour : undefined)
  const effectiveGround = viewMode === "widget" ? false : settings.showGround
  const isDark = useResolvedDark(settings.theme)

  const showTempNotice = React.useCallback((text: string) => {
    setNotice(text)
    window.setTimeout(() => {
      setNotice((prev) => (prev === text ? null : prev))
    }, 2800)
  }, [])

  React.useEffect(() => {
    document.documentElement.dataset.mode = viewMode
    return () => {
      delete document.documentElement.dataset.mode
    }
  }, [viewMode])

  React.useEffect(() => {
    const scheme = isDark ? "dark" : "light"
    document.documentElement.classList.toggle("dark", isDark)
    document.documentElement.style.colorScheme = scheme
    if (pipWindow) {
      pipWindow.document.documentElement.classList.toggle("dark", isDark)
      pipWindow.document.documentElement.style.colorScheme = scheme
    }
  }, [isDark, pipWindow])

  React.useEffect(() => {
    let active = true
    void Promise.all([loadSettings(), loadCachedForecast()]).then(([s, c]) => {
      if (!active) return
      setSettings(s)
      setCachedForecast(c)
      setSettingsLoaded(true)
    })
    const unsubSettings = subscribeSettings((next) => setSettings(next))
    const unsubCache = subscribeCachedForecast((next) => setCachedForecast(next))
    return () => {
      active = false
      unsubSettings()
      unsubCache()
    }
  }, [])

  React.useEffect(() => {
    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    window.addEventListener("online", onOnline)
    window.addEventListener("offline", onOffline)
    return () => {
      window.removeEventListener("online", onOnline)
      window.removeEventListener("offline", onOffline)
    }
  }, [])

  React.useEffect(() => {
    if (viewMode !== "popup") return
    const width = effectiveGround ? 388 : 344
    const height = effectiveGround ? 416 : 354
    document.documentElement.style.width = `${width}px`
    document.documentElement.style.height = `${height}px`
    document.body.style.width = `${width}px`
    document.body.style.height = `${height}px`
    return () => {
      document.documentElement.style.width = ""
      document.documentElement.style.height = ""
      document.body.style.width = ""
      document.body.style.height = ""
    }
  }, [viewMode, effectiveGround])

  React.useEffect(() => {
    if (viewMode !== "window" || !settingsLoaded || !settings.rememberPosition) return
    let timer: number | undefined
    const save = () => {
      if (pipWindow) return
      void getCurrentWindowBounds().then((bounds) => {
        if (bounds) void patchSettings({ savedBounds: bounds })
      })
    }
    const debouncedSave = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(save, 350)
    }
    window.addEventListener("resize", debouncedSave)
    window.addEventListener("blur", save)
    window.addEventListener("beforeunload", save)
    const onVis = () => {
      if (document.visibilityState === "hidden") save()
    }
    document.addEventListener("visibilitychange", onVis)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener("resize", debouncedSave)
      window.removeEventListener("blur", save)
      window.removeEventListener("beforeunload", save)
      document.removeEventListener("visibilitychange", onVis)
    }
  }, [viewMode, settingsLoaded, settings.rememberPosition, pipWindow])

  // Single-window lifecycle for Document PiP:
  // Unpin restores the host window; closing PiP via × closes the minimized host window cleanly.
  React.useEffect(() => {
    if (!pipWindow) return
    const onPageHide = () => {
      setPipWindow(null)
      if (unpinningRef.current) {
        unpinningRef.current = false
        void setFloatingWindowState("normal", true)
      } else {
        window.close()
      }
    }
    pipWindow.addEventListener("pagehide", onPageHide, { once: true })
    return () => {
      pipWindow.removeEventListener("pagehide", onPageHide)
    }
  }, [pipWindow])

  const updateSettings = React.useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next: AppSettings = {
        ...prev,
        ...patch,
        manualLocation: patch.manualLocation
          ? { ...prev.manualLocation, ...patch.manualLocation }
          : prev.manualLocation,
        manualWeather: patch.manualWeather
          ? { ...prev.manualWeather, ...patch.manualWeather }
          : prev.manualWeather,
      }
      void saveSettings(next)
      return next
    })
  }, [])

  const syncForecast = React.useCallback(
    async (opts?: { forceDetect?: boolean; targetSettings?: AppSettings }) => {
      const s = opts?.targetSettings ?? settings
      if (!s.provideLocation || !s.liveWeather) return
      setIsLoadingWeather(true)
      setWeatherError(null)

      try {
        let lat = s.manualLocation.lat
        let lon = s.manualLocation.lon
        let name = s.manualLocation.name.trim() || formatCoords(lat, lon)
        const source = s.locationMode

        if (s.locationMode === "auto") {
          if (opts?.forceDetect || !cachedForecast || cachedForecast.source !== "auto") {
            const coords = await getBrowserCoordinates()
            lat = coords.lat
            lon = coords.lon
            const nearest = findNearestOfflineCity(lat, lon)
            name = nearest ? nearest.name : formatCoords(lat, lon)
          } else {
            lat = cachedForecast.lat
            lon = cachedForecast.lon
            name = cachedForecast.locationName
          }
        }

        const fresh = await fetchLiveForecast(lat, lon, name, source)
        setCachedForecast(fresh)
        await saveCachedForecast(fresh)
      } catch (err) {
        const message = err instanceof Error ? err.message : "Could not update forecast."
        setWeatherError(message)
      } finally {
        setIsLoadingWeather(false)
      }
    },
    [settings, cachedForecast],
  )

  React.useEffect(() => {
    if (typeof chrome === "undefined" || !chrome.runtime?.onMessage) return
    const listener = (message: { type?: string }) => {
      if (message?.type === "TRIGGER_WEATHER_REFRESH" && navigator.onLine) {
        void syncForecast()
      }
    }
    chrome.runtime.onMessage.addListener(listener)
    return () => chrome.runtime.onMessage.removeListener(listener)
  }, [syncForecast])

  const lastAutoFetchKeyRef = React.useRef<string>("")
  const locationKey = `${settings.provideLocation}|${settings.liveWeather}|${settings.locationMode}|${settings.manualLocation.lat.toFixed(2)}|${settings.manualLocation.lon.toFixed(2)}|${settings.manualLocation.name}`
  React.useEffect(() => {
    if (!settingsLoaded || !settings.provideLocation || !settings.liveWeather || !isOnline) return
    const staleMs = Math.max(10, settings.refreshIntervalMin) * 60 * 1000
    const matchesManual =
      settings.locationMode === "manual" &&
      cachedForecast?.source === "manual" &&
      Math.abs(cachedForecast.lat - settings.manualLocation.lat) < 0.05 &&
      Math.abs(cachedForecast.lon - settings.manualLocation.lon) < 0.05
    const matchesAuto =
      settings.locationMode === "auto" && cachedForecast?.source === "auto"
    const isFresh =
      cachedForecast &&
      (matchesManual || matchesAuto) &&
      Date.now() - cachedForecast.fetchedAt < staleMs

    if (!isFresh) {
      if (settings.locationMode === "auto" && !cachedForecast) return
      if (lastAutoFetchKeyRef.current === locationKey) return
      lastAutoFetchKeyRef.current = locationKey
      void syncForecast()
    } else {
      lastAutoFetchKeyRef.current = locationKey
    }
  }, [
    settingsLoaded,
    locationKey,
    isOnline,
    cachedForecast,
    settings.locationMode,
    settings.manualLocation.lat,
    settings.manualLocation.lon,
    settings.provideLocation,
    settings.liveWeather,
    settings.refreshIntervalMin,
    syncForecast,
  ])

  React.useEffect(() => {
    if (settings.followCurrentTime) {
      setManualHour(null)
    }
  }, [settings.followCurrentTime])

  React.useLayoutEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const read = () => {
      const card = stage.querySelector<HTMLElement>('[data-slot="pixel-weather-card"]')
      const root = stage.querySelector<HTMLElement>('[data-slot="pixel-weather"]')
      if (!card) return
      const sRect = stage.getBoundingClientRect()
      const cRect = card.getBoundingClientRect()
      const style = card.style
      setMetrics({
        left: cRect.left - sRect.left,
        top: cRect.top - sRect.top,
        width: cRect.width,
        height: cRect.height,
        ink0: style.getPropertyValue("--pixel-ink-0") || DEFAULT_METRICS.ink0,
        ink2: style.getPropertyValue("--pixel-ink-2") || DEFAULT_METRICS.ink2,
        ink3: style.getPropertyValue("--pixel-ink-3") || DEFAULT_METRICS.ink3,
        sky: style.getPropertyValue("--pixel-sky") || DEFAULT_METRICS.sky,
        ground: root?.style.backgroundColor || DEFAULT_METRICS.ground,
      })
    }

    read()
    const mo = new MutationObserver(read)
    const ro = new ResizeObserver(read)
    ro.observe(stage)

    const card = stage.querySelector<HTMLElement>('[data-slot="pixel-weather-card"]')
    if (card) {
      mo.observe(card, { attributes: true, attributeFilter: ["style"] })
      ro.observe(card)
    }
    const root = stage.querySelector<HTMLElement>('[data-slot="pixel-weather"]')
    if (root) {
      mo.observe(root, { attributes: true, attributeFilter: ["style"] })
    }
    return () => {
      mo.disconnect()
      ro.disconnect()
    }
  }, [pipWindow, effectiveGround, settingsLoaded])

  React.useEffect(() => {
    if (effectiveGround) {
      document.body.style.backgroundColor = metrics.ground
      if (pipWindow) pipWindow.document.body.style.backgroundColor = metrics.ground
    } else {
      document.body.style.backgroundColor = "transparent"
      if (pipWindow) pipWindow.document.body.style.backgroundColor = "transparent"
    }
  }, [effectiveGround, metrics.ground, pipWindow])

  const usingCachedLive =
    settings.provideLocation && settings.liveWeather && cachedForecast !== null
  const manualCurve = React.useMemo(
    () => buildManualForecast(settings.manualWeather),
    [settings.manualWeather],
  )
  const hourlyData = React.useMemo(
    () =>
      toPixelWeatherHours(
        usingCachedLive && cachedForecast ? cachedForecast.hourly : manualCurve.hourly,
        settings.unit,
      ),
    [usingCachedLive, cachedForecast, manualCurve.hourly, settings.unit],
  )
  const sunrise = usingCachedLive && cachedForecast ? cachedForecast.sunrise : manualCurve.sunrise
  const sunset = usingCachedLive && cachedForecast ? cachedForecast.sunset : manualCurve.sunset

  const liveClockText = formatLiveClock(now, settings.clock, settings.showSeconds)
  const placeName = React.useMemo(() => {
    if (settings.provideLocation && settings.showLocationName) {
      if (usingCachedLive && cachedForecast?.locationName) return cachedForecast.locationName
      return (
        settings.manualLocation.name.trim() ||
        formatCoords(settings.manualLocation.lat, settings.manualLocation.lon)
      )
    }
    if (settings.customLabel.trim()) return settings.customLabel.trim()
    return ""
  }, [
    settings.provideLocation,
    settings.showLocationName,
    settings.manualLocation.name,
    settings.manualLocation.lat,
    settings.manualLocation.lon,
    settings.customLabel,
    usingCachedLive,
    cachedForecast,
  ])

  const cardLocation = placeName || liveClockText
  const showSecondaryClock = Boolean(placeName)
  const isScrubbedAway = manualHour !== null && Math.round(manualHour) !== currentHour

  const handleOpenFloatingWindow = React.useCallback(async () => {
    const autoPin = settings.windowStacking === "always-on-top"
    await openFloatingWindow({ autoPin })
    if (viewMode === "popup") {
      window.close()
    }
  }, [settings.windowStacking, viewMode])

  const handleTogglePageWidget = React.useCallback(async () => {
    const next = !settings.pageWidgetEnabled
    updateSettings({ pageWidgetEnabled: next })
    await syncPageWidget(next)
    if (next && typeof chrome !== "undefined" && chrome.tabs?.query) {
      try {
        const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true })
        if (activeTab?.url && !activeTab.url.startsWith("http://") && !activeTab.url.startsWith("https://")) {
          showTempNotice("Enabled for web pages (browser internal tabs block overlays).")
        }
      } catch {
        // Ignore if tab query unavailable.
      }
    }
  }, [settings.pageWidgetEnabled, updateSettings, showTempNotice])

  const handleHideWidgetInside = React.useCallback(async () => {
    updateSettings({ pageWidgetEnabled: false })
    await hidePageWidget()
  }, [updateSettings])

  const handleTogglePin = React.useCallback(async () => {
    setNotice(null)
    if (pipWindow) {
      unpinningRef.current = true
      pipWindow.close()
      setPipWindow(null)
      updateSettings({ windowStacking: "normal" })
      return
    }
    if (viewMode === "popup" || viewMode === "widget") {
      updateSettings({ windowStacking: "always-on-top" })
      await openFloatingWindow({ autoPin: true })
      if (viewMode === "popup") window.close()
      return
    }
    if (!pipSupported) {
      showTempNotice("Document Picture-in-Picture is unavailable in this browser.")
      return
    }
    try {
      const targetW = effectiveGround ? 388 : 344
      const targetH = effectiveGround ? 416 : 354
      const win = await requestAlwaysOnTopPip(targetW, targetH)
      win.document.documentElement.classList.toggle("dark", isDark)
      setShowPinHint(false)
      setPipWindow(win)
      updateSettings({ windowStacking: "always-on-top" })
      // Auto-minimize the host window so only the single always-on-top PiP window remains visible.
      await setFloatingWindowState("minimized")
    } catch (err) {
      showTempNotice(err instanceof Error ? err.message : "Unable to open always-on-top window.")
    }
  }, [pipWindow, viewMode, pipSupported, effectiveGround, isDark, updateSettings, showTempNotice])

  const handleCaptureBounds = React.useCallback(async (): Promise<WindowBounds | null> => {
    const bounds =
      viewMode === "window" && !pipWindow
        ? await getCurrentWindowBounds()
        : await saveFloatingWindowBounds()
    if (bounds) updateSettings({ savedBounds: bounds })
    return bounds
  }, [viewMode, pipWindow, updateSettings])

  const handleApplyBounds = React.useCallback(
    async (bounds: WindowBounds): Promise<boolean> => {
      updateSettings({ savedBounds: bounds })
      return applyFloatingWindowBounds(bounds)
    },
    [updateSettings],
  )

  const handleResetBounds = React.useCallback(async () => {
    updateSettings({ savedBounds: null })
    await resetFloatingWindowBounds()
  }, [updateSettings])

  const handleResetAll = React.useCallback(() => {
    setSettings({ ...DEFAULT_SETTINGS })
    void saveSettings({ ...DEFAULT_SETTINGS })
    setManualHour(null)
    setWeatherError(null)
  }, [])

  const widgetContent = (
    <div
      ref={stageRef}
      className={cn(
        "group relative flex h-full w-full items-center justify-center overflow-hidden bg-transparent",
        viewMode === "widget" && "p-[18px]",
      )}
      style={{
        backgroundColor: effectiveGround ? metrics.ground : "transparent",
        fontFamily: '"Hedvig Letters Sans", ui-sans-serif, sans-serif',
      }}
    >
      <PixelWeather
        location={cardLocation}
        hourly={hourlyData}
        unit={settings.unit}
        sunrise={sunrise}
        sunset={sunset}
        clock={settings.clock}
        ground={effectiveGround}
        data-ground={effectiveGround ? "true" : "false"}
        hour={activeHour}
        onHourChange={(h) => setManualHour(h)}
        className={cn(
          "h-full w-full",
          effectiveGround ? "!px-[5%] !py-5 sm:!py-6" : "!p-0",
        )}
      />

      {metrics.width > 0 ? (
        <div
          className="pointer-events-none absolute z-10"
          style={
            {
              left: metrics.left,
              top: metrics.top,
              width: metrics.width,
              height: metrics.height,
              containerType: "inline-size",
              color: metrics.ink3,
              "--pixel-sky": metrics.sky,
            } as React.CSSProperties
          }
        >
          {showSecondaryClock ? (
            <div
              className="absolute tabular-nums tracking-[-0.01em] opacity-90"
              style={{
                left: "7.04%",
                top: LIVE_CLOCK_TOP,
                fontSize: "max(11px, 3.106cqw)",
                lineHeight: 1.25,
                textShadow: Array(4).fill("0 0 0.18em var(--pixel-sky)").join(),
              }}
            >
              {liveClockText}
            </div>
          ) : null}

          <div
            className={cn(
              "pointer-events-auto absolute flex items-center gap-1 transition-opacity duration-200",
              isScrubbedAway || settingsOpen || showPinHint
                ? "opacity-95"
                : "opacity-35 group-hover:opacity-95 focus-within:opacity-100",
            )}
            style={{
              right: "4.5%",
              bottom: "25.5%",
            }}
          >
            {isScrubbedAway ? (
              <button
                type="button"
                onClick={() => setManualHour(null)}
                title="Jump back to current time"
                className="chatcn-focus cursor-pointer rounded-full px-2 py-0.5 text-[11px] font-medium backdrop-blur-[2px] transition-transform active:scale-95"
                style={{
                  backgroundColor: `color-mix(in srgb, ${metrics.ink0} 62%, transparent)`,
                  color: metrics.ink3,
                }}
              >
                Now
              </button>
            ) : null}

            {!isOnline && settings.provideLocation && settings.liveWeather ? (
              <span
                title="Offline — showing cached or manual weather"
                className="inline-flex size-6 items-center justify-center rounded-full backdrop-blur-[2px]"
                style={{
                  backgroundColor: `color-mix(in srgb, ${metrics.ink0} 50%, transparent)`,
                  color: metrics.ink3,
                }}
              >
                <WifiOff className="size-3" />
              </span>
            ) : null}

            {viewMode !== "widget" ? (
              <button
                type="button"
                onClick={() => void handleTogglePageWidget()}
                title={
                  settings.pageWidgetEnabled
                    ? "Hide borderless widget on pages"
                    : "Float borderless widget on pages (no title bar)"
                }
                aria-label="Toggle borderless page widget"
                className="chatcn-focus inline-flex size-6 cursor-pointer items-center justify-center rounded-full backdrop-blur-[2px] transition-transform active:scale-95"
                style={{
                  backgroundColor: settings.pageWidgetEnabled
                    ? metrics.ink3
                    : `color-mix(in srgb, ${metrics.ink0} 52%, transparent)`,
                  color: settings.pageWidgetEnabled ? metrics.ink0 : metrics.ink3,
                }}
              >
                <Layers className="size-3" />
              </button>
            ) : null}

            {viewMode === "popup" ? (
              <button
                type="button"
                onClick={() => void handleOpenFloatingWindow()}
                title="Pop out desktop window"
                aria-label="Pop out desktop window"
                className="chatcn-focus inline-flex size-6 cursor-pointer items-center justify-center rounded-full backdrop-blur-[2px] transition-transform active:scale-95"
                style={{
                  backgroundColor: `color-mix(in srgb, ${metrics.ink0} 52%, transparent)`,
                  color: metrics.ink3,
                }}
              >
                <ExternalLink className="size-3" />
              </button>
            ) : null}

            {viewMode !== "widget" ? (
              <button
                type="button"
                onClick={() => void handleTogglePin()}
                title={pipWindow ? "Unpin back to window" : "Stick on top of everything"}
                aria-label={pipWindow ? "Unpin back to window" : "Stick on top of everything"}
                className="chatcn-focus inline-flex size-6 cursor-pointer items-center justify-center rounded-full backdrop-blur-[2px] transition-transform active:scale-95"
                style={{
                  backgroundColor: pipWindow
                    ? metrics.ink3
                    : `color-mix(in srgb, ${metrics.ink0} 52%, transparent)`,
                  color: pipWindow ? metrics.ink0 : metrics.ink3,
                }}
              >
                {pipWindow ? <PinOff className="size-3" /> : <Pin className="size-3" />}
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              title="Settings"
              aria-label="Open settings"
              className="chatcn-focus inline-flex size-6 cursor-pointer items-center justify-center rounded-full backdrop-blur-[2px] transition-transform active:scale-95"
              style={{
                backgroundColor: `color-mix(in srgb, ${metrics.ink0} 52%, transparent)`,
                color: metrics.ink3,
              }}
            >
              <SlidersHorizontal className="size-3" />
            </button>

            {viewMode === "widget" ? (
              <button
                type="button"
                onClick={() => void handleHideWidgetInside()}
                title="Hide page widget"
                aria-label="Hide page widget"
                className="chatcn-focus inline-flex size-6 cursor-pointer items-center justify-center rounded-full backdrop-blur-[2px] transition-transform active:scale-95"
                style={{
                  backgroundColor: `color-mix(in srgb, ${metrics.ink0} 52%, transparent)`,
                  color: metrics.ink3,
                }}
              >
                <X className="size-3" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {showPinHint && !pipWindow && viewMode === "window" ? (
        <div className="absolute top-2 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-chatcn-border bg-chatcn-card/95 px-2.5 py-1 shadow-chatcn-md backdrop-blur-sm">
          <button
            type="button"
            onClick={() => void handleTogglePin()}
            className="inline-flex cursor-pointer items-center gap-1 chatcn-text-12 font-medium text-chatcn-fg hover:opacity-80"
          >
            <Pin className="size-3" />
            Click to pin on top
          </button>
          <button
            type="button"
            onClick={() => setShowPinHint(false)}
            aria-label="Dismiss pin hint"
            className="cursor-pointer text-chatcn-fg-subtle hover:text-chatcn-fg"
          >
            ×
          </button>
        </div>
      ) : null}

      {notice ? (
        <div className="absolute right-3 bottom-3 left-3 z-20 flex items-center justify-between gap-2 rounded-chatcn-md border border-chatcn-border bg-chatcn-card/95 px-2.5 py-1.5 chatcn-text-12 text-chatcn-fg shadow-chatcn-md backdrop-blur-sm">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="font-medium opacity-70 hover:opacity-100">
            ×
          </button>
        </div>
      ) : null}

      {settingsOpen ? (
        <SettingsDrawer
          settings={settings}
          cachedForecast={cachedForecast}
          viewMode={viewMode}
          isPipOpen={Boolean(pipWindow)}
          isPipSupported={pipSupported}
          isOnline={isOnline}
          isLoadingWeather={isLoadingWeather}
          weatherError={weatherError}
          onClose={() => setSettingsOpen(false)}
          onUpdate={updateSettings}
          onTogglePageWidget={() => void handleTogglePageWidget()}
          onRefreshWeather={() => void syncForecast()}
          onDetectLocation={() =>
            void syncForecast({
              forceDetect: true,
              targetSettings: { ...settings, provideLocation: true, locationMode: "auto" },
            })
          }
          onOpenFloatingWindow={() => void handleOpenFloatingWindow()}
          onTogglePin={() => void handleTogglePin()}
          onCaptureBounds={handleCaptureBounds}
          onApplyBounds={handleApplyBounds}
          onResetBounds={handleResetBounds}
          onResetAll={handleResetAll}
        />
      ) : null}
    </div>
  )

  if (!settingsLoaded) {
    return (
      <div className="grid h-full w-full place-items-center bg-transparent chatcn-text-13 text-chatcn-fg-subtle">
        Loading…
      </div>
    )
  }

  if (pipWindow) {
    return (
      <>
        <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-chatcn-bg p-6 text-center">
          <div className="rounded-chatcn-xl border border-chatcn-border bg-chatcn-card p-4 shadow-chatcn-md">
            <div className="flex items-center justify-center gap-1.5 chatcn-text-14 font-medium text-chatcn-fg">
              <Pin className="size-3.5" />
              Pinned on top
            </div>
            <p className="mt-1.5 max-w-[220px] chatcn-text-12 text-chatcn-fg-subtle">
              This host stays minimized while your floating widget remains above other windows.
            </p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <Button size="sm" variant="solid" onClick={() => void handleTogglePin()}>
                <PinOff />
                Bring back here
              </Button>
            </div>
          </div>
        </div>
        {createPortal(widgetContent, pipWindow.document.body)}
      </>
    )
  }

  return widgetContent
}
