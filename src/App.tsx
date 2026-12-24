import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider } from './context/AuthContext';
import { LibraryProvider } from './context/LibraryContext';
import { PlayerProvider } from './context/PlayerContext';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { QueuePanel } from './components/QueuePanel';
import { PlayerBar } from './components/PlayerBar';
import { MobileNav } from './components/MobileNav';
import { AuthModal } from './components/AuthModal';
import { HomePage } from './pages/HomePage';
import { SearchPage } from './pages/SearchPage';
import { LibraryPage } from './pages/LibraryPage';
import { ArtistPage } from './pages/ArtistPage';
import { AlbumPage } from './pages/AlbumPage';
import { PlaylistPage } from './pages/PlaylistPage';
import { SettingsPage } from './pages/SettingsPage';
import { SectionPage } from './pages/SectionPage';

function AppShell() {
  return (
    <div className="flex h-full flex-col overflow-hidden bg-black">
      <a
        href="#main-view"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-full focus:bg-[var(--accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-black"
      >
        Skip to main content
      </a>

      <TopBar />

      <div className="flex min-h-0 flex-1 gap-2 px-0 pb-0 md:px-2">
        <Sidebar />

        <main
          id="main-view"
          className="sonora-scroll min-w-0 flex-1 rounded-none bg-[#121212] pb-[136px] md:rounded-lg md:pb-6"
        >
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/search/:query" element={<SearchPage />} />
            <Route path="/genre/:slug" element={<SearchPage />} />
            <Route path="/library" element={<LibraryPage />} />
            <Route path="/artist/:slug" element={<ArtistPage />} />
            <Route path="/album/:slug" element={<AlbumPage />} />
            <Route path="/playlist/:id" element={<PlaylistPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/section/:kind" element={<SectionPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>

        <QueuePanel />
      </div>

      <PlayerBar />
      <MobileNav />
      <AuthModal />
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <LibraryProvider>
            <PlayerProvider>
              <AppShell />
            </PlayerProvider>
          </LibraryProvider>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
