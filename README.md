# Pixel Weather Clock

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Latest Release](https://img.shields.io/github/v/release/S2Sofficial/PixelClock?label=Latest%20Release)](https://github.com/S2Sofficial/PixelClock/releases/latest)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20%7C%20Chrome%20%7C%20Brave-teal)](https://github.com/S2Sofficial/PixelClock/releases/latest)

A minimal, local-first, offline-capable real-time clock and animated pixel weather widget powered by [chatcn Pixel Weather](https://chatcn.dev/docs/components/pixel-weather).

<img width="351" height="337" alt="image" src="https://github.com/user-attachments/assets/93b57204-264e-4ae2-bb49-ee0eea3e7b50" />

<img width="320" height="326" alt="gif" src="https://github.com/user-attachments/assets/4f64c3ae-ff1d-4e71-a849-17b7935e1df4" />

---

## Click to Download (Latest Version)

| Platform | Download | What you get |
| --- | --- | --- |
| **Windows 10 / 11 Desktop Widget** | **[Download Windows App (.exe)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-Windows-x64-setup.exe)** | Frameless, transparent desktop widget with System Tray & in-app updates |
| **Chrome / Brave Extension** | **[Download Browser Extension (.zip)](https://github.com/S2Sofficial/PixelClock/releases/latest/download/PixelWeatherClock-Extension-latest.zip)** | Toolbar popup + borderless transparent webpage widget |
| **All Release Files & Checksums** | **[Browse Releases](https://github.com/S2Sofficial/PixelClock/releases/latest)** · **[SHA256SUMS.txt](https://github.com/S2Sofficial/PixelClock/releases/latest/download/SHA256SUMS.txt)** | Versioned installers, update signatures, and SHA-256 verification hashes |

### Latest Beta (Pre-release · `v1.2.0-beta.1`)

| Platform | Direct Beta Download | What's new |
| --- | --- | --- |
| **Windows App (Beta `.exe`)** | **[Download Beta Windows App (.exe)](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.1/PixelWeatherClock-Windows-x64-setup.exe)** | 44 location-aware landmark, city, rural & climate pixel scenes (India-first presets) |
| **Browser Extension (Beta `.zip`)** | **[Download Beta Extension (.zip)](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.1/PixelWeatherClock-Extension-latest.zip)** | Includes all 44 scenes + quick scene switcher in Display settings |
| **Beta Release Page & Checksums** | **[v1.2.0-beta.1 Release](https://github.com/S2Sofficial/PixelClock/releases/tag/v1.2.0-beta.1)** · **[Beta SHA256SUMS.txt](https://github.com/S2Sofficial/PixelClock/releases/download/v1.2.0-beta.1/SHA256SUMS.txt)** | Verify hashes before running installer |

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

### 2. Chrome / Brave Browser Extension (`.zip`)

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
- **Location Strictly Optional (India-First + 44 Pixel Scenes):** Off by default. Enable in **Settings → Location** to pick from built-in offline Indian & world cities (such as New Delhi, Agra, Noida, Rishikesh, Nainital, Uttarakhand, Dhanbad, Jamshedpur, Mumbai, Bengaluru, Jaipur, Varanasi, Kolkata, Goa, Kochi), enter coordinates, or use GPS. Known cities automatically switch to procedural pixel landmarks (Taj Mahal, Red Fort & Qutub Minar, Noida Metro, Rishikesh whitewater rafting, Jharia coal mines, Jamshedpur blast furnaces & cooling towers), urban hubs animate busy car/bus traffic, rural areas render banyan trees & grazing animals, and unmapped spots adapt to regional climate vibes. You can also preview any panel manually in **Settings → Display**.
- **Realistic Weather & Thermal Palettes:** Setting temperature `≤ 0°C` automatically switches to **Snow** until manually overridden; higher intensity increases wind speed, fall speed, and drifting mist across snow, rain, storm, and fog; hot days (`40–45°C`) shift daytime palettes warmer/redder.
- **Dark / Light Theme Sync:** Settings follows your Windows/browser appearance (**Auto**, **Dark**, or **Light**).
- **Wipe Data Anytime:** Open **Settings → Display → Reset & wipe data** to erase all local settings and cached forecasts.

<img width="406" height="556" alt="image" src="https://github.com/user-attachments/assets/d590882a-aeae-4e83-8f88-c8dff5a4e8f6" />
<img width="409" height="556" alt="image" src="https://github.com/user-attachments/assets/78f2e0cb-c1f9-444d-88b5-588b6faa13d0" />
<img width="405" height="553" alt="image" src="https://github.com/user-attachments/assets/12a18e2a-1472-4f90-bbf3-cbba5ad42c33" />

---

## Building From Source (Developers)

```bash
git clone https://github.com/S2Sofficial/PixelClock.git
cd PixelClock
npm install

npm run dev:desktop    # Run Tauri v2 desktop widget in dev mode
npm run build:desktop  # Compile Windows .exe & NSIS installer (src-tauri/target/release/bundle/nsis/)
npm run build:ext      # Build Chrome/Brave MV3 extension into dist-ext/
npm run typecheck      # Strict TypeScript check
```

Scene panels live modularly in [`src/lib/scenes/`](src/lib/scenes/index.ts) (`packNorthIndia.ts`, `packEastCentralIndia.ts`, `packWestSouthIndia.ts`, `packRuralGlobalAesthetic.ts`) using shared drawing helpers in [`primitives.ts`](src/lib/scenes/primitives.ts), so contributors can add or customize cities independently.

### Maintainer Release Checklist
1. Store the private key (`%USERPROFILE%\.tauri\pixelclock.key`) in **Settings → Secrets and variables → Actions → `TAURI_SIGNING_PRIVATE_KEY`** on `S2Sofficial/PixelClock`.
2. Bump `"version"` in [package.json](package.json), [src-tauri/tauri.conf.json](src-tauri/tauri.conf.json), and [src-tauri/Cargo.toml](src-tauri/Cargo.toml) (and Chrome-numeric `"version"` in [extension/manifest.json](extension/manifest.json)), commit, and push a matching tag (tags with `-`, such as `v1.2.0-beta.1`, publish automatically as GitHub Pre-releases):
   ```bash
   git tag v1.1.2
   git push origin main --tags
   ```
   The [release workflow](.github/workflows/release.yml) builds, signs, generates `latest.json` + `SHA256SUMS.txt` + build provenance attestations, and publishes both the Windows installer and browser extension zip.

---

## License

Released under the [MIT License](LICENSE) © 2026 S2Sofficial.
