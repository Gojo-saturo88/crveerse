import { useState } from 'react';
import { ArrowLeft, Bookmark, Box, Check, ExternalLink, Layers, Pipette } from 'lucide-react';
import type { VehicleRecord } from '../types/car';
import { VehicleMedia } from './VehicleMedia';

const HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

interface VehicleDetailViewProps {
  vehicle: VehicleRecord;
  onBack: () => void;
  onExplore3D: (vehicle: VehicleRecord, finishId?: string, customHex?: string | null) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (vehicleId: string) => void;
}

export function VehicleDetailView({
  vehicle,
  onBack,
  onExplore3D,
  isFavorite = false,
  onToggleFavorite,
}: VehicleDetailViewProps) {
  const [activeImage, setActiveImage] = useState(vehicle.heroImage);
  const [selectedFinishId, setSelectedFinishId] = useState(vehicle.defaultFinishId);
  const [customHex, setCustomHex] = useState<string | null>(null);
  const [hexDraft, setHexDraft] = useState('');

  const selectedFinish =
    vehicle.availableFinishes.find((f) => f.id === selectedFinishId) ??
    vehicle.availableFinishes[0];

  const activeHex = customHex ?? selectedFinish.hex;
  const activePaintName = customHex ? 'Custom Paint' : selectedFinish.name;

  const handleSelectSwatch = (finishId: string, hex: string) => {
    setSelectedFinishId(finishId);
    setCustomHex(null);
    setHexDraft(hex.toUpperCase());
  };

  const handleColorInput = (hex: string) => {
    const upper = hex.toUpperCase();
    setCustomHex(upper);
    setHexDraft(upper);
  };

  const handleHexDraftChange = (raw: string) => {
    setHexDraft(raw);
    const trimmed = raw.trim().startsWith('#') ? raw.trim() : `#${raw.trim()}`;
    if (HEX_REGEX.test(trimmed)) {
      setCustomHex(trimmed.toUpperCase());
    }
  };

  return (
    <main className="mx-auto max-w-[1320px] px-5 py-8 sm:px-8 sm:py-12">
      {/* Breadcrumb back action + Save to Garage */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Showroom</span>
        </button>

        {onToggleFavorite && (
          <button
            type="button"
            onClick={() => onToggleFavorite(vehicle.id)}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border px-3.5 text-xs font-medium transition-colors ${
              isFavorite
                ? 'border-[#00F0FF]/60 bg-[#00F0FF]/14 text-[#00F0FF]'
                : 'border-white/15 bg-[#0d0f14] text-white/80 hover:border-white/35'
            }`}
          >
            <Bookmark className={`h-3.5 w-3.5 ${isFavorite ? 'fill-[#00F0FF]' : ''}`} />
            <span>{isFavorite ? 'Saved in Garage' : 'Save to Garage'}</span>
          </button>
        )}
      </div>

      {/* Primary split layout: Gallery left, Contiguous specification & 3D CTA right */}
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div
            className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border bg-[#0d0f14] transition-[border-color,box-shadow] duration-300"
            style={{
              borderColor: `${activeHex}66`,
              boxShadow: `0 0 42px -16px ${activeHex}55`,
            }}
          >
            <VehicleMedia
              vehicle={vehicle}
              src={activeImage}
              alt={`${vehicle.brand} ${vehicle.name}`}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] transition-colors duration-300"
              style={{ backgroundColor: activeHex }}
            />
            <div className="absolute bottom-4 left-4 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-[#090b10]/78 px-3 py-1.5 text-xs text-white/90 backdrop-blur-md">
              <span
                className="h-3 w-3 rounded-full border border-white/40 transition-colors duration-300"
                style={{ backgroundColor: activeHex }}
              />
              <span className="font-medium">{activePaintName}</span>
              <span aria-hidden="true" className="text-white/35">·</span>
              <span className="font-mono-tech text-[11px] text-white/65">{activeHex.toUpperCase()}</span>
            </div>
            <button
              type="button"
              onClick={() => onExplore3D(vehicle, selectedFinishId, customHex)}
              className="absolute bottom-4 right-4 inline-flex items-center gap-2 rounded-lg border border-white/22 bg-[#0a0d14]/82 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:border-[#00F0FF] hover:text-[#00F0FF]"
            >
              <Box className="h-4 w-4" />
              <span>Launch in This Paint</span>
            </button>
          </div>

          {vehicle.galleryImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3">
              {vehicle.galleryImages.map((src, i) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImage(src)}
                  className={`relative aspect-[16/10] overflow-hidden rounded-lg border transition-colors ${
                    activeImage === src
                      ? 'border-[#FF6B00]'
                      : 'border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${vehicle.name} view ${i + 1}`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Contiguous vehicle summary & action panel */}
        <div className="space-y-6 lg:col-span-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-white/55">
              <span
                className={
                  vehicle.verificationStatus === 'verified-production'
                    ? 'font-medium text-[#00F0FF]'
                    : 'font-medium text-[#FF9D42]'
                }
              >
                {vehicle.verificationStatus === 'verified-production'
                  ? 'Verified Production'
                  : 'Demo Concept'}
              </span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.countryOfOrigin}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.year}</span>
              <span aria-hidden="true">·</span>
              <span>{vehicle.drivetrain}</span>
            </div>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-white [text-wrap:balance]">
              {vehicle.brand} {vehicle.name}
            </h1>
            <p className="mt-3 text-base leading-relaxed text-white/70">
              {vehicle.summary}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-white/45">
              <span>Last verified: {vehicle.lastVerifiedDate}</span>
              {vehicle.sourceUrl && (
                <a
                  href={vehicle.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[#00F0FF] hover:underline"
                >
                  <span>Manufacturer specs</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          </div>

          <div className="flex items-baseline justify-between border-y border-white/10 py-4">
            <span className="text-xs text-white/50">{vehicle.marketCurrency}</span>
            <span className="font-mono-tech text-2xl font-semibold text-white">
              {vehicle.priceFormatted}
            </span>
          </div>

          {/* Paint Finish Selector + Custom Color Picker */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/55">Exterior Finish</span>
              <span className="font-medium text-white/90">
                {activePaintName}{' '}
                <span className="font-mono-tech text-white/50">· {activeHex.toUpperCase()}</span>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              {vehicle.availableFinishes.map((swatch) => {
                const isSelected = !customHex && swatch.id === selectedFinishId;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    title={swatch.name}
                    aria-label={swatch.name}
                    onClick={() => handleSelectSwatch(swatch.id, swatch.hex)}
                    style={{ backgroundColor: swatch.hex }}
                    className={`flex h-8 w-8 items-center justify-center rounded-full border transition-transform ${
                      isSelected
                        ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/40'
                        : 'border-white/25 hover:scale-105'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
                  </button>
                );
              })}

              {/* Custom Color Wheel Trigger */}
              <label
                title="Pick any custom paint color"
                className={`relative flex h-8 w-8 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-transform ${
                  customHex
                    ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/40'
                    : 'border-white/30 hover:scale-105'
                }`}
                style={{
                  background: customHex
                    ? customHex
                    : 'conic-gradient(#ff3b30, #ff9500, #ffcc00, #34c759, #00f0ff, #007aff, #af52de, #ff3b30)',
                }}
              >
                <input
                  type="color"
                  aria-label="Pick custom exterior paint color"
                  value={activeHex}
                  onChange={(e) => handleColorInput(e.target.value)}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                />
                <Pipette className="pointer-events-none h-3.5 w-3.5 text-white drop-shadow" />
              </label>

              {/* Hex code input */}
              <input
                type="text"
                value={hexDraft || activeHex.toUpperCase()}
                onChange={(e) => handleHexDraftChange(e.target.value)}
                onBlur={() => setHexDraft(activeHex.toUpperCase())}
                maxLength={7}
                spellCheck={false}
                aria-label="Custom paint hex code"
                className="font-mono-tech h-8 w-[88px] rounded-lg border border-white/15 bg-[#0d0f14] px-2.5 text-xs uppercase text-white/90 transition-colors focus:border-[#00F0FF] focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-white/45">
              Selecting a swatch or custom hex carries straight into the live 3D configurator.
            </p>
          </div>

          {/* Primary Explore in 3D CTA */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={() => onExplore3D(vehicle, selectedFinishId, customHex)}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-[#FF6B00] px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff7d1f] focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
            >
              <Box className="h-4 w-4" />
              <span>Open in 3D Color Studio</span>
            </button>
            <div className="flex items-center justify-between text-xs text-white/50">
              <span className="inline-flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-[#00F0FF]" />
                {vehicle.model3d.supportsMeshRaycasting
                  ? 'Full 32-component mesh raycasting'
                  : 'Calibrated hotspot fallback mode'}
              </span>
              <span>GLB/GLTF import ready</span>
            </div>
          </div>

          {/* Key Metric Strip */}
          <div className="grid grid-cols-2 gap-4 border-t border-white/10 pt-5 sm:grid-cols-4 lg:grid-cols-2">
            <div>
              <div className="text-xs text-white/45">Output</div>
              <div className="font-mono-tech mt-0.5 text-lg font-medium text-white">
                {vehicle.keyStats.power}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/45">0–100 km/h</div>
              <div className="font-mono-tech mt-0.5 text-lg font-medium text-white">
                {vehicle.keyStats.zeroToHundred}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/45">Top Speed</div>
              <div className="font-mono-tech mt-0.5 text-lg font-medium text-white">
                {vehicle.keyStats.topSpeed}
              </div>
            </div>
            <div>
              <div className="text-xs text-white/45">Weight</div>
              <div className="font-mono-tech mt-0.5 text-lg font-medium text-white">
                {vehicle.keyStats.curbWeight}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Engineering Highlights */}
      <section className="mt-16 border-t border-white/10 pt-12">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
          Engineering Architecture
        </h2>
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
          {vehicle.engineeringHighlights.map((item, idx) => (
            <div key={item.title} className="space-y-2 border-t border-white/12 pt-5">
              <div className="font-mono-tech text-xs text-white/40">0{idx + 1}.</div>
              <h3 className="font-display text-lg font-medium text-white">{item.title}</h3>
              <p className="text-sm leading-relaxed text-white/65">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Known Technical Specifications Table */}
      <section className="mt-16 border-t border-white/10 pt-12">
        <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
          Technical Specifications
        </h2>
        <p className="mt-1 text-sm text-white/55">
          Only verified figures published for the {vehicle.name} are listed below.
        </p>
        <dl className="mt-6 grid grid-cols-1 divide-y divide-white/8 border-y border-white/10 md:grid-cols-2 md:gap-x-12">
          {vehicle.detailedSpecs.map((spec) => (
            <div
              key={spec.label}
              className="flex items-center justify-between gap-4 py-3.5 text-sm"
            >
              <dt className="text-white/55">{spec.label}</dt>
              <dd className="font-mono-tech text-right font-medium text-white">
                {spec.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
