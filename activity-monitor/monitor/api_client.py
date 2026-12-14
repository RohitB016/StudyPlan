
import json
import urllib.error
import urllib.request

from monitor.database import (
    initialize_database,
    get_unsynced_activities,
    mark_activity_synced,
)
from monitor.device_config import (
    load_device_token,
    save_device_token,
)


API_BASE_URL = "http://127.0.0.1:8080"
PAIR_ENDPOINT = "/api/activity-devices/pair"
UPLOAD_ENDPOINT = "/api/activity-logs/device"
REQUEST_TIMEOUT = 15
BATCH_SIZE = 100


class ApiClientError(Exception):
    pass


def send_request(endpoint, payload, token=None):
    url = API_BASE_URL + endpoint

    headers = {
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    if token:
        headers["Authorization"] = f"Device {token}"

    body = json.dumps(payload).encode("utf-8")

    request = urllib.request.Request(
        url,
        data=body,
        headers=headers,
        method="POST",
    )

    try:
        with urllib.request.urlopen(
            request,
            timeout=REQUEST_TIMEOUT,
        ) as response:

            response_body = response.read().decode("utf-8")

            if response_body:
                return json.loads(response_body)

            return {}

    except urllib.error.HTTPError as error:
        error_body = error.read().decode(
            "utf-8",
            errors="replace",
        )

        raise ApiClientError(
            f"Server returned HTTP {error.code}: {error_body}"
        ) from error

    except urllib.error.URLError as error:
        raise ApiClientError(
            f"Unable to connect to StudyPartner: {error.reason}"
        ) from error

    except TimeoutError as error:
        raise ApiClientError(
            "StudyPartner request timed out"
        ) from error

    except json.JSONDecodeError as error:
        raise ApiClientError(
            "Server returned an invalid JSON response"
        ) from error


def pair_device(pairing_code):
    if not pairing_code or not pairing_code.strip():
        raise ValueError("Pairing code is required")

    response = send_request(
        PAIR_ENDPOINT,
        {"pairingCode": pairing_code.strip()},
    )

    token = response.get("deviceToken")

    if not token:
        raise ApiClientError(
            "Server did not return a device token"
        )

    save_device_token(token)

    return True


def upload_activity(activity, token):
    payload = {
        "sourceRecordId": activity["id"],
        "appName": activity["app_name"],
        "windowTitle": activity["window_title"],
        "processId": activity["process_id"],
        "startedAt": activity["started_at"],
        "endedAt": activity["ended_at"],
        "durationSeconds": activity["duration_seconds"],
        "category": activity.get("category", "Neutral"),
    }

    return send_request(
        UPLOAD_ENDPOINT,
        payload,
        token,
    )


def sync_pending_activities():
    token = load_device_token()

    if not token:
        raise ApiClientError(
            "This computer is not paired with StudyPartner"
        )

    initialize_database()

    activities = get_unsynced_activities(BATCH_SIZE)

    if not activities:
        return {
            "total": 0,
            "synced": 0,
            "failed": 0,
        }

    synced = 0
    failed = 0

    for activity in activities:
        try:
            upload_activity(activity, token)

            if mark_activity_synced(activity["id"]):
                synced += 1

        except ApiClientError as error:
            failed += 1
            print(
                f"Upload failed for local record "
                f"{activity['id']}: {error}"
            )

        except Exception as error:
            failed += 1
            print(
                f"Unexpected error for local record "
                f"{activity['id']}: {error}"
            )

    return {
        "total": len(activities),
        "synced": synced,
        "failed": failed,
    }


def main():
    print("\nStudyPartner Windows Device Connector")
    print("-------------------------------------")

    initialize_database()

    token = load_device_token()

    if not token:
        print("This computer is not paired yet.")
        print("Generate a pairing code from StudyPartner > Devices.\n")

        pairing_code = input("Enter pairing code: ").strip()

        try:
            pair_device(pairing_code)
            print("\nDevice paired successfully.")
        except (ApiClientError, ValueError) as error:
            print(f"\nPairing failed: {error}")
            return

    else:
        print("Existing device connection found.")

    print("\nStarting synchronization...")

    try:
        result = sync_pending_activities()

        print(f"\nRecords processed: {result['total']}")
        print(f"Records synced: {result['synced']}")
        print(f"Records failed: {result['failed']}")

    except ApiClientError as error:
        print(f"\nSynchronization unavailable: {error}")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nOperation cancelled.")
