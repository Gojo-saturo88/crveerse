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
  const scrollToId = (id: string) => {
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
    <header className="sticky top-0 z-40 border-b border-white/8 bg-[#070709]/92">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-8 px-5 sm:px-8">
        {/* Zone 1: Single-line Brand wordmark */}
        <button
          type="button"
          onClick={onNavigateHome}
          className="font-display text-lg font-semibold tracking-[0.14em] text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
        >
          CARVERSE
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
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

        {/* Zone 3: 1 primary action */}
        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onOpenExplorer}
            className="rounded-lg bg-[#FF6B00] px-4 py-2 text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#ff7d1f] focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
          >
            Explore in 3D
          </button>
        </div>
      </div>
    </header>
  );
}
