import fs from "node:fs"
import path from "node:path"
import esbuild from "esbuild"

const root = process.cwd()
const outDir = path.join(root, "docs")
fs.mkdirSync(outDir, { recursive: true })

const buildResult = await esbuild.build({
  entryPoints: [path.join(root, "src", "showcase", "runtime.tsx")],
  bundle: true,
  minify: true,
  write: false,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  alias: {
    "@": path.join(root, "src"),
  },
  define: {
    "process.env.NODE_ENV": '"production"',
  },
})

const runtimeCode = buildResult.outputFiles[0].text.replace(/<\/script/gi, "<\\/script")
const fontPath = path.join(
  root,
  "node_modules",
  "@fontsource",
  "hedvig-letters-sans",
  "files",
  "hedvig-letters-sans-latin-400-normal.woff2",
)
const fontBase64 = fs.readFileSync(fontPath).toString("base64")

const template = fs.readFileSync(path.join(root, "src", "showcase", "template.html"), "utf8")
const finalHtml = template
  .replace("__FONT_BASE64__", () => fontBase64)
  .replace("/*__RUNTIME_BUNDLE__*/", () => runtimeCode)

const outPath = path.join(outDir, "index.html")
fs.writeFileSync(outPath, finalHtml, "utf8")

const kb = (Buffer.byteLength(finalHtml, "utf8") / 1024).toFixed(1)
console.log(`Built self-contained GitHub Pages showcase: docs/index.html (${kb} KB)`)
