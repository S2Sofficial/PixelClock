# Pixel Weather Clock (Windows Desktop Widget + Chrome/Brave Extension)

A local-first, offline-capable real-time clock and animated pixel weather widget built with the [chatcn Pixel Weather](https://chatcn.dev/docs/components/pixel-weather.md) component (`npx shadcn@latest add https://chatcn.dev/r/pixel-weather.json`).

Both targets share the exact same React/Canvas widget, bundled `Hedvig Letters Sans` font, thermal sky palettes, and offline weather engine:
- **Native Windows Desktop Widget (Tauri v2):** Frameless, transparent rounded card + dithered shadow (`ground={false}`) floating directly on your desktop or above apps, with System Tray, separate Settings window, `Ctrl+Alt+W` click-through, auto-start on login, and a clean NSIS installer/uninstaller.
- **Chrome / Brave Extension (MV3):** Toolbar popup, borderless transparent page overlay widget, detached floating window, and Document Picture-in-Picture pinning (`dist-ext/`).

---

## Option A: Windows Desktop Widget (Tauri v2)

### Build & Install (Windows Desktop)
```bash
npm install
npm run build:desktop
```
The compiled Windows installer and executable are created at:
- **NSIS Installer:** `src-tauri\target\release\bundle\nsis\Pixel Weather Clock_1.1.0_x64-setup.exe`
- **Standalone executable:** `src-tauri\target\release\pixel-weather-clock.exe`

To install on Windows:
1. Double-click **`Pixel Weather Clock_1.1.0_x64-setup.exe`** (per-user install, no administrator rights required).
2. Follow the setup wizard; once installed, launch **Pixel Weather Clock** from the Start Menu.
3. The widget floats directly on your desktop and adds a **System Tray** icon near the clock.

To uninstall completely:
1. Open **Windows Settings → Apps → Installed apps** (or run the uninstaller from Start Menu / Control Panel).
2. Search for **Pixel Weather Clock**, click `•••` → **Uninstall**.
3. The installer hooks automatically:
   - Stop any running `pixel-weather-clock.exe` process.
   - Remove the optional `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` startup entry (if Auto-start was enabled).
   - Remove Start Menu / Desktop shortcuts.
   - Delete `%APPDATA%\dev.minimalclock.pixelweather\` and `%LOCALAPPDATA%\dev.minimalclock.pixelweather\`.

### Desktop Widget Controls
- **Move widget:** Hover the top center edge to reveal the **`⋮⋮` drag pill**, or hold **`Alt + Drag`** (or `Ctrl + Drag`) anywhere on the card without fighting the timeline scrubber.
- **Resize (aspect-locked):** Hover the bottom-right corner and drag to resize while keeping the exact `276:284` ratio.
- **Lock Position:** Freezes position and size (timeline scrubbing still works).
- **Click-through mode (`Ctrl+Alt+W`):** Lets mouse clicks pass straight through the widget to apps beneath. Press `Ctrl+Alt+W` anytime or use the System Tray menu to restore interaction.
- **Right-click menu & System Tray:**
  - Left-click tray icon: show / hide widget
  - Right-click menu (tray or widget): **Always on Top**, **Lock Position**, **Click-through (`Ctrl+Alt+W`)**, **Auto-start on Login**, **Open Settings…**, **Reset Position**, **Hide to Tray**, **Quit**.
- **Separate Settings window:** Opens in its own compact rounded window so you can watch the desktop widget react live as you adjust temperature, weather conditions, appearance, or bounds.

### Privacy & Complete Uninstall
- **Zero telemetry:** No analytics, crash reporting, auto-updater pings, or remote fonts.
- **Zero-network default:** Starts offline with **Provide location** turned **Off**. Location/Open-Meteo requests only happen if you explicitly enable location + live forecast or search a city online.
- **Manual-only in-app updates (no background checks):**
  - Open **Settings → Display → App Updates** and click **Check for updates**.
  - If a newer signed release is found on [`S2Sofficial/PixelClock`](https://github.com/S2Sofficial/PixelClock), click **Download & install update**. It verifies the cryptographic signature, replaces the installed app in place (preserving `%APPDATA%` settings), and relaunches automatically.
  - Nothing ever checks GitHub automatically on startup or in the background.

### Publishing Signed Updates (Maintainer Guide)
1. Copy the generated private key contents from `C:\Users\00swa\.tauri\pixelclock.key` into your GitHub repository secret **`TAURI_SIGNING_PRIVATE_KEY`** (and **`TAURI_SIGNING_PRIVATE_KEY_PASSWORD`** as empty or your passphrase) in **Settings → Secrets and variables → Actions** on `S2Sofficial/PixelClock`.
2. Bump the version in `package.json`, `src-tauri/tauri.conf.json`, and `src-tauri/Cargo.toml`, commit, and push a tag:
   ```bash
   git tag v1.2.0
   git push origin main --tags
   ```
   The [release workflow](file:///n:/AntiGRAVITY/minimalClock/.github/workflows/release.yml) builds, signs, and publishes `latest.json`, the NSIS installer, and the extension zip automatically.
- **Readable local data paths (exact):**
  - Settings & forecast cache: `%APPDATA%\dev.minimalclock.pixelweather\` (`settings.json`, `forecast.json`)
  - WebView2 runtime cache: `%LOCALAPPDATA%\dev.minimalclock.pixelweather\`
  - Optional per-user startup entry (only when Auto-start is enabled): `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` (`Pixel Weather Clock`)
- **Reset & Wipe Data:** Click **Settings → Display → Reset & wipe data** at any time to clear stored JSON files and remove the startup entry.
- **Clean Uninstall:** Uninstalling from **Windows Settings → Apps → Installed apps** runs NSIS pre/post-uninstall hooks that stop any running widget process, remove the `HKCU\...\Run` entry if present, remove shortcuts, and delete both `%APPDATA%\dev.minimalclock.pixelweather` and `%LOCALAPPDATA%\dev.minimalclock.pixelweather`.

---

## Option B: Chrome / Brave Extension

### 1. Build the extension
```bash
npm install
npm run build:ext
```
This outputs the Manifest V3 extension into **`dist-ext/`**.

### 2. Load unpacked in Chrome or Brave
1. Open `chrome://extensions` (Chrome) or `brave://extensions` (Brave).
2. Enable **Developer mode** (top-right toggle).
3. Click **Load unpacked** and select **`dist-ext`** inside this project.
4. Pin **Pixel Weather Clock** from the toolbar Extensions menu.

### Extension Display Modes
- **Toolbar Popup:** Tightly sized rounded card (`344×354` with `ground={false}`).
- **Borderless Widget on Pages:** Click the **Layers** button (or enable in **Settings → Window**) to float a transparent rounded card + dithered shadow over HTTP/HTTPS webpages with no Brave/Chrome top bar.
- **Desktop Popup / Always-on-Top PiP:** Opens a standalone browser popup or Document Picture-in-Picture window (note: Chrome/Brave enforces a native window title bar on standalone extension/PiP windows).

---

## Shared Features
- **Logical Offline Weather & Thermal Palettes:** Setting manual temperature `≤ 0°C` automatically switches to **Snow** until manually overridden; higher intensity increases wind speed, fall speed, and drifting mist across snow, rain, storm, and fog; hot days (`40–45°C`) shift daytime palettes toward warm terracotta-red.
- **Live Sync & Sleep/Wake Recovery:** Automatically re-syncs system clock and solar hour after sleep/wake or timezone shifts, and pauses canvas animation when hidden to the tray.
- **Browser/OS Theme Sync:** Settings defaults to **Auto**, following Windows/browser Dark or Light mode (with manual Dark/Light overrides).

## Development Scripts
```bash
npm run dev            # Vite frontend dev server (port 1420)
npm run dev:desktop    # Run Tauri v2 desktop widget in dev mode
npm run build          # Type-check & build desktop frontend into dist/
npm run build:ext      # Type-check & build Chrome/Brave extension into dist-ext/
npm run build:desktop  # Build native Windows executable & NSIS installer
npm run typecheck      # Strict TypeScript check
```
