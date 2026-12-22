import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import { GameProvider } from './context/GameContext.jsx';
import Navbar from './components/Navbar.jsx';
import AnimatedCardBackground from './components/AnimatedCardBackground.jsx';
import Home from './pages/Home.jsx';
import Play from './pages/Play.jsx';
import HowToPlay from './pages/HowToPlay.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Terms from './pages/Terms.jsx';
import { unlockAudio } from './utils/soundManager.js';

export default function App() {
  // Unlock Web Audio API on first user pointer/key gesture
  useEffect(() => {
    const handleFirstGesture = () => {
      unlockAudio();
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
    window.addEventListener('pointerdown', handleFirstGesture, { passive: true });
    window.addEventListener('keydown', handleFirstGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture);
      window.removeEventListener('keydown', handleFirstGesture);
    };
  }, []);

  return (
    <AuthProvider>
      <GameProvider>
        <BrowserRouter>
          <div className="relative min-h-screen flex flex-col text-[#F8FAFC] bg-[#0B1120]">
            <AnimatedCardBackground />
            <div className="relative z-10 flex flex-col min-h-screen">
              <Navbar />
              <main className="flex-1 w-full mx-auto max-w-6xl px-3 sm:px-6 py-4">
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/play" element={<Play />} />
                  <Route path="/how-to-play" element={<HowToPlay />} />
                  <Route path="/leaderboard" element={<Leaderboard />} />
                  <Route path="/profile" element={<Profile />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="/terms" element={<Terms />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </main>
              <footer className="border-t border-[#D4AF37]/25 bg-[#0B1120]/85 backdrop-blur-sm py-4 text-center text-xs text-[#94A3B8] px-4">
                <span>Mendicot — Free entertainment only. </span>
                <Link to="/terms" className="text-[#F59E0B] hover:underline">
                  Terms &amp; Conditions
                </Link>
                <span> • </span>
                <Link to="/how-to-play" className="text-[#F59E0B] hover:underline">
                  How to Play
                </Link>
              </footer>
            </div>
          </div>
        </BrowserRouter>
      </GameProvider>
    </AuthProvider>
  );
}
