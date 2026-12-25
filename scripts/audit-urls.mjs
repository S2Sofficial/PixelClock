import fs from "node:fs"
import path from "node:path"

const ALLOWED_PATTERNS = [
  /^https:\/\/api\.open-meteo\.com\b/,
  /^https:\/\/geocoding-api\.open-meteo\.com\b/,
  /^https:\/\/github\.com\/S2Sofficial\/PixelClock\b/,
  /^http:\/\/www\.w3\.org\/(2000\/svg|1999\/xhtml|1999\/xlink|1998\/Math\/MathML|XML\/1998\/namespace)\b/,
  /^https:\/\/react\.dev\/errors\b/,
  /^https:\/\/schema\.tauri\.app\b/,
  /^http:\/\/www\.apple\.com\/DTDs\/PropertyList-1\.0\.dtd\b/,
  /^http:\/\/localhost:1420\b/, // Dev URL only used by `tauri dev`, never bundled in prod
]

const IGNORE_FILES = new Set(["manifest.json"]) // Uses browser permission globs http://*/*

function scanDir(root) {
  const results = []
  if (!fs.existsSync(root)) return results
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name)
    if (entry.isDirectory()) {
      if (entry.name === "target" || entry.name === "node_modules" || entry.name === "gen") continue
      results.push(...scanDir(full))
    } else if (/\.(js|html|css|json|rs|plist|toml|nsh)$/i.test(entry.name)) {
      if (IGNORE_FILES.has(entry.name)) continue
      const text = fs.readFileSync(full, "utf8")
      const matches = text.match(/https?:\/\/[^\s"'`)\\<>]+/g) || []
      for (const url of matches) {
        results.push({ file: path.relative(process.cwd(), full), url })
      }
    }
  }
  return results
}

const findings = [...scanDir("dist"), ...scanDir("dist-ext"), ...scanDir("src-tauri")]
const unexpected = findings.filter((item) => !ALLOWED_PATTERNS.some((re) => re.test(item.url)))
const summary = [...new Set(findings.map((f) => `${f.file} -> ${f.url}`))].sort()

console.log(`Scanned ${summary.length} unique URL references across dist, dist-ext, and src-tauri.`)
for (const line of summary) console.log(`  ${line}`)

if (unexpected.length > 0) {
  console.error("\nUnexpected external URLs found:")
  for (const item of unexpected) console.error(`  ${item.file}: ${item.url}`)
  process.exit(1)
}
console.log("\nStatic URL privacy audit passed cleanly.")
