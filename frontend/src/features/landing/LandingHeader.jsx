import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/ui/Icon.jsx';
import { IconButton } from '../../components/ui/IconButton.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export function LandingHeader({ savedCount = 0 }) {
  const { isAuthenticated } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="bg-primary-bg w-full">
      <div className="max-w-7xl mx-auto px-gutter-md lg:px-page-margin py-gutter-lg grid grid-cols-3 items-center">
        {/* Left Navigation Links */}
        <nav aria-label="Primary" className="hidden md:flex items-center gap-gutter-xl">
          <Link
            to="/wardrobe"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text hover:opacity-60 transition-opacity duration-state-change whitespace-nowrap"
          >
            WARDROBE
          </Link>
          <Link
            to="/studio"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text hover:opacity-60 transition-opacity duration-state-change whitespace-nowrap"
          >
            OUTFIT STUDIO
          </Link>
          <Link
            to="/lookbook"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text hover:opacity-60 transition-opacity duration-state-change whitespace-nowrap"
          >
            LOOKBOOK
          </Link>
        </nav>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center">
          <IconButton
            icon={mobileOpen ? 'close' : 'menu'}
            label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            aria-controls="landing-mobile-nav"
            onClick={() => setMobileOpen((prev) => !prev)}
          />
        </div>

        {/* Center Wordmark */}
        <div className="flex justify-center">
          <Link
            to="/"
            className="font-headline text-headline-md uppercase tracking-widest text-primary-text"
          >
            STYLEVAULT
          </Link>
        </div>

        {/* Right Utility Icons */}
        <div className="flex items-center justify-end gap-gutter-md">
          <Link
            to="/wardrobe"
            aria-label="Search wardrobe"
            className="inline-flex items-center justify-center w-9 h-9 text-primary-text bg-transparent rounded-none transition-opacity duration-state-change hover:opacity-60"
          >
            <Icon name="search" className="text-headline-md" />
          </Link>
          <Link
            to={isAuthenticated ? '/dashboard' : '/login'}
            aria-label="Account"
            className="inline-flex items-center justify-center w-9 h-9 text-primary-text bg-transparent rounded-none transition-opacity duration-state-change hover:opacity-60"
          >
            <Icon name="person" className="text-headline-md" />
          </Link>
          <Link
            to="/lookbook"
            aria-label="Saved outfits"
            className="relative inline-flex items-center justify-center w-9 h-9 text-primary-text bg-transparent rounded-none transition-opacity duration-state-change hover:opacity-60"
          >
            <Icon name="favorite" className="text-headline-md" />
            {savedCount > 0 ? (
              <span
                data-testid="saved-count"
                className="absolute -top-1 -right-1 bg-dark-surface text-white font-mono text-mono-sm w-4 h-4 flex items-center justify-center"
              >
                {savedCount}
              </span>
            ) : null}
          </Link>
        </div>
      </div>

      {mobileOpen ? (
        <nav
          id="landing-mobile-nav"
          aria-label="Mobile navigation"
          className="md:hidden border-t border-border-subtle bg-secondary-bg px-gutter-md py-gutter-md flex flex-col gap-gutter-md"
        >
          <Link
            to="/wardrobe"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            onClick={() => setMobileOpen(false)}
          >
            WARDROBE
          </Link>
          <Link
            to="/studio"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            onClick={() => setMobileOpen(false)}
          >
            OUTFIT STUDIO
          </Link>
          <Link
            to="/lookbook"
            className="font-label text-label-sm uppercase tracking-widest text-primary-text"
            onClick={() => setMobileOpen(false)}
          >
            LOOKBOOK
          </Link>
        </nav>
      ) : null}
    </header>
  );
}
