import { useState } from "react";
import { Button, Input, Panel } from "../../ui";
import "./LandingScreen.css";

export function LandingScreen() {
  const [joinCode, setJoinCode] = useState("");

  // Phase 1 wires these into shell/room/roomApi.ts.
  function handleCreateRoom() {
    console.log("Create Room — not wired up yet");
  }

  function handleJoin() {
    console.log("Join by code — not wired up yet:", joinCode);
  }

  return (
    <div className="landing">
      <Panel className="landing__card">
        <h1 className="landing__title">NEON ARCADE</h1>
        <p className="landing__subtitle">No account. Just a room code.</p>

        <div className="landing__actions">
          <Button variant="primary" onClick={handleCreateRoom}>
            Create Room
          </Button>

          <div className="landing__divider">
            <span>or</span>
          </div>

          <form
            className="landing__join"
            onSubmit={(e) => {
              e.preventDefault();
              handleJoin();
            }}
          >
            <Input
              code
              placeholder="CODE"
              maxLength={4}
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value)}
              aria-label="Room code"
            />
            <Button type="submit" variant="ghost" disabled={joinCode.length !== 4}>
              Join by code
            </Button>
          </form>
        </div>
      </Panel>
    </div>
  );
}
