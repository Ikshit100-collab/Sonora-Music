# BhariyaMusic Backend Integration Guide for Sonora

Sonora integrates directly with BhariyaMusic's exact documented & source-inspected REST API:

| Method & Route | Upstream Response | Used For |
| :--- | :--- | :--- |
| `GET /api/prepare/<query>` | `{ "ID": "<30-char id>" }` (or `null`) | Resolve song name, YouTube URL, or Spotify track URL |
| `GET /api/fetch/<songID>` | `{ "ID", "SONG_NAME", "YT_ID", "SPOTIFY_ID", "DURATION", "AUDIO_URL", "THUMBNAIL", "EXPIRY", "LYRICS" }` or `{ "ERROR": "Song not found" }` | Fetch metadata, artwork, duration, lyrics, and stream URL |
| `GET /api/audio/<songID>` | Raw byte stream | Audio fallback when direct `AUDIO_URL` fails |

In development, Sonora's Vite server proxies **`/bhariya-api/*` → `http://127.0.0.1:10020/*`** (configurable via `BHARIYA_API_URL` in `.env.local`), avoiding browser CORS errors and keeping backend URLs centralized.

## Prerequisites Needed (Not Present on Host)

1. **Python 3.11+ & pip** (plus **FFmpeg** on PATH recommended for `yt-dlp`).
2. **MySQL 8+** database server initialized with [`schema.sql`](./schema.sql).
3. **Spotify Developer App** (`SPOTIFY_CLIENT_ID` / `SPOTIFY_CLIENT_SECRET`) inserted into `spotify_apis`.
4. **Missing upstream private packages** referenced by BhariyaMusic's source:
   - `customisedLogs`
   - `pooledMySQL`
   - `randomisedString`
   - `rateLimitedQueues`
   - `autoReRun`
5. **Security & upstream bugs to fix before running BhariyaMusic in production:**
   - **CRITICAL SSTI vulnerability in `_server.py`:** lines calling `Template(string).render()` and `Template(songID).render()` execute Jinja2 templates on raw URL input. Remove `Template(...).render()` immediately and pass raw strings directly.
   - **Missing CORS headers:** install `flask-cors` (`CORS(DWApps.baseApp, origins=[...])`) if calling without a reverse proxy.
   - **Missing `Content-Type` / HTTP `Range` support on `/api/audio/<songID>`:** browsers need `Content-Type: audio/mp4` (or `audio/webm`) and byte-range responses (`206 Partial Content`) for reliable seeking.
   - **Filename casing on Linux:** `FileInvolved.py` expects `Static/html/Index.html`, while the ZIP contains `Static/HTML/index.html`.
   - **Incomplete `Secrets.sample.py`:** use [`Secrets.example.py`](./Secrets.example.py) which adds `folderLocation` and `RequiredFiles`.
   - **Never commit `Hidden/YT-COOKIES` or `Hidden/Secrets.py` to Git.**
   - **Public hosted server offline:** `https://bhindi1.ddns.net/music` failed DNS resolution during inspection (`2026-12-24`).

## Connecting Sonora

Once your BhariyaMusic server (or compatible host) is running:

1. Start BhariyaMusic on `http://127.0.0.1:10020` (or set `BHARIYA_API_URL` in Sonora's `.env.local`).
2. Restart Sonora (`npm run dev`).
3. Open **Settings → Music Provider (BhariyaMusic API)** and click **Test Connection**.
4. Search any song name, YouTube link, or Spotify track link in Sonora's top Search bar — results stream directly through Sonora's global HTML5 Audio player.
