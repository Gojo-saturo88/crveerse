import { useState } from 'react';
import { Bookmark, FolderPlus, Rotate3d, Trash2 } from 'lucide-react';
import type {
  GarageCollection,
  SavedCarConfiguration,
  VehicleRecord,
} from '../types/car';

interface GarageViewProps {
  vehicles: VehicleRecord[];
  favoriteIds: string[];
  collections: GarageCollection[];
  savedConfigs: Record<string, SavedCarConfiguration>;
  onToggleFavorite: (vehicleId: string) => void;
  onCreateCollection: (name: string) => void;
  onDeleteCollection: (collectionId: string) => void;
  onToggleVehicleInCollection: (collectionId: string, vehicleId: string) => void;
  onClearConfig: (vehicleId: string) => void;
  onExplore3D: (vehicle: VehicleRecord) => void;
  onViewDetails: (vehicle: VehicleRecord) => void;
}

export function GarageView({
  vehicles,
  favoriteIds,
  collections,
  savedConfigs,
  onToggleFavorite,
  onCreateCollection,
  onDeleteCollection,
  onToggleVehicleInCollection,
  onClearConfig,
  onExplore3D,
  onViewDetails,
}: GarageViewProps) {
  const [newCollectionName, setNewCollectionName] = useState('');

  const favorites = vehicles.filter((v) => favoriteIds.includes(v.id));
  const savedConfigEntries = Object.entries(savedConfigs)
    .map(([vehicleId, config]) => {
      const vehicle = vehicles.find((v) => v.id === vehicleId);
      return vehicle ? { vehicle, config } : null;
    })
    .filter(
      (entry): entry is { vehicle: VehicleRecord; config: SavedCarConfiguration } =>
        Boolean(entry)
    );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCollectionName.trim()) return;
    onCreateCollection(newCollectionName);
    setNewCollectionName('');
  };

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-white/10 pb-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#00F0FF]">
          <Bookmark className="h-4 w-4" />
          <span>Local Browser Storage · Private Garage</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          My Garage
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
          Your saved vehicles, custom collections, and 3D configurator builds persist
          automatically in this browser using localStorage.
        </p>
      </div>

      {/* Favourite Vehicles */}
      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-semibold text-white">
            Saved Vehicles ({favorites.length})
          </h2>
        </div>

        {favorites.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0d0f14] p-8 text-center text-sm text-white/55">
            No saved vehicles yet. Click the bookmark icon on any vehicle card or 3D
            viewer to pin it here.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((v) => (
              <div
                key={v.id}
                className="flex flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0d0f14]"
              >
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
                  <img
                    src={v.heroImage}
                    alt={`${v.brand} ${v.name}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(v.id)}
                    aria-label={`Remove ${v.name} from garage`}
                    className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/75 text-[#00F0FF] hover:border-[#FF6B00] hover:text-[#FF9D42]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="text-[11px] text-white/50">
                    {v.brand} · {v.countryOfOrigin} · {v.year}
                  </div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-white">
                    {v.name}
                  </div>
                  <div className="mt-1 font-mono-tech text-xs text-white/65">
                    {v.keyStats.power} · {v.keyStats.zeroToHundred} · {v.priceFormatted}
                  </div>
                  <div className="mt-4 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onViewDetails(v)}
                      className="min-h-[36px] flex-1 rounded-lg border border-white/15 text-xs font-medium text-white/85 hover:border-white/35"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onExplore3D(v)}
                      className="flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#00F0FF] text-xs font-semibold text-[#070709] hover:bg-[#5ef6ff]"
                    >
                      <Rotate3d className="h-3.5 w-3.5" />
                      <span>Open 3D</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Saved 3D Configurator Builds */}
      <div className="mt-12">
        <h2 className="font-display text-xl font-semibold text-white">
          Saved 3D Configurations ({savedConfigEntries.length})
        </h2>

        {savedConfigEntries.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-white/15 bg-[#0d0f14] p-8 text-center text-sm text-white/55">
            No custom 3D builds saved yet. Open <strong className="text-white">GT-R8 Apex</strong> or{' '}
            <strong className="text-white">Volta E-RS</strong> in 3D, customize paint,
            wheels, trim, and spoiler, then click <em>Save Build</em>.
          </div>
        ) : (
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            {savedConfigEntries.map(({ vehicle, config }) => {
              const finishName =
                vehicle.availableFinishes.find((f) => f.id === config.finishId)?.name ??
                config.finishId;
              return (
                <div
                  key={vehicle.id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-white/12 bg-[#0d0f14] p-5 sm:flex-row sm:items-center"
                >
                  <div>
                    <div className="text-xs text-[#00F0FF]">{vehicle.brand}</div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {vehicle.name}
                    </h3>
                    <p className="mt-1 text-xs text-white/65">
                      {finishName} ({config.paintFinishType}) · {config.wheelStyle} ·{' '}
                      {config.interiorColor} trim · Spoiler{' '}
                      {config.spoilerVisible ? 'On' : 'Off'}
                    </p>
                    <p className="font-mono-tech mt-1 text-[11px] text-white/40">
                      Saved {config.savedAt.slice(0, 10)}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => onExplore3D(vehicle)}
                      className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white px-3.5 text-xs font-semibold text-[#070709] hover:bg-[#00F0FF]"
                    >
                      <Rotate3d className="h-3.5 w-3.5" />
                      <span>Reopen Build</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onClearConfig(vehicle.id)}
                      aria-label={`Delete saved config for ${vehicle.name}`}
                      className="flex h-[38px] w-[38px] items-center justify-center rounded-lg border border-white/15 text-white/65 hover:border-[#FF6B00] hover:text-[#FF9D42]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Custom Collections Manager */}
      <div className="mt-12">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Custom Collections ({collections.length})
            </h2>
            <p className="mt-1 text-xs text-white/55">
              Organize vehicles into personal shortlists such as Track Days, Daily EVs,
              or Wishlists.
            </p>
          </div>

          <form onSubmit={handleCreate} className="flex gap-2">
            <input
              type="text"
              value={newCollectionName}
              onChange={(e) => setNewCollectionName(e.target.value)}
              placeholder="New collection name…"
              className="min-h-[38px] w-52 rounded-lg border border-white/15 bg-[#13161d] px-3 text-xs text-white outline-none placeholder:text-white/40 focus:border-[#00F0FF]"
            />
            <button
              type="submit"
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#00F0FF] px-3.5 text-xs font-semibold text-[#070709] hover:bg-[#5ef6ff]"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>Create</span>
            </button>
          </form>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {collections.map((col) => (
            <div
              key={col.id}
              className="rounded-xl border border-white/12 bg-[#0d0f14] p-5"
            >
              <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-white">
                    {col.name}
                  </h3>
                  <p className="font-mono-tech mt-0.5 text-[11px] text-white/45">
                    {col.vehicleIds.length} assigned · Created {col.createdAt}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onDeleteCollection(col.id)}
                  aria-label={`Delete collection ${col.name}`}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-white/12 text-white/55 hover:border-[#FF6B00] hover:text-[#FF9D42]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {vehicles.map((v) => {
                  const inCol = col.vehicleIds.includes(v.id);
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => onToggleVehicleInCollection(col.id, v.id)}
                      className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        inCol
                          ? 'border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]'
                          : 'border-white/12 text-white/55 hover:border-white/30 hover:text-white'
                      }`}
                    >
                      {inCol ? '✓ ' : '+ '}
                      {v.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
