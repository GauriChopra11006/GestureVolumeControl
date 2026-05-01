/**
 * VolumeDisplay.js
 * ----------------
 * Shows current volume level as:
 *   - Large percentage number
 *   - Animated arc / radial gauge
 *   - Horizontal bar
 *   - Mute indicator
 */

import React, { useEffect, useRef } from "react";
import { useSocket } from "../context/SocketContext";
import "../styles/VolumeDisplay.css";

// Draw the arc gauge on a canvas element
function drawArc(canvas, volume, isMuted) {
  if (!canvas) return;
  const ctx    = canvas.getContext("2d");
  const size   = canvas.width;
  const cx     = size / 2;
  const cy     = size / 2;
  const radius = size * 0.38;
  const start  = Math.PI * 0.75;          // 135°
  const end    = Math.PI * 2.25;          // 405° (= 45°)
  const range  = end - start;

  ctx.clearRect(0, 0, size, size);

  // Background track
  ctx.beginPath();
  ctx.arc(cx, cy, radius, start, end);
  ctx.strokeStyle = "#2a2a3e";
  ctx.lineWidth   = 14;
  ctx.lineCap     = "round";
  ctx.stroke();

  // Filled arc
  const fillEnd = start + (volume / 100) * range;
  const color   = isMuted
    ? "#ef4444"
    : volume > 70
    ? "#22c55e"
    : volume > 30
    ? "#f59e0b"
    : "#3b82f6";

  ctx.beginPath();
  ctx.arc(cx, cy, radius, start, fillEnd);
  ctx.strokeStyle = color;
  ctx.lineWidth   = 14;
  ctx.lineCap     = "round";
  ctx.stroke();
}

export default function VolumeDisplay() {
  const { volumeData } = useSocket();
  const { volume, is_muted } = volumeData;
  const canvasRef = useRef(null);

  useEffect(() => {
    drawArc(canvasRef.current, is_muted ? 0 : volume, is_muted);
  }, [volume, is_muted]);

  const displayVol = is_muted ? 0 : volume;

  // Choose icon based on level
  const icon =
    is_muted || displayVol === 0
      ? "🔇"
      : displayVol < 30
      ? "🔈"
      : displayVol < 70
      ? "🔉"
      : "🔊";

  return (
    <div className="volume-card">
      <div className="volume-card-header">
        <span className="volume-card-label">Volume Level</span>
        {is_muted && <span className="mute-badge">MUTED</span>}
      </div>

      {/* Radial gauge */}
      <div className="gauge-wrapper">
        <canvas
          ref={canvasRef}
          width={200}
          height={200}
          className="gauge-canvas"
          aria-label={`Volume at ${displayVol}%`}
        />
        <div className="gauge-center">
          <span className="gauge-icon">{icon}</span>
          <span className="gauge-percent">{displayVol}%</span>
        </div>
      </div>

      {/* Horizontal bar */}
      <div className="vol-bar-track" role="progressbar" aria-valuenow={displayVol} aria-valuemin={0} aria-valuemax={100}>
        <div
          className="vol-bar-fill"
          style={{
            width: `${displayVol}%`,
            backgroundColor: is_muted
              ? "#ef4444"
              : displayVol > 70
              ? "#22c55e"
              : displayVol > 30
              ? "#f59e0b"
              : "#3b82f6",
          }}
        />
      </div>
      <div className="vol-bar-labels">
        <span>0</span>
        <span>50</span>
        <span>100</span>
      </div>
    </div>
  );
}
