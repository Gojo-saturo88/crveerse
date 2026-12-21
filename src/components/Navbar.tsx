import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { AppViewRoute } from '../types/car';

interface NavbarProps {
  activeSection: AppViewRoute;
  favoriteCount: number;
  onNavigate: (route: AppViewRoute) => void;
  onOpenExplorer: () => void;
}

export function Navbar({
  activeSection,
  favoriteCount,
  onNavigate,
  onOpenExplorer,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const go = (route: AppViewRoute) => {
    setMobileMenuOpen(false);
    onNavigate(route);
  };

  const scrollToShowroom = () => {
    setMobileMenuOpen(false);
    if (activeSection !== 'home') {
      onNavigate('home');
      setTimeout(() => {
        document.getElementById('showroom')?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById('showroom')?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#070709]/82 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-5 sm:gap-8 sm:px-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="font-display text-lg font-semibold tracking-[0.14em] text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
        >
          CARVERSE
        </button>

        {/* Zone 2: 5 clean single-line navigation links (desktop) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-6 text-sm font-medium text-white/65 md:flex lg:gap-7"
        >
          <button
            type="button"
            onClick={scrollToShowroom}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'home' ? 'text-white' : 'hover:text-white'
            }`}
          >
            Showroom
          </button>
          <button
            type="button"
            onClick={() => go('compare')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'compare' ? 'text-white' : 'hover:text-white'
            }`}
          >
            Compare
          </button>
          <button
            type="button"
            onClick={() => go('lab')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'lab' ? 'text-white' : 'hover:text-white'
            }`}
          >
            Eng Lab
          </button>
          <button
            type="button"
            onClick={() => go('garage')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'garage' ? 'text-white' : 'hover:text-white'
            }`}
          >
            Garage{favoriteCount > 0 ? ` (${favoriteCount})` : ''}
          </button>
          <button
            type="button"
            onClick={() => go('news')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'news' ? 'text-white' : 'hover:text-white'
            }`}
          >
            News
          </button>
        </nav>

        {/* Zone 3: 1 primary action + mobile drawer trigger */}
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              onOpenExplorer();
            }}
            className="rounded-lg bg-[#FF6B00] px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#ff7d1f] focus-visible:outline-2 focus-visible:outline-[#00F0FF] sm:px-4"
          >
            Explore in 3D
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/14 text-white/80 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Responsive mobile drawer menu with all platform sections */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="animate-fade-fast border-t border-white/8 bg-[#0b0d12]/95 px-5 py-3 backdrop-blur-xl md:hidden"
        >
          <div className="flex flex-col divide-y divide-white/8 text-sm">
            <button
              type="button"
              onClick={scrollToShowroom}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Showroom
            </button>
            <button
              type="button"
              onClick={() => go('explorer')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Global Explorer
            </button>
            <button
              type="button"
              onClick={() => go('compare')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Comparison 2.0
            </button>
            <button
              type="button"
              onClick={() => go('lab')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Engineering Lab
            </button>
            <button
              type="button"
              onClick={() => go('sound')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Sound Studio
            </button>
            <button
              type="button"
              onClick={() => go('garage')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              My Garage{favoriteCount > 0 ? ` (${favoriteCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => go('news')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              News &amp; Launches
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
