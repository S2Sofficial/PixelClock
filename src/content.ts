// Self-contained MV3 content script (no module imports) that renders a borderless,
// transparent Pixel Weather floating widget directly over web pages when enabled.
(() => {
  const SETTINGS_KEY = "pixelWeatherSettings"
  const HOST_ID = "pixel-weather-clock-host"
  const SHADOW_PAD = 18

  type WinWithCleanup = Window & { __pwWidgetCleanup?: () => void }
  const winGlobal = window as WinWithCleanup

  // Clean up any stale instance from before an extension reload before re-initializing.
  winGlobal.__pwWidgetCleanup?.()
  document.getElementById(HOST_ID)?.remove()

  interface StoredSettings {
    pageWidgetEnabled?: boolean
    pageWidgetPos?: { x: number; y: number } | null
    pageWidgetWidth?: number
  }

  let hostEl: HTMLDivElement | null = null
  let frameEl: HTMLDivElement | null = null
  let iframeEl: HTMLIFrameElement | null = null
  let currentWidth = 320
  let currentPos: { x: number; y: number } | null = null
  let dragging = false
  let disposed = false

  function getCardDims(cardWidth: number) {
    const cw = Math.min(460, Math.max(224, Math.round(cardWidth || 320)))
    const ch = Math.round((cw * 284) / 276)
    return {
      cardW: cw,
      cardH: ch,
      frameW: cw + SHADOW_PAD * 2,
      frameH: ch + SHADOW_PAD * 2,
    }
  }

  function clampPos(pos: { x: number; y: number } | null, frameW: number, frameH: number) {
    const maxX = Math.max(8, window.innerWidth - frameW + 8)
    const maxY = Math.max(8, window.innerHeight - frameH + 8)
    const fallbackX = Math.max(12, window.innerWidth - frameW - 18)
    const fallbackY = 18
    const rawX = pos ? pos.x : fallbackX
    const rawY = pos ? pos.y : fallbackY
    return {
      x: Math.min(maxX, Math.max(-8, Math.round(rawX))),
      y: Math.min(maxY, Math.max(-8, Math.round(rawY))),
    }
  }

  function applyGeometry() {
    if (!frameEl) return
    const { frameW, frameH } = getCardDims(currentWidth)
    const clamped = clampPos(currentPos, frameW, frameH)
    frameEl.style.width = `${frameW}px`
    frameEl.style.height = `${frameH}px`
    frameEl.style.transform = `translate3d(${clamped.x}px, ${clamped.y}px, 0)`
  }

  async function patchStored(patch: Partial<StoredSettings>) {
    try {
      const data = await chrome.storage.local.get(SETTINGS_KEY)
      const prev = (data[SETTINGS_KEY] as StoredSettings | undefined) ?? {}
      await chrome.storage.local.set({ [SETTINGS_KEY]: { ...prev, ...patch } })
    } catch {
      // Ignore if extension context was reloaded.
    }
  }

  function unmount() {
    if (hostEl) {
      hostEl.remove()
      hostEl = null
      frameEl = null
      iframeEl = null
    }
    document.getElementById(HOST_ID)?.remove()
  }

  function hideEverywhere() {
    unmount()
    void patchStored({ pageWidgetEnabled: false })
    try {
      void chrome.runtime.sendMessage({ type: "HIDE_PAGE_WIDGET" })
    } catch {
      // Ignore if extension context unavailable.
    }
  }

  function mount(settings: StoredSettings) {
    if (disposed) return
    currentWidth = settings.pageWidgetWidth ?? 320
    currentPos = settings.pageWidgetPos ?? null

    if (hostEl) {
      applyGeometry()
      return
    }

    const host = document.createElement("div")
    host.id = HOST_ID
    host.style.cssText =
      "position:fixed;inset:0;pointer-events:none;z-index:2147483647;background:transparent;margin:0;padding:0;"

    const shadow = host.attachShadow({ mode: "open" })
    const style = document.createElement("style")
    style.textContent = `
      .pw-frame {
        position: fixed;
        top: 0;
        left: 0;
        pointer-events: auto;
        background: transparent;
        user-select: none;
        touch-action: none;
      }
      .pw-iframe {
        display: block;
        width: 100%;
        height: 100%;
        border: 0;
        background: transparent;
        color-scheme: normal;
        overflow: hidden;
      }
      .pw-chrome {
        position: absolute;
        top: 16px;
        left: 50%;
        transform: translateX(-50%);
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 2px 6px;
        border-radius: 9999px;
        background: rgba(15, 23, 32, 0.56);
        backdrop-filter: blur(6px);
        color: rgba(255, 255, 255, 0.92);
        font: 500 11px/1 system-ui, -apple-system, sans-serif;
        opacity: 0;
        transition: opacity 150ms ease;
        z-index: 2;
      }
      .pw-frame:hover .pw-chrome,
      .pw-frame[data-dragging="true"] .pw-chrome {
        opacity: 1;
      }
      .pw-drag {
        cursor: grab;
        padding: 2px 6px;
        letter-spacing: 1px;
      }
      .pw-frame[data-dragging="true"] .pw-drag {
        cursor: grabbing;
      }
      .pw-close {
        all: unset;
        cursor: pointer;
        padding: 2px 5px;
        font-size: 13px;
        line-height: 1;
        border-radius: 9999px;
        opacity: 0.85;
      }
      .pw-close:hover {
        opacity: 1;
        background: rgba(255, 255, 255, 0.18);
      }
    `

    const frame = document.createElement("div")
    frame.className = "pw-frame"

    const iframe = document.createElement("iframe")
    iframe.className = "pw-iframe"
    iframe.src = chrome.runtime.getURL("index.html?mode=widget")
    iframe.setAttribute("allowtransparency", "true")
    iframe.setAttribute("scrolling", "no")
    iframe.title = "Pixel Weather Clock"

    const chromeBar = document.createElement("div")
    chromeBar.className = "pw-chrome"

    const dragGrip = document.createElement("span")
    dragGrip.className = "pw-drag"
    dragGrip.textContent = "⋮⋮"
    dragGrip.title = "Drag to move widget"

    const closeBtn = document.createElement("button")
    closeBtn.className = "pw-close"
    closeBtn.type = "button"
    closeBtn.textContent = "×"
    closeBtn.title = "Hide page widget"
    closeBtn.setAttribute("aria-label", "Hide page widget")
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation()
      hideEverywhere()
    })

    chromeBar.append(dragGrip, closeBtn)
    frame.append(iframe, chromeBar)
    shadow.append(style, frame)
    ;(document.documentElement || document.body).appendChild(host)

    hostEl = host
    frameEl = frame
    iframeEl = iframe
    applyGeometry()

    let startX = 0
    let startY = 0
    let originX = 0
    let originY = 0

    dragGrip.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 || !frameEl || !iframeEl) return
      e.preventDefault()
      dragging = true
      frameEl.dataset.dragging = "true"
      iframeEl.style.pointerEvents = "none"
      const { frameW, frameH } = getCardDims(currentWidth)
      const startPos = clampPos(currentPos, frameW, frameH)
      startX = e.clientX
      startY = e.clientY
      originX = startPos.x
      originY = startPos.y
      dragGrip.setPointerCapture(e.pointerId)
    })

    dragGrip.addEventListener("pointermove", (e) => {
      if (!dragging) return
      const { frameW, frameH } = getCardDims(currentWidth)
      currentPos = clampPos(
        { x: originX + (e.clientX - startX), y: originY + (e.clientY - startY) },
        frameW,
        frameH,
      )
      applyGeometry()
    })

    const finishDrag = (e: PointerEvent) => {
      if (!dragging || !frameEl || !iframeEl) return
      dragging = false
      delete frameEl.dataset.dragging
      iframeEl.style.pointerEvents = "auto"
      try {
        dragGrip.releasePointerCapture(e.pointerId)
      } catch {
        // Ignore if capture already released.
      }
      if (currentPos) {
        void patchStored({ pageWidgetPos: currentPos })
      }
    }

    dragGrip.addEventListener("pointerup", finishDrag)
    dragGrip.addEventListener("pointercancel", finishDrag)
  }

  function syncFromSettings(settings: StoredSettings | undefined) {
    if (disposed) return
    if (settings?.pageWidgetEnabled) {
      mount(settings)
    } else {
      unmount()
    }
  }

  const onResize = () => {
    if (hostEl) applyGeometry()
  }
  const onStorageChanged = (
    changes: { [key: string]: chrome.storage.StorageChange },
    areaName: string,
  ) => {
    if (areaName !== "local" || !changes[SETTINGS_KEY]) return
    syncFromSettings(changes[SETTINGS_KEY].newValue as StoredSettings | undefined)
  }

  window.addEventListener("resize", onResize)

  try {
    void chrome.storage.local.get(SETTINGS_KEY).then((data) => {
      syncFromSettings(data[SETTINGS_KEY] as StoredSettings | undefined)
    })
    chrome.storage.onChanged.addListener(onStorageChanged)
  } catch {
    // Ignore if storage API unavailable.
  }

  winGlobal.__pwWidgetCleanup = () => {
    disposed = true
    window.removeEventListener("resize", onResize)
    try {
      chrome.storage.onChanged.removeListener(onStorageChanged)
    } catch {
      // Ignore invalidated context.
    }
    unmount()
  }
})()
