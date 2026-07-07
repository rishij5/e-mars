import { LandingScreen } from "./shell/screens/LandingScreen";

// Phase 1 will switch between LandingScreen / LobbyScreen / GameHost
// based on RTDB room state. No room yet, so only the landing view exists.
export function App() {
  return <LandingScreen />;
}
