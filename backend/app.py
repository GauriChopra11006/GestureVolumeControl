"""
app.py
------
Flask + Socket.IO backend for Gesture Volume Controller.

Endpoints:
  POST /start-camera  → start webcam capture loop
  POST /stop-camera   → stop webcam capture loop
  GET  /volume-data   → latest volume snapshot (REST fallback)

WebSocket events emitted to clients:
  volume_update  → { volume, is_muted, hand_detected, fps }
  frame_data     → base64-encoded JPEG annotated frame
  camera_status  → { running: bool }
  error          → { message: str }
"""

import base64
import threading
import time
import logging

import cv2
import numpy as np
from flask import Flask, jsonify
from flask_cors import CORS
from flask_socketio import SocketIO, emit

from cv_module import HandGestureDetector
from volume_controller import VolumeController

# ─────────────────────────────────────────────
#  App setup
# ─────────────────────────────────────────────
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
app.config["SECRET_KEY"] = "gesture-vol-secret"

CORS(app, resources={r"/*": {"origins": "*"}})

socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="eventlet",
    logger=False,
    engineio_logger=False,
)

# ─────────────────────────────────────────────
#  Shared state
# ─────────────────────────────────────────────
camera_running   = False
camera_thread    = None
state_lock       = threading.Lock()

latest_data = {
    "volume":       50,
    "is_muted":     False,
    "hand_detected": False,
    "fps":          0.0,
}

# Sensitivity multiplier (1.0 = default, set via socket event)
sensitivity: float = 1.0

# ─────────────────────────────────────────────
#  Volume controller (pycaw wrapper)
# ─────────────────────────────────────────────
volume_ctrl = VolumeController()


# ─────────────────────────────────────────────
#  Camera capture loop (runs in background thread)
# ─────────────────────────────────────────────
def camera_loop():
    """
    Continuously captures frames, runs gesture detection,
    updates system volume, and emits data over WebSocket.
    """
    global camera_running, latest_data, sensitivity

    detector = HandGestureDetector(smoothing_window=6)
    cap      = cv2.VideoCapture(0)

    if not cap.isOpened():
        logger.error("Cannot open webcam.")
        socketio.emit("error", {"message": "Cannot open webcam."})
        with state_lock:
            camera_running = False
        socketio.emit("camera_status", {"running": False})
        return

    cap.set(cv2.CAP_PROP_FRAME_WIDTH,  640)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
    cap.set(cv2.CAP_PROP_FPS,          30)

    logger.info("Camera loop started.")
    socketio.emit("camera_status", {"running": True})

    frame_skip = 0  # emit every other frame to reduce bandwidth

    while True:
        with state_lock:
            if not camera_running:
                break

        ret, frame = cap.read()
        if not ret:
            logger.warning("Failed to read frame.")
            time.sleep(0.05)
            continue

        # Mirror the frame for natural UX
        frame = cv2.flip(frame, 1)

        # Run gesture detection
        result = detector.process_frame(frame)

        # Apply sensitivity: scale the raw volume before setting
        raw_vol = result["volume_level"]
        adjusted_vol = int(min(100, raw_vol * sensitivity))

        # Update system volume
        if result["is_muted"]:
            volume_ctrl.set_mute(True)
        else:
            volume_ctrl.set_mute(False)
            volume_ctrl.set_volume(adjusted_vol / 100.0)

        # Update shared state
        with state_lock:
            latest_data = {
                "volume":        adjusted_vol,
                "is_muted":      result["is_muted"],
                "hand_detected": result["hand_detected"],
                "fps":           result["fps"],
            }

        # Emit volume data every frame
        socketio.emit("volume_update", latest_data)

        # Emit annotated frame every other frame (bandwidth optimisation)
        frame_skip += 1
        if frame_skip % 2 == 0:
            annotated = result.get("annotated_frame", frame)
            _, buffer  = cv2.imencode(
                ".jpg", annotated, [cv2.IMWRITE_JPEG_QUALITY, 70]
            )
            b64 = base64.b64encode(buffer).decode("utf-8")
            socketio.emit("frame_data", {"frame": b64})

        # ~30 fps cap
        time.sleep(0.033)

    cap.release()
    detector.release()
    logger.info("Camera loop stopped.")
    socketio.emit("camera_status", {"running": False})


# ─────────────────────────────────────────────
#  REST endpoints
# ─────────────────────────────────────────────

@app.route("/start-camera", methods=["POST"])
def start_camera():
    global camera_running, camera_thread

    with state_lock:
        if camera_running:
            return jsonify({"status": "already_running"}), 200
        camera_running = True

    camera_thread = threading.Thread(target=camera_loop, daemon=True)
    camera_thread.start()
    return jsonify({"status": "started"}), 200


@app.route("/stop-camera", methods=["POST"])
def stop_camera():
    global camera_running

    with state_lock:
        camera_running = False

    return jsonify({"status": "stopped"}), 200


@app.route("/volume-data", methods=["GET"])
def volume_data():
    """REST fallback – returns the latest snapshot."""
    with state_lock:
        data = dict(latest_data)
    return jsonify(data), 200


# ─────────────────────────────────────────────
#  Socket.IO events
# ─────────────────────────────────────────────

@socketio.on("connect")
def on_connect():
    logger.info("Client connected.")
    with state_lock:
        emit("camera_status", {"running": camera_running})
        emit("volume_update",  dict(latest_data))


@socketio.on("disconnect")
def on_disconnect():
    logger.info("Client disconnected.")


@socketio.on("set_sensitivity")
def on_set_sensitivity(data):
    """
    Client sends { sensitivity: float } (0.5 – 2.0).
    Adjusts how aggressively finger distance maps to volume.
    """
    global sensitivity
    val = float(data.get("sensitivity", 1.0))
    sensitivity = max(0.5, min(2.0, val))
    logger.info(f"Sensitivity set to {sensitivity}")
    emit("sensitivity_ack", {"sensitivity": sensitivity})


@socketio.on("start_camera")
def on_start_camera():
    global camera_running, camera_thread

    with state_lock:
        if camera_running:
            emit("camera_status", {"running": True})
            return
        camera_running = True

    camera_thread = threading.Thread(target=camera_loop, daemon=True)
    camera_thread.start()


@socketio.on("stop_camera")
def on_stop_camera():
    global camera_running

    with state_lock:
        camera_running = False


# ─────────────────────────────────────────────
#  Entry point
# ─────────────────────────────────────────────
if __name__ == "__main__":
    logger.info("Starting Gesture Volume Controller backend on port 5000 …")
    socketio.run(app, host="0.0.0.0", port=5000, debug=False)
