"""
Hardened Secrets.py template for BhariyaMusic.
Original Secrets.sample.py omitted `folderLocation` and `RequiredFiles`
(required by Classes/Holders/FileInvolved.py and MusicAPI_servers.py).

Copy to Hidden/Secrets.py inside your extracted BhariyaMusic folder and
supply real values via environment variables — NEVER commit Secrets.py.
"""
import os
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

folderLocation = Path(__file__).resolve().parent.parent


class ServerSecrets:
    fernetKey = os.environ.get("BHARIYA_FERNET_KEY", "")


class CoreValues:
    appName = "MusicAPI"
    webRoute = "/"
    webPort = int(os.environ.get("BHARIYA_PORT", "10020"))


class DBSecrets:
    DBHosts = [os.environ.get("MYSQL_HOST", "127.0.0.1")]
    DBUser = os.environ.get("MYSQL_USER", "")
    DBPassword = os.environ.get("MYSQL_PASSWORD", "")
    DBName = os.environ.get("MYSQL_DATABASE", "bhariya_music")


class RequiredFiles:
    webServerRunnable = str(folderLocation / "_server.py")
    webServerRequired = [str(folderLocation / "_server.py")]
