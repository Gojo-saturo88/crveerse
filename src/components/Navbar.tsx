import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  activeSection: 'home' | 'detail' | 'compare';
  onNavigateHome: () => void;
  onNavigateCompare: () => void;
  onOpenExplorer: () => void;
}

export function Navbar({
  activeSection,
  onNavigateHome,
  onNavigateCompare,
  onOpenExplorer,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const scrollToId = (id: string) => {
    setMobileMenuOpen(false);
    if (activeSection !== 'home') {
      onNavigateHome();
      setTimeout(() => {
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#070709]/95">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-4 px-5 sm:gap-8 sm:px-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            onNavigateHome();
          }}
          className="font-display text-lg font-semibold tracking-[0.14em] text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
        >
          CARVERSE
        </button>

        {/* Zone 2: 4 clean single-line navigation links (desktop) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-7 text-sm font-medium text-white/65 md:flex"
        >
          <button
            type="button"
            onClick={() => scrollToId('showroom')}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Showroom
          </button>
          <button
            type="button"
            onClick={() => scrollToId('engineering')}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            Engineering
          </button>
          <button
            type="button"
            onClick={onOpenExplorer}
            className="transition-colors hover:text-white whitespace-nowrap shrink-0"
          >
            3D Studio
          </button>
          <button
            type="button"
            onClick={onNavigateCompare}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              activeSection === 'compare' ? 'text-white' : 'hover:text-white'
            }`}
          >
            Compare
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

      {/* Responsive mobile drawer menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile navigation"
          className="animate-fade-fast border-t border-white/8 bg-[#0b0d12] px-5 py-4 md:hidden"
        >
          <div className="flex flex-col divide-y divide-white/8 text-sm">
            <button
              type="button"
              onClick={() => scrollToId('showroom')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Showroom
            </button>
            <button
              type="button"
              onClick={() => scrollToId('engineering')}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Engineering
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenExplorer();
              }}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              3D Studio
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onNavigateCompare();
              }}
              className="py-3 text-left font-medium text-white/80 hover:text-white"
            >
              Compare
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
