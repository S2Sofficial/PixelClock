import * as React from "react"
import {
  Check,
  Clock3,
  Download,
  EyeOff,
  LocateFixed,
  MapPin,
  Mountain,
  Pin,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  WifiOff,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/chatcn/button"
import type { OfflineCity } from "@/lib/cities"
import {
  SCENE_CATALOG,
  SCENE_CATEGORY_LABELS,
  type SceneCategory,
  type SceneResolutionResult,
} from "@/lib/scenes"
import {
  desktopCheckForUpdate,
  desktopGetAppVersion,
  desktopHideToTray,
  desktopResetPosition,
  desktopSetAlwaysOnTop,
  desktopSetAspectSize,
  desktopSetClickThrough,
  desktopSetLockPosition,
  desktopStartDragging,
  desktopSyncAutostart,
  type DesktopUpdateHandle,
} from "@/lib/platform"
import {
  DEFAULT_SETTINGS,
  DEFAULT_WINDOW_SIZE,
  WEATHER_CONDITIONS,
  applyLogicalTempWeather,
  type AppSettings,
  type CachedForecast,
  type DisplayFocusMode,
  type ThemePreference,
  type WeatherCondition,
  type WindowBounds,
} from "@/lib/settings"
import {
  cToF,
  filterOfflineCities,
  fToC,
  formatRelativeTime,
  searchCitiesOnline,
} from "@/lib/weather"
import type { ViewMode } from "@/lib/windowBridge"
import { cn } from "@/lib/utils"

interface ToggleRowProps {
  label: string
  description?: string
  checked: boolean
  onChange: (checked: boolean) => void
  disabled?: boolean
}

function ToggleRow({ label, description, checked, onChange, disabled }: ToggleRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "chatcn-focus flex w-full items-center justify-between gap-3 rounded-chatcn-md px-2 py-1.5 text-left transition-colors",
        "hover:bg-chatcn-fill disabled:cursor-not-allowed disabled:opacity-50",
      )}
    >
      <div className="min-w-0">
        <div className="chatcn-text-13 font-medium text-chatcn-fg">{label}</div>
        {description ? (
          <div className="chatcn-text-12 text-chatcn-fg-subtle">{description}</div>
        ) : null}
      </div>
      <span
        aria-hidden
        className={cn(
          "relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors",
          checked
            ? "border-chatcn-primary bg-chatcn-primary"
            : "border-chatcn-border-strong bg-chatcn-fill-hover",
        )}
      >
        <span
          className={cn(
            "inline-block size-3.5 rounded-full bg-chatcn-bg shadow-sm transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-[2px]",
          )}
        />
      </span>
    </button>
  )
}

interface SegmentedProps<T extends string | number> {
  value: T
  options: Array<{ value: T; label: string }>
  onChange: (value: T) => void
  ariaLabel: string
}

function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  ariaLabel,
}: SegmentedProps<T>) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="grid grid-flow-col auto-cols-fr gap-1 rounded-chatcn-md bg-chatcn-fill p-0.5"
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={String(opt.value)}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              "chatcn-focus rounded-chatcn-sm px-2 py-1 chatcn-text-12 font-medium transition-all",
              active
                ? "bg-chatcn-card text-chatcn-fg shadow-chatcn-xs"
                : "text-chatcn-fg-muted hover:text-chatcn-fg",
            )}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

interface SettingsDrawerProps {
  settings: AppSettings
  cachedForecast: CachedForecast | null
  activeScene?: SceneResolutionResult
  viewMode: ViewMode
  standalone?: boolean
  isPipOpen: boolean
  isPipSupported: boolean
  isOnline: boolean
  isLoadingWeather: boolean
  weatherError: string | null
  onClose: () => void
  onUpdate: (patch: Partial<AppSettings>) => void
  onTogglePageWidget: () => void
  onRefreshWeather: () => void
  onDetectLocation: () => void
  onOpenFloatingWindow: () => void
  onTogglePin: () => void
  onCaptureBounds: () => Promise<WindowBounds | null>
  onApplyBounds: (bounds: WindowBounds) => Promise<boolean>
  onResetBounds: () => Promise<void>
  onResetAll: () => void
  onWipeLocalData: () => Promise<void>
}

const INPUT_CLASS =
  "chatcn-focus h-7 w-full rounded-chatcn-sm border border-chatcn-border bg-chatcn-surface px-2 chatcn-text-12 text-chatcn-fg placeholder:text-chatcn-fg-faint"

const IS_MAC =
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad|ipod/i.test(navigator.platform || navigator.userAgent || "")

export function SettingsDrawer({
  settings,
  cachedForecast,
  activeScene,
  viewMode,
  standalone = false,
  isPipOpen,
  isPipSupported,
  isOnline,
  isLoadingWeather,
  weatherError,
  onClose,
  onUpdate,
  onTogglePageWidget,
  onRefreshWeather,
  onDetectLocation,
  onOpenFloatingWindow,
  onTogglePin,
  onCaptureBounds,
  onApplyBounds,
  onResetBounds,
  onResetAll,
  onWipeLocalData,
}: SettingsDrawerProps) {
  const isDesktop = viewMode === "desktop" || viewMode === "settings"
  const [tab, setTab] = React.useState<"location" | "window" | "display">("location")
  const [cityQuery, setCityQuery] = React.useState("")
  const [onlineResults, setOnlineResults] = React.useState<OfflineCity[]>([])
  const [searchingOnline, setSearchingOnline] = React.useState(false)
  const [wipeConfirm, setWipeConfirm] = React.useState(false)
  const [appVersion, setAppVersion] = React.useState("1.3.0")
  const [updateState, setUpdateState] = React.useState<
    "idle" | "checking" | "up-to-date" | "available" | "installing" | "error"
  >("idle")
  const [updateMessage, setUpdateMessage] = React.useState<string | null>(null)
  const [updateProgress, setUpdateProgress] = React.useState<number | null>(null)
  const pendingUpdateRef = React.useRef<DesktopUpdateHandle | null>(null)
  const [boundsDraft, setBoundsDraft] = React.useState({
    left: settings.savedBounds?.left ?? 100,
    top: settings.savedBounds?.top ?? 100,
    width: settings.savedBounds?.width ?? DEFAULT_WINDOW_SIZE.width,
    height: settings.savedBounds?.height ?? DEFAULT_WINDOW_SIZE.height,
  })
  const [boundsFeedback, setBoundsFeedback] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!settings.savedBounds) return
    setBoundsDraft({
      left: settings.savedBounds.left,
      top: settings.savedBounds.top,
      width: settings.savedBounds.width,
      height: settings.savedBounds.height,
    })
  }, [settings.savedBounds])

  React.useEffect(() => {
    if (!isDesktop) return
    void desktopGetAppVersion().then(setAppVersion)
    return () => {
      void pendingUpdateRef.current?.close()
      pendingUpdateRef.current = null
    }
  }, [isDesktop])

  const handleCheckUpdates = async () => {
    if (!isOnline) {
      setUpdateState("error")
      setUpdateMessage("You appear to be offline.")
      return
    }
    setUpdateState("checking")
    setUpdateMessage("Checking GitHub Releases…")
    setUpdateProgress(null)
    await pendingUpdateRef.current?.close()
    pendingUpdateRef.current = null
    try {
      const found = await desktopCheckForUpdate()
      if (!found) {
        setUpdateState("up-to-date")
        setUpdateMessage(`You're on the latest version (v${appVersion}).`)
        return
      }
      pendingUpdateRef.current = found
      setUpdateState("available")
      setUpdateMessage(`Update v${found.version} is available.`)
    } catch (err) {
      setUpdateState("error")
      setUpdateMessage(
        err instanceof Error ? err.message : "Could not check for updates right now.",
      )
    }
  }

  const handleDownloadAndInstallUpdate = async () => {
    const pending = pendingUpdateRef.current
    if (!pending) return
    setUpdateState("installing")
    setUpdateProgress(0)
    setUpdateMessage(`Downloading v${pending.version}…`)
    try {
      await pending.install((pct) => {
        setUpdateProgress(pct)
        if (pct === 100) {
          setUpdateMessage("Installing and restarting…")
        }
      })
    } catch (err) {
      setUpdateState("error")
      setUpdateMessage(err instanceof Error ? err.message : "Failed to install update.")
    }
  }

  const offlineMatches = React.useMemo(() => filterOfflineCities(cityQuery, 8), [cityQuery])
  const cityList = onlineResults.length > 0 ? onlineResults : offlineMatches

  const handleSelectCity = (city: OfflineCity) => {
    onUpdate({
      locationMode: "manual",
      manualLocation: city,
    })
    setCityQuery("")
    setOnlineResults([])
  }

  const handleOnlineCitySearch = async () => {
    if (!cityQuery.trim() || !isOnline) return
    setSearchingOnline(true)
    try {
      const results = await searchCitiesOnline(cityQuery)
      setOnlineResults(results)
    } catch {
      setOnlineResults([])
    } finally {
      setSearchingOnline(false)
    }
  }

  const showTempValue =
    settings.unit === "F"
      ? Math.round(cToF(settings.manualWeather.tempC))
      : Math.round(settings.manualWeather.tempC)

  const handleTempSlider = (raw: number) => {
    const tempC = settings.unit === "F" ? Math.round(fToC(raw) * 10) / 10 : raw
    onUpdate({
      manualWeather: applyLogicalTempWeather(settings.manualWeather, tempC),
    })
  }

  const showIntensity =
    settings.manualWeather.condition === "rain" ||
    settings.manualWeather.condition === "snow" ||
    settings.manualWeather.condition === "fog" ||
    settings.manualWeather.condition === "storm"

  const flashBoundsNote = (msg: string) => {
    setBoundsFeedback(msg)
    window.setTimeout(() => setBoundsFeedback(null), 1800)
  }

  const renderManualWeatherControls = (title: string) => (
    <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
      <div className="flex items-center justify-between">
        <span className="chatcn-text-12 font-medium text-chatcn-fg-muted">{title}</span>
        <span className="chatcn-text-12 tabular-nums text-chatcn-fg">
          {showTempValue}°{settings.unit}
        </span>
      </div>
      <input
        type="range"
        min={settings.unit === "F" ? -13 : -25}
        max={settings.unit === "F" ? 113 : 45}
        value={showTempValue}
        onChange={(e) => handleTempSlider(Number(e.target.value))}
        className="w-full accent-neutral-900 dark:accent-neutral-100"
        aria-label="Manual temperature"
      />
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <div className="flex items-center justify-between gap-1">
            <span className="chatcn-text-12 text-chatcn-fg-subtle">Condition</span>
            {settings.manualWeather.autoCondition ? (
              <span className="chatcn-text-12 text-chatcn-fg-faint">Auto</span>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onUpdate({
                    manualWeather: applyLogicalTempWeather(
                      { ...settings.manualWeather, autoCondition: true },
                      settings.manualWeather.tempC,
                    ),
                  })
                }
                className="cursor-pointer chatcn-text-12 text-chatcn-fg-muted underline-offset-2 hover:text-chatcn-fg hover:underline"
                title="Re-enable automatic weather from temperature"
              >
                Use auto
              </button>
            )}
          </div>
          <select
            value={settings.manualWeather.condition}
            onChange={(e) =>
              onUpdate({
                manualWeather: {
                  ...settings.manualWeather,
                  condition: e.target.value as WeatherCondition,
                  autoCondition: false,
                },
              })
            }
            className={INPUT_CLASS}
          >
            {WEATHER_CONDITIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
        {showIntensity ? (
          <label className="space-y-1">
            <span className="block chatcn-text-12 text-chatcn-fg-subtle">
              Intensity ({Math.round(settings.manualWeather.intensity * 100)}%)
            </span>
            <input
              type="range"
              min={0.15}
              max={1}
              step={0.05}
              value={settings.manualWeather.intensity}
              onChange={(e) =>
                onUpdate({
                  manualWeather: {
                    ...settings.manualWeather,
                    intensity: Number(e.target.value),
                  },
                })
              }
              className="mt-1.5 w-full accent-neutral-900 dark:accent-neutral-100"
            />
          </label>
        ) : (
          <div />
        )}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="block chatcn-text-12 text-chatcn-fg-subtle">Sunrise</span>
          <input
            type="time"
            value={settings.manualWeather.sunrise.slice(0, 5)}
            onChange={(e) =>
              onUpdate({
                manualWeather: {
                  ...settings.manualWeather,
                  sunrise: e.target.value || "06:12",
                },
              })
            }
            className={INPUT_CLASS}
          />
        </label>
        <label className="space-y-1">
          <span className="block chatcn-text-12 text-chatcn-fg-subtle">Sunset</span>
          <input
            type="time"
            value={settings.manualWeather.sunset.slice(0, 5)}
            onChange={(e) =>
              onUpdate({
                manualWeather: {
                  ...settings.manualWeather,
                  sunset: e.target.value || "19:48",
                },
              })
            }
            className={INPUT_CLASS}
          />
        </label>
      </div>
    </div>
  )

  return (
    <div
      className={cn(
        "flex flex-col text-chatcn-fg",
        standalone
          ? "h-full w-full overflow-hidden rounded-2xl border border-chatcn-border bg-chatcn-card shadow-chatcn-md"
          : viewMode === "widget"
            ? "fixed inset-[18px] z-50 overflow-hidden rounded-[20px] bg-chatcn-card/98 shadow-chatcn-lg backdrop-blur-md"
            : "fixed inset-0 z-50 bg-chatcn-card/98 backdrop-blur-md",
      )}
      style={{
        fontFamily: '"Hedvig Letters Sans", var(--font-sans, ui-sans-serif), sans-serif',
      }}
      role="dialog"
      aria-label="Widget settings"
    >
      <div
        onMouseDown={(e) => {
          if (standalone && e.button === 0 && !(e.target as HTMLElement).closest("button")) {
            void desktopStartDragging()
          }
        }}
        className={cn(
          "flex items-center justify-between border-b border-chatcn-border px-3 py-2 select-none",
          standalone && "cursor-grab active:cursor-grabbing",
        )}
      >
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="size-3.5 text-chatcn-fg-muted" />
          <span className="chatcn-text-14 font-medium">
            {standalone ? "Pixel Weather Settings" : "Settings"}
          </span>
          {!isOnline ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-chatcn-fill px-1.5 py-0.5 chatcn-text-12 text-chatcn-fg-subtle">
              <WifiOff className="size-3" />
              Offline
            </span>
          ) : null}
        </div>
        <Button size="icon-xs" variant="ghost" onClick={onClose} aria-label="Close settings">
          <X />
        </Button>
      </div>

      <div className="border-b border-chatcn-border px-3 py-1.5">
        <Segmented
          ariaLabel="Settings sections"
          value={tab}
          onChange={setTab}
          options={[
            { value: "location", label: "Location" },
            { value: "window", label: "Window" },
            { value: "display", label: "Display" },
          ]}
        />
      </div>

      <div className="chatcn-scroll flex-1 space-y-2.5 overflow-y-auto px-3 py-2.5">
        {tab === "location" ? (
          <>
            <ToggleRow
              label="Provide location"
              description="Off keeps everything local with zero location or weather requests."
              checked={settings.provideLocation}
              onChange={(checked) => onUpdate({ provideLocation: checked })}
            />

            {!settings.provideLocation ? (
              <div className="space-y-2.5">
                <label className="block space-y-1 px-1">
                  <span className="block chatcn-text-12 font-medium text-chatcn-fg-muted">
                    Header label (optional)
                  </span>
                  <input
                    type="text"
                    value={settings.customLabel}
                    placeholder="Leave blank for live time"
                    onChange={(e) => onUpdate({ customLabel: e.target.value })}
                    className={INPUT_CLASS}
                  />
                </label>
                {renderManualWeatherControls("Offline sky & temperature")}
              </div>
            ) : (
              <div className="space-y-2.5">
                <Segmented
                  ariaLabel="Location source"
                  value={settings.locationMode}
                  onChange={(mode) => onUpdate({ locationMode: mode })}
                  options={[
                    { value: "manual", label: "Manual city" },
                    { value: "auto", label: "Auto (GPS)" },
                  ]}
                />

                {settings.locationMode === "auto" ? (
                  <div className="flex items-center justify-between gap-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
                    <div className="min-w-0">
                      <div className="truncate chatcn-text-13 font-medium">
                        {cachedForecast?.source === "auto"
                          ? cachedForecast.locationName
                          : "Browser geolocation"}
                      </div>
                      <div className="chatcn-text-12 text-chatcn-fg-subtle">
                        Uses coordinates locally on request.
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={onDetectLocation}
                      disabled={isLoadingWeather}
                    >
                      <LocateFixed />
                      Locate
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
                    <div className="flex items-center gap-1.5">
                      <div className="relative flex-1">
                        <Search className="pointer-events-none absolute top-1/2 left-2 size-3 -translate-y-1/2 text-chatcn-fg-faint" />
                        <input
                          type="text"
                          value={cityQuery}
                          placeholder={`e.g. Agra, Noida, Rishikesh (${settings.manualLocation.name})`}
                          onChange={(e) => {
                            setCityQuery(e.target.value)
                            setOnlineResults([])
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && isOnline && cityQuery.trim().length >= 2) {
                              void handleOnlineCitySearch()
                            }
                          }}
                          className={cn(INPUT_CLASS, "pl-6")}
                        />
                      </div>
                      <Button
                        size="xs"
                        variant="outline"
                        disabled={!isOnline || searchingOnline || cityQuery.trim().length < 2}
                        onClick={() => void handleOnlineCitySearch()}
                        title="Search Open-Meteo geocoding (online)"
                      >
                        {searchingOnline ? "…" : "Search"}
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {cityList.map((city) => {
                        const selected =
                          city.name === settings.manualLocation.name &&
                          Math.abs(city.lat - settings.manualLocation.lat) < 0.05
                        return (
                          <button
                            key={`${city.name}-${city.lat.toFixed(2)}`}
                            type="button"
                            onClick={() => handleSelectCity(city)}
                            className={cn(
                              "chatcn-focus inline-flex items-center gap-1 rounded-full border px-2 py-0.5 chatcn-text-12 transition-colors",
                              selected
                                ? "border-chatcn-primary bg-chatcn-primary text-chatcn-primary-fg"
                                : "border-chatcn-border bg-chatcn-card text-chatcn-fg hover:bg-chatcn-fill-hover",
                            )}
                          >
                            <MapPin className="size-2.5" />
                            {city.name}
                            {city.country ? (
                              <span className="opacity-65">{city.country}</span>
                            ) : null}
                          </button>
                        )
                      })}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                      <label className="space-y-0.5">
                        <span className="block chatcn-text-12 text-chatcn-fg-subtle">Label</span>
                        <input
                          type="text"
                          value={settings.manualLocation.name}
                          onChange={(e) =>
                            onUpdate({
                              manualLocation: {
                                ...settings.manualLocation,
                                name: e.target.value,
                              },
                            })
                          }
                          className={INPUT_CLASS}
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="block chatcn-text-12 text-chatcn-fg-subtle">Lat</span>
                        <input
                          type="number"
                          step="0.01"
                          value={settings.manualLocation.lat}
                          onChange={(e) =>
                            onUpdate({
                              manualLocation: {
                                ...settings.manualLocation,
                                lat: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className={cn(INPUT_CLASS, "tabular-nums")}
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="block chatcn-text-12 text-chatcn-fg-subtle">Lon</span>
                        <input
                          type="number"
                          step="0.01"
                          value={settings.manualLocation.lon}
                          onChange={(e) =>
                            onUpdate({
                              manualLocation: {
                                ...settings.manualLocation,
                                lon: Number(e.target.value) || 0,
                              },
                            })
                          }
                          className={cn(INPUT_CLASS, "tabular-nums")}
                        />
                      </label>
                    </div>
                  </div>
                )}

                <ToggleRow
                  label="Show location name"
                  description="Hide to show only time or your custom label."
                  checked={settings.showLocationName}
                  onChange={(checked) => onUpdate({ showLocationName: checked })}
                />

                <ToggleRow
                  label="Live forecast (cached offline)"
                  description="Uses Open-Meteo (no key) and saves locally for offline use."
                  checked={settings.liveWeather}
                  onChange={(checked) => onUpdate({ liveWeather: checked })}
                />

                {activeScene ? (
                  <div className="flex items-center justify-between gap-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 truncate chatcn-text-12 font-medium text-chatcn-fg">
                        <Mountain className="size-3 shrink-0 text-chatcn-fg-muted" />
                        <span className="truncate">{activeScene.scene.name}</span>
                      </div>
                      <div className="truncate chatcn-text-12 text-chatcn-fg-subtle">
                        {activeScene.scene.subtitle}
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-chatcn-card px-2 py-0.5 chatcn-text-12 text-chatcn-fg-muted">
                      {activeScene.source === "manual" ? "Pinned" : "Auto"}
                    </span>
                  </div>
                ) : null}

                {settings.liveWeather ? (
                  <div className="flex items-center justify-between gap-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset px-2.5 py-2">
                    <div className="min-w-0">
                      <div className="truncate chatcn-text-12 text-chatcn-fg">
                        {weatherError
                          ? weatherError
                          : cachedForecast
                            ? `Cached ${formatRelativeTime(cachedForecast.fetchedAt)} · ${cachedForecast.locationName}`
                            : "No cached forecast yet"}
                      </div>
                      <div className="chatcn-text-12 text-chatcn-fg-subtle">
                        Works offline once fetched.
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={onRefreshWeather}
                      disabled={isLoadingWeather || !isOnline}
                    >
                      <RefreshCw className={cn(isLoadingWeather && "chatcn-spin")} />
                      {isLoadingWeather ? "…" : "Sync"}
                    </Button>
                  </div>
                ) : (
                  renderManualWeatherControls("Manual sky & temperature")
                )}
              </div>
            )}
          </>
        ) : null}

        {tab === "window" ? (
          isDesktop ? (
            <>
              <ToggleRow
                label="Always on top"
                description={
                  IS_MAC
                    ? "Keep the floating widget above other macOS windows and Spaces."
                    : "Keep the floating widget above all other Windows apps."
                }
                checked={settings.alwaysOnTop}
                onChange={(checked) => {
                  onUpdate({ alwaysOnTop: checked })
                  void desktopSetAlwaysOnTop(checked)
                }}
              />

              <ToggleRow
                label="Lock position & size"
                description="Prevent accidental moves or resizing while still scrubbing hours."
                checked={settings.lockPosition}
                onChange={(checked) => {
                  onUpdate({ lockPosition: checked })
                  void desktopSetLockPosition(checked)
                }}
              />

              <ToggleRow
                label={IS_MAC ? "Click-through mode (Ctrl+Opt+W)" : "Click-through mode (Ctrl+Alt+W)"}
                description={
                  IS_MAC
                    ? "Let clicks pass through to apps underneath. Press Ctrl+Opt+W or use Menu Bar to restore."
                    : "Let mouse clicks pass through to apps underneath. Press Ctrl+Alt+W or use Tray to restore."
                }
                checked={settings.clickThrough}
                onChange={(checked) => {
                  onUpdate({ clickThrough: checked })
                  void desktopSetClickThrough(checked)
                }}
              />

              <ToggleRow
                label={IS_MAC ? "Auto-start on macOS login" : "Auto-start on Windows login"}
                description={
                  IS_MAC
                    ? "Registers a per-user LaunchAgent in Login Items (no admin rights needed)."
                    : "Adds a per-user startup entry (no admin rights needed)."
                }
                checked={settings.autoStart}
                onChange={(checked) => {
                  onUpdate({ autoStart: checked })
                  void desktopSyncAutostart(checked)
                }}
              />

              <ToggleRow
                label="Remember position & monitor"
                description="Restores previous coordinates safely on connected monitors."
                checked={settings.rememberPosition}
                onChange={(checked) => onUpdate({ rememberPosition: checked })}
              />

              <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
                <div className="flex items-center justify-between">
                  <span className="chatcn-text-12 font-medium text-chatcn-fg-muted">
                    Widget size (aspect-locked)
                  </span>
                  <span className="chatcn-text-12 tabular-nums text-chatcn-fg">
                    {settings.desktopCardWidth} px
                  </span>
                </div>
                <input
                  type="range"
                  min={224}
                  max={483}
                  step={4}
                  disabled={settings.lockPosition}
                  value={settings.desktopCardWidth}
                  onChange={(e) => {
                    const width = Number(e.target.value)
                    onUpdate({ desktopCardWidth: width })
                    void desktopSetAspectSize(width)
                  }}
                  className="w-full accent-neutral-900 disabled:opacity-50 dark:accent-neutral-100"
                  aria-label="Desktop widget size"
                />
                <div className="chatcn-text-12 text-chatcn-fg-subtle">
                  {IS_MAC
                    ? "Move anytime via top drag pill, Option+Drag, or right-click menu."
                    : "Move anytime via top drag pill, Alt+Drag, or right-click menu."}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 px-1">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void desktopHideToTray()}
                  className="flex-1"
                >
                  <EyeOff />
                  {IS_MAC ? "Hide to menu bar" : "Hide to tray"}
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void desktopResetPosition()}
                  className="flex-1"
                >
                  <RotateCcw />
                  Reset position
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
                <ToggleRow
                  label="Borderless widget on pages"
                  description="Transparent rounded card & dithered shadow over browser tabs—no square box and no Brave top bar."
                  checked={settings.pageWidgetEnabled}
                  onChange={() => onTogglePageWidget()}
                />
                {settings.pageWidgetEnabled ? (
                  <div className="space-y-2 border-t border-chatcn-border pt-2">
                    <div className="flex items-center justify-between px-1">
                      <span className="chatcn-text-12 text-chatcn-fg-subtle">Widget width</span>
                      <span className="chatcn-text-12 tabular-nums text-chatcn-fg">
                        {settings.pageWidgetWidth} px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={224}
                      max={440}
                      step={4}
                      value={settings.pageWidgetWidth}
                      onChange={(e) => onUpdate({ pageWidgetWidth: Number(e.target.value) })}
                      className="w-full accent-neutral-900 dark:accent-neutral-100"
                      aria-label="Page widget width"
                    />
                    <div className="flex justify-end">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => onUpdate({ pageWidgetPos: null, pageWidgetWidth: 320 })}
                      >
                        Reset widget spot
                      </Button>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <div className="px-2 chatcn-text-12 font-medium text-chatcn-fg-muted">
                  Desktop window stacking
                </div>
                <Segmented
                  ariaLabel="Window stacking behavior"
                  value={settings.windowStacking}
                  onChange={(mode) => onUpdate({ windowStacking: mode })}
                  options={[
                    { value: "normal", label: "Allow windows over" },
                    { value: "always-on-top", label: "Stick on top" },
                  ]}
                />
                <div className="px-2 chatcn-text-12 text-chatcn-fg-subtle">
                  {settings.windowStacking === "always-on-top"
                    ? isPipSupported
                      ? "Desktop/PiP windows keep Brave's native title bar for security. Use the borderless page widget above for a frameless look inside the browser."
                      : "Your browser doesn't expose Document Picture-in-Picture; falling back to a floating popup window."
                    : "Standalone popup window stays open across desktop apps with Brave's minimal title bar."}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 px-1">
                {viewMode === "popup" ? (
                  <Button size="sm" variant="solid" onClick={onOpenFloatingWindow} className="flex-1">
                    <Pin />
                    {settings.windowStacking === "always-on-top"
                      ? "Open & pin on top"
                      : "Pop out floating window"}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant={isPipOpen ? "outline" : "solid"}
                    onClick={onTogglePin}
                    disabled={!isPipSupported}
                    className="flex-1"
                  >
                    <Pin />
                    {isPipOpen ? "Unpin back to window" : "Pin on top of everything"}
                  </Button>
                )}
              </div>

              <div className="h-px bg-chatcn-border" />

              <ToggleRow
                label="Auto-start with browser"
                description="Opens the floating widget automatically when Chrome or Brave starts."
                checked={settings.autoStart}
                onChange={(checked) => onUpdate({ autoStart: checked })}
              />

              <ToggleRow
                label="Remember previous position"
                description="Saves screen position and size whenever you move or resize it."
                checked={settings.rememberPosition}
                onChange={(checked) => onUpdate({ rememberPosition: checked })}
              />

              <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
                <div className="flex items-center justify-between">
                  <span className="chatcn-text-12 font-medium text-chatcn-fg-muted">
                    Manual position & size (px)
                  </span>
                  {boundsFeedback ? (
                    <span className="inline-flex items-center gap-1 chatcn-text-12 text-chatcn-green">
                      <Check className="size-3" />
                      {boundsFeedback}
                    </span>
                  ) : null}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <label className="space-y-0.5">
                    <span className="block chatcn-text-12 text-chatcn-fg-subtle">X (left)</span>
                    <input
                      type="number"
                      value={boundsDraft.left}
                      onChange={(e) =>
                        setBoundsDraft((prev) => ({ ...prev, left: Number(e.target.value) || 0 }))
                      }
                      className={cn(INPUT_CLASS, "tabular-nums")}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="block chatcn-text-12 text-chatcn-fg-subtle">Y (top)</span>
                    <input
                      type="number"
                      value={boundsDraft.top}
                      onChange={(e) =>
                        setBoundsDraft((prev) => ({ ...prev, top: Number(e.target.value) || 0 }))
                      }
                      className={cn(INPUT_CLASS, "tabular-nums")}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="block chatcn-text-12 text-chatcn-fg-subtle">Width</span>
                    <input
                      type="number"
                      min={260}
                      value={boundsDraft.width}
                      onChange={(e) =>
                        setBoundsDraft((prev) => ({ ...prev, width: Number(e.target.value) || 260 }))
                      }
                      className={cn(INPUT_CLASS, "tabular-nums")}
                    />
                  </label>
                  <label className="space-y-0.5">
                    <span className="block chatcn-text-12 text-chatcn-fg-subtle">Height</span>
                    <input
                      type="number"
                      min={230}
                      value={boundsDraft.height}
                      onChange={(e) =>
                        setBoundsDraft((prev) => ({ ...prev, height: Number(e.target.value) || 230 }))
                      }
                      className={cn(INPUT_CLASS, "tabular-nums")}
                    />
                  </label>
                </div>
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  <Button
                    size="xs"
                    variant="outline"
                    onClick={async () => {
                      const captured = await onCaptureBounds()
                      if (captured) {
                        setBoundsDraft(captured)
                        flashBoundsNote("Saved")
                      } else {
                        flashBoundsNote("Open window first")
                      }
                    }}
                  >
                    Use current
                  </Button>
                  <Button
                    size="xs"
                    variant="solid"
                    onClick={async () => {
                      const ok = await onApplyBounds(boundsDraft)
                      flashBoundsNote(ok ? "Applied" : "Saved")
                    }}
                  >
                    Apply & save
                  </Button>
                  <Button
                    size="xs"
                    variant="ghost"
                    onClick={async () => {
                      await onResetBounds()
                      setBoundsDraft({
                        left: 100,
                        top: 100,
                        width: DEFAULT_WINDOW_SIZE.width,
                        height: DEFAULT_WINDOW_SIZE.height,
                      })
                      flashBoundsNote("Reset")
                    }}
                  >
                    Reset
                  </Button>
                </div>
              </div>
            </>
          )
        ) : null}

        {tab === "display" ? (
          <>
            <div className="space-y-1.5 px-1">
              <div className="flex items-center gap-1.5 chatcn-text-12 font-medium text-chatcn-fg-muted">
                <Clock3 className="size-3.5" />
                Clock format
              </div>
              <Segmented
                ariaLabel="Clock format"
                value={settings.clock}
                onChange={(clock) => onUpdate({ clock })}
                options={[
                  { value: 12, label: "12-hour" },
                  { value: 24, label: "24-hour" },
                ]}
              />
            </div>

            <div className="space-y-1.5 px-1">
              <div className="chatcn-text-12 font-medium text-chatcn-fg-muted">Display focus mode</div>
              <Segmented
                ariaLabel="Display focus mode"
                value={settings.displayFocus}
                onChange={(displayFocus: DisplayFocusMode) => onUpdate({ displayFocus })}
                options={[
                  { value: "weather", label: "Weather focus" },
                  { value: "clock", label: "Clock focus" },
                ]}
              />
            </div>

            <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
              <div className="flex items-center justify-between">
                <span className="chatcn-text-12 font-medium text-chatcn-fg-muted">
                  Widget opacity
                </span>
                <span className="chatcn-text-12 tabular-nums text-chatcn-fg">
                  {settings.widgetOpacity}%{" "}
                  <span className="text-chatcn-fg-subtle">
                    ({settings.widgetOpacity === 100
                      ? "Opaque"
                      : settings.widgetOpacity === 0
                        ? "Transparent"
                        : "Translucent"})
                  </span>
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={settings.widgetOpacity}
                onChange={(e) => onUpdate({ widgetOpacity: Number(e.target.value) })}
                className="w-full accent-neutral-900 dark:accent-neutral-100"
                aria-label="Widget opacity"
              />
              <div className="chatcn-text-12 text-chatcn-fg-subtle">
                0% is fully transparent; 100% is solid opaque. Settings always stays readable.
              </div>
            </div>

            <div className="space-y-1.5 px-1">
              <div className="chatcn-text-12 font-medium text-chatcn-fg-muted">Appearance</div>
              <Segmented
                ariaLabel="Settings theme appearance"
                value={settings.theme}
                onChange={(theme: ThemePreference) => onUpdate({ theme })}
                options={[
                  { value: "system", label: "Auto" },
                  { value: "dark", label: "Dark" },
                  { value: "light", label: "Light" },
                ]}
              />
            </div>

            <div className="space-y-1.5 px-1">
              <div className="chatcn-text-12 font-medium text-chatcn-fg-muted">Temperature unit</div>
              <Segmented
                ariaLabel="Temperature unit"
                value={settings.unit}
                onChange={(unit) => onUpdate({ unit })}
                options={[
                  { value: "C", label: "Celsius (°C)" },
                  { value: "F", label: "Fahrenheit (°F)" },
                ]}
              />
            </div>

            <div className="space-y-1.5 px-1">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 chatcn-text-12 font-medium text-chatcn-fg-muted">
                  <Mountain className="size-3.5" />
                  Background pixel scene
                </div>
                {settings.scenePreference !== "auto" ? (
                  <button
                    type="button"
                    onClick={() => onUpdate({ scenePreference: "auto" })}
                    className="cursor-pointer chatcn-text-12 text-chatcn-fg-muted underline-offset-2 hover:text-chatcn-fg hover:underline"
                  >
                    Use Auto
                  </button>
                ) : null}
              </div>
              <select
                value={settings.scenePreference}
                onChange={(e) => onUpdate({ scenePreference: e.target.value })}
                className={INPUT_CLASS}
                aria-label="Background pixel scene"
              >
                <option value="auto">
                  Auto (match city, landmark or climate)
                </option>
                {(Object.keys(SCENE_CATEGORY_LABELS) as SceneCategory[]).map((cat) => {
                  const items = SCENE_CATALOG.filter((s) => s.category === cat)
                  if (!items.length) return null
                  return (
                    <optgroup key={cat} label={SCENE_CATEGORY_LABELS[cat]}>
                      {items.map((scene) => (
                        <option key={scene.id} value={scene.id}>
                          {scene.name}
                        </option>
                      ))}
                    </optgroup>
                  )
                })}
              </select>
              {activeScene ? (
                <div className="chatcn-text-12 text-chatcn-fg-subtle">
                  Active: {activeScene.scene.name} — {activeScene.scene.subtitle}
                </div>
              ) : null}
            </div>

            <ToggleRow
              label="Show seconds"
              description="Displays seconds in the live time readout."
              checked={settings.showSeconds}
              onChange={(checked) => onUpdate({ showSeconds: checked })}
            />

            {!isDesktop ? (
              <ToggleRow
                label="Show colored ground"
                description="Adds the outer colored backdrop around the rounded card."
                checked={settings.showGround}
                onChange={(checked) => onUpdate({ showGround: checked })}
              />
            ) : null}

            <ToggleRow
              label="Follow current time"
              description="Keeps the hour marker synced with your system clock."
              checked={settings.followCurrentTime}
              onChange={(checked) => onUpdate({ followCurrentTime: checked })}
            />

            {isDesktop ? (
              <div className="space-y-2 rounded-chatcn-lg border border-chatcn-border bg-chatcn-inset p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="chatcn-text-12 font-medium text-chatcn-fg">
                      App Updates (v{appVersion})
                    </div>
                    <div className="chatcn-text-12 text-chatcn-fg-subtle">
                      Manual only—never checks in the background.
                    </div>
                  </div>
                  <Button
                    size="xs"
                    variant="outline"
                    disabled={updateState === "checking" || updateState === "installing"}
                    onClick={() => void handleCheckUpdates()}
                  >
                    <RefreshCw className={cn(updateState === "checking" && "chatcn-spin")} />
                    {updateState === "checking" ? "Checking…" : "Check for updates"}
                  </Button>
                </div>

                {updateMessage ? (
                  <div
                    className={cn(
                      "chatcn-text-12",
                      updateState === "error" ? "text-chatcn-red" : "text-chatcn-fg-muted",
                    )}
                  >
                    {updateMessage}
                  </div>
                ) : null}

                {updateState === "available" && pendingUpdateRef.current ? (
                  <div className="space-y-2 pt-0.5">
                    {pendingUpdateRef.current.notes ? (
                      <div className="max-h-16 overflow-y-auto rounded-chatcn-sm bg-chatcn-card px-2 py-1 chatcn-text-12 text-chatcn-fg-subtle">
                        {pendingUpdateRef.current.notes}
                      </div>
                    ) : null}
                    <Button
                      size="sm"
                      variant="solid"
                      onClick={() => void handleDownloadAndInstallUpdate()}
                      className="w-full"
                    >
                      <Download />
                      Download & install update (v{pendingUpdateRef.current.version})
                    </Button>
                  </div>
                ) : null}

                {updateState === "installing" ? (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-chatcn-fill-hover">
                    <div
                      className="h-full bg-chatcn-primary transition-all duration-150"
                      style={{ width: `${updateProgress ?? 30}%` }}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            <div className="space-y-2 border-t border-chatcn-border pt-2">
              <div className="flex flex-wrap gap-1.5">
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    onResetAll()
                    flashBoundsNote("Defaults restored")
                  }}
                >
                  <RotateCcw />
                  Reset defaults ({DEFAULT_SETTINGS.unit}°, {DEFAULT_SETTINGS.clock}h)
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  onClick={() => {
                    if (!wipeConfirm) {
                      setWipeConfirm(true)
                      window.setTimeout(() => setWipeConfirm(false), 3500)
                      return
                    }
                    setWipeConfirm(false)
                    void onWipeLocalData()
                  }}
                  className={cn(wipeConfirm && "border-chatcn-red-border text-chatcn-red")}
                >
                  <Trash2 />
                  {wipeConfirm ? "Click again to wipe" : "Reset & wipe data"}
                </Button>
              </div>
            </div>
          </>
        ) : null}
      </div>

      <div className="border-t border-chatcn-border px-3 py-1.5 chatcn-text-12 text-chatcn-fg-subtle">
        {isDesktop
          ? IS_MAC
            ? "Zero telemetry. Local files stored in ~/Library/Application Support/dev.minimalclock.pixelweather."
            : "Zero telemetry. Settings stored locally in %APPDATA%\\dev.minimalclock.pixelweather."
          : "All preferences and cached forecasts stay locally in your browser."}
      </div>
    </div>
  )
}
