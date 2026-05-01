/**
 * HomePage.js
 * -----------
 * Landing page – explains the app and lets the user navigate to the dashboard.
 */

import React from "react";
import { useNavigate } from "react-router-dom";
import { useSocket } from "../context/SocketContext";
import "../styles/HomePage.css";

const FEATURES = [
  {
    icon: "✋",
    title: "Hand Gesture Control",
    desc: "Pinch your thumb and index finger to adjust volume in real time.",
  },
  {
    icon: "✊",
    title: "Fist to Mute",
    desc: "Close your fist completely to instantly mute the system audio.",
  },
  {
    icon: "📡",
    title: "Real-Time Streaming",
    desc: "Annotated webcam feed streamed live via WebSockets at ~30 fps.",
  },
  {
    icon: "🎚️",
    title: "Sensitivity Control",
    desc: "Fine-tune how aggressively finger distance maps to volume.",
  },
];

export default function HomePage() {
  const navigate = useNavigate();
  const { connected } = useSocket();

  return (
    <div className="home-page">
      {/* ── Hero ─────────────────────────────────────────────── */}
      <section className="hero">
        <div className="hero-badge">AI-Powered · Computer Vision</div>
        <h1 className="hero-title">
          Control Volume with
          <span className="hero-accent"> Hand Gestures</span>
        </h1>
        <p className="hero-subtitle">
          Point your webcam, pinch your fingers, and watch your system volume
          respond in real time — no hardware required.
        </p>

        <div className="hero-actions">
          <button
            className="btn btn-primary"
            onClick={() => navigate("/dashboard")}
          >
            Open Dashboard →
          </button>
          <a
            className="btn btn-outline"
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
          >
            View Source
          </a>
        </div>

        <div className={`connection-pill ${connected ? "online" : "offline"}`}>
          <span className="pill-dot" />
          {connected ? "Backend connected" : "Backend offline — start app.py"}
        </div>
      </section>

      {/* ── Feature cards ────────────────────────────────────── */}
      <section className="features">
        <h2 className="section-title">How it works</h2>
        <div className="feature-grid">
          {FEATURES.map((f) => (
            <div className="feature-card" key={f.title}>
              <div className="feature-icon">{f.icon}</div>
              <h3 className="feature-name">{f.title}</h3>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Tech stack ───────────────────────────────────────── */}
      <section className="tech-stack">
        <h2 className="section-title">Tech Stack</h2>
        <div className="stack-row">
          {["Python", "Flask", "OpenCV", "MediaPipe", "pycaw", "React", "Socket.IO"].map(
            (t) => (
              <span className="stack-badge" key={t}>
                {t}
              </span>
            )
          )}
        </div>
      </section>
    </div>
  );
}
