import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useMatch } from "react-router-dom";
import { ActivePlanetTint } from "@/components/ActivePlanetTint";
import { Starfield } from "@/components/Starfield";
import { DevChrome } from "@/components/DevChrome";
import { ROUTES } from "./routes";
import { TitleScreen } from "@/screens/TitleScreen";
import { PlaySurface } from "@/screens/PlaySurface";
import { IndexScreen } from "@/screens/IndexScreen";
import { TokenScreen } from "@/screens/TokenScreen";
import { GameLayout } from "@/screens/GameLayout";
import { installAudioUnlock } from "@/audio/engine";
import { useDevMode } from "@/state/settings";

const GalleryScreen = lazy(() => import("@/screens/GalleryScreen"));
const CrossingPreview = import.meta.env.DEV && lazy(() => import("@/screens/CrossingPreview"));
const HousePreview = import.meta.env.DEV && lazy(() => import("@/screens/HousePreview"));

export function App() {
  // Audio boots on the first gesture (browser autoplay policy); every sound
  // call before then no-ops.
  useEffect(() => installAudioUnlock(), []);
  const devMode = useDevMode();
  const preview = useMatch(`${ROUTES.gallery}/:preview`);
  return (
    <>
      <Starfield />
      <ActivePlanetTint />
      <Routes>
        <Route element={<GameLayout />}>
          <Route path={ROUTES.title} element={<TitleScreen />} />
          <Route path={ROUTES.play} element={<PlaySurface />} />
        </Route>
        <Route path={ROUTES.index} element={<IndexScreen />} />
        <Route path={ROUTES.token} element={<TokenScreen />} />
        {CrossingPreview && <Route path={ROUTES.crossingPreview} element={
          <Suspense fallback={null}><CrossingPreview /></Suspense>
        } />}
        {HousePreview && <Route path={ROUTES.housePreview} element={
          <Suspense fallback={null}><HousePreview /></Suspense>
        } />}
        <Route path={ROUTES.gallery} element={
          <Suspense fallback={<div className="screen">Loading gallery…</div>}>
            <GalleryScreen />
          </Suspense>
        } />
        <Route path="*" element={<Navigate to={ROUTES.title} replace />} />
      </Routes>
      {devMode && !preview && <DevChrome />}
    </>
  );
}
