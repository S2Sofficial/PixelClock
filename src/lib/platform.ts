import { invoke } from "@tauri-apps/api/core"
import { emit, listen } from "@tauri-apps/api/event"
import { getCurrentWindow, PhysicalSize } from "@tauri-apps/api/window"
import { LazyStore } from "@tauri-apps/plugin-store"

export function isTauriRuntime(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window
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
  eventName: "settings-updated" | "forecast-updated" | "click-through-toggled" | "local-data-wiped",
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
