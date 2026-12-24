# Sonora — Music Streaming Web Application

A complete, responsive, dark-mode music streaming web application inspired by the design patterns and interaction flows of modern streaming platforms, built with **React 19**, **TypeScript**, **Tailwind CSS v4**, **Supabase (PostgreSQL + Auth + RLS)**, **Lucide Icons**, and a real **HTML5 Audio API** playback engine.

## Features
- **Home Discovery**: Greeting header with Quick Picks grid, Recently Played, Featured Playlists, Trending Tracks, Recommended Albums, and Popular Artists carousels with floating hover play controls.
- **Search & Browse**: Live debounced search suggestions dropdown, URL-synced results (`/search/:query`), entity filter chips (`All`, `Songs`, `Artists`, `Albums`, `Playlists`), Top Result + Songs split view, and vibrant rotated-artwork genre browse tiles (`/genre/:slug`).
- **Your Library**: Cloud-synced Liked Songs, Saved Albums, Followed Artists, Created & Saved Playlists, Recently Played history, and instant filtering.
- **Artist Pages**: Full-bleed hero banner, verified badge, monthly listeners, Follow toggle, Popular tracks (`See more`), Discography filters (`Albums`, `EPs`, `Singles`), About card, and related artists.
- **Album Pages**: Dominant-color dynamic gradient header, full artwork preview modal, Play all, Shuffle, Save album, `List / Compact` toggle, CSS Grid tracklist, hover play/like/`...` menu, and release/copyright metadata.
- **Playlists (Full CRUD)**: Create playlist modal, edit details (name, description, color theme, public/private), delete playlist, inline song search & add, remove songs, and track reordering (both drag-and-drop and menu Up/Down), all persisted to Supabase.
- **Persistent Music Player & Queue**: HTML5 `Audio` engine playing original stereo synthesized WAV loops (`src/lib/audioSynth.ts`) — zero broken MP3 links, zero CORS issues, zero copyright risk. Includes play/pause, previous/next, shuffle, repeat (`off` / `all` / `one`), seek bar, volume + mute, keyboard shortcuts (`Space`, `Shift+Left/Right`), Media Session API, slide-out **Now Playing / Queue** drawer, and mobile mini-player + expandable Now Playing sheet.
- **Accounts & Settings**: Supabase email/password registration, login, logout, persistent sessions, profile customization (name, bio, avatar color), audio preferences (quality label, autoplay, normalize volume, crossfade), and live accent theme switching (`Emerald`, `Cyan`, `Amber`, `Violet`, `Rose`) + compact density.

## Local Development
```bash
npm install
npm run dev
```
Configure `.env.local` with your Supabase URL and **publishable** key (see `.env.example`). Database schema and RLS policies live in `supabase/schema.sql`.
