/**
 * VideoFeed.js
 * ------------
 * Displays the annotated webcam stream received as base64 JPEG frames
 * over WebSocket. Shows a placeholder when the camera is not running.
 */

import React, { useRef, useEffect } from "react";
import { useSocket } from "../context/SocketContext";
import "../styles/VideoFeed.css";

export default function VideoFeed() {
  const { frameData, cameraRunning, volumeData } = useSocket();
  const imgRef = useRef(null);

  // Update the <img> src whenever a new frame arrives
  useEffect(() => {
    if (imgRef.current && frameData) {
      imgRef.current.src = `data:image/jpeg;base64,${frameData}`;
    }
  }, [frameData]);

  return (
    <div className="video-feed-card">
      <div className="video-feed-header">
        <span className="video-feed-label">📷 Live Feed</span>
        {cameraRunning && (
          <span className="fps-badge">
            {volumeData.fps} FPS
          </span>
        )}
      </div>

      <div className="video-feed-container">
        {cameraRunning ? (
          <img
            ref={imgRef}
            className="video-feed-img"
            alt="Annotated webcam feed"
          />
        ) : (
          <div className="video-feed-placeholder">
            <div className="placeholder-icon">📷</div>
            <p className="placeholder-text">Camera is not running</p>
            <p className="placeholder-hint">
              Click <strong>Start Camera</strong> to begin gesture detection
            </p>
          </div>
        )}

        {/* Overlay: hand not detected warning */}
        {cameraRunning && !volumeData.hand_detected && (
          <div className="no-hand-overlay">
            <span>🖐 No hand detected</span>
          </div>
        )}
      </div>
    </div>
  );
}
