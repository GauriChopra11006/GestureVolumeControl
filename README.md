# ✋ Gesture Volume Controller

Control your system volume using hand gestures captured via webcam — no hardware required.

Built with **Python + Flask + OpenCV + MediaPipe** on the backend and **React** on the frontend, communicating in real time over **WebSockets (Socket.IO)**.

---

## 📸 Features

| Feature | Description |
|---|---|
| 🤏 Pinch gesture | Thumb ↔ index finger distance maps to volume 0–100% |
| ✊ Fist gesture | Closed fist instantly mutes the system audio |
| 📡 Live stream | Annotated webcam feed streamed at ~30 fps via WebSocket |
| 🎚️ Sensitivity | Adjustable multiplier (0.5× – 2.0×) from the UI |
| 📊 FPS counter | Real-time frame rate displayed on feed and dashboard |
| 🔇 Mute indicator | Visual badge on video and status panel |

---

## 📁 Project Structure

```
gesture-volume-controller/
│
├── backend/
│   ├── app.py               # Flask + Socket.IO server
│   ├── cv_module.py         # OpenCV + MediaPipe gesture detection
│   ├── volume_controller.py # pycaw system volume wrapper
│   └── requirements.txt
│
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.js
│   │   │   ├── VideoFeed.js
│   │   │   ├── VolumeDisplay.js
│   │   │   ├── StatusPanel.js
│   │   │   ├── SensitivitySlider.js
│   │   │   └── ControlButtons.js
│   │   ├── context/
│   │   │   └── SocketContext.js   # Shared WebSocket state
│   │   ├── pages/
│   │   │   ├── HomePage.js
│   │   │   └── DashboardPage.js
│   │   ├── styles/                # Plain CSS (no Tailwind)
│   │   ├── App.js
│   │   └── index.js
│   └── package.json
│
└── README.md
```

---

## ⚙️ Prerequisites

- **Python 3.9+**
- **Node.js 18+**
- A webcam
- Windows OS (pycaw is Windows-only; the backend falls back to stub mode on other platforms)

---

## 🚀 Getting Started

### 1. Backend

```bash
cd gesture-volume-controller/backend

# Create a virtual environment (recommended)
python -m venv venv
venv\Scripts\activate        # Windows
# source venv/bin/activate   # macOS/Linux

pip install -r requirements.txt
python app.py
```

The server starts on **http://localhost:5000**.

### 2. Frontend

```bash
cd gesture-volume-controller/frontend
npm install
npm start
```

The React app opens on **http://localhost:3000**.

---

## 🔗 API Reference

### REST Endpoints

| Method | Path | Description |
|---|---|---|
| POST | `/start-camera` | Start webcam capture loop |
| POST | `/stop-camera` | Stop webcam capture loop |
| GET | `/volume-data` | Latest volume snapshot (REST fallback) |

### WebSocket Events

**Server → Client**

| Event | Payload | Description |
|---|---|---|
| `volume_update` | `{ volume, is_muted, hand_detected, fps }` | Emitted every frame |
| `frame_data` | `{ frame: base64 }` | Annotated JPEG every 2nd frame |
| `camera_status` | `{ running: bool }` | Camera start/stop notification |
| `error` | `{ message: str }` | Error notification |

**Client → Server**

| Event | Payload | Description |
|---|---|---|
| `start_camera` | — | Start capture loop |
| `stop_camera` | — | Stop capture loop |
| `set_sensitivity` | `{ sensitivity: float }` | Adjust volume sensitivity (0.5–2.0) |

---

## 🧠 How It Works

### Why MediaPipe instead of a custom model?
MediaPipe Hands provides production-grade, real-time hand landmark detection (21 points per hand) without requiring training data, GPU, or model management. It runs efficiently on CPU at 30+ fps.

### Euclidean distance → volume mapping
```
distance = √((x₂−x₁)² + (y₂−y₁)²)   # pixels, thumb tip ↔ index tip
volume   = interp(distance, [20, 200], [0, 100])
```
`np.interp` performs linear interpolation and `np.clip` clamps the result to [0, 100].

### Latency handling
- Frames are processed in a background thread (non-blocking).
- Volume changes are smoothed with a rolling average (window = 6 frames) to eliminate jitter.
- JPEG quality is set to 70% and every other frame is transmitted to reduce WebSocket bandwidth.
- `eventlet` async mode in Flask-SocketIO enables efficient concurrent connections.

### Challenges in CV
- **Lighting** – MediaPipe is robust but struggles in very low light; ensure adequate illumination.
- **Noise / jitter** – Smoothing buffer averages out rapid fluctuations.
- **Detection failure** – The UI shows a "No hand detected" overlay and the volume holds its last value.
- **Distance calibration** – Min/max pixel distances are fixed constants; a future improvement would auto-calibrate per user.

---

## 🎤 Interview Talking Points

1. **Architecture** – Decoupled CV pipeline (cv_module.py) from the web server (app.py) for testability.
2. **Real-time** – WebSockets chosen over polling for sub-100ms latency.
3. **Smoothing** – `collections.deque` with `maxlen` gives O(1) rolling average.
4. **Extensibility** – `VolumeController` abstracts pycaw behind a clean interface; swap for ALSA on Linux.
5. **Production readiness** – Thread-safe shared state with `threading.Lock`, graceful camera release, CORS configured.

---

## 📦 Dependencies

### Backend
```
opencv-python    – webcam capture & image processing
mediapipe        – hand landmark detection
pycaw            – Windows system volume control
flask            – HTTP server
flask-socketio   – WebSocket support
flask-cors       – Cross-origin requests
numpy            – numerical operations
eventlet         – async I/O for Socket.IO
```

### Frontend
```
react            – UI framework
react-router-dom – client-side routing
socket.io-client – WebSocket client
axios            – HTTP requests
```
