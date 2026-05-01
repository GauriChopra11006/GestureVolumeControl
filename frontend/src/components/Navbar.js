/**
 * Navbar.js
 * ---------
 * Top navigation bar with connection status indicator.
 */

import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import "../styles/Navbar.css";

export default function Navbar() {
  const { connected, cameraRunning } = useSocket();
  const location = useLocation();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        <span className="navbar-logo">✋</span>
        <span className="navbar-title">GestureVol</span>
      </div>

      <div className="navbar-links">
        <Link
          to="/"
          className={`nav-link ${location.pathname === "/" ? "nav-link--active" : ""}`}
        >
          Home
        </Link>
        <Link
          to="/dashboard"
          className={`nav-link ${location.pathname === "/dashboard" ? "nav-link--active" : ""}`}
        >
          Dashboard
        </Link>
      </div>

      <div className="navbar-status">
        {cameraRunning && (
          <span className="status-badge status-badge--recording">
            <span className="recording-dot" /> REC
          </span>
        )}
        <span className={`status-badge ${connected ? "status-badge--online" : "status-badge--offline"}`}>
          {connected ? "● Connected" : "○ Offline"}
        </span>
      </div>
    </nav>
  );
}
