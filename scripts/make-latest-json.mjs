import fs from "node:fs"
import path from "node:path"

/**
 * Generates Tauri v2 unified `latest.json` across all built OS architectures so
 * Windows and macOS releases never overwrite each other's updater entries.
 *
 * Usage: node scripts/make-latest-json.mjs <version> <tag> <releaseDir> <outFile>
 */
const [, , version, tag, releaseDir, outFile] = process.argv
if (!version || !tag || !releaseDir || !outFile) {
  console.error("Usage: node scripts/make-latest-json.mjs <version> <tag> <releaseDir> <outFile>")
  process.exit(1)
}

const baseUrl = `https://github.com/S2Sofficial/PixelClock/releases/download/${tag}`
const candidates = [
  {
    platform: "windows-x86_64",
    sigFile: `Pixel.Weather.Clock_${version}_x64-setup.exe.sig`,
    assetFile: "PixelWeatherClock-Windows-x64-setup.exe",
  },
  {
    platform: "darwin-aarch64",
    sigFile: "PixelWeatherClock-macOS-arm64.app.tar.gz.sig",
    assetFile: "PixelWeatherClock-macOS-arm64.app.tar.gz",
  },
  {
    platform: "darwin-x86_64",
    sigFile: "PixelWeatherClock-macOS-x64.app.tar.gz.sig",
    assetFile: "PixelWeatherClock-macOS-x64.app.tar.gz",
  },
]

const platforms = {}
for (const entry of candidates) {
  const sigPath = path.join(releaseDir, entry.sigFile)
  if (!fs.existsSync(sigPath)) {
    console.warn(`Skipping ${entry.platform}: missing signature file ${entry.sigFile}`)
    continue
  }
  const signature = fs.readFileSync(sigPath, "utf8").trim()
  if (!signature) {
    throw new Error(`Empty updater signature in ${entry.sigFile}`)
  }
  platforms[entry.platform] = {
    signature,
    url: `${baseUrl}/${entry.assetFile}`,
  }
}

if (Object.keys(platforms).length === 0) {
  throw new Error("No platform updater signatures found; cannot build latest.json")
}

const manifest = {
  version,
  notes: `Pixel Weather Clock v${version} (Windows x64, macOS Apple Silicon & Intel).`,
  pub_date: new Date().toISOString(),
  platforms,
}

fs.writeFileSync(outFile, `${JSON.stringify(manifest, null, 2)}\n`, "utf8")
console.log(`Wrote ${outFile} covering platforms: ${Object.keys(platforms).join(", ")}`)
