# Pixel Weather Clock (Chrome & Brave Extension)

A minimal, local-first, offline-capable Chrome/Brave extension built with the [chatcn Pixel Weather](https://chatcn.dev/docs/components/pixel-weather.md) component (`npx shadcn@latest add https://chatcn.dev/r/pixel-weather.json`).

It renders `ground={false}` by default—keeping just the rounded Pixel Weather card, its live clock, and its dithered shadow without an outer colored square box—along with optional location, a **borderless in-page floating widget**, detached desktop windows, OS-level always-on-top pinning (Document Picture-in-Picture), auto-start on browser launch, and automatic/manual window position saving.

## Install in Chrome or Brave

### 1. Build the extension

If you don't already have the `dist/` folder built:

```bash
npm install
npm run build
```

This creates the ready-to-load Manifest V3 extension inside `dist/`.

### 2. Load the unpacked extension

#### In Google Chrome
1. Open Chrome and navigate to `chrome://extensions`
2. Turn on **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the **`dist`** folder inside this project (e.g. `n:\AntiGRAVITY\minimalClock\dist`).
5. Click the puzzle-piece (**Extensions**) icon in the Chrome toolbar and **Pin** **Pixel Weather Clock** for quick access.

#### In Brave
1. Open Brave and navigate to `brave://extensions`
2. Turn on **Developer mode** (toggle in the top-right corner).
3. Click **Load unpacked**.
4. Select the **`dist`** folder inside this project.
5. Click the puzzle-piece (**Extensions**) icon in the toolbar and **Pin** **Pixel Weather Clock**.

> **Tip:** Whenever you rebuild after making changes (`npm run build`), return to `chrome://extensions` or `brave://extensions` and click the **Reload** icon on **Pixel Weather Clock**.

## Display Modes & Browser Title-Bar Behavior

- **Borderless Widget on Pages (Recommended for a true frameless widget):**
  Click the **Layers** icon on the card (or toggle **Borderless widget on pages** in **Settings → Window**). It renders inside an isolated, transparent Shadow DOM iframe (`ground={false}`) with **no square box, no border, and no Brave/Chrome top title bar**, showing just the rounded card and its dithered shadow floating over webpages. Hover near the top center to drag it anywhere (`⋮⋮`) or dismiss (`×`). Position and size persist across tabs and browser restarts.
  *(Note: browser security rules block content scripts on internal pages like `chrome://` or `brave://extensions`.)*
- **Toolbar Popup:**
  Clicking the extension toolbar icon opens the card tightly sized (`344×354` when `ground={false}`) with no colored outer ground box.
- **Desktop Floating Window & Always-on-Top:**
  For floating **outside** the browser over other desktop apps, use **Pop out desktop window** or **Stick on top** (Document Picture-in-Picture).
  *(Browser platform limitation: Chrome and Brave require a native window title bar and rectangular frame on every standalone `chrome.windows` popup and Document Picture-in-Picture window for anti-spoofing security—extensions cannot remove the OS/Brave title bar on standalone desktop windows.)*

## Features & Settings

Hover over the widget card and click the **Settings** (sliders) icon in the bottom-right edge above the hour strip.

### Location & Offline Weather
- **Provide location (Off by default):** When **Off**, zero geolocation calls and zero network requests are made. The widget runs 100% locally and offline using your system clock and customizable offline weather/temperature/sunrise/sunset.
- **Manual city or coordinates:** Includes 100+ built-in offline cities plus editable latitude/longitude. When online, you can also press **Search** to geocode any city via Open-Meteo.
- **Auto (GPS):** Uses browser geolocation only when explicitly enabled and requested.
- **Live forecast (cached offline):** Fetches hourly temperature, WMO weather condition codes, and sunrise/sunset from [Open-Meteo](https://open-meteo.com/) (no API key required) and caches the 24-hour forecast locally in `chrome.storage.local` so it continues working offline and converts between °C and °F instantaneously.
- **Show location name:** Optionally hide the city name to display only your live clock or a custom header label.

### Window, Auto-start & Saved Position
- **Borderless widget on pages:** Toggle on/off, adjust widget width (`224–440 px`), drag to any corner, and reset position.
- **Desktop window stacking:** Choose **Allow windows over** (normal detached popup) or **Stick on top** (OS-level Document Picture-in-Picture).
- **Auto-start with browser:** Automatically opens the floating window when Chrome or Brave launches (`chrome.runtime.onStartup`).
- **Remember previous position:** Saves screen position (`X`, `Y`) and size (`Width`, `Height`) automatically whenever you move or resize the floating window.
- **Manual position & size:** Enter exact pixel coordinates and dimensions, click **Use current** to capture the open window's placement, **Apply & save** to move/resize immediately, or **Reset** to clear saved bounds.

### Display & Controls
- **12-hour / 24-hour clock** and optional **seconds**.
- **Celsius (°C) / Fahrenheit (°F)** conversion works instantaneously offline.
- **Show colored ground** toggles the outer colored ground (`ground={false}` by default).
- **Drag or use arrow keys** along the 24-hour bar strip to scrub through the day, then click **Now** to return to the current hour.

## Privacy & Offline Design
- No backend servers, no analytics, no tracking, no external CDNs.
- **Hedvig Letters Sans** is bundled locally via `@fontsource/hedvig-letters-sans`.
- All settings, saved window/widget positions, and cached forecasts are stored exclusively in `chrome.storage.local`.
- Network calls only occur if **Provide location** and **Live forecast** are turned on (or when clicking **Search** for a city online).

## Development

```bash
npm run dev        # Preview in browser during development
npm run typecheck  # Run TypeScript checks
npm run build      # Type-check and build MV3 extension into dist/
```
