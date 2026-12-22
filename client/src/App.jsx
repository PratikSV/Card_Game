import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import Home from './pages/Home.jsx';
import Play from './pages/Play.jsx';
import HowToPlay from './pages/HowToPlay.jsx';
import Leaderboard from './pages/Leaderboard.jsx';
import Profile from './pages/Profile.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Terms from './pages/Terms.jsx';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col">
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
          <footer className="border-t border-[#FFC531]/20 bg-[#1B1464]/70 py-4 text-center text-xs text-[#FFF8E7]/75 px-4">
            <span>Mendicot — Free entertainment only. </span>
            <Link to="/terms" className="text-[#FFC531] underline hover:no-underline">
              Terms &amp; Conditions
            </Link>
            <span> • </span>
            <Link to="/how-to-play" className="text-[#FFC531] underline hover:no-underline">
              How to Play
            </Link>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
