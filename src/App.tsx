import { lazy, Suspense, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  Box,
  ChevronRight,
  Expand,
  Globe2,
  Layers,
  Scan,
  Upload,
  Wrench,
} from 'lucide-react';
import { CompareView } from './components/CompareView';
import { EngineeringLabView } from './components/EngineeringLabView';
import { GarageView } from './components/GarageView';
import { GlobalExplorerSection } from './components/GlobalExplorerSection';
import { Navbar } from './components/Navbar';
import { NewsSection } from './components/NewsSection';
import { ShowroomSection } from './components/ShowroomSection';
import { SoundStudioView } from './components/SoundStudioView';
import { VehicleDetailView } from './components/VehicleDetailView';
import { VEHICLES, getVehicleById } from './data/vehicles';
import { useGarage } from './hooks/useGarage';
import type { AppViewRoute, VehicleRecord } from './types/car';

// Lazy-load the heavy Three.js / R3F interactive explorer on demand
const InteractiveCarViewer = lazy(() =>
  import('./components/viewer/InteractiveCarViewer').then((m) => ({
    default: m.InteractiveCarViewer,
  }))
);

function ViewerLoaderOverlay() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050507] text-white">
      <div className="h-9 w-9 animate-spin rounded-full border-2 border-white/15 border-t-[#00F0FF]" />
      <p className="mt-4 font-display text-sm font-medium tracking-wide text-white/90">
        Initializing 3D Showroom…
      </p>
      <p className="mt-1 text-xs text-white/45">
        Preparing exploded hierarchy, PBR materials, and raycast mapping
      </p>
    </div>
  );
}

const EXPLODED_STUDIES = [
  {
    src: '/assets/aistudio/image_590eae4c.png',
    title: 'Dark Cinematic Studio',
    caption:
      'Symmetrical suspension, brake, exhaust, and drivetrain separation on obsidian floor.',
  },
  {
    src: '/assets/aistudio/image_728af414.png',
    title: 'Neutral Engineering Studio',
    caption:
      'Clean CAD cyclorama lifting roof, glazing, seats, rims, and tyres on separate planes.',
  },
  {
    src: '/assets/aistudio/image_b2c373d4.png',
    title: 'Layered Cutaway Inspection',
    caption:
      'Profile X-Ray visibility revealing internal chassis structure and powertrain packaging.',
  },
];

const ROUTE_LABELS: Record<AppViewRoute, string> = {
  home: 'Showroom',
  detail: 'Vehicle Details',
  compare: 'Comparison 2.0',
  explorer: 'Global Explorer',
  garage: 'My Garage',
  lab: 'Engineering Lab',
  sound: 'Sound Studio',
  news: 'News & Launches',
};

export default function App() {
  const [view, setView] = useState<AppViewRoute>('home');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleRecord>(VEHICLES[0]);
  const [explorerVehicle, setExplorerVehicle] = useState<VehicleRecord | null>(null);
  const [explorerInitialPaint, setExplorerInitialPaint] = useState<{
    finishId?: string;
    customHex?: string | null;
  } | null>(null);

  const garage = useGarage();
  const countryCount = new Set(VEHICLES.map((v) => v.countryOfOrigin)).size;
  const bmwM5 = getVehicleById('bmw-m5-g90');

  const navigate = (route: AppViewRoute) => {
    setView(route);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDetail = (vehicle: VehicleRecord) => {
    setSelectedVehicle(vehicle);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openExplorer = (
    vehicle: VehicleRecord,
    finishId?: string,
    customHex?: string | null
  ) => {
    setExplorerInitialPaint(
      finishId !== undefined || customHex !== undefined
        ? { finishId, customHex: customHex ?? null }
        : null
    );
    setExplorerVehicle(vehicle);
  };

  return (
    <div className="min-h-screen bg-[#070709] text-[#f2f3f5]">
      <Navbar
        activeSection={view}
        favoriteCount={garage.favoriteIds.length}
        onNavigate={navigate}
        onOpenExplorer={() => openExplorer(selectedVehicle)}
      />

      {/* Subtle Breadcrumb Bar on Secondary Views */}
      {view !== 'home' && view !== 'detail' && (
        <div className="border-b border-white/8 bg-[#090a0e]">
          <div className="mx-auto flex max-w-[1400px] items-center gap-2 px-4 py-2.5 text-xs text-white/50 sm:px-6 lg:px-10">
            <button
              type="button"
              onClick={() => navigate('home')}
              className="hover:text-white"
            >
              CARVERSE
            </button>
            <ChevronRight className="h-3.5 w-3.5 text-white/30" />
            <span className="text-white/85">{ROUTE_LABELS[view]}</span>
          </div>
        </div>
      )}

      {view === 'home' && (
        <main>
          {/* ═══════════════ HERO SECTION ═══════════════ */}
          <section className="relative overflow-hidden border-b border-white/8">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-stretch gap-8 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:py-20">
              <div className="flex flex-col justify-center space-y-6 lg:col-span-5">
                <div className="text-xs font-medium text-white/55">
                  Global Automotive Encyclopedia · 3D Lab &amp; Configurator
                </div>
                <h1 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white [text-wrap:balance] sm:text-5xl lg:text-[3.5rem]">
                  Engineering seen from every angle.
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-white/68">
                  Explore {VEHICLES.length} iconic vehicles—including the BMW M5 (G90),
                  Lamborghini Revuelto, Bugatti Chiron SS, AMG G 63, and GT-R NISMO—with live
                  3D paint customization, exploded views, and side-by-side spec battles.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openExplorer(VEHICLES[0])}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#FF6B00] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ff7d1f] focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
                  >
                    <Box className="h-4 w-4" />
                    <span>Explore in 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDetail(bmwM5)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-white/85 transition-colors hover:border-[#00F0FF] hover:text-[#00F0FF]"
                  >
                    <span>BMW M5 (G90)</span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7">
                <div className="group relative aspect-[16/9] h-full w-full overflow-hidden rounded-xl border border-white/10 bg-[#0b0c10] lg:aspect-auto lg:min-h-[420px]">
                  <img
                    src={VEHICLES[0].heroImage}
                    alt="CARVERSE GT-R8 Apex flagship coupe in obsidian studio"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                  <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <div className="text-xs text-white/60">Flagship Demo Model</div>
                      <div className="font-display text-lg font-semibold text-white">
                        CARVERSE GT-R8 Apex
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openExplorer(VEHICLES[0])}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#00F0FF]/55 bg-[#081216]/75 px-3.5 py-2 text-xs font-medium text-[#00F0FF] backdrop-blur-md transition-colors hover:bg-[#00F0FF]/18"
                    >
                      <span>Paint &amp; Explode in 3D</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-column metric strip directly below hero split */}
            <div className="border-t border-white/8 bg-[#0a0b0f]">
              <div className="mx-auto grid max-w-[1320px] grid-cols-2 divide-x divide-white/8 px-5 sm:grid-cols-4 sm:px-8">
                <div className="py-5 pr-4">
                  <div className="text-xs text-white/45">Catalog Records</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-white">
                    {VEHICLES.length} Models
                  </div>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <div className="text-xs text-white/45">Compare Limit</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-white">
                    4 Cars
                  </div>
                </div>
                <div className="py-5 pr-4 sm:px-6">
                  <div className="text-xs text-white/45">Interactive Parts</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-[#00F0FF]">
                    32 Meshes
                  </div>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <div className="text-xs text-white/45">Global Regions</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-white">
                    {countryCount} Countries
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════ SPOTLIGHT: BMW M5 SEDAN (G90) ═══════════════ */}
          <section className="mx-auto max-w-[1320px] px-5 pt-12 sm:px-8 sm:pt-16">
            <div className="grid grid-cols-1 items-stretch overflow-hidden rounded-xl border border-white/12 bg-[#0c0e13] lg:grid-cols-12">
              <div className="relative aspect-[16/9] overflow-hidden bg-black lg:col-span-7 lg:aspect-auto lg:min-h-[300px]">
                <img
                  src={bmwM5.heroImage}
                  alt="BMW M5 Sedan G90 finished in Isle of Man Green"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-transparent to-[#0c0e13]/70" />
              </div>
              <div className="flex flex-col justify-center space-y-4 p-6 sm:p-8 lg:col-span-5">
                <div className="text-xs font-medium text-[#00F0FF]">
                  Featured Addition · Germany · Plug-in Hybrid Sedan
                </div>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
                  BMW M5 Sedan (G90)
                </h2>
                <p className="text-sm leading-relaxed text-white/65">
                  {bmwM5.tagline} Now featured with our dedicated 3D Sedan silhouette,
                  Isle of Man Green paint, custom hex picker, and Super Sedans comparison.
                </p>
                <div className="grid grid-cols-3 gap-3 border-y border-white/10 py-3.5 font-mono-tech text-xs">
                  <div>
                    <div className="font-sans text-[10px] text-white/45">Output</div>
                    <div className="text-white">{bmwM5.keyStats.power}</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-white/45">Torque</div>
                    <div className="text-white">{bmwM5.torqueNm?.toLocaleString()} Nm</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-white/45">0–100</div>
                    <div className="text-white">{bmwM5.keyStats.zeroToHundred}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => openExplorer(bmwM5, bmwM5.defaultFinishId, null)}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#FF6B00] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#ff7d1f]"
                  >
                    <Box className="h-3.5 w-3.5" />
                    <span>Customize in 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDetail(bmwM5)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-4 text-xs font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white"
                  >
                    <span>Full Specs</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('compare')}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/15 px-4 text-xs font-medium text-white/85 transition-colors hover:border-[#00F0FF] hover:text-[#00F0FF]"
                  >
                    <span>Compare</span>
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════ ADVANCED SHOWROOM ═══════════════ */}
          <ShowroomSection
            vehicles={VEHICLES}
            onOpenDetail={openDetail}
            onExplore3D={openExplorer}
            onOpenCompare={() => navigate('compare')}
            isFavorite={garage.isFavorite}
            onToggleFavorite={garage.toggleFavorite}
          />

          {/* ═══════════════ PLATFORM MODULES QUICK ACCESS ═══════════════ */}
          <section className="border-t border-white/8 bg-[#08090d] py-14 sm:py-20">
            <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                    Explore the Full Platform
                  </h2>
                  <p className="mt-1 text-sm text-white/55">
                    Jump straight into global discovery, interactive schematics, or synthesized acoustics.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <button
                  type="button"
                  onClick={() => navigate('explorer')}
                  className="group rounded-xl border border-white/12 bg-[#0d0f14] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#00F0FF]/50 hover:bg-[#10131a]"
                >
                  <Globe2 className="h-5 w-5 text-[#00F0FF]" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    Global Car Explorer
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">
                    Filter by Germany, Italy, Japan, United States, brand, category, and production year.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('lab')}
                  className="group rounded-xl border border-white/12 bg-[#0d0f14] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#FF6B00]/50 hover:bg-[#10131a]"
                >
                  <Wrench className="h-5 w-5 text-[#FF6B00]" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    Engineering Laboratory
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">
                    Animated 4-stroke cycle, forced induction, drivetrain layouts, brakes, and EV flow diagrams.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('sound')}
                  className="group rounded-xl border border-white/12 bg-[#0d0f14] p-6 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-white/35 hover:bg-[#10131a]"
                >
                  <AudioLines className="h-5 w-5 text-white/85" />
                  <h3 className="mt-3 font-display text-lg font-semibold text-white">
                    Engine Sound Studio
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">
                    Web Audio API synthesized Inline-6, V8/V12, Boxer, and Electric motor RPM profiles.
                  </p>
                </button>
              </div>
            </div>
          </section>

          {/* ═══════════════ ENGINEERING & EXPLODED VIEW SHOWCASE ═══════════════ */}
          <section
            id="engineering"
            className="border-y border-white/8 bg-[#0a0b0f] py-16 sm:py-24"
          >
            <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div className="flex flex-wrap items-end justify-between gap-6">
                <div className="max-w-2xl">
                  <h2 className="font-display text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
                    Built for genuine automotive inspection.
                  </h2>
                  <p className="mt-3 text-base leading-relaxed text-white/65">
                    Every assembly separates cleanly along calibrated local vectors inside
                    three studio lighting presets while preserving real Three.js
                    raycasting.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openExplorer(VEHICLES[0])}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-lg border border-white/15 bg-[#12151c] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:border-[#00F0FF] hover:text-[#00F0FF]"
                >
                  <Expand className="h-4 w-4" />
                  <span>Open Exploded Explorer</span>
                </button>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
                {EXPLODED_STUDIES.map((study) => (
                  <figure
                    key={study.title}
                    className="overflow-hidden rounded-xl border border-white/10 bg-[#0d0f14]"
                  >
                    <div className="aspect-[16/10] w-full overflow-hidden bg-[#12151c]">
                      <img
                        src={study.src}
                        alt={study.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <figcaption className="p-5">
                      <h3 className="font-display text-base font-semibold text-white">
                        {study.title}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-white/60">
                        {study.caption}
                      </p>
                    </figcaption>
                  </figure>
                ))}
              </div>

              <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
                <div className="space-y-3 border-t border-white/12 pt-6">
                  <Scan className="h-5 w-5 text-[#00F0FF]" />
                  <h3 className="font-display text-lg font-medium text-white">
                    True 3D Raycast Detection
                  </h3>
                  <p className="text-sm leading-relaxed text-white/62">
                    Hover any exterior panel, brake caliper, turbocharger, or interior
                    control to illuminate its exact mesh silhouette in electric cyan and
                    surface live specs.
                  </p>
                </div>

                <div className="space-y-3 border-t border-white/12 pt-6">
                  <Layers className="h-5 w-5 text-[#FF6B00]" />
                  <h3 className="font-display text-lg font-medium text-white">
                    Exploded Hierarchy &amp; Configurator
                  </h3>
                  <p className="text-sm leading-relaxed text-white/62">
                    Switch paint finish types, rim styles, interior trim, and spoiler
                    hardware—or fade bodywork in X-Ray mode for internal inspection.
                  </p>
                </div>

                <div className="space-y-3 border-t border-white/12 pt-6">
                  <Upload className="h-5 w-5 text-white/85" />
                  <h3 className="font-display text-lg font-medium text-white">
                    GLB / GLTF Pipeline &amp; Low-End Mode
                  </h3>
                  <p className="text-sm leading-relaxed text-white/62">
                    Import any .glb or .gltf vehicle with live loading progress, or
                    enable Low graphics quality for older GPUs such as GT 610 / Intel i3.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {view === 'detail' && (
        <VehicleDetailView
          key={selectedVehicle.id}
          vehicle={selectedVehicle}
          onBack={() => navigate('home')}
          onExplore3D={openExplorer}
          isFavorite={garage.isFavorite(selectedVehicle.id)}
          onToggleFavorite={garage.toggleFavorite}
        />
      )}

      {view === 'compare' && (
        <CompareView
          vehicles={VEHICLES}
          isFavorite={garage.isFavorite}
          onToggleFavorite={garage.toggleFavorite}
          onExplore3D={openExplorer}
          onViewDetails={openDetail}
        />
      )}

      {view === 'explorer' && (
        <GlobalExplorerSection
          vehicles={VEHICLES}
          isFavorite={garage.isFavorite}
          onToggleFavorite={garage.toggleFavorite}
          onViewDetails={openDetail}
          onExplore3D={openExplorer}
        />
      )}

      {view === 'garage' && (
        <GarageView
          vehicles={VEHICLES}
          favoriteIds={garage.favoriteIds}
          collections={garage.collections}
          savedConfigs={garage.savedConfigs}
          onToggleFavorite={garage.toggleFavorite}
          onCreateCollection={garage.createCollection}
          onDeleteCollection={garage.deleteCollection}
          onToggleVehicleInCollection={garage.toggleVehicleInCollection}
          onClearConfig={garage.clearConfig}
          onExplore3D={openExplorer}
          onViewDetails={openDetail}
        />
      )}

      {view === 'lab' && <EngineeringLabView />}

      {view === 'sound' && <SoundStudioView />}

      {view === 'news' && <NewsSection />}

      {/* Clean footer with secondary navigation */}
      <footer className="border-t border-white/8 py-10">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 text-xs text-white/45 sm:px-8">
          <div className="font-display tracking-[0.14em] text-white/75">CARVERSE</div>
          <div className="flex flex-wrap items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('explorer')}
              className="hover:text-white"
            >
              Global Explorer
            </button>
            <button
              type="button"
              onClick={() => navigate('lab')}
              className="hover:text-white"
            >
              Engineering Lab
            </button>
            <button
              type="button"
              onClick={() => navigate('sound')}
              className="hover:text-white"
            >
              Sound Studio
            </button>
            <button
              type="button"
              onClick={() => navigate('garage')}
              className="hover:text-white"
            >
              My Garage
            </button>
            <button
              type="button"
              onClick={() => navigate('news')}
              className="hover:text-white"
            >
              News
            </button>
          </div>
          <div>© 2026 CARVERSE</div>
        </div>
      </footer>

      {/* Lazy-Loaded Fullscreen Interactive 3D Car Explorer */}
      {explorerVehicle && (
        <Suspense fallback={<ViewerLoaderOverlay />}>
          <InteractiveCarViewer
            vehicle={explorerVehicle}
            onClose={() => {
              setExplorerVehicle(null);
              setExplorerInitialPaint(null);
            }}
            graphicsMode={garage.graphicsMode}
            onGraphicsModeChange={garage.setGraphicsMode}
            initialConfig={garage.savedConfigs[explorerVehicle.id]}
            initialFinishId={explorerInitialPaint?.finishId}
            initialCustomHex={explorerInitialPaint?.customHex}
            onSaveConfig={garage.saveConfig}
            isFavorite={garage.isFavorite(explorerVehicle.id)}
            onToggleFavorite={garage.toggleFavorite}
          />
        </Suspense>
      )}
    </div>
  );
}
