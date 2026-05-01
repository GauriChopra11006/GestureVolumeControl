/**
 * StatusPanel.js
 * --------------
 * Shows real-time status indicators:
 *   - WebSocket connection
 *   - Camera running
 *   - Hand detected
 *   - Mute state
 *   - FPS
 */

import React from "react";
import { useSocket } from "../context/SocketContext";
import "../styles/StatusPanel.css";

function StatusRow({ label, value, type }) {
  return (
    <div className="status-row">
      <span className="status-row-label">{label}</span>
      <span className={`status-row-value status-row-value--${type}`}>
        {value}
      </span>
    </div>
  );
}

export default function StatusPanel() {
  const { connected, cameraRunning, volumeData } = useSocket();
  const { hand_detected, is_muted, fps } = volumeData;

  return (
    <div className="status-panel-card">
      <div className="status-panel-header">System Status</div>

      <div className="status-list">
        <StatusRow
          label="Backend"
          value={connected ? "Connected" : "Offline"}
          type={connected ? "good" : "bad"}
        />
        <StatusRow
          label="Camera"
          value={cameraRunning ? "Running" : "Stopped"}
          type={cameraRunning ? "good" : "neutral"}
        />
        <StatusRow
          label="Hand"
          value={hand_detected ? "Detected ✋" : "Not detected"}
          type={hand_detected ? "good" : "neutral"}
        />
        <StatusRow
          label="Audio"
          value={is_muted ? "Muted 🔇" : "Active 🔊"}
          type={is_muted ? "bad" : "good"}
        />
        <StatusRow
          label="FPS"
          value={cameraRunning ? `${fps} fps` : "—"}
          type={fps >= 20 ? "good" : fps > 0 ? "warn" : "neutral"}
        />
      </div>

      {/* Gesture guide */}
      <div className="gesture-guide">
        <div className="gesture-guide-title">Gesture Reference</div>
        <div className="gesture-item">
          <span className="gesture-emoji">🤏</span>
          <span className="gesture-desc">Pinch → adjust volume</span>
        </div>
        <div className="gesture-item">
          <span className="gesture-emoji">✊</span>
          <span className="gesture-desc">Fist → mute / unmute</span>
        </div>
        <div className="gesture-item">
          <span className="gesture-emoji">↕️</span>
          <span className="gesture-desc">Wider gap → louder</span>
        </div>
      </div>
    </div>
  );
}
