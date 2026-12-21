import { useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Box,
  LayoutGrid,
  List,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  ShowroomBodyStyle,
  ShowroomCategory,
  ShowroomPowertrain,
  ShowroomSortOption,
  VehicleRecord,
} from '../types/car';
import { VehicleMedia } from './VehicleMedia';

const BODY_STYLES: ShowroomBodyStyle[] = [
  'Coupe',
  'Sedan',
  'SUV',
  'Hatchback',
  'Convertible',
  'Roadster',
  'Pickup',
  'Wagon',
];

const POWERTRAINS: ShowroomPowertrain[] = [
  'Petrol',
  'Diesel',
  'Electric',
  'Hybrid',
  'Plug-in Hybrid',
];

const CATEGORIES: ShowroomCategory[] = [
  'Sports',
  'Supercar',
  'Hypercar',
  'Luxury',
  'Performance',
  'Electric',
  'Off-road',
];

const SORT_OPTIONS: { value: ShowroomSortOption; label: string }[] = [
  { value: 'alphabetical', label: 'Alphabetical' },
  { value: 'newest', label: 'Newest' },
  { value: 'highest-hp', label: 'Highest horsepower' },
  { value: 'lowest-price', label: 'Lowest price' },
  { value: 'highest-price', label: 'Highest price' },
];

interface ShowroomSectionProps {
  vehicles: VehicleRecord[];
  onOpenDetail: (vehicle: VehicleRecord) => void;
  onExplore3D: (vehicle: VehicleRecord, finishId?: string, customHex?: string | null) => void;
  onOpenCompare: () => void;
  isFavorite?: (id: string) => boolean;
  onToggleFavorite?: (id: string) => void;
}

export function ShowroomSection({
  vehicles,
  onOpenDetail,
  onExplore3D,
  onOpenCompare,
  isFavorite,
  onToggleFavorite,
}: ShowroomSectionProps) {
  const [query, setQuery] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [selectedBodyStyles, setSelectedBodyStyles] = useState<ShowroomBodyStyle[]>([]);
  const [selectedPowertrains, setSelectedPowertrains] = useState<ShowroomPowertrain[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<ShowroomCategory[]>([]);
  const [selectedBrand, setSelectedBrand] = useState<string>('All');
  const [sortBy, setSortBy] = useState<ShowroomSortOption>('highest-hp');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const brandOptions = useMemo(
    () => Array.from(new Set(vehicles.map((v) => v.brand))).sort((a, b) => a.localeCompare(b)),
    [vehicles]
  );

  const toggleItem = <T extends string>(
    list: T[],
    item: T,
    setter: (next: T[]) => void
  ) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const clearAllFilters = () => {
    setQuery('');
    setSelectedBrand('All');
    setSelectedBodyStyles([]);
    setSelectedPowertrains([]);
    setSelectedCategories([]);
  };

  const activeFilterCount =
    selectedBodyStyles.length +
    selectedPowertrains.length +
    selectedCategories.length +
    (selectedBrand !== 'All' ? 1 : 0) +
    (query.trim() ? 1 : 0);

  // Dynamic instant suggestions derived directly from real vehicle data
  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const terms = new Map<string, { label: string; meta: string }>();

    vehicles.forEach((v) => {
      if (v.name.toLowerCase().includes(q)) {
        terms.set(`v-${v.id}`, { label: v.name, meta: `${v.brand} · ${v.year}` });
      }
      if (v.brand.toLowerCase().includes(q)) {
        terms.set(`b-${v.brand}`, { label: v.brand, meta: 'Manufacturer' });
      }
      if (v.model.toLowerCase().includes(q)) {
        terms.set(`m-${v.model}`, { label: v.model, meta: 'Model' });
      }
      if (v.powertrainType.toLowerCase().includes(q) || v.powertrain.toLowerCase().includes(q)) {
        terms.set(`p-${v.powertrainType}`, {
          label: v.powertrainType,
          meta: 'Powertrain',
        });
      }
      if (String(v.year).includes(q)) {
        terms.set(`y-${v.year}`, { label: String(v.year), meta: 'Model Year' });
      }
      v.categories.forEach((cat) => {
        if (cat.toLowerCase().includes(q)) {
          terms.set(`c-${cat}`, { label: cat, meta: 'Category' });
        }
      });
    });
    return Array.from(terms.values()).slice(0, 6);
  }, [query, vehicles]);

  // Combined multi-facet instant filtering + sorting (never hardcoded count)
  const filteredVehicles = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = vehicles.filter((v) => {
      if (q) {
        const haystack = [
          v.brand,
          v.name,
          v.model,
          v.bodyStyle,
          v.bodyStyleTag,
          v.powertrain,
          v.powertrainType,
          String(v.year),
          ...v.categories,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (selectedBrand !== 'All' && v.brand !== selectedBrand) {
        return false;
      }

      if (
        selectedBodyStyles.length > 0 &&
        !selectedBodyStyles.includes(v.bodyStyleTag)
      ) {
        return false;
      }

      if (
        selectedPowertrains.length > 0 &&
        !selectedPowertrains.includes(v.powertrainType)
      ) {
        return false;
      }

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.some((c) => v.categories.includes(c))
      ) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    switch (sortBy) {
      case 'alphabetical':
        sorted.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case 'newest':
        sorted.sort((a, b) => b.year - a.year || a.name.localeCompare(b.name));
        break;
      case 'highest-hp':
        sorted.sort((a, b) => b.horsepower - a.horsepower);
        break;
      case 'lowest-price':
        sorted.sort((a, b) => a.priceNumeric - b.priceNumeric);
        break;
      case 'highest-price':
        sorted.sort((a, b) => b.priceNumeric - a.priceNumeric);
        break;
    }
    return sorted;
  }, [
    vehicles,
    query,
    selectedBrand,
    selectedBodyStyles,
    selectedPowertrains,
    selectedCategories,
    sortBy,
  ]);

  return (
    <section
      id="showroom"
      className="mx-auto max-w-[1320px] px-5 py-16 sm:px-8 sm:py-24"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white/10 pb-6">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
            Showroom Lineup
          </h2>
          <p className="mt-1.5 text-sm text-white/60">
            Search and filter across manufacturer, model, powertrain, category, and year.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenCompare}
          className="text-sm font-medium text-white/75 underline-offset-4 transition-colors hover:text-white hover:underline"
        >
          Compare all models
        </button>
      </div>

      {/* Prominent Search & Toolbar Row */}
      <div className="mt-6 flex flex-col gap-3 lg:flex-row lg:items-center">
        {/* Search Input with Live Suggestions */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/45" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 160)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setShowSuggestions(false);
            }}
            placeholder="Search manufacturer, model, powertrain, category, or year…"
            aria-label="Search showroom vehicles"
            className="h-11 w-full rounded-lg border border-white/12 bg-[#0d0f14] pl-10 pr-10 text-sm text-white placeholder:text-white/40 transition-colors focus:border-[#00F0FF]/65 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                searchInputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-white/50 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}

          {showSuggestions && suggestions.length > 0 && (
            <div
              role="listbox"
              aria-label="Search suggestions"
              className="absolute inset-x-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-lg border border-white/12 bg-[#0f1218] shadow-2xl"
            >
              {suggestions.map((item) => (
                <button
                  key={`${item.label}-${item.meta}`}
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setQuery(item.label);
                    setShowSuggestions(false);
                  }}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-sm transition-colors hover:bg-white/8"
                >
                  <span className="font-medium text-white">{item.label}</span>
                  <span className="text-xs text-white/45">{item.meta}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Filter Toggle, Sort Select, Grid/List Toggle */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setFiltersOpen((prev) => !prev)}
            className={`inline-flex h-11 items-center gap-2 rounded-lg border px-4 text-xs font-medium whitespace-nowrap transition-colors ${
              filtersOpen || activeFilterCount > 0
                ? 'border-[#00F0FF]/55 bg-[#00F0FF]/12 text-[#00F0FF]'
                : 'border-white/12 bg-[#0d0f14] text-white/80 hover:border-white/30 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="font-mono-tech text-[11px] text-[#00F0FF]">
                ({activeFilterCount})
              </span>
            )}
          </button>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as ShowroomSortOption)}
            aria-label="Sort vehicles"
            className="h-11 rounded-lg border border-white/12 bg-[#0d0f14] px-3.5 text-xs font-medium text-white/85 focus:border-[#00F0FF]/65 focus:outline-none"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value} className="bg-[#0d0f14] text-white">
                Sort: {opt.label}
              </option>
            ))}
          </select>

          <div className="flex h-11 items-center rounded-lg border border-white/12 bg-[#0d0f14] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              className={`flex h-full items-center justify-center rounded-md px-2.5 transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white text-[#070709]'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              className={`flex h-full items-center justify-center rounded-md px-2.5 transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-[#070709]'
                  : 'text-white/55 hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Quick Brand Discovery Strip */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => setSelectedBrand('All')}
          className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
            selectedBrand === 'All'
              ? 'bg-white text-[#070709]'
              : 'border border-white/12 bg-[#0d0f14] text-white/65 hover:border-white/30 hover:text-white'
          }`}
        >
          All Brands ({vehicles.length})
        </button>
        {brandOptions.map((brand) => {
          const active = selectedBrand === brand;
          return (
            <button
              key={brand}
              type="button"
              onClick={() => setSelectedBrand(active ? 'All' : brand)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'border border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                  : 'border border-white/12 bg-[#0d0f14] text-white/65 hover:border-white/30 hover:text-white'
              }`}
            >
              {brand}
            </button>
          );
        })}
      </div>

      {/* Expandable Responsive Filter Drawer / Panel */}
      {filtersOpen && (
        <div className="animate-fade-fast mt-4 rounded-xl border border-white/12 bg-[#0c0e13] p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {/* Body Styles */}
            <div>
              <div className="mb-2.5 text-xs font-medium text-white/55">Body Style</div>
              <div className="flex flex-wrap gap-1.5">
                {BODY_STYLES.map((style) => {
                  const active = selectedBodyStyles.includes(style);
                  return (
                    <button
                      key={style}
                      type="button"
                      onClick={() =>
                        toggleItem(selectedBodyStyles, style, setSelectedBodyStyles)
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                          : 'border-white/12 bg-[#12151c] text-white/65 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {style}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Powertrains */}
            <div>
              <div className="mb-2.5 text-xs font-medium text-white/55">Powertrain</div>
              <div className="flex flex-wrap gap-1.5">
                {POWERTRAINS.map((pt) => {
                  const active = selectedPowertrains.includes(pt);
                  return (
                    <button
                      key={pt}
                      type="button"
                      onClick={() =>
                        toggleItem(selectedPowertrains, pt, setSelectedPowertrains)
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                          : 'border-white/12 bg-[#12151c] text-white/65 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {pt}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Categories */}
            <div>
              <div className="mb-2.5 text-xs font-medium text-white/55">Category</div>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => {
                  const active = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() =>
                        toggleItem(selectedCategories, cat, setSelectedCategories)
                      }
                      className={`rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#FF6B00] bg-[#FF6B00]/20 text-[#FF9D42]'
                          : 'border-white/12 bg-[#12151c] text-white/65 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Results Count + Active Filter Indicators */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-white/55">
          <span>
            Showing{' '}
            <strong className="font-mono-tech font-medium text-white">
              {filteredVehicles.length}
            </strong>{' '}
            of{' '}
            <span className="font-mono-tech text-white/75">{vehicles.length}</span>{' '}
            {vehicles.length === 1 ? 'vehicle' : 'vehicles'}
          </span>

          {selectedBrand !== 'All' && (
            <button
              type="button"
              onClick={() => setSelectedBrand('All')}
              className="inline-flex items-center gap-1 border-b border-[#00F0FF]/50 pb-0.5 text-[#00F0FF] hover:border-[#00F0FF]"
            >
              <span>{selectedBrand}</span>
              <X className="h-3 w-3" />
            </button>
          )}

          {selectedBodyStyles.map((s) => (
            <button
              key={`bs-${s}`}
              type="button"
              onClick={() =>
                toggleItem(selectedBodyStyles, s, setSelectedBodyStyles)
              }
              className="inline-flex items-center gap-1 border-b border-[#00F0FF]/50 pb-0.5 text-[#00F0FF] hover:border-[#00F0FF]"
            >
              <span>{s}</span>
              <X className="h-3 w-3" />
            </button>
          ))}

          {selectedPowertrains.map((p) => (
            <button
              key={`pt-${p}`}
              type="button"
              onClick={() =>
                toggleItem(selectedPowertrains, p, setSelectedPowertrains)
              }
              className="inline-flex items-center gap-1 border-b border-[#00F0FF]/50 pb-0.5 text-[#00F0FF] hover:border-[#00F0FF]"
            >
              <span>{p}</span>
              <X className="h-3 w-3" />
            </button>
          ))}

          {selectedCategories.map((c) => (
            <button
              key={`ct-${c}`}
              type="button"
              onClick={() =>
                toggleItem(selectedCategories, c, setSelectedCategories)
              }
              className="inline-flex items-center gap-1 border-b border-[#FF6B00]/60 pb-0.5 text-[#FF9D42] hover:border-[#FF6B00]"
            >
              <span>{c}</span>
              <X className="h-3 w-3" />
            </button>
          ))}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="font-medium text-white/70 underline underline-offset-4 transition-colors hover:text-white"
          >
            Clear all filters
          </button>
        )}
      </div>

      {/* Results: Empty State OR Grid / List View */}
      {filteredVehicles.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#0d0f14] px-6 py-16 text-center">
          <Search className="h-7 w-7 text-white/30" />
          <h3 className="mt-3 font-display text-lg font-medium text-white">
            No matching vehicles found
          </h3>
          <p className="mt-1 max-w-md text-sm text-white/55">
            Try removing one or more active body style, powertrain, or category filters to view the available lineup.
          </p>
          <button
            type="button"
            onClick={clearAllFilters}
            className="mt-5 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#070709] transition-colors hover:bg-white/90"
          >
            Clear all filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filteredVehicles.map((car) => (
            <article
              key={car.id}
              className="group flex flex-col overflow-hidden rounded-xl border border-white/10 bg-[#0d0f14] transition-transform duration-200 hover:-translate-y-0.5 hover:border-white/22"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#12151c]">
                <button
                  type="button"
                  onClick={() => onOpenDetail(car)}
                  className="h-full w-full text-left"
                >
                  <VehicleMedia
                    vehicle={car}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                </button>
                {onToggleFavorite && (
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(car.id)}
                    aria-label={
                      isFavorite?.(car.id)
                        ? `Remove ${car.name} from garage`
                        : `Save ${car.name} to garage`
                    }
                    className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border backdrop-blur-md transition-colors ${
                      isFavorite?.(car.id)
                        ? 'border-[#00F0FF]/60 bg-[#061318]/80 text-[#00F0FF]'
                        : 'border-white/20 bg-black/55 text-white/80 hover:border-white/40'
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${
                        isFavorite?.(car.id) ? 'fill-[#00F0FF]' : ''
                      }`}
                    />
                  </button>
                )}
              </div>

              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/50">
                  <span
                    className={
                      car.verificationStatus === 'verified-production'
                        ? 'text-[#00F0FF]'
                        : 'text-[#FF9D42]'
                    }
                  >
                    {car.verificationStatus === 'verified-production'
                      ? 'Verified'
                      : 'Demo Concept'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{car.countryOfOrigin}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-tech">{car.keyStats.power}</span>
                </div>

                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  {car.brand} {car.name}
                </h3>
                <p className="mt-1.5 flex-1 text-sm leading-relaxed text-white/62">
                  {car.tagline}
                </p>

                {/* Quick-paint swatches: launch directly in 3D with selected color */}
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5" aria-label={`Available finishes for ${car.name}`}>
                    {car.availableFinishes.slice(0, 6).map((swatch) => (
                      <button
                        key={swatch.id}
                        type="button"
                        title={`Explore in ${swatch.name}`}
                        aria-label={`Open ${car.name} in ${swatch.name} in 3D`}
                        onClick={() => onExplore3D(car, swatch.id, null)}
                        style={{ backgroundColor: swatch.hex }}
                        className="h-4 w-4 rounded-full border border-white/30 transition-transform hover:scale-125 hover:border-[#00F0FF] focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] text-white/45">
                    {car.availableFinishes.length} paints
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/8 pt-4">
                  <span className="font-mono-tech text-sm font-medium text-white/90">
                    {car.priceFormatted}
                  </span>
                  <span className="text-xs text-white/48">
                    {car.model3d.supportsExplodedView
                      ? 'Explode + Raycast'
                      : 'Hotspot Fallback'}
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(car)}
                    className="min-h-[40px] rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onExplore3D(car)}
                    className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#FF6B00] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ff7d1f]"
                  >
                    <Box className="h-3.5 w-3.5" />
                    <span>Explore in 3D</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8 divide-y divide-white/8 overflow-hidden rounded-xl border border-white/10 bg-[#0d0f14]">
          {filteredVehicles.map((car) => (
            <article
              key={car.id}
              className="flex flex-col gap-5 p-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:p-5"
            >
              <button
                type="button"
                onClick={() => onOpenDetail(car)}
                className="relative aspect-[16/10] w-full shrink-0 overflow-hidden rounded-lg bg-[#12151c] sm:w-56"
              >
                <VehicleMedia
                  vehicle={car}
                  className="h-full w-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                  compact
                />
              </button>

              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-white/50">
                  <span>{car.year}</span>
                  <span aria-hidden="true">·</span>
                  <span>{car.bodyStyle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{car.powertrainType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{car.categories.join(' / ')}</span>
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  {car.brand} {car.name}
                </h3>
                <p className="text-sm text-white/62">{car.tagline}</p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs">
                  <span className="font-mono-tech text-white/85">{car.keyStats.power}</span>
                  <span className="font-mono-tech text-white/70">
                    0–100: {car.keyStats.zeroToHundred}
                  </span>
                  <span className="font-mono-tech text-white/70">{car.keyStats.topSpeed}</span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col items-stretch gap-2 sm:w-44 sm:items-end">
                <div className="font-mono-tech text-lg font-semibold text-white">
                  {car.priceFormatted}
                </div>
                <div className="flex gap-2 sm:w-full">
                  <button
                    type="button"
                    onClick={() => onOpenDetail(car)}
                    className="flex-1 rounded-lg border border-white/15 px-3 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white/35 hover:text-white"
                  >
                    Details
                  </button>
                  <button
                    type="button"
                    onClick={() => onExplore3D(car)}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#FF6B00] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#ff7d1f]"
                  >
                    <Box className="h-3.5 w-3.5" />
                    <span>3D</span>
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
