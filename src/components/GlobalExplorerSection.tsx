import { useMemo, useState } from 'react';
import { Bookmark, Globe2, Rotate3d } from 'lucide-react';
import type {
  ShowroomCategory,
  ShowroomPowertrain,
  VehicleRecord,
} from '../types/car';

interface GlobalExplorerSectionProps {
  vehicles: VehicleRecord[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onViewDetails: (vehicle: VehicleRecord) => void;
  onExplore3D: (vehicle: VehicleRecord) => void;
}

export function GlobalExplorerSection({
  vehicles,
  isFavorite,
  onToggleFavorite,
  onViewDetails,
  onExplore3D,
}: GlobalExplorerSectionProps) {
  const [selectedCountry, setSelectedCountry] = useState<string>('All');
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [selectedCategory, setSelectedCategory] = useState<ShowroomCategory | 'All'>('All');
  const [selectedPowertrain, setSelectedPowertrain] = useState<
    ShowroomPowertrain | 'All'
  >('All');
  const [selectedYear, setSelectedYear] = useState<string>('All');

  const countries = useMemo(() => {
    const map = new Map<string, number>();
    vehicles.forEach((v) =>
      map.set(v.countryOfOrigin, (map.get(v.countryOfOrigin) ?? 0) + 1)
    );
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [vehicles]);

  const brands = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.brand))).sort(),
    [vehicles]
  );

  const categories = useMemo(() => {
    const set = new Set<ShowroomCategory>();
    vehicles.forEach((v) => v.categories.forEach((c) => set.add(c)));
    return Array.from(set).sort();
  }, [vehicles]);

  const powertrains = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.powertrainType))).sort(),
    [vehicles]
  );

  const years = useMemo(
    () =>
      Array.from(new Set(vehicles.map((v) => String(v.year)))).sort(
        (a, b) => Number(b) - Number(a)
      ),
    [vehicles]
  );

  const filtered = useMemo(() => {
    return vehicles.filter((v) => {
      if (selectedCountry !== 'All' && v.countryOfOrigin !== selectedCountry) return false;
      if (selectedBrand !== 'All' && v.brand !== selectedBrand) return false;
      if (
        selectedCategory !== 'All' &&
        !v.categories.includes(selectedCategory)
      )
        return false;
      if (
        selectedPowertrain !== 'All' &&
        v.powertrainType !== selectedPowertrain
      )
        return false;
      if (selectedYear !== 'All' && String(v.year) !== selectedYear) return false;
      return true;
    });
  }, [
    vehicles,
    selectedCountry,
    selectedBrand,
    selectedCategory,
    selectedPowertrain,
    selectedYear,
  ]);

  const hasFilters =
    selectedCountry !== 'All' ||
    selectedBrand !== 'All' ||
    selectedCategory !== 'All' ||
    selectedPowertrain !== 'All' ||
    selectedYear !== 'All';

  const resetFilters = () => {
    setSelectedCountry('All');
    setSelectedBrand('All');
    setSelectedCategory('All');
    setSelectedPowertrain('All');
    setSelectedYear('All');
  };

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-white/10 pb-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#00F0FF]">
          <Globe2 className="h-4 w-4" />
          <span>Global Automotive Directory</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Global Car Explorer
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
          Browse manufacturers and verified vehicle records across regions, categories,
          powertrains, and production years.
        </p>
      </div>

      {/* Country Selector Grid */}
      <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <button
          type="button"
          onClick={() => setSelectedCountry('All')}
          className={`rounded-xl border p-4 text-left transition-colors ${
            selectedCountry === 'All'
              ? 'border-[#00F0FF] bg-[#00F0FF]/10'
              : 'border-white/12 bg-[#0d0f14] hover:border-white/30'
          }`}
        >
          <div className="font-display text-base font-semibold text-white">
            All Regions
          </div>
          <div className="font-mono-tech mt-1 text-xs text-white/55">
            {vehicles.length} vehicles
          </div>
        </button>

        {countries.map(([country, count]) => (
          <button
            key={country}
            type="button"
            onClick={() => {
              setSelectedCountry(country);
              setSelectedBrand('All');
            }}
            className={`rounded-xl border p-4 text-left transition-colors ${
              selectedCountry === country
                ? 'border-[#00F0FF] bg-[#00F0FF]/10'
                : 'border-white/12 bg-[#0d0f14] hover:border-white/30'
            }`}
          >
            <div className="font-display text-base font-semibold text-white">
              {country}
            </div>
            <div className="font-mono-tech mt-1 text-xs text-white/55">
              {count} {count === 1 ? 'model' : 'models'}
            </div>
          </button>
        ))}
      </div>

      {/* Combined Filters Bar */}
      <div className="mt-6 grid gap-3 rounded-xl border border-white/12 bg-[#0d0f14] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <label className="text-xs text-white/55">
          Manufacturer / Brand
          <select
            value={selectedBrand}
            onChange={(e) => setSelectedBrand(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#13161d] px-2.5 py-2 text-xs text-white outline-none focus:border-[#00F0FF]"
          >
            <option value="All">All Manufacturers</option>
            {brands.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-white/55">
          Category
          <select
            value={selectedCategory}
            onChange={(e) =>
              setSelectedCategory(e.target.value as ShowroomCategory | 'All')
            }
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#13161d] px-2.5 py-2 text-xs text-white outline-none focus:border-[#00F0FF]"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-white/55">
          Fuel / Powertrain
          <select
            value={selectedPowertrain}
            onChange={(e) =>
              setSelectedPowertrain(e.target.value as ShowroomPowertrain | 'All')
            }
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#13161d] px-2.5 py-2 text-xs text-white outline-none focus:border-[#00F0FF]"
          >
            <option value="All">All Powertrains</option>
            {powertrains.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </label>

        <label className="text-xs text-white/55">
          Production Year
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(e.target.value)}
            className="mt-1 w-full rounded-lg border border-white/15 bg-[#13161d] px-2.5 py-2 text-xs text-white outline-none focus:border-[#00F0FF]"
          >
            <option value="All">All Years</option>
            {years.map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
        </label>

        <div className="flex items-end justify-between gap-2">
          <span className="font-mono-tech pb-2 text-xs text-white/60">
            {filtered.length} matching
          </span>
          {hasFilters && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[36px] rounded-lg border border-white/15 px-3 text-xs font-medium text-white/80 hover:border-[#00F0FF] hover:text-[#00F0FF]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Results Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/10 bg-[#0d0f14] p-12 text-center">
          <p className="text-sm text-white/75">
            No vehicles match this combination of region and filters.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-4 rounded-lg bg-[#00F0FF] px-4 py-2 text-xs font-semibold text-[#070709]"
          >
            Show All Global Vehicles
          </button>
        </div>
      ) : (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <article
              key={v.id}
              className="flex flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0d0f14] transition-colors hover:border-white/25"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                <img
                  src={v.heroImage}
                  alt={`${v.brand} ${v.name}`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0d0f14] via-transparent to-transparent" />
                <button
                  type="button"
                  onClick={() => onToggleFavorite(v.id)}
                  aria-label={
                    isFavorite(v.id) ? 'Remove from garage' : 'Save to garage'
                  }
                  className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                    isFavorite(v.id)
                      ? 'border-[#00F0FF]/60 bg-[#061318]/90 text-[#00F0FF]'
                      : 'border-white/20 bg-black/70 text-white/80 hover:border-white/40'
                  }`}
                >
                  <Bookmark
                    className={`h-3.5 w-3.5 ${isFavorite(v.id) ? 'fill-[#00F0FF]' : ''}`}
                  />
                </button>
                <div className="absolute bottom-2.5 left-4 text-[11px] font-medium text-white/80">
                  {v.countryOfOrigin} · {v.year} ·{' '}
                  <span
                    className={
                      v.verificationStatus === 'verified-production'
                        ? 'text-[#00F0FF]'
                        : 'text-[#FF9D42]'
                    }
                  >
                    {v.verificationStatus === 'verified-production'
                      ? 'Verified'
                      : 'Demo Concept'}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col p-5">
                <div className="text-xs font-medium text-white/50">{v.brand}</div>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-white">
                  {v.name}
                </h2>
                <p className="mt-1 text-xs text-white/60">
                  {v.powertrain} · {v.powertrainType}
                </p>

                <div className="mt-4 grid grid-cols-3 gap-2 border-y border-white/8 py-3 font-mono-tech text-xs">
                  <div>
                    <div className="font-sans text-[10px] text-white/45">Output</div>
                    <div className="text-white/90">{v.keyStats.power}</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-white/45">0–100</div>
                    <div className="text-white/90">{v.keyStats.zeroToHundred}</div>
                  </div>
                  <div>
                    <div className="font-sans text-[10px] text-white/45">Price</div>
                    <div className="text-white/90">{v.priceFormatted}</div>
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => onViewDetails(v)}
                    className="min-h-[38px] flex-1 rounded-lg border border-white/15 text-xs font-medium text-white/85 transition-colors hover:border-white/35"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onExplore3D(v)}
                    className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-white text-xs font-semibold text-[#070709] transition-colors hover:bg-[#00F0FF]"
                  >
                    <Rotate3d className="h-3.5 w-3.5" />
                    <span>Explore 3D</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
