import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

const NAV_LINKS = [
  { to: '/play', label: 'Play' },
  { to: '/how-to-play', label: 'How to Play' },
  { to: '/leaderboard', label: 'Leaderboard' },
  { to: '/terms', label: 'Terms' },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setOpen(false);
    navigate('/');
  };

  const linkClass = ({ isActive }) =>
    `min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] ${
      isActive
        ? 'bg-[#FFC531] text-[#111827]'
        : 'text-[#FFF8E7] hover:bg-white/10'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#FFC531]/30 bg-[#1B1464]/90 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-3 sm:px-6 h-16 flex items-center justify-between gap-2">
        <Link
          to="/"
          onClick={() => setOpen(false)}
          className="inline-flex items-center gap-2 font-black text-lg sm:text-xl tracking-tight text-[#FFC531] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] rounded-lg px-1"
        >
          <Sparkles className="w-5 h-5" aria-hidden="true" />
          <span>Mendicot</span>
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
          {NAV_LINKS.map((item) => (
            <NavLink key={item.to} to={item.to} className={linkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2">
          {user ? (
            <>
              <NavLink to="/profile" className={linkClass}>
                <User className="w-4 h-4 mr-1.5" aria-hidden="true" />
                {user.username}
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold text-[#FFF8E7] border border-white/25 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531] cursor-pointer"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="min-h-[40px] inline-flex items-center px-3 py-1.5 rounded-lg text-sm font-bold text-[#FFF8E7] border border-white/25 hover:bg-white/10"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="min-h-[40px] inline-flex items-center px-4 py-1.5 rounded-lg text-sm font-extrabold bg-[#FF9F1C] text-[#111827] hover:brightness-110"
              >
                Sign up
              </Link>
            </>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          className="md:hidden min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-[#FFC531]/50 text-[#FFC531] hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC531]"
        >
          {open ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile menu */}
      {open && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-[#FFC531]/25 bg-[#1B1464] px-3 pb-4 pt-2 flex flex-col gap-1.5"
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
          <div className="my-1 border-t border-white/15" />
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
                className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-bold text-[#FFF8E7] border border-white/25 hover:bg-white/10 text-left"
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
                className="min-h-[44px] inline-flex items-center justify-center rounded-lg text-sm font-bold text-[#FFF8E7] border border-white/25 hover:bg-white/10"
              >
                Log in
              </Link>
              <Link
                to="/register"
                onClick={() => setOpen(false)}
                className="min-h-[44px] inline-flex items-center justify-center rounded-lg text-sm font-extrabold bg-[#FF9F1C] text-[#111827]"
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
