/**
 * ControlButtons.js
 * -----------------
 * Start / Stop camera buttons with loading state.
 */

import React, { useState } from "react";
import axios from "axios";
import { useSocket } from "../context/SocketContext";
import "../styles/ControlButtons.css";

const API = "http://localhost:5000";

export default function ControlButtons() {
  const { connected, cameraRunning, startCamera, stopCamera } = useSocket();
  const [loading, setLoading] = useState(false);

  const handleStart = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/start-camera`);
      startCamera(); // also emit via socket for immediate feedback
    } catch (err) {
      console.error("Failed to start camera:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleStop = async () => {
    setLoading(true);
    try {
      await axios.post(`${API}/stop-camera`);
      stopCamera();
    } catch (err) {
      console.error("Failed to stop camera:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="control-buttons">
      <button
        className="ctrl-btn ctrl-btn--start"
        onClick={handleStart}
        disabled={!connected || cameraRunning || loading}
        aria-label="Start camera"
      >
        {loading && !cameraRunning ? (
          <span className="btn-spinner" />
        ) : (
          "▶ Start Camera"
        )}
      </button>

      <button
        className="ctrl-btn ctrl-btn--stop"
        onClick={handleStop}
        disabled={!connected || !cameraRunning || loading}
        aria-label="Stop camera"
      >
        {loading && cameraRunning ? (
          <span className="btn-spinner" />
        ) : (
          "■ Stop Camera"
        )}
      </button>
    </div>
  );
}
