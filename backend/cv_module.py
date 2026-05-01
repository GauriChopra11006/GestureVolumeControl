"""
cv_module.py
------------
Computer Vision module for Gesture Volume Controller.
Handles hand detection, landmark extraction, gesture recognition,
and volume mapping using MediaPipe and OpenCV.
"""

import cv2
import mediapipe as mp
import numpy as np
import math
import time
from collections import deque


# ─────────────────────────────────────────────
#  Landmark IDs (MediaPipe Hand Landmarks)
# ─────────────────────────────────────────────
THUMB_TIP   = 4
INDEX_TIP   = 8
MIDDLE_TIP  = 12
RING_TIP    = 16
PINKY_TIP   = 20
WRIST       = 0

# Finger base (MCP) landmarks for fist detection
FINGER_MCPS = [5, 9, 13, 17]
FINGER_TIPS = [8, 12, 16, 20]


class HandGestureDetector:
    """
    Detects hand landmarks and interprets gestures for volume control.

    Gestures:
      - Pinch (thumb ↔ index distance) → volume level
      - Closed fist                     → mute
    """

    def __init__(
        self,
        max_hands: int = 1,
        detection_confidence: float = 0.7,
        tracking_confidence: float = 0.7,
        smoothing_window: int = 5,
    ):
        self.mp_hands   = mp.solutions.hands
        self.mp_drawing = mp.solutions.drawing_utils
        self.mp_styles  = mp.solutions.drawing_styles

        self.hands = self.mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=max_hands,
            min_detection_confidence=detection_confidence,
            min_tracking_confidence=tracking_confidence,
        )

        # Smoothing buffer – keeps last N volume readings
        self._vol_buffer: deque = deque(maxlen=smoothing_window)

        # FPS tracking
        self._prev_time: float = 0.0

        # Distance calibration (pixels) – updated per frame
        self._min_dist: float = 20.0
        self._max_dist: float = 200.0

    # ──────────────────────────────────────────
    #  Public API
    # ──────────────────────────────────────────

    def process_frame(self, frame: np.ndarray) -> dict:
        """
        Process a single BGR frame.

        Returns a dict with:
          - annotated_frame : np.ndarray  (BGR, with drawings)
          - hand_detected   : bool
          - volume_level    : int  (0–100)
          - is_muted        : bool
          - fps             : float
          - thumb_pos       : tuple | None
          - index_pos       : tuple | None
          - distance        : float | None
        """
        result = {
            "hand_detected": False,
            "volume_level":  0,
            "is_muted":      False,
            "fps":           0.0,
            "thumb_pos":     None,
            "index_pos":     None,
            "distance":      None,
        }

        fps = self._calc_fps()
        result["fps"] = round(fps, 1)

        # Convert BGR → RGB for MediaPipe
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        rgb.flags.writeable = False
        detection = self.hands.process(rgb)
        rgb.flags.writeable = True

        h, w, _ = frame.shape

        if detection.multi_hand_landmarks:
            result["hand_detected"] = True
            landmarks = detection.multi_hand_landmarks[0]

            # Draw skeleton
            self.mp_drawing.draw_landmarks(
                frame,
                landmarks,
                self.mp_hands.HAND_CONNECTIONS,
                self.mp_styles.get_default_hand_landmarks_style(),
                self.mp_styles.get_default_hand_connections_style(),
            )

            lm = landmarks.landmark

            # Pixel coordinates for key points
            thumb_x  = int(lm[THUMB_TIP].x  * w)
            thumb_y  = int(lm[THUMB_TIP].y  * h)
            index_x  = int(lm[INDEX_TIP].x  * w)
            index_y  = int(lm[INDEX_TIP].y  * h)

            result["thumb_pos"] = (thumb_x, thumb_y)
            result["index_pos"] = (index_x, index_y)

            # ── Fist / mute detection ──────────────────
            is_fist = self._detect_fist(lm, w, h)
            result["is_muted"] = is_fist

            if is_fist:
                result["volume_level"] = 0
                self._draw_mute_indicator(frame, w, h)
            else:
                # ── Pinch distance → volume ────────────
                dist = self._euclidean(thumb_x, thumb_y, index_x, index_y)
                result["distance"] = round(dist, 2)

                raw_vol = self._distance_to_volume(dist)
                smooth_vol = self._smooth_volume(raw_vol)
                result["volume_level"] = smooth_vol

                # Draw visual feedback
                self._draw_pinch_feedback(
                    frame, thumb_x, thumb_y, index_x, index_y, smooth_vol
                )

        # Overlay FPS
        self._draw_fps(frame, fps)

        result["annotated_frame"] = frame
        return result

    def release(self):
        """Release MediaPipe resources."""
        self.hands.close()

    # ──────────────────────────────────────────
    #  Private helpers
    # ──────────────────────────────────────────

    @staticmethod
    def _euclidean(x1: float, y1: float, x2: float, y2: float) -> float:
        """Euclidean distance between two 2-D points."""
        return math.hypot(x2 - x1, y2 - y1)

    def _distance_to_volume(self, dist: float) -> int:
        """
        Map pixel distance (thumb ↔ index) to a 0–100 volume level.
        Uses np.interp for clean linear interpolation and clamps the result.
        """
        vol = np.interp(dist, [self._min_dist, self._max_dist], [0, 100])
        return int(np.clip(vol, 0, 100))

    def _smooth_volume(self, raw: int) -> int:
        """
        Smooth volume using a rolling average to eliminate jitter.
        """
        self._vol_buffer.append(raw)
        return int(np.mean(self._vol_buffer))

    def _detect_fist(self, lm, w: int, h: int) -> bool:
        """
        Detect a closed fist by checking whether all four finger tips
        are below (closer to wrist than) their respective MCP joints.
        """
        for tip_id, mcp_id in zip(FINGER_TIPS, FINGER_MCPS):
            tip_y = lm[tip_id].y * h
            mcp_y = lm[mcp_id].y * h
            # In image coords, larger y = lower on screen = closer to wrist
            if tip_y < mcp_y:
                return False  # At least one finger is extended
        return True

    def _calc_fps(self) -> float:
        now = time.time()
        fps = 1.0 / (now - self._prev_time) if self._prev_time else 0.0
        self._prev_time = now
        return fps

    # ──────────────────────────────────────────
    #  Drawing helpers
    # ──────────────────────────────────────────

    @staticmethod
    def _draw_pinch_feedback(
        frame: np.ndarray,
        tx: int, ty: int,
        ix: int, iy: int,
        volume: int,
    ):
        """Draw line between thumb & index, circles on tips, volume bar."""
        # Line between fingertips
        cv2.line(frame, (tx, ty), (ix, iy), (0, 255, 0), 3)

        # Circles on tips
        cv2.circle(frame, (tx, ty), 10, (255, 0, 255), cv2.FILLED)
        cv2.circle(frame, (ix, iy), 10, (255, 0, 255), cv2.FILLED)

        # Midpoint circle
        mid_x = (tx + ix) // 2
        mid_y = (ty + iy) // 2
        cv2.circle(frame, (mid_x, mid_y), 8, (0, 255, 0), cv2.FILLED)

        # Volume bar (left side)
        bar_x, bar_y_top, bar_y_bot = 50, 150, 400
        bar_height = bar_y_bot - bar_y_top
        filled_y   = int(bar_y_bot - (volume / 100) * bar_height)

        cv2.rectangle(frame, (bar_x, bar_y_top), (bar_x + 30, bar_y_bot),
                      (200, 200, 200), 2)
        cv2.rectangle(frame, (bar_x, filled_y), (bar_x + 30, bar_y_bot),
                      (0, 255, 0), cv2.FILLED)
        cv2.putText(frame, f"{volume}%",
                    (bar_x - 5, bar_y_bot + 25),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

    @staticmethod
    def _draw_mute_indicator(frame: np.ndarray, w: int, h: int):
        """Overlay a red MUTE badge when fist is detected."""
        cv2.rectangle(frame, (w // 2 - 80, 20), (w // 2 + 80, 60),
                      (0, 0, 200), cv2.FILLED)
        cv2.putText(frame, "MUTED",
                    (w // 2 - 55, 50),
                    cv2.FONT_HERSHEY_SIMPLEX, 1.0, (255, 255, 255), 2)

    @staticmethod
    def _draw_fps(frame: np.ndarray, fps: float):
        """Draw FPS counter in the top-right corner."""
        h, w, _ = frame.shape
        cv2.putText(frame, f"FPS: {fps:.1f}",
                    (w - 130, 30),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.7, (0, 200, 255), 2)
