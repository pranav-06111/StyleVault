import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { cn } from '../../utils/cn.js';
import { IconButton } from '../ui/IconButton.jsx';

const PUBLIC_NAV_LINKS = [
  { to: '/wardrobe', label: 'WARDROBE' },
  { to: '/studio', label: 'OUTFIT STUDIO' },
  { to: '/lookbook', label: 'LOOKBOOK' },
];

const AUTH_NAV_LINKS = [
  { to: '/dashboard', label: 'OVERVIEW' },
  { to: '/wardrobe', label: 'MY WARDROBE' },
  { to: '/studio', label: 'OUTFIT STUDIO' },
  { to: '/lookbook', label: 'LOOKBOOK' },
];

function navLinkClass({ isActive }) {
  return cn(
    'font-label text-label-sm uppercase tracking-widest transition-opacity duration-state-change whitespace-nowrap',
    isActive
      ? 'text-primary-text border-b border-primary-text pb-0.5'
      : 'text-secondary-text hover:text-primary-text'
  );
}

export function AppHeader() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const leftLinks = isAuthenticated ? AUTH_NAV_LINKS : PUBLIC_NAV_LINKS;

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setMobileOpen(false);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <header className="bg-primary-bg w-full border-b border-border-subtle">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg grid grid-cols-3 items-center">
        {/* Left Navigation Links (Desktop) */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-lg lg:gap-gutter-xl">
          {leftLinks.map((item) => (
            <NavLink key={item.to} to={item.to} className={navLinkClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center">
          <IconButton
            icon={mobileOpen ? 'close' : 'menu'}
            label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-drawer"
            onClick={() => setMobileOpen((prev) => !prev)}
          />
        </div>

        {/* Center Wordmark */}
        <div className="flex justify-center">
          <Link
            to={isAuthenticated ? '/dashboard' : '/'}
            className="font-headline text-headline-md uppercase tracking-widest text-primary-text hover:opacity-75 transition-opacity duration-state-change"
          >
            STYLEVAULT
          </Link>
        </div>

        {/* Right Utilities */}
        <div className="flex items-center justify-end gap-gutter-md lg:gap-gutter-lg">
          {isAuthenticated ? (
            <>
              <NavLink
                to="/wardrobe?favourite=true"
                className={(props) => cn('hidden sm:inline-block', navLinkClass(props))}
              >
                SAVED
              </NavLink>
              <NavLink
                to="/settings"
                className={(props) => cn('hidden sm:inline-block', navLinkClass(props))}
              >
                SETTINGS
              </NavLink>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={handleLogout}
                className="font-label text-label-sm uppercase tracking-widest text-secondary-text hover:text-primary-text transition-colors duration-state-change whitespace-nowrap disabled:opacity-50"
              >
                SIGN OUT
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navLinkClass}>
                SIGN IN
              </NavLink>
              <NavLink
                to="/register"
                className="hidden sm:inline-block font-label text-label-sm uppercase tracking-widest text-primary-text border-b border-primary-text pb-0.5 hover:opacity-65 transition-opacity duration-state-change"
              >
                CREATE ACCOUNT
              </NavLink>
            </>
          )}
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen ? (
        <nav
          id="mobile-nav-drawer"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-border-subtle bg-secondary-bg px-gutter-md py-gutter-md flex flex-col gap-gutter-md"
        >
          {leftLinks.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated ? (
            <>
              <NavLink
                to="/wardrobe?favourite=true"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                SAVED
              </NavLink>
              <NavLink
                to="/settings"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                SETTINGS
              </NavLink>
            </>
          ) : (
            <NavLink
              to="/register"
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              CREATE ACCOUNT
            </NavLink>
          )}
        </nav>
      ) : null}
    </header>
  );
}
