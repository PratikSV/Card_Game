import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { isMuted, subscribeMute, toggleMute } from '../utils/soundManager.js';

const NAV_LINKS = [
  { to: '/play', label: 'Play' },
  { to: '/how-to-play', label: 'How to Play' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/terms', label: 'Terms' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const [muted, setMuted] = useState(() => isMuted());
  const navigate = useNavigate();

  useEffect(() => subscribeMute(setMuted), []);

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `min-h-[38px] inline-flex items-center px-3.5 py-1.5 rounded-full text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] ${
      isActive
        ? 'bg-[#F59E0B] text-[#0B1120] font-bold shadow-sm'
        : 'text-[#F8FAFC]/85 hover:text-[#F8FAFC] hover:bg-white/5'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#D4AF37]/25 bg-[#0B1120]/90 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-2 font-black text-lg sm:text-xl tracking-tight text-[#F59E0B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] rounded-lg px-1 shrink-0"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span>Mendicot</span>
        </Link>

        {/* Centered Desktop nav */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => toggleMute()}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-lg border border-[#1E293B] bg-[#131C2E] text-[#F59E0B] hover:border-[#D4AF37]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer transition-colors"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-[#94A3B8]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4" aria-hidden="true" />
            )}
          </button>
          {user ? (
            <>
              <NavLink to="/profile" className={linkClass}>
                <User className="w-4 h-4 mr-1.5" aria-hidden="true" />
                {user.username}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold text-[#F8FAFC] border border-[#1E293B] bg-[#131C2E] hover:border-[#D4AF37]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B] cursor-pointer transition-colors"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="min-h-[38px] inline-flex items-center px-3.5 py-1.5 rounded-lg text-sm font-semibold text-[#F8FAFC] border border-[#1E293B] bg-[#131C2E] hover:border-[#D4AF37]/60 transition-colors"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="min-h-[38px] inline-flex items-center px-4 py-1.5 rounded-lg text-sm font-bold bg-[#F59E0B] text-[#0B1120] hover:brightness-110 transition-all"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile controls */}
        <div className="md:hidden flex items-center gap-2">
          <button
            type="button"
            onClick={() => toggleMute()}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#D4AF37]/40 text-[#F59E0B] hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            {muted ? (
              <VolumeX className="w-5 h-5 text-[#94A3B8]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#D4AF37]/40 text-[#F59E0B] hover:bg-white/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F59E0B]"
          >
            {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#D4AF37]/20 bg-[#0B1120] px-3 pb-4 pt-2 flex flex-col gap-1.5"
        >
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setOpen(false)}
              className={linkClass}
            >
              {item.label}
            </NavLink>
          ))}
          <div className="my-1 border-t border-[#1E293B]" />
          {user ? (
            <>
              <NavLink
                to="/profile"
                onClick={() => setOpen(false)}
                className={linkClass}
              >
                <User className="w-4 h-4 mr-1.5" aria-hidden="true" />
                {user.username} (Profile)
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold text-[#F8FAFC] border border-[#1E293B] bg-[#131C2E] hover:border-[#D4AF37]/60 text-left"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                to="/login"
                onClick={() => setOpen(false)}
                className="min-h-[44px] inline-flex items-center justify-center rounded-lg text-sm font-semibold text-[#F8FAFC] border border-[#1E293B] bg-[#131C2E]"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="min-h-[44px] inline-flex items-center justify-center rounded-lg text-sm font-bold bg-[#F59E0B] text-[#0B1120]"
              >
                Sign up
              </Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}
