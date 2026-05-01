/**
 * SensitivitySlider.js
 * --------------------
 * Lets the user tune how aggressively finger distance maps to volume.
 * Emits the value to the backend via Socket.IO.
 */

import React from "react";
import { useSocket } from "../context/SocketContext";
import "../styles/SensitivitySlider.css";

const PRESETS = [
  { label: "Low",    value: 0.6 },
  { label: "Normal", value: 1.0 },
  { label: "High",   value: 1.5 },
  { label: "Max",    value: 2.0 },
];

export default function SensitivitySlider() {
  const { sensitivity, setSensitivity } = useSocket();

  const handleChange = (e) => {
    setSensitivity(parseFloat(e.target.value));
  };

  return (
    <div className="sensitivity-card">
      <div className="sensitivity-header">
        <span className="sensitivity-label">🎚️ Sensitivity</span>
        <span className="sensitivity-value">{sensitivity.toFixed(1)}×</span>
      </div>

      <input
        type="range"
        className="sensitivity-range"
        min="0.5"
        max="2.0"
        step="0.1"
        value={sensitivity}
        onChange={handleChange}
        aria-label="Sensitivity control"
      />

      <div className="sensitivity-track-labels">
        <span>0.5×</span>
        <span>1.0×</span>
        <span>1.5×</span>
        <span>2.0×</span>
      </div>

      {/* Quick presets */}
      <div className="sensitivity-presets">
        {PRESETS.map((p) => (
          <button
            key={p.label}
            className={`preset-btn ${Math.abs(sensitivity - p.value) < 0.05 ? "preset-btn--active" : ""}`}
            onClick={() => setSensitivity(p.value)}
          >
            {p.label}
          </button>
        ))}
      </div>

      <p className="sensitivity-hint">
        Higher sensitivity = larger volume change per finger movement.
      </p>
    </div>
  );
}
