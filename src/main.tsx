import "@fontsource/hedvig-letters-sans/400.css"
import "./index.css"
import "./app.css"
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import { WeatherWidgetApp } from "./components/WeatherWidgetApp"

const rootEl = document.getElementById("root")
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <WeatherWidgetApp />
    </StrictMode>,
  )
}
