import { getCurrentWindow } from "@tauri-apps/api/window"
import { isTauriRuntime } from "./platform"
import { normalizeBounds, type WindowBounds } from "./settings"

export type ViewMode = "popup" | "window" | "widget" | "desktop" | "settings"

export function isExtensionContext(): boolean {
  return typeof chrome !== "undefined" && Boolean(chrome.runtime?.id)
}

export function getViewMode(): ViewMode {
  const params = new URLSearchParams(window.location.search)
  const mode = params.get("mode")
  if (mode === "window") return "window"
  if (mode === "widget") return "widget"
  if (mode === "desktop") return "desktop"
  if (mode === "settings") return "settings"
  if (isTauriRuntime()) {
    try {
      if (getCurrentWindow().label === "settings") return "settings"
    } catch {
      // Fallback to desktop mode.
    }
    return "desktop"
  }
  return "popup"
}

export function wantsAutoPinHint(): boolean {
  const params = new URLSearchParams(window.location.search)
  return params.get("pin") === "1"
}

export interface DocumentPictureInPictureWindow extends Window {
  document: Document
}

interface DocumentPictureInPictureAPI {
  window: DocumentPictureInPictureWindow | null
  requestWindow(options?: {
    width?: number
    height?: number
    disallowReturnToOpener?: boolean
    preferInitialWindowPlacement?: boolean
  }): Promise<DocumentPictureInPictureWindow>
}

function getDocumentPip(): DocumentPictureInPictureAPI | null {
  const api = (window as Window & { documentPictureInPicture?: DocumentPictureInPictureAPI })
    .documentPictureInPicture
  return api && typeof api.requestWindow === "function" ? api : null
}

export function isDocumentPipSupported(): boolean {
  return getDocumentPip() !== null
}

export function copyStylesToPipDocument(sourceDoc: Document, targetDoc: Document): void {
  // Copy base URL so relative asset links (like local bundled fonts) resolve cleanly.
  const base = targetDoc.createElement("base")
  base.href = sourceDoc.baseURI
  targetDoc.head.appendChild(base)

  for (const node of Array.from(sourceDoc.head.querySelectorAll('link[rel="stylesheet"], style'))) {
    if (node.tagName === "LINK") {
      const link = node as HTMLLinkElement
      const clone = targetDoc.createElement("link")
      clone.rel = "stylesheet"
      clone.href = link.href
      targetDoc.head.appendChild(clone)
    } else if (node.tagName === "STYLE") {
      const clone = targetDoc.createElement("style")
      clone.textContent = node.textContent
      targetDoc.head.appendChild(clone)
    }
  }
}

export async function requestAlwaysOnTopPip(
  width: number,
  height: number,
): Promise<DocumentPictureInPictureWindow> {
  const api = getDocumentPip()
  if (!api) {
    throw new Error("Always-on-top floating windows require Chrome 116+ or Brave with Document Picture-in-Picture enabled.")
  }
  const pip = await api.requestWindow({
    width: Math.max(260, Math.round(width)),
    height: Math.max(220, Math.round(height)),
    disallowReturnToOpener: false,
    preferInitialWindowPlacement: true,
  })
  copyStylesToPipDocument(document, pip.document)
  pip.document.title = "Pixel Weather"
  pip.document.body.style.margin = "0"
  pip.document.body.style.overflow = "hidden"
  return pip
}

async function sendBg<T extends Record<string, unknown>>(
  message: Record<string, unknown>,
): Promise<T | null> {
  if (!isExtensionContext() || !chrome.runtime.sendMessage) return null
  try {
    return (await chrome.runtime.sendMessage(message)) as T
  } catch {
    return null
  }
}

export async function openFloatingWindow(options?: {
  autoPin?: boolean
  bounds?: WindowBounds | null
}): Promise<{ ok: boolean; windowId?: number | null }> {
  const res = await sendBg<{ ok: boolean; windowId?: number | null }>({
    type: "OPEN_FLOATING_WINDOW",
    autoPin: options?.autoPin,
    bounds: options?.bounds,
  })
  if (res) return res
  // Dev browser fallback
  window.open(
    `${window.location.pathname}?mode=window${options?.autoPin ? "&pin=1" : ""}`,
    "pixel-weather-window",
    "popup=yes,width=420,height=390",
  )
  return { ok: true, windowId: null }
}

export async function closeFloatingWindow(): Promise<void> {
  await sendBg({ type: "CLOSE_FLOATING_WINDOW" })
}

export async function getFloatingWindowState(): Promise<{ open: boolean; windowId: number | null }> {
  const res = await sendBg<{ ok: boolean; open?: boolean; windowId?: number | null }>({
    type: "GET_FLOATING_STATE",
  })
  return { open: Boolean(res?.open), windowId: res?.windowId ?? null }
}

export async function getCurrentWindowBounds(): Promise<WindowBounds | null> {
  if (isExtensionContext() && chrome.windows?.getCurrent) {
    try {
      const win = await chrome.windows.getCurrent()
      if (win.state === "minimized" || win.state === "maximized" || win.state === "fullscreen") {
        return null
      }
      return normalizeBounds({
        left: win.left,
        top: win.top,
        width: win.width,
        height: win.height,
      })
    } catch {
      return null
    }
  }
  return normalizeBounds({
    left: window.screenX,
    top: window.screenY,
    width: window.outerWidth,
    height: window.outerHeight,
  })
}

export async function saveFloatingWindowBounds(): Promise<WindowBounds | null> {
  const res = await sendBg<{ ok: boolean; bounds?: WindowBounds | null }>({
    type: "SAVE_WINDOW_BOUNDS",
  })
  if (res?.ok && res.bounds) return res.bounds
  return getCurrentWindowBounds()
}

export async function applyFloatingWindowBounds(bounds: WindowBounds): Promise<boolean> {
  const normalized = normalizeBounds(bounds)
  if (!normalized) return false
  const res = await sendBg<{ ok: boolean }>({
    type: "APPLY_BOUNDS",
    bounds: normalized,
  })
  if (res?.ok) return true
  if (isExtensionContext() && chrome.windows?.getCurrent && chrome.windows?.update) {
    try {
      const win = await chrome.windows.getCurrent()
      if (win.id !== undefined) {
        await chrome.windows.update(win.id, normalized)
        return true
      }
    } catch {
      return false
    }
  }
  return false
}

export async function resetFloatingWindowBounds(): Promise<void> {
  await sendBg({ type: "RESET_BOUNDS" })
}

export async function setFloatingWindowState(
  state: "minimized" | "normal",
  focused?: boolean,
): Promise<void> {
  await sendBg({ type: "SET_WINDOW_STATE", state, focused })
}

export async function syncPageWidget(enabled: boolean): Promise<void> {
  await sendBg({ type: "SYNC_PAGE_WIDGET", enabled })
}

export async function hidePageWidget(): Promise<void> {
  await sendBg({ type: "HIDE_PAGE_WIDGET" })
}
