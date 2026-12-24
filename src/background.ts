import {
  DEFAULT_WINDOW_SIZE,
  FLOATING_WINDOW_ID_KEY,
  loadSettings,
  normalizeBounds,
  patchSettings,
  SETTINGS_KEY,
  type AppSettings,
  type WindowBounds,
} from "./lib/settings"

const ALARM_REFRESH = "pixel-weather-refresh"

type BgMessage =
  | { type: "OPEN_FLOATING_WINDOW"; autoPin?: boolean; bounds?: WindowBounds | null }
  | { type: "CLOSE_FLOATING_WINDOW" }
  | { type: "GET_FLOATING_STATE" }
  | { type: "APPLY_BOUNDS"; bounds: WindowBounds }
  | { type: "SAVE_WINDOW_BOUNDS"; windowId?: number }
  | { type: "RESET_BOUNDS" }
  | { type: "SET_WINDOW_STATE"; windowId?: number; state: "minimized" | "normal"; focused?: boolean }
  | { type: "SYNC_PAGE_WIDGET"; enabled: boolean }
  | { type: "HIDE_PAGE_WIDGET" }

let boundsSaveTimer: ReturnType<typeof setTimeout> | null = null

async function getTrackedWindowId(): Promise<number | null> {
  const data = await chrome.storage.local.get(FLOATING_WINDOW_ID_KEY)
  const id = data[FLOATING_WINDOW_ID_KEY]
  return typeof id === "number" ? id : null
}

async function setTrackedWindowId(id: number | null): Promise<void> {
  if (id === null) {
    await chrome.storage.local.remove(FLOATING_WINDOW_ID_KEY)
  } else {
    await chrome.storage.local.set({ [FLOATING_WINDOW_ID_KEY]: id })
  }
}

async function findExistingFloatingWindow(): Promise<chrome.windows.Window | null> {
  const trackedId = await getTrackedWindowId()
  if (trackedId !== null) {
    try {
      const win = await chrome.windows.get(trackedId)
      if (win && win.id !== undefined) return win
    } catch {
      await setTrackedWindowId(null)
    }
  }
  return null
}

async function persistWindowBounds(win: chrome.windows.Window): Promise<WindowBounds | null> {
  if (win.state === "minimized" || win.state === "fullscreen" || win.state === "maximized") {
    return null
  }
  const bounds = normalizeBounds({
    left: win.left,
    top: win.top,
    width: win.width,
    height: win.height,
  })
  if (!bounds) return null
  await patchSettings({ savedBounds: bounds })
  return bounds
}

async function syncPageWidgetAcrossTabs(enabled: boolean): Promise<void> {
  if (!chrome.scripting || !chrome.tabs) return
  let tabs: chrome.tabs.Tab[] = []
  try {
    tabs = await chrome.tabs.query({})
  } catch {
    return
  }

  for (const tab of tabs) {
    if (!tab.id || !tab.url || (!tab.url.startsWith("http://") && !tab.url.startsWith("https://"))) {
      continue
    }
    try {
      if (enabled) {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ["content.js"],
        })
      } else {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            const win = window as Window & { __pwWidgetCleanup?: () => void }
            win.__pwWidgetCleanup?.()
            document.getElementById("pixel-weather-clock-host")?.remove()
          },
        })
      }
    } catch {
      // Ignore restricted or unloaded tabs.
    }
  }
}

async function openOrFocusFloatingWindow(options?: {
  autoPin?: boolean
  bounds?: WindowBounds | null
}): Promise<{ windowId: number | null; reused: boolean }> {
  const settings = await loadSettings()
  const existing = await findExistingFloatingWindow()
  const targetBounds = normalizeBounds(
    options?.bounds ?? (settings.rememberPosition ? settings.savedBounds : null),
  )

  if (existing && existing.id !== undefined) {
    const updateInfo: chrome.windows.UpdateInfo = { focused: true }
    if (existing.state === "minimized") {
      updateInfo.state = "normal"
    }
    if (options?.bounds && targetBounds) {
      updateInfo.left = targetBounds.left
      updateInfo.top = targetBounds.top
      updateInfo.width = targetBounds.width
      updateInfo.height = targetBounds.height
    }
    await chrome.windows.update(existing.id, updateInfo)
    return { windowId: existing.id, reused: true }
  }

  const query = options?.autoPin ? "mode=window&pin=1" : "mode=window"
  const url = chrome.runtime.getURL(`index.html?${query}`)
  const width = targetBounds?.width ?? DEFAULT_WINDOW_SIZE.width
  const height = targetBounds?.height ?? DEFAULT_WINDOW_SIZE.height

  let created: chrome.windows.Window
  try {
    created = await chrome.windows.create({
      url,
      type: "popup",
      focused: true,
      width,
      height,
      ...(targetBounds ? { left: targetBounds.left, top: targetBounds.top } : {}),
    })
  } catch {
    created = await chrome.windows.create({
      url,
      type: "popup",
      focused: true,
      width: DEFAULT_WINDOW_SIZE.width,
      height: DEFAULT_WINDOW_SIZE.height,
    })
  }

  const id = created.id ?? null
  await setTrackedWindowId(id)
  return { windowId: id, reused: false }
}

async function syncRefreshAlarm(): Promise<void> {
  const settings = await loadSettings()
  await chrome.alarms.clear(ALARM_REFRESH)
  if (settings.provideLocation && settings.liveWeather && settings.refreshIntervalMin > 0) {
    chrome.alarms.create(ALARM_REFRESH, {
      periodInMinutes: Math.max(10, settings.refreshIntervalMin),
    })
  }
}

chrome.runtime.onInstalled.addListener(async () => {
  const settings = await loadSettings()
  await syncRefreshAlarm()
  await syncPageWidgetAcrossTabs(settings.pageWidgetEnabled)
})

chrome.runtime.onStartup.addListener(async () => {
  const settings = await loadSettings()
  await syncRefreshAlarm()
  if (settings.autoStart) {
    await openOrFocusFloatingWindow({
      autoPin: settings.windowStacking === "always-on-top",
    })
  }
})

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local" || !changes[SETTINGS_KEY]) return
  void syncRefreshAlarm()
  const prev = changes[SETTINGS_KEY].oldValue as Partial<AppSettings> | undefined
  const next = changes[SETTINGS_KEY].newValue as Partial<AppSettings> | undefined
  if (Boolean(prev?.pageWidgetEnabled) !== Boolean(next?.pageWidgetEnabled)) {
    void syncPageWidgetAcrossTabs(Boolean(next?.pageWidgetEnabled))
  }
})

chrome.windows.onRemoved.addListener(async (windowId) => {
  const trackedId = await getTrackedWindowId()
  if (trackedId === windowId) {
    await setTrackedWindowId(null)
  }
})

if (chrome.windows.onBoundsChanged) {
  chrome.windows.onBoundsChanged.addListener((win) => {
    if (win.id === undefined) return
    const changedId = win.id
    if (boundsSaveTimer) clearTimeout(boundsSaveTimer)
    boundsSaveTimer = setTimeout(async () => {
      const trackedId = await getTrackedWindowId()
      if (trackedId !== changedId) return
      const settings = await loadSettings()
      if (!settings.rememberPosition) return
      try {
        const fresh = await chrome.windows.get(changedId)
        await persistWindowBounds(fresh)
      } catch {
        // Window may already be closed.
      }
    }, 350)
  })
}

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_REFRESH) return
  chrome.runtime.sendMessage({ type: "TRIGGER_WEATHER_REFRESH" }).catch(() => {})
})

chrome.runtime.onMessage.addListener((message: BgMessage, sender, sendResponse) => {
  void (async () => {
    try {
      switch (message.type) {
        case "OPEN_FLOATING_WINDOW": {
          const res = await openOrFocusFloatingWindow({
            autoPin: message.autoPin,
            bounds: message.bounds,
          })
          sendResponse({ ok: true, ...res })
          break
        }
        case "CLOSE_FLOATING_WINDOW": {
          const existing = await findExistingFloatingWindow()
          if (existing && existing.id !== undefined) {
            await chrome.windows.remove(existing.id)
          }
          await setTrackedWindowId(null)
          sendResponse({ ok: true })
          break
        }
        case "GET_FLOATING_STATE": {
          const existing = await findExistingFloatingWindow()
          sendResponse({ ok: true, open: Boolean(existing), windowId: existing?.id ?? null })
          break
        }
        case "SET_WINDOW_STATE": {
          const id = message.windowId ?? sender.tab?.windowId ?? (await getTrackedWindowId())
          if (id === null) {
            sendResponse({ ok: false })
            break
          }
          await chrome.windows.update(id, {
            state: message.state,
            ...(typeof message.focused === "boolean" ? { focused: message.focused } : {}),
          })
          sendResponse({ ok: true })
          break
        }
        case "SYNC_PAGE_WIDGET": {
          await syncPageWidgetAcrossTabs(message.enabled)
          sendResponse({ ok: true })
          break
        }
        case "HIDE_PAGE_WIDGET": {
          await patchSettings({ pageWidgetEnabled: false })
          await syncPageWidgetAcrossTabs(false)
          sendResponse({ ok: true })
          break
        }
        case "APPLY_BOUNDS": {
          const bounds = normalizeBounds(message.bounds)
          if (!bounds) {
            sendResponse({ ok: false, error: "Invalid bounds" })
            break
          }
          await patchSettings({ savedBounds: bounds })
          const existing = await findExistingFloatingWindow()
          if (existing && existing.id !== undefined) {
            await chrome.windows.update(existing.id, {
              left: bounds.left,
              top: bounds.top,
              width: bounds.width,
              height: bounds.height,
            })
          }
          sendResponse({ ok: true, bounds })
          break
        }
        case "SAVE_WINDOW_BOUNDS": {
          const id = message.windowId ?? (await getTrackedWindowId())
          if (id === null) {
            sendResponse({ ok: false, error: "No floating window open" })
            break
          }
          const win = await chrome.windows.get(id)
          const bounds = await persistWindowBounds(win)
          sendResponse({ ok: Boolean(bounds), bounds })
          break
        }
        case "RESET_BOUNDS": {
          await patchSettings({ savedBounds: null })
          const existing = await findExistingFloatingWindow()
          if (existing && existing.id !== undefined) {
            await chrome.windows.update(existing.id, {
              width: DEFAULT_WINDOW_SIZE.width,
              height: DEFAULT_WINDOW_SIZE.height,
            })
          }
          sendResponse({ ok: true })
          break
        }
        default:
          sendResponse({ ok: false, error: "Unknown message" })
      }
    } catch (error) {
      sendResponse({ ok: false, error: error instanceof Error ? error.message : String(error) })
    }
  })()
  return true
})
