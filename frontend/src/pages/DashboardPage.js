/**
 * DashboardPage.js
 * ----------------
 * Live control dashboard – webcam feed, volume visualisation,
 * status indicators, and sensitivity control.
 */

import React from "react";
import { useSocket } from "../context/SocketContext";
import VideoFeed from "../components/VideoFeed";
import VolumeDisplay from "../components/VolumeDisplay";
import StatusPanel from "../components/StatusPanel";
import SensitivitySlider from "../components/SensitivitySlider";
import ControlButtons from "../components/ControlButtons";
import "../styles/DashboardPage.css";

export default function DashboardPage() {
  const { connected } = useSocket();

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1 className="dashboard-title">Live Control Dashboard</h1>
        <p className="dashboard-subtitle">
          Use hand gestures in front of your webcam to control system volume.
        </p>
      </div>

      {!connected && (
        <div className="offline-banner">
          ⚠️ Backend is not connected. Please start <code>app.py</code> and
          refresh.
        </div>
      )}

      <div className="dashboard-grid">
        {/* Left column – webcam feed */}
        <div className="dashboard-col dashboard-col--left">
          <VideoFeed />
          <ControlButtons />
        </div>

        {/* Right column – data panels */}
        <div className="dashboard-col dashboard-col--right">
          <VolumeDisplay />
          <StatusPanel />
          <SensitivitySlider />
        </div>
      </div>
    </div>
  );
}
