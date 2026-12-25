# Pixel Weather Clock

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Latest Release](https://img.shields.io/github/v/release/S2Sofficial/PixelClock?label=Latest%20Release)](https://github.com/S2Sofficial/PixelClock/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20%7C%20macOS%2011%2B%20%7C%20Chrome%20%7C%20Brave-teal)](https://github.com/S2Sofficial/PixelClock/releases/latest)

A minimal, local-first, offline-capable real-time clock and animated pixel weather widget powered by [chatcn Pixel Weather](https://chatcn.dev/docs/components/pixel-weather).

<img width="351" height="337" alt="image" src="https://github.com/user-attachments/assets/93b57204-264e-4ae2-bb49-ee0eea3e7b50" />

<img width="320" height="326" alt="gif" src="https://github.com/user-attachments/assets/4f64c3ae-ff1d-4e71-a849-17b7935e1df4" />

---

## Click to Download (Latest Version)

| Platform | Download | What you get |
| --- | --- | --- |
| **Windows 10 / 11 Desktop Widget** | **[Download Windows App (.exe)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-Windows-x64-setup.exe)** | Frameless, transparent desktop widget with System Tray & in-app updates |
| **macOS Desktop Widget (Apple Silicon M1–M4)** | **[Download macOS Apple Silicon (.dmg)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-macOS-arm64.dmg)** | Native Apple Silicon frameless widget with Menu Bar icon & in-app updates |
| **macOS Desktop Widget (Intel)** | **[Download macOS Intel (.dmg)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-macOS-x64.dmg)** | Native Intel Mac frameless widget with Menu Bar icon & in-app updates |
| **Chrome / Brave Extension** | **[Download Browser Extension (.zip)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-Extension-latest.zip)** | Toolbar popup + borderless transparent webpage widget |
| **All Release Files & Checksums** | **[Browse Releases](https://github.com/S2Sofficial/PixelClock/releases/latest)** · **[SHA256SUMS.txt](https://github.com/S2Sofficial/PixelClock/releases/latest/download/SHA256SUMS.txt)** | Versioned installers, update signatures, and SHA-256 verification hashes |

### Latest Beta (Pre-release · `v1.2.0-beta.2`)

| Platform | Direct Beta Download | What's new |
| --- | --- | --- |
| **Windows App (Beta `.exe`)** | **[Download Beta Windows App (.exe)](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.2/PixelWeatherClock-Windows-x64-setup.exe)** | Clock Focus mode, 0–100% opacity slider, 44 pixel scenes (India-first) |
| **macOS Apple Silicon (Beta `.dmg`)** | **[Download Beta macOS arm64 (.dmg)](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.2/PixelWeatherClock-macOS-arm64.dmg)** | Menu-bar accessory widget, Spaces stacking, Clock Focus & opacity slider |
| **macOS Intel (Beta `.dmg`)** | **[Download Beta macOS x64 (.dmg)](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.2/PixelWeatherClock-macOS-x64.dmg)** | Full feature parity for Intel Macs (`macOS 11+`) |
| **Browser Extension (Beta `.zip`)** | **[Download Beta Extension (.zip)](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.2/PixelWeatherClock-Extension-latest.zip)** | Includes Clock Focus mode, opacity slider & all 44 scenes |
| **Beta Release Page & Checksums** | **[v1.2.0-beta.2 Release](https://github.com/S2Sofficial/PixelClock/releases/tag/v1.2.0-beta.2)** · **[Beta SHA256SUMS.txt](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.2/SHA256SUMS.txt)** | Verify hashes before running any installer |

---

## Setup Guide

### 1. Windows Desktop Widget (`.exe`)

1. Click **[Download Windows App (.exe)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-Windows-x64-setup.exe)** above.
2. *(Optional)* Verify the file's SHA-256 hash matches **[SHA256SUMS.txt](https://github.com/S2Sofficial/PixelClock/releases/latest/download/SHA256SUMS.txt)**:
   ```powershell
   Get-FileHash "$env:USERPROFILE\Downloads\PixelWeatherClock-Windows-x64-setup.exe" -Algorithm SHA256
   ```
3. Double-click the downloaded `.exe` to install (per-user install—no administrator password needed).
   > **About Windows SmartScreen ("Windows protected your PC"):** Because this open-source app is not signed with a paid Microsoft Authenticode certificate yet, Windows SmartScreen may show an *"Unknown publisher"* prompt on first launch. Click **More info → Run anyway** (or verify the SHA-256 checksum & GitHub build provenance attestation first).
4. Launch **Pixel Weather Clock** from the Start Menu.

#### Using the Desktop Widget
- **Move:** Hover near the top center for the **`⋮⋮`** drag pill, or hold **`Alt + Drag`** anywhere on the card.
- **Scrub the day:** Drag anywhere across the card or use the bottom timeline bar (click **Now** to return to live time).
- **Resize:** Drag the bottom-right corner on hover (keeps exact rounded proportions).
- **Right-click / System Tray:** Toggle **Always on Top**, **Lock Position**, **Click-through (`Ctrl+Alt+W`)**, **Auto-start on Login**, **Open Settings**, **Reset Position**, **Hide to Tray**, or **Quit**.
- **Check for Updates:** Open **Settings → Display → App Updates → Check for updates** (manual only—never runs in the background). When an update is available, click **Download & install update** to replace your current app automatically while keeping your settings.

#### Uninstall Completely (Windows)
1. Open **Windows Settings → Apps → Installed apps**.
2. Find **Pixel Weather Clock** → **`•••` → Uninstall**.
3. The uninstaller automatically closes any running widget, removes any `HKCU\Software\Microsoft\Windows\CurrentVersion\Run` startup entry, deletes shortcuts, and removes `%APPDATA%\dev.minimalclock.pixelweather\` and `%LOCALAPPDATA%\dev.minimalclock.pixelweather\`.

---

### 2. macOS Desktop Widget (`.dmg` · macOS 11+)

1. Choose the right installer for your Mac (`Apple menu → About This Mac`):
   - **Apple Silicon (M1 / M2 / M3 / M4):** Download **[PixelWeatherClock-macOS-arm64.dmg](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-macOS-arm64.dmg)** (or the beta link above).
   - **Intel Mac:** Download **[PixelWeatherClock-macOS-x64.dmg](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-macOS-x64.dmg)**.
2. *(Recommended)* Verify the `.dmg` SHA-256 hash matches **`SHA256SUMS.txt`**:
   ```zsh
   shasum -a 256 ~/Downloads/PixelWeatherClock-macOS-*.dmg
   ```
3. Double-click the `.dmg` and drag **Pixel Weather Clock.app** into your **Applications** folder (`/Applications`).
   > **About macOS Gatekeeper ("Pixel Weather Clock cannot be opened because the developer cannot be verified" / "damaged"):** Public builds created without a paid Apple Developer ID / notarization certificate are ad-hoc signed, so macOS Gatekeeper quarantines internet-downloaded `.dmg` / `.app` bundles by default. After dragging **Pixel Weather Clock.app** into `/Applications` and verifying the SHA-256 hash above:
   > - Either **Control-click (Right-click)** `/Applications/Pixel Weather Clock.app` → **Open** → confirm **Open**, or run:
   > ```zsh
   > xattr -cr "/Applications/Pixel Weather Clock.app"
   > ```
4. Launch **Pixel Weather Clock** from Applications or Spotlight. It runs as a clean menu-bar accessory with no Dock icon clutter.

#### Using the macOS Widget
- **Move:** Hover near the top center for the **`⋮⋮`** drag pill, or hold **`Option + Drag`** (`Control + Drag`) anywhere on the card.
- **Scrub the day:** Drag across the card or bottom timeline bar (click **Now** to snap back to live time).
- **Resize:** Drag the bottom-right corner on hover (keeps exact rounded proportions).
- **Right-click / Menu Bar Icon:** Left-click the monochrome menu-bar icon to **Show / Hide Widget**, or right-click to toggle **Always on Top** (stays visible across Spaces), **Lock Position**, **Click-through (`Ctrl+Opt+W`)**, **Auto-start on Login**, **Open Settings**, **Reset Position**, **Hide to Menu Bar**, or **Quit**.
- **Display modes & Opacity:** Open **Settings → Display** to switch between **Weather focus** and **Clock focus** (oversized pixel clock with small weather readout) and adjust **Widget opacity** (`0%` transparent – `100%` opaque).

#### Uninstall Completely (macOS)
1. Disable **Auto-start on macOS login** in **Settings → Window** (or click **Reset & wipe data** in **Settings → Display**).
2. Right-click the menu-bar icon → **Quit**.
3. Move `/Applications/Pixel Weather Clock.app` to the **Trash**.
4. Remove all local settings, cached forecasts, WebKit storage, and any leftover LaunchAgent entry:
   ```zsh
   rm -rf ~/Library/Application\ Support/dev.minimalclock.pixelweather
   rm -rf ~/Library/Caches/dev.minimalclock.pixelweather
   rm -rf ~/Library/WebKit/dev.minimalclock.pixelweather
   rm -f  ~/Library/LaunchAgents/*pixel*weather*.plist ~/Library/LaunchAgents/dev.minimalclock.pixelweather.plist
   ```

---

### 3. Chrome / Brave Browser Extension (`.zip`)

1. Click **[Download Browser Extension (.zip)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-Extension-latest.zip)** above.
2. Right-click the downloaded `.zip` → **Extract All…** into a permanent folder (for example `Documents\PixelWeatherClock-ext`).
3. Open your browser's extensions page:
   - **Google Chrome:** `chrome://extensions`
   - **Brave:** `brave://extensions`
4. Turn **Developer mode** **ON** (toggle in the top-right corner).
5. Click **Load unpacked** and select the extracted folder (the one containing `manifest.json`).
6. Click the puzzle-piece (**Extensions**) icon in the browser toolbar and **Pin** **Pixel Weather Clock**.

#### Using & Updating the Extension
- Click the toolbar icon to open the rounded widget popup.
- Click the **Layers** button (or enable **Borderless widget on pages** in **Settings → Window**) to float a transparent widget directly over webpages without a browser title bar.
- To update later: download the latest `.zip`, overwrite the extracted folder, and click **Reload** (`↻`) on `chrome://extensions` or `brave://extensions`.
- To uninstall: click **Remove** on `chrome://extensions` / `brave://extensions` and delete the extracted folder.

---

## Key Features & Privacy

- **100% Offline-First & Zero Telemetry:** No analytics, no crash reporters, no remote fonts (`Hedvig Letters Sans` is bundled locally), and zero background update pings.
- **Exact Optional Network Endpoints:** When offline/default, zero outbound network requests occur. When you enable optional live forecasts or search, the app contacts only `https://api.open-meteo.com` and `https://geocoding-api.open-meteo.com`. When you manually click **Check for updates**, it reads only `https://github.com/S2Sofficial/PixelClock/releases/latest/download/latest.json`.
- **Clock Focus & Opacity Controls:** Switch **Settings → Display → Display focus mode** between **Weather focus** (giant pixel temperature) and **Clock focus** (oversized pixel clock with compact temperature & weather readout), and slide **Widget opacity** anywhere from `0%` (transparent) to `100%` (opaque) while Settings stays `100%` readable.
- **Location Strictly Optional (India-First + 44 Pixel Scenes):** Off by default. Enable in **Settings → Location** to pick from built-in offline Indian & world cities (such as New Delhi, Agra, Noida, Rishikesh, Nainital, Uttarakhand, Dhanbad, Jamshedpur, Mumbai, Bengaluru, Jaipur, Varanasi, Kolkata, Goa, Kochi), enter coordinates, or use GPS. Known cities automatically switch to procedural pixel landmarks (Taj Mahal, Red Fort & Qutub Minar, Noida Metro, Rishikesh whitewater rafting, Jharia coal mines, Jamshedpur blast furnaces & cooling towers), urban hubs animate busy car/bus traffic, rural areas render banyan trees & grazing animals, and unmapped spots adapt to regional climate vibes. You can also preview any panel manually in **Settings → Display**.
- **Realistic Weather & Thermal Palettes:** Setting temperature `≤ 0°C` automatically switches to **Snow** until manually overridden; higher intensity increases wind speed, fall speed, and drifting mist across snow, rain, storm, and fog; hot days (`40–45°C`) shift daytime palettes warmer/redder.
- **Dark / Light Theme Sync:** Settings follows your OS/browser appearance (**Auto**, **Dark**, or **Light**).
- **Wipe Data Anytime:** Open **Settings → Display → Reset & wipe data** to erase all local settings, cached forecasts, and autostart registration in one click.

<img width="406" height="556" alt="image" src="https://github.com/user-attachments/assets/d590882a-aeae-4e83-8f88-c8dff5a4e8f6" />
<img width="409" height="556" alt="image" src="https://github.com/user-attachments/assets/78f2e0cb-c1f9-444d-88b5-588b6faa13d0" />
<img width="405" height="553" alt="image" src="https://github.com/user-attachments/assets/12a18e2a-1472-4f90-bbf3-cbba5ad42c33" />

---

## Building From Source (Developers)

```bash
git clone https://github.com/S2Sofficial/PixelClock.git
cd PixelClock
npm install

npm run dev:desktop        # Run Tauri v2 desktop widget in dev mode
npm run build:desktop      # Compile desktop installers for current OS
npx tauri build --bundles nsis      # Compile Windows NSIS installer specifically
npx tauri build --bundles app,dmg   # Compile macOS .app & .dmg specifically
npm run build:ext          # Build Chrome/Brave MV3 extension into dist-ext/
npm run typecheck          # Strict TypeScript check
npm run audit:urls         # Static offline URL audit across dist, dist-ext & src-tauri
```

Scene panels live modularly in [`src/lib/scenes/`](src/lib/scenes/index.ts) (`packNorthIndia.ts`, `packEastCentralIndia.ts`, `packWestSouthIndia.ts`, `packRuralGlobalAesthetic.ts`) using shared drawing helpers in [`primitives.ts`](src/lib/scenes/primitives.ts), so contributors can add or customize cities independently.

### Maintainer Release Checklist
1. Store the Tauri updater private key (`%USERPROFILE%\.tauri\pixelclock.key`) in **Settings → Secrets and variables → Actions → `TAURI_SIGNING_PRIVATE_KEY`** on `S2Sofficial/PixelClock`.
2. *(Optional macOS Apple Developer ID signing & notarization)* Add secrets `APPLE_CERTIFICATE` (base64 `.p12`), `APPLE_CERTIFICATE_PASSWORD`, `APPLE_SIGNING_IDENTITY`, and optionally `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID`. When omitted, CI cleanly falls back to ad-hoc macOS bundles.
3. Bump `"version"` in [package.json](package.json), [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json), and [src-tauri/Cargo.toml](src-tauri/Cargo.toml) (and Chrome-numeric `"version"` in [extension/manifest.json](extension/manifest.json)), commit, and push a matching tag (tags with `-`, such as `v1.2.0-beta.2`, publish automatically as GitHub Pre-releases):
   ```bash
   git tag v1.2.0-beta.2
   git push origin main --tags
   ```
   The [release workflow](.github/workflows/release.yml) builds Windows x64, macOS Apple Silicon (`aarch64`) & Intel (`x86_64`), and the browser extension in parallel, generates unified `latest.json` + `SHA256SUMS.txt` + build provenance attestations, and publishes the release.

---

## License

Released under the [MIT License](LICENSE) © 2026 S2Sofficial.
