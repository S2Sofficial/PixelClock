import { getVersion } from "@tauri-apps/api/app"
import { invoke } from "@tauri-apps/api/core"
import { emit, listen } from "@tauri-apps/api/event"
import { getCurrentWindow, PhysicalSize } from "@tauri-apps/api/window"
import { relaunch } from "@tauri-apps/plugin-process"
import { LazyStore } from "@tauri-apps/plugin-store"
import { check, type Update } from "@tauri-apps/plugin-updater"

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window
}

export interface DesktopUpdateHandle {
  version: string
  currentVersion: string
  notes?: string
  install: (onProgress: (percent: number | null) => void) => Promise<void>
  close: () => Promise<void>
}

export async function desktopGetAppVersion(): Promise<string> {
  if (!isTauriRuntime()) return "1.2.0-beta.2"
  try {
    return await getVersion()
  } catch {
    return "1.2.0-beta.2"
  }
}

export async function desktopCheckForUpdate(): Promise<DesktopUpdateHandle | null> {
  if (!isTauriRuntime()) return null
  const update: Update | null = await check({ timeout: 15000 })
  if (!update) return null
  return {
    version: update.version,
    currentVersion: update.currentVersion,
    notes: update.body,
    async install(onProgress) {
      let downloaded = 0
      let total = 0
      await update.downloadAndInstall(
        (event) => {
          if (event.event === "Started") {
            total = event.data.contentLength ?? 0
            onProgress(total > 0 ? 0 : null)
          } else if (event.event === "Progress") {
            downloaded += event.data.chunkLength
            if (total > 0) {
              onProgress(Math.min(100, Math.round((downloaded / total) * 100)))
            }
          } else if (event.event === "Finished") {
            onProgress(100)
          }
        },
        { restartAfterInstall: true },
      )
      await relaunch().catch(() => {
        // On Windows NSIS installs, downloadAndInstall exits & restarts automatically.
      })
    },
    async close() {
      await update.close().catch(() => {})
    },
  }
}

const settingsStore = isTauriRuntime() ? new LazyStore("settings.json") : null
const forecastStore = isTauriRuntime() ? new LazyStore("forecast.json") : null

export async function tauriStoreGet<T>(file: "settings" | "forecast", key: string): Promise<T | null> {
  const store = file === "settings" ? settingsStore : forecastStore
  if (!store) return null
  try {
    const val = await store.get<T>(key)
    return val ?? null
  } catch {
    return null
  }
}

export async function tauriStoreSet<T>(
  file: "settings" | "forecast",
  key: string,
  value: T | null,
): Promise<void> {
  const store = file === "settings" ? settingsStore : forecastStore
  if (!store) return
  try {
    if (value === null) {
      await store.delete(key)
    } else {
      await store.set(key, value)
    }
    await store.save()
    const eventName = file === "settings" ? "settings-updated" : "forecast-updated"
    await emit(eventName, value)
  } catch {
    // Ignore store errors when window is closing.
  }
}

export function tauriSubscribe<T>(
  eventName:
    | "settings-updated"
    | "forecast-updated"
    | "click-through-toggled"
    | "local-data-wiped"
    | "widget-hidden",
  handler: (payload: T) => void,
): () => void {
  if (!isTauriRuntime()) return () => {}
  let unlisten: (() => void) | null = null
  let cancelled = false
  void listen<T>(eventName, (event) => {
    handler(event.payload)
  }).then((fn) => {
    if (cancelled) fn()
    else unlisten = fn
  })
  return () => {
    cancelled = true
    unlisten?.()
  }
}

export async function desktopStartDragging(): Promise<void> {
  if (!isTauriRuntime()) return
  await getCurrentWindow().startDragging()
}

export async function desktopSetAspectSize(cardWidthLogical: number): Promise<void> {
  if (!isTauriRuntime()) return
  const win = getCurrentWindow()
  const scale = window.devicePixelRatio || 1
  const cw = Math.min(483, Math.max(224, Math.round(cardWidthLogical)))
  const ch = Math.round((cw * 284) / 276)
  const frameW = Math.round((cw + 36) * scale)
  const frameH = Math.round((ch + 36) * scale)
  await win.setSize(new PhysicalSize(frameW, frameH))
}

export async function desktopSaveBounds(): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("save_desktop_bounds")
}

export async function desktopOpenSettingsWindow(): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("open_settings_window")
}

export async function desktopCloseCurrentWindow(): Promise<void> {
  if (!isTauriRuntime()) return
  await getCurrentWindow().close()
}

export async function desktopHideToTray(): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("hide_to_tray")
}

export async function desktopSetAlwaysOnTop(value: boolean): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("set_always_on_top", { value })
}

export async function desktopSetLockPosition(value: boolean): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("set_lock_position", { value })
}

export async function desktopSetClickThrough(value: boolean): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("set_click_through", { value })
}

export async function desktopResetPosition(): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("reset_widget_position")
}

export async function desktopSyncAutostart(enabled: boolean): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("sync_desktop_autostart", { enabled })
}

export async function desktopPopupMenu(): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("popup_widget_menu")
}

export async function desktopWipeLocalData(): Promise<void> {
  if (!isTauriRuntime()) return
  await invoke("wipe_local_data")
}

export function desktopListenBoundsChange(onChanged: () => void): () => void {
  if (!isTauriRuntime()) return () => {}
  const win = getCurrentWindow()
  let unlistenMove: (() => void) | null = null
  let unlistenResize: (() => void) | null = null
  let cancelled = false

  void win.onMoved(() => onChanged()).then((fn) => {
    if (cancelled) fn()
    else unlistenMove = fn
  })
  void win.onResized(() => onChanged()).then((fn) => {
    if (cancelled) fn()
    else unlistenResize = fn
  })

  return () => {
    cancelled = true
    unlistenMove?.()
    unlistenResize?.()
  }
}
