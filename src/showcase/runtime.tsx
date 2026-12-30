import { useEffect, useState } from "react"
import { createRoot } from "react-dom/client"
import { PixelWeather, type PixelWeatherHour } from "@/components/ui/chatcn/pixel-weather"
import { SCENE_CATALOG, SCENE_CATEGORY_LABELS } from "@/lib/scenes"
import type { ClockFormat, DisplayFocusMode, TempUnit, WeatherCondition } from "@/lib/settings"
import { buildManualForecast, formatClockParts, toPixelWeatherHours } from "@/lib/weather"

export interface ShowcaseWidgetState {
  location: string
  sceneId: string
  tempC: number
  condition: WeatherCondition
  intensity: number
  hour: number
  unit: TempUnit
  clock: ClockFormat
  focusMode: DisplayFocusMode
  clockHours: string
  clockMeridiem: string
  clockSeconds: string
  opacity: number
  paused?: boolean
  sunrise?: string
  sunset?: string
  onUserHourChange?: (hour: number) => void
}

function buildHourly(state: ShowcaseWidgetState): {
  hourly: PixelWeatherHour[]
  sunrise: string
  sunset: string
} {
  const { hourly, sunrise, sunset } = buildManualForecast({
    tempC: state.tempC,
    condition: state.condition,
    intensity: state.intensity,
    sunrise: state.sunrise ?? "06:12",
    sunset: state.sunset ?? "19:48",
    autoCondition: true,
  })
  return {
    hourly: toPixelWeatherHours(hourly, state.unit),
    sunrise,
    sunset,
  }
}

function ShowcaseWidget({
  initial,
  registerUpdate,
}: {
  initial: ShowcaseWidgetState
  registerUpdate: (fn: (next: Partial<ShowcaseWidgetState>) => void) => void
}) {
  const [state, setState] = useState<ShowcaseWidgetState>(initial)

  useEffect(() => {
    registerUpdate((next) => {
      setState((prev) => ({ ...prev, ...next }))
    })
  }, [registerUpdate])

  const { hourly, sunrise, sunset } = buildHourly(state)

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        opacity: Math.max(0.05, Math.min(1, state.opacity)),
        transition: "opacity 160ms ease",
      }}
    >
      <PixelWeather
        location={state.location}
        hourly={hourly}
        unit={state.unit}
        sunrise={sunrise}
        sunset={sunset}
        hour={state.hour}
        clock={state.clock}
        ground={false}
        sceneId={state.sceneId}
        focusMode={state.focusMode}
        clockHours={state.clockHours}
        clockMeridiem={state.clockMeridiem}
        clockSeconds={state.clockSeconds}
        paused={Boolean(state.paused)}
        onHourChange={(nextHour) => {
          state.onUserHourChange?.(nextHour)
        }}
      />
    </div>
  )
}

function mount(container: HTMLElement, initialState: ShowcaseWidgetState) {
  let updater: ((next: Partial<ShowcaseWidgetState>) => void) | null = null
  const pending: Partial<ShowcaseWidgetState>[] = []

  const root = createRoot(container)
  root.render(
    <ShowcaseWidget
      initial={initialState}
      registerUpdate={(fn) => {
        updater = fn
        if (pending.length > 0) {
          for (const patch of pending.splice(0)) fn(patch)
        }
      }}
    />,
  )

  return {
    update(next: Partial<ShowcaseWidgetState>) {
      if (updater) updater(next)
      else pending.push(next)
    },
    unmount() {
      root.unmount()
    },
  }
}

function formatClockForHour(hourFloat: number, clock: ClockFormat, showSeconds = false) {
  const clamped = ((hourFloat % 24) + 24) % 24
  const h = Math.floor(clamped)
  const totalSec = Math.round((clamped - h) * 3600)
  const m = Math.floor(totalSec / 60) % 60
  const s = totalSec % 60
  const fakeDate = new Date(2026, 0, 1, h, m, s)
  return formatClockParts(fakeDate, clock, showSeconds)
}

const showcaseApi = {
  mount,
  scenes: SCENE_CATALOG.map((scene) => ({
    id: scene.id,
    name: scene.name,
    region: scene.region,
    country: scene.country,
    category: scene.category,
    categoryLabel: SCENE_CATEGORY_LABELS[scene.category],
    urban: scene.urban,
    subtitle: scene.subtitle,
  })),
  formatClockForHour,
}

;(window as unknown as { PixelWeatherShowcase: typeof showcaseApi }).PixelWeatherShowcase = showcaseApi
