import ctypes
import logging
import sys
import time
from ctypes import wintypes
from datetime import timedelta
from pathlib import Path

from monitor.activity_tracker import (
    get_idle_seconds,
    current_timestamp,
    save_activity_record,
    same_activity,
    apply_subject_suggestion,
)
from monitor.database import initialize_database
from monitor.window_tracker import get_active_window
from monitor.settings import is_excluded_app
from monitor.api_client import (
    sync_pending_activities,
    get_subjects_with_cache,
    ApiClientError,
)

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
STOP_FILE = DATA / "stop_tracker"
LOG_FILE = DATA / "background_tracker.log"

POLL_INTERVAL = 2
SYNC_INTERVAL = 30
SUBJECT_REFRESH_INTERVAL = 600
IDLE_THRESHOLD_SECONDS = 60

MUTEX_NAME = "Local\\StudyPartnerActivityTracker"


def acquire_mutex():
    kernel32 = ctypes.windll.kernel32

    kernel32.CreateMutexW.argtypes = [
        wintypes.LPVOID,
        wintypes.BOOL,
        wintypes.LPCWSTR,
    ]
    kernel32.CreateMutexW.restype = wintypes.HANDLE

    kernel32.CloseHandle.argtypes = [wintypes.HANDLE]
    kernel32.CloseHandle.restype = wintypes.BOOL

    kernel32.ReleaseMutex.argtypes = [wintypes.HANDLE]
    kernel32.ReleaseMutex.restype = wintypes.BOOL

    handle = kernel32.CreateMutexW(
        None,
        True,
        MUTEX_NAME,
    )

    error = kernel32.GetLastError()

    if not handle:
        raise ctypes.WinError(error)

    if error == 183:
        kernel32.CloseHandle(handle)
        return None

    return handle


def refresh_subjects():
    try:
        subjects = get_subjects_with_cache()
        logging.info("Subject list loaded: %s subjects", len(subjects))
        return subjects

    except ApiClientError:
        logging.exception("Unable to load subjects")
        return []


def log_tracking(activity):
    logging.info(
        "Tracking %s | %s",
        activity["app_name"],
        activity["window_title"],
    )

    suggestion = activity.get("suggested_subject_name")

    if suggestion:
        logging.info(
            "Suggested subject: %s | ID: %s | Score: %s",
            suggestion,
            activity.get("suggested_subject_id"),
            activity.get("suggestion_score"),
        )


def main():
    DATA.mkdir(parents=True, exist_ok=True)

    mutex = acquire_mutex()

    if mutex is None:
        return

    try:
        STOP_FILE.unlink(missing_ok=True)

        with LOG_FILE.open(
            "a",
            encoding="utf-8",
            buffering=1,
        ) as log:

            sys.stdout = log
            sys.stderr = log

            logging.basicConfig(
                stream=log,
                level=logging.INFO,
                format="%(asctime)s %(levelname)s %(message)s",
                force=True,
            )

            logging.info("Background tracker started")

            initialize_database()

            subjects = refresh_subjects()
            last_subject_refresh = time.monotonic()

            try:
                sync_pending_activities()
            except Exception:
                logging.exception("Initial sync unavailable")

            last_sync = time.monotonic()
            active = None

            while not STOP_FILE.exists():

                now = current_timestamp()
                monotonic_now = time.monotonic()

                if monotonic_now - last_subject_refresh >= SUBJECT_REFRESH_INTERVAL:
                    subjects = refresh_subjects()
                    last_subject_refresh = monotonic_now

                if monotonic_now - last_sync >= SYNC_INTERVAL:
                    try:
                        result = sync_pending_activities()

                        logging.info(
                            "Sync: %s uploaded, %s failed",
                            result["synced"],
                            result["failed"],
                        )

                    except Exception:
                        logging.exception("Sync unavailable")

                    last_sync = monotonic_now

                idle_seconds = get_idle_seconds()

                if idle_seconds >= IDLE_THRESHOLD_SECONDS:
                    if active is not None:
                        idle_start = now - timedelta(
                            seconds=idle_seconds
                        )

                        save_activity_record(active, idle_start)
                        active = None

                    time.sleep(POLL_INTERVAL)
                    continue

                window = get_active_window()

                if window is None or is_excluded_app(
                    window["process_name"]
                ):
                    if active is not None:
                        save_activity_record(active, now)
                        active = None

                    time.sleep(POLL_INTERVAL)
                    continue

                current = {
                    "app_name": window["process_name"],
                    "window_title": window["window_title"],
                    "process_id": window["process_id"],
                    "started_at": now,
                }

                apply_subject_suggestion(current, subjects)

                if active is None:
                    active = current
                    log_tracking(active)

                elif not same_activity(active, current):
                    save_activity_record(active, now)
                    active = current
                    log_tracking(active)

                time.sleep(POLL_INTERVAL)

            logging.info("Stop requested")

            if active is not None:
                save_activity_record(
                    active,
                    current_timestamp(),
                )

            try:
                result = sync_pending_activities()

                logging.info(
                    "Final sync: %s uploaded, %s failed",
                    result["synced"],
                    result["failed"],
                )

            except Exception:
                logging.exception(
                    "Final sync unavailable; records remain local"
                )

            logging.info("Background tracker stopped")

    finally:
        ctypes.windll.kernel32.ReleaseMutex(mutex)
        ctypes.windll.kernel32.CloseHandle(mutex)


if __name__ == "__main__":
    main()