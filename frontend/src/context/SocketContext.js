/**
 * SocketContext.js
 * ----------------
 * Provides a single Socket.IO connection and shared gesture/volume state
 * to the entire React component tree.
 */

import React, {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  useCallback,
} from "react";
import { io } from "socket.io-client";

const BACKEND_URL = "http://localhost:5000";

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const socketRef = useRef(null);

  // ── Connection state ──────────────────────────────────────────────
  const [connected, setConnected]       = useState(false);
  const [cameraRunning, setCameraRunning] = useState(false);

  // ── Gesture / volume data ─────────────────────────────────────────
  const [volumeData, setVolumeData] = useState({
    volume:        50,
    is_muted:      false,
    hand_detected: false,
    fps:           0,
  });

  // ── Live annotated frame (base64 JPEG) ────────────────────────────
  const [frameData, setFrameData] = useState(null);

  // ── Sensitivity (controlled from UI) ─────────────────────────────
  const [sensitivity, setSensitivityState] = useState(1.0);

  // ─────────────────────────────────────────────────────────────────
  //  Initialise socket once
  // ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const socket = io(BACKEND_URL, {
      transports: ["websocket"],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socketRef.current = socket;

    socket.on("connect",    () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));

    socket.on("camera_status", ({ running }) => setCameraRunning(running));

    socket.on("volume_update", (data) => setVolumeData(data));

    socket.on("frame_data", ({ frame }) => setFrameData(frame));

    return () => {
      socket.disconnect();
    };
  }, []);

  // ─────────────────────────────────────────────────────────────────
  //  Actions
  // ─────────────────────────────────────────────────────────────────

  const startCamera = useCallback(() => {
    socketRef.current?.emit("start_camera");
  }, []);

  const stopCamera = useCallback(() => {
    socketRef.current?.emit("stop_camera");
  }, []);

  const setSensitivity = useCallback((value) => {
    setSensitivityState(value);
    socketRef.current?.emit("set_sensitivity", { sensitivity: value });
  }, []);

  // ─────────────────────────────────────────────────────────────────
  //  Context value
  // ─────────────────────────────────────────────────────────────────
  const value = {
    connected,
    cameraRunning,
    volumeData,
    frameData,
    sensitivity,
    startCamera,
    stopCamera,
    setSensitivity,
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
}

/** Convenience hook */
export function useSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error("useSocket must be used inside <SocketProvider>");
  return ctx;
}
