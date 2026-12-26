import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { DRAFT_BASE, DRAFT_HOUSES } from "@/routes";
import { ActivePlanetProvider } from "@/state/ActivePlanetContext";
import { InfoCardProvider } from "@/state/InfoCardContext";
import { PrinceStoreProvider } from "@/state/PrinceStore";
import { applyTimings } from "@/svg/timings";
import { subscribeTuning } from "@/svg/tuning";
import { App } from "./App";
import "./style/reset.css";
import "./style/tokens.css";
import "./style/motion.css";
import "./style/layout.css";

const rootEl = document.getElementById("root");
if (!rootEl) throw new Error("#root missing");

applyTimings();
subscribeTuning(applyTimings);

ReactDOM.createRoot(rootEl).render(
  <React.StrictMode>
    <BrowserRouter basename={DRAFT_HOUSES ? DRAFT_BASE : undefined}>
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
