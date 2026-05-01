"""
volume_controller.py
--------------------
Thin wrapper around pycaw for Windows system volume control.
Falls back gracefully on non-Windows platforms (useful for dev/testing).
"""

import logging
import platform

logger = logging.getLogger(__name__)


class VolumeController:
    """
    Controls system master volume via pycaw (Windows) or a no-op stub
    on other platforms.

    Usage:
        vc = VolumeController()
        vc.set_volume(0.75)   # 75 %
        vc.set_mute(True)
        current = vc.get_volume()
    """

    def __init__(self):
        self._interface = None
        self._is_windows = platform.system() == "Windows"

        if self._is_windows:
            self._init_pycaw()
        else:
            logger.warning(
                "Non-Windows platform detected. "
                "Volume control will run in stub mode."
            )

    # ──────────────────────────────────────────
    #  Initialisation
    # ──────────────────────────────────────────

    def _init_pycaw(self):
        try:
            from ctypes import cast, POINTER
            from comtypes import CLSCTX_ALL
            from pycaw.pycaw import AudioUtilities, IAudioEndpointVolume

            devices   = AudioUtilities.GetSpeakers()
            interface = devices.Activate(
                IAudioEndpointVolume._iid_, CLSCTX_ALL, None
            )
            self._interface = cast(interface, POINTER(IAudioEndpointVolume))
            logger.info("pycaw audio interface initialised.")
        except Exception as exc:
            logger.error(f"Failed to initialise pycaw: {exc}")
            self._interface = None

    # ──────────────────────────────────────────
    #  Public API
    # ──────────────────────────────────────────

    def set_volume(self, level: float):
        """
        Set master volume.

        Parameters
        ----------
        level : float
            Value in [0.0, 1.0].
        """
        level = max(0.0, min(1.0, level))

        if self._interface:
            try:
                self._interface.SetMasterVolumeLevelScalar(level, None)
            except Exception as exc:
                logger.error(f"set_volume error: {exc}")
        else:
            logger.debug(f"[stub] set_volume({level:.2f})")

    def get_volume(self) -> float:
        """Return current master volume in [0.0, 1.0]."""
        if self._interface:
            try:
                return self._interface.GetMasterVolumeLevelScalar()
            except Exception as exc:
                logger.error(f"get_volume error: {exc}")
        return 0.5  # stub default

    def set_mute(self, mute: bool):
        """Mute or unmute the master output."""
        if self._interface:
            try:
                self._interface.SetMute(int(mute), None)
            except Exception as exc:
                logger.error(f"set_mute error: {exc}")
        else:
            logger.debug(f"[stub] set_mute({mute})")

    def is_muted(self) -> bool:
        """Return True if the master output is currently muted."""
        if self._interface:
            try:
                return bool(self._interface.GetMute())
            except Exception as exc:
                logger.error(f"is_muted error: {exc}")
        return False
