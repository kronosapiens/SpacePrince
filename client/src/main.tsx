import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { ActivePlanetProvider } from "@/state/ActivePlanetContext";
import { InfoCardProvider } from "@/state/InfoCardContext";
import { PrinceStoreProvider } from "@/state/PrinceStore";
import { NEUTRAL, PLANET_PRIMARY } from "@/svg/palette";
import { applyTimings } from "@/svg/timings";
import { subscribeTuning } from "@/svg/tuning";
import { App } from "./App";
import "./style/reset.css";
import "./style/tokens.css";
import "./style/motion.css";
import "./style/layout.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("#root missing");

document.documentElement.style.setProperty("--gold", NEUTRAL.gold);
for (const [planet, color] of Object.entries(PLANET_PRIMARY)) {
  document.documentElement.style.setProperty(`--${planet.toLowerCase()}`, color);
}
applyTimings();
subscribeTuning(applyTimings);

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <BrowserRouter>
      <PrinceStoreProvider>
        <InfoCardProvider>
          <ActivePlanetProvider>
            <App />
          </ActivePlanetProvider>
        </InfoCardProvider>
      </PrinceStoreProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
