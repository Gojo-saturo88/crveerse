import { useMemo, useState } from 'react';
import { Newspaper } from 'lucide-react';

type NewsCategory =
  | 'All'
  | 'New Launches'
  | 'Upcoming'
  | 'Concepts'
  | 'EV'
  | 'Motorsport'
  | 'Announcements';

interface NewsItem {
  id: string;
  category: Exclude<NewsCategory, 'All'>;
  title: string;
  date: string;
  summary: string;
  tagNote: string;
}

const NEWS_CATEGORIES: NewsCategory[] = [
  'All',
  'New Launches',
  'Upcoming',
  'Concepts',
  'EV',
  'Motorsport',
  'Announcements',
];

const EDITORIAL_UPDATES: NewsItem[] = [
  {
    id: 'upd-bmw-m5',
    category: 'New Launches',
    title: 'BMW M5 Sedan (G90) & 17 New Global Icons Added to CARVERSE',
    date: '2026-12-21',
    summary:
      'Explore the 727 PS M Hybrid BMW M5 in Isle of Man Green alongside Lamborghini Revuelto, Bugatti Chiron Super Sport, Mercedes-AMG G 63, Audi RS6 Avant, Nissan GT-R NISMO, McLaren 750S, Koenigsegg Jesko Absolut, Rimac Nevera, and more—now 24 vehicles across 8 countries.',
    tagNote: 'Catalog Expansion',
  },
  {
    id: 'upd-3d-silhouettes',
    category: 'Announcements',
    title: 'Dedicated 3D Sedan, SUV & Wagon Silhouettes + Custom Color Studio',
    date: '2026-12-21',
    summary:
      'The 3D Color Studio now renders tailored 4-door sedan, upright SUV, and widebody wagon proportions with live custom hex paint picking, caliper colors, rim finishes, and window tint across the entire showroom.',
    tagNote: 'Platform Upgrade',
  },
  {
    id: 'upd-1',
    category: 'Announcements',
    title: 'CARVERSE Platform Upgrade: Comparison 2.0 & Battle Presets',
    date: '2026-12-19',
    summary:
      'Side-by-side comparison supports up to four vehicles with Power-to-Weight charts and instant presets for Super Sedans, Hypercar Kings, German Icons, and JDM Legends.',
    tagNote: 'Platform Note',
  },
  {
    id: 'upd-2',
    category: 'EV',
    title: '800V Silicon-Carbide Architecture Benchmarks in the Database',
    date: '2026-12-14',
    summary:
      'High-voltage electric architecture data points have been standardized across Porsche Taycan Turbo GT, Rimac Nevera, Tesla Model 3 Performance, and Volta E-RS.',
    tagNote: 'Editorial Note',
  },
  {
    id: 'upd-3',
    category: 'New Launches',
    title: 'Production Reference Profiles Added for Germany, Italy, Japan & US',
    date: '2026-12-08',
    summary:
      'Published manufacturer reference entries for Porsche 911 Carrera (992.2), Ferrari 296 GTB, Toyota GR Supra 3.0, and Tesla Model 3 Performance are now searchable in the Global Explorer.',
    tagNote: 'Database Update',
  },
  {
    id: 'upd-4',
    category: 'Concepts',
    title: 'GT-R8 Apex 32-Mesh Exploded Engineering Rig Walkthrough',
    date: '2026-11-29',
    summary:
      'Explore how our procedural multi-mesh rig separates exterior aero panels, twin-turbo hardware, double-wishbone suspension, and cockpit assemblies without overlapping geometry.',
    tagNote: 'Demo Concept',
  },
  {
    id: 'upd-5',
    category: 'Motorsport',
    title: 'Carbon-Ceramic Braking & Downforce Study Added to Engineering Lab',
    date: '2026-11-20',
    summary:
      'Interactive corner-assembly schematics now illustrate wishbone camber geometry, coilover damping, and multi-piston monobloc clamping forces.',
    tagNote: 'Lab Update',
  },
  {
    id: 'upd-6',
    category: 'Upcoming',
    title: 'Planned Support for User-Hosted GLB Library Manifests',
    date: '2026-11-12',
    summary:
      'Users can already drag local .glb/.gltf models into the 3D Explorer. Future updates will expand automated mesh alias presets for common Blender export conventions.',
    tagNote: 'Roadmap Note',
  },
];

export function NewsSection() {
  const [activeCategory, setActiveCategory] = useState<NewsCategory>('All');

  const visibleItems = useMemo(() => {
    if (activeCategory === 'All') return EDITORIAL_UPDATES;
    return EDITORIAL_UPDATES.filter((item) => item.category === activeCategory);
  }, [activeCategory]);

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-white/10 pb-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#FF9D42]">
          <Newspaper className="h-4 w-4" />
          <span>Editorial / Demo Updates · No Live External Feed Connected</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Automotive News & Launches
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
          Curated platform notes and automotive engineering highlights. Entries below
          are local editorial/demo updates rather than a live third-party news wire.
        </p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {NEWS_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={`min-h-[36px] rounded-lg px-3.5 text-xs font-medium transition-colors ${
              activeCategory === cat
                ? 'bg-white text-[#070709]'
                : 'border border-white/12 bg-[#0d0f14] text-white/65 hover:border-white/30 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {visibleItems.map((item) => (
          <article
            key={item.id}
            className="flex flex-col justify-between rounded-xl border border-white/12 bg-[#0d0f14] p-5 transition-colors hover:border-white/25"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-medium text-[#00F0FF]">{item.category}</span>
                <span className="font-mono-tech text-white/45">{item.date}</span>
              </div>
              <h2 className="mt-2.5 font-display text-lg font-semibold leading-snug text-white">
                {item.title}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-white/65">{item.summary}</p>
            </div>
            <div className="mt-4 border-t border-white/8 pt-3 text-[11px] text-white/45">
              {item.tagNote}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
