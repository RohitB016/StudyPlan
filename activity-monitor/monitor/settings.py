
EXCLUDED_APPS = {
    "credentialuibroker.exe",
    "lockapp.exe",
    "logonui.exe",
    "discord.exe",
}


def is_excluded_app(app_name):
    if not app_name:
        return False

    return app_name.lower() in EXCLUDED_APPS
