-- MySQL schema reverse-engineered from BhariyaMusic (Classes/Holders/DBTables.py & SongProcessor.py)
-- Run this against your local or hosted MySQL 8+ database before starting BhariyaMusic.

CREATE DATABASE IF NOT EXISTS bhariya_music
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bhariya_music;

-- Exact column order matters because SongProcessor.py uses positional INSERT VALUES (...)
-- and indexed column reads on SELECT *.
CREATE TABLE IF NOT EXISTS songs (
  song_id      VARBINARY(64)  NOT NULL,
  real_name    VARCHAR(512)   NOT NULL,
  spotify_id   VARBINARY(128) NOT NULL DEFAULT '',
  youtube_id   VARBINARY(128) NOT NULL DEFAULT '',
  duration     INT            NOT NULL DEFAULT 0,
  thumbnail    TEXT           NULL,
  audio_url    TEXT           NULL,
  last_updated DATETIME       NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (song_id),
  INDEX idx_songs_real_name (real_name(191)),
  INDEX idx_songs_yt_id (youtube_id),
  INDEX idx_songs_spotify_id (spotify_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS aliases (
  song_id VARBINARY(64) NOT NULL,
  string  VARCHAR(512)  NOT NULL,
  INDEX idx_aliases_string (string(191)),
  INDEX idx_aliases_song_id (song_id),
  CONSTRAINT fk_aliases_song FOREIGN KEY (song_id) REFERENCES songs(song_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS spotify_apis (
  client_id VARCHAR(128) NOT NULL,
  secret    VARCHAR(256) NOT NULL,
  owner     VARCHAR(128) NOT NULL DEFAULT 'default',
  PRIMARY KEY (client_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- After creating tables, insert your own Spotify Developer app credentials (NEVER commit real secrets):
-- INSERT INTO spotify_apis (client_id, secret, owner) VALUES ('YOUR_CLIENT_ID', 'YOUR_CLIENT_SECRET', 'sonora');
