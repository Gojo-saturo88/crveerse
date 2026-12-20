import { lazy, Suspense, useState } from 'react';
import { ArrowRight, Box, ChevronRight, Layers, Scan, Upload } from 'lucide-react';
import { Navbar } from './components/Navbar';
import { VehicleDetailView } from './components/VehicleDetailView';
import { VEHICLES } from './data/vehicles';
import type { VehicleRecord } from './types/car';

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
        Preparing geometry, PBR materials, and raycast mapping
      </p>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<'home' | 'detail' | 'compare'>('home');
  const [selectedVehicle, setSelectedVehicle] = useState<VehicleRecord>(VEHICLES[0]);
  const [explorerVehicle, setExplorerVehicle] = useState<VehicleRecord | null>(null);

  const openDetail = (vehicle: VehicleRecord) => {
    setSelectedVehicle(vehicle);
    setView('detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openExplorer = (vehicle: VehicleRecord) => {
    setExplorerVehicle(vehicle);
  };

  return (
    <div className="min-h-screen bg-[#070709] text-[#f2f3f5]">
      <Navbar
        activeSection={view}
        onNavigateHome={() => {
          setView('home');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onNavigateCompare={() => {
          setView('compare');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenExplorer={() => openExplorer(selectedVehicle)}
      />

      {view === 'home' && (
        <main>
          {/* ═══════════════ HERO SECTION ═══════════════ */}
          <section className="relative overflow-hidden border-b border-white/8">
            <div className="mx-auto grid max-w-[1320px] grid-cols-1 items-stretch gap-8 px-5 py-12 sm:px-8 lg:grid-cols-12 lg:py-20">
              <div className="flex flex-col justify-center space-y-6 lg:col-span-5">
                <div className="text-xs font-medium text-white/55">
                  2026 Virtual Showroom · 32 Inspectable Assemblies
                </div>
                <h1 className="font-display text-4xl font-semibold leading-[1.06] tracking-tight text-white [text-wrap:balance] sm:text-5xl lg:text-[3.5rem]">
                  Engineering seen from every angle.
                </h1>
                <p className="max-w-lg text-base leading-relaxed text-white/68">
                  Step inside our virtual showroom to orbit, dissect, and inspect every exterior panel, powertrain sub-assembly, brake rotor, and cockpit instrument in real-time 3D.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => openExplorer(VEHICLES[0])}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#FF6B00] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#ff7d1f] focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
                  >
                    <Box className="h-4 w-4" />
                    <span>Explore in 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openDetail(VEHICLES[0])}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 px-5 py-3 text-sm font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white"
                  >
                    <span>GT-R8 Apex Specs</span>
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
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#00F0FF]/55 bg-[#081216]/90 px-3.5 py-2 text-xs font-medium text-[#00F0FF] transition-colors hover:bg-[#00F0FF]/18"
                    >
                      <span>Interactive Cutaway</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Full-width 4-column performance strip directly below hero split */}
            <div className="border-t border-white/8 bg-[#0a0b0f]">
              <div className="mx-auto grid max-w-[1320px] grid-cols-2 divide-x divide-white/8 px-5 sm:grid-cols-4 sm:px-8">
                <div className="py-5 pr-4">
                  <div className="text-xs text-white/45">GT-R8 Output</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-white">
                    720 PS
                  </div>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <div className="text-xs text-white/45">0–100 km/h</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-white">
                    2.8 s
                  </div>
                </div>
                <div className="py-5 pr-4 sm:px-6">
                  <div className="text-xs text-white/45">Raycastable Parts</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-[#00F0FF]">
                    32 Meshes
                  </div>
                </div>
                <div className="px-4 py-5 sm:px-6">
                  <div className="text-xs text-white/45">Model Compatibility</div>
                  <div className="font-mono-tech mt-1 text-2xl font-semibold text-white">
                    GLB / GLTF
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ═══════════════ VEHICLE SHOWROOM GRID ═══════════════ */}
          <section id="showroom" className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 sm:py-24">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
                  Current Lineup
                </h2>
                <p className="mt-1.5 text-sm text-white/60">
                  Select any vehicle to inspect verified specifications or launch its 3D explorer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setView('compare')}
                className="text-sm font-medium text-white/75 underline-offset-4 transition-colors hover:text-white hover:underline"
              >
                Compare all models
              </button>
            </div>

            <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
              {VEHICLES.map((car) => (
                <article
                  key={car.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0d0f14] transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/22"
                >
                  <button
                    type="button"
                    onClick={() => openDetail(car)}
                    className="relative aspect-[16/10] w-full overflow-hidden bg-[#12151c] text-left"
                  >
                    <img
                      src={car.heroImage}
                      alt={`${car.brand} ${car.name}`}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </button>

                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-2 text-xs text-white/50">
                      <span>{car.bodyStyle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{car.keyStats.power}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-tech">{car.keyStats.zeroToHundred}</span>
                    </div>

                    <h3 className="mt-2 font-display text-xl font-semibold text-white">
                      {car.name}
                    </h3>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-white/62">
                      {car.tagline}
                    </p>

                    <div className="mt-5 flex items-center justify-between border-t border-white/8 pt-4">
                      <span className="font-mono-tech text-sm font-medium text-white/90">
                        {car.priceFormatted}
                      </span>
                      <span className="text-xs text-white/48">
                        {car.model3d.supportsMeshRaycasting
                          ? 'Mesh Raycast'
                          : 'Hotspot Fallback'}
                      </span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => openDetail(car)}
                        className="rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white"
                      >
                        Details
                      </button>
                      <button
                        type="button"
                        onClick={() => openExplorer(car)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ff7d1f]"
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>Explore in 3D</span>
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* ═══════════════ 3D EXPLORER ENGINEERING OVERVIEW ═══════════════ */}
          <section
            id="engineering"
            className="border-y border-white/8 bg-[#0a0b0f] py-16 sm:py-24"
          >
            <div className="mx-auto max-w-[1320px] px-5 sm:px-8">
              <div className="max-w-2xl">
                <h2 className="font-display text-3xl font-semibold tracking-tight text-white [text-wrap:balance]">
                  Built for genuine automotive inspection.
                </h2>
                <p className="mt-3 text-base leading-relaxed text-white/65">
                  Every interactive assembly is detected with real Three.js raycasting, highlighted with crisp cyan hover outlines, and documented with known vehicle specifications.
                </p>
              </div>

              <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
                <div className="space-y-3 border-t border-white/12 pt-6">
                  <Scan className="h-5 w-5 text-[#00F0FF]" />
                  <h3 className="font-display text-lg font-medium text-white">
                    True 3D Raycast Detection
                  </h3>
                  <p className="text-sm leading-relaxed text-white/62">
                    Hover any exterior panel, brake caliper, turbocharger, or interior control to illuminate its exact mesh silhouette in electric cyan and surface live specs.
                  </p>
                </div>

                <div className="space-y-3 border-t border-white/12 pt-6">
                  <Layers className="h-5 w-5 text-[#FF6B00]" />
                  <h3 className="font-display text-lg font-medium text-white">
                    X-Ray Cutaway & Articulation
                  </h3>
                  <p className="text-sm leading-relaxed text-white/62">
                    Fade exterior bodywork and lift the hood, rear engine deck, and dihedral doors to examine internal suspension wishbones, cooling cores, and drivetrain layout.
                  </p>
                </div>

                <div className="space-y-3 border-t border-white/12 pt-6">
                  <Upload className="h-5 w-5 text-white/85" />
                  <h3 className="font-display text-lg font-medium text-white">
                    GLB / GLTF Mapping & Fallbacks
                  </h3>
                  <p className="text-sm leading-relaxed text-white/62">
                    Import any .glb or .gltf vehicle. Unmapped fused shells switch honestly to clearly labelled Hotspot Fallback anchors instead of faking mesh detection.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {view === 'detail' && (
        <VehicleDetailView
          vehicle={selectedVehicle}
          onBack={() => setView('home')}
          onExplore3D={openExplorer}
        />
      )}

      {view === 'compare' && (
        <main className="mx-auto max-w-[1320px] px-5 py-12 sm:px-8 sm:py-16">
          <div className="mb-10 flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
            <div>
              <h1 className="font-display text-3xl font-semibold tracking-tight text-white">
                Compare Models
              </h1>
              <p className="mt-1 text-sm text-white/60">
                Side-by-side overview of verified CARVERSE vehicle specifications and 3D explorer support.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setView('home')}
              className="text-sm text-white/65 hover:text-white"
            >
              Return to Showroom
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#0d0f14]">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-white/10 text-xs text-white/50">
                <tr>
                  <th className="px-6 py-4 font-medium">Specification</th>
                  {VEHICLES.map((car) => (
                    <th key={car.id} className="px-6 py-4 font-display text-base font-semibold text-white">
                      {car.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                <tr>
                  <td className="px-6 py-3.5 text-white/55">Body Style</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="px-6 py-3.5 text-white/90">{car.bodyStyle}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-white/55">Powertrain</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="px-6 py-3.5 text-white/90">{car.powertrain}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-white/55">Max Output</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="font-mono-tech px-6 py-3.5 text-white">{car.keyStats.power}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-white/55">0–100 km/h</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="font-mono-tech px-6 py-3.5 text-white">{car.keyStats.zeroToHundred}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-white/55">Top Speed</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="font-mono-tech px-6 py-3.5 text-white">{car.keyStats.topSpeed}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-white/55">Weight</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="font-mono-tech px-6 py-3.5 text-white">{car.keyStats.curbWeight}</td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-3.5 text-white/55">3D Detection Mode</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="px-6 py-3.5">
                      <span className={car.model3d.supportsMeshRaycasting ? 'text-[#00F0FF]' : 'text-[#FF9D42]'}>
                        {car.model3d.supportsMeshRaycasting ? '32-Mesh Raycast' : 'Hotspot Fallback'}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-6 py-4 text-white/55">Starting Price</td>
                  {VEHICLES.map((car) => (
                    <td key={car.id} className="px-6 py-4">
                      <div className="font-mono-tech mb-2.5 text-white">{car.priceFormatted}</div>
                      <button
                        type="button"
                        onClick={() => openExplorer(car)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#ff7d1f]"
                      >
                        <Box className="h-3.5 w-3.5" />
                        <span>Explore in 3D</span>
                      </button>
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </main>
      )}

      {/* Minimal clean footer */}
      <footer className="border-t border-white/8 py-10">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-4 px-5 text-xs text-white/45 sm:px-8">
          <div className="font-display tracking-[0.14em] text-white/75">CARVERSE</div>
          <div>Interactive 3D Vehicle Visualization · GLB &amp; GLTF Compatible</div>
          <div>© 2026 CARVERSE</div>
        </div>
      </footer>

      {/* Lazy-Loaded Fullscreen Interactive 3D Car Explorer */}
      {explorerVehicle && (
        <Suspense fallback={<ViewerLoaderOverlay />}>
          <InteractiveCarViewer
            vehicle={explorerVehicle}
            onClose={() => setExplorerVehicle(null)}
          />
        </Suspense>
      )}
    </div>
  );
}
