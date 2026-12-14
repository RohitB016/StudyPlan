
import time
import ctypes
import msvcrt
from datetime import datetime, timedelta

from monitor.database import initialize_database, save_activity
from monitor.window_tracker import get_active_window
from monitor.settings import is_excluded_app, classify_application
from monitor.api_client import sync_pending_activities


POLL_INTERVAL = 2
IDLE_THRESHOLD_SECONDS = 60
SYNC_INTERVAL_SECONDS = 30


class LastInputInfo(ctypes.Structure):
    _fields_ = [
        ("cbSize", ctypes.c_uint),
        ("dwTime", ctypes.c_uint),
    ]


def get_idle_seconds():
    last_input = LastInputInfo()
    last_input.cbSize = ctypes.sizeof(LastInputInfo)

    success = ctypes.windll.user32.GetLastInputInfo(
        ctypes.byref(last_input)
    )

    if not success:
        return 0

    current_tick = ctypes.windll.kernel32.GetTickCount()
    idle_milliseconds = (current_tick - last_input.dwTime) & 0xFFFFFFFF

    return idle_milliseconds / 1000


def current_timestamp():
    return datetime.now().astimezone()


def save_activity_record(activity, ended_at):
    if activity is None:
        return

    started_at = activity["started_at"]
    duration = int((ended_at - started_at).total_seconds())

    if duration <= 0:
        return

    category = classify_application(activity["app_name"])

    save_activity(
        app_name=activity["app_name"],
        window_title=activity["window_title"],
        process_id=activity["process_id"],
        started_at=started_at.isoformat(timespec="seconds"),
        ended_at=ended_at.isoformat(timespec="seconds"),
        duration_seconds=duration,
        category=category,
    )

    print(
        f"\nSaved: {activity['app_name']} | "
        f"{category} | {duration} seconds"
    )


def same_activity(first, second):
    return (
        first["app_name"] == second["app_name"]
        and first["window_title"] == second["window_title"]
        and first["process_id"] == second["process_id"]
    )


def synchronize_with_server():
    try:
        result = sync_pending_activities()

        if result["total"] > 0:
            print(
                f"\nSync: {result['synced']} uploaded, "
                f"{result['failed']} failed"
            )

    except Exception as error:
        print(f"\nSync unavailable: {error}")
        print("Activity will remain saved locally.")


def run_tracker():
    initialize_database()

    active_activity = None
    paused = False
    idle_status = False
    last_sync_attempt = 0

    print("StudyPartner Activity Tracker")
    print("------------------------------")
    print("Status: RUNNING")
    print(f"Idle threshold: {IDLE_THRESHOLD_SECONDS} seconds")
    print(f"Automatic sync interval: {SYNC_INTERVAL_SECONDS} seconds")
    print("Application classification enabled")
    print("Excluded applications enabled")
    print("Controls: P = Pause | R = Resume | CTRL+C = Stop")
    print("Storage: Local SQLite database\n")

    synchronize_with_server()
    last_sync_attempt = time.monotonic()

    try:
        while True:
            if msvcrt.kbhit():
                key = msvcrt.getch().decode(
                    "utf-8",
                    errors="ignore"
                ).lower()

                if key == "p" and not paused:
                    save_activity_record(
                        active_activity,
                        current_timestamp()
                    )
                    active_activity = None
                    paused = True
                    idle_status = False
                    print("\nStatus: PAUSED")

                elif key == "r" and paused:
                    paused = False
                    idle_status = False
                    print("\nStatus: RUNNING")

            current_monotonic_time = time.monotonic()

            if (
                current_monotonic_time - last_sync_attempt
                >= SYNC_INTERVAL_SECONDS
            ):
                synchronize_with_server()
                last_sync_attempt = time.monotonic()

            if paused:
                time.sleep(POLL_INTERVAL)
                continue

            now = current_timestamp()
            idle_seconds = get_idle_seconds()

            if idle_seconds >= IDLE_THRESHOLD_SECONDS:
                if active_activity is not None:
                    idle_started_at = now - timedelta(
                        seconds=idle_seconds
                    )

                    save_activity_record(
                        active_activity,
                        idle_started_at
                    )

                    active_activity = None

                if not idle_status:
                    print("\nStatus: IDLE")

                idle_status = True
                time.sleep(POLL_INTERVAL)
                continue

            if idle_status:
                print("\nStatus: RUNNING")

            idle_status = False

            current_window = get_active_window()

            if current_window is None:
                if active_activity is not None:
                    save_activity_record(active_activity, now)
                    active_activity = None

                time.sleep(POLL_INTERVAL)
                continue

            if is_excluded_app(current_window["process_name"]):
                if active_activity is not None:
                    save_activity_record(active_activity, now)
                    active_activity = None

                time.sleep(POLL_INTERVAL)
                continue

            new_activity = {
                "app_name": current_window["process_name"],
                "window_title": current_window["window_title"],
                "process_id": current_window["process_id"],
                "started_at": now,
            }

            if active_activity is None:
                active_activity = new_activity

                category = classify_application(
                    new_activity["app_name"]
                )

                print(
                    f"\nTracking: {new_activity['app_name']} | "
                    f"{category} | "
                    f"{new_activity['window_title']}"
                )

            elif not same_activity(active_activity, new_activity):
                save_activity_record(active_activity, now)
                active_activity = new_activity

                category = classify_application(
                    new_activity["app_name"]
                )

                print(
                    f"\nTracking: {new_activity['app_name']} | "
                    f"{category} | "
                    f"{new_activity['window_title']}"
                )

            time.sleep(POLL_INTERVAL)

    except KeyboardInterrupt:
        print("\n\nStopping tracker...")

        if active_activity is not None:
            save_activity_record(
                active_activity,
                current_timestamp()
            )

        synchronize_with_server()

        print("StudyPartner Activity Tracker stopped.")


if __name__ == "__main__":
    run_tracker()
