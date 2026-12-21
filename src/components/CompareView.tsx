import { useMemo, useState } from 'react';
import { BarChart3, Bookmark, ExternalLink, Plus, Rotate3d, X } from 'lucide-react';
import type { VehicleRecord } from '../types/car';
import { VehicleMedia } from './VehicleMedia';

interface CompareViewProps {
  vehicles: VehicleRecord[];
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onExplore3D: (vehicle: VehicleRecord) => void;
  onViewDetails: (vehicle: VehicleRecord) => void;
}

type ChartMetric =
  | 'horsepower'
  | 'torqueNm'
  | 'zeroToHundredSec'
  | 'topSpeedKmh'
  | 'powerToWeight';

const CHART_METRICS: {
  id: ChartMetric;
  label: string;
  unit: string;
  lowerIsBetter?: boolean;
}[] = [
  { id: 'horsepower', label: 'Peak Output', unit: 'PS' },
  { id: 'powerToWeight', label: 'Power / Weight', unit: 'PS/t' },
  { id: 'torqueNm', label: 'Peak Torque', unit: 'Nm' },
  { id: 'zeroToHundredSec', label: '0–100 km/h', unit: 's', lowerIsBetter: true },
  { id: 'topSpeedKmh', label: 'Top Speed', unit: 'km/h' },
];

const DEFAULT_SELECTED = [
  'bmw-m5-g90',
  'lamborghini-revuelto',
  'bugatti-chiron-ss',
  'porsche-911-carrera-992',
];

const BATTLE_PRESETS: { label: string; ids: string[] }[] = [
  {
    label: 'Super Sedans',
    ids: ['bmw-m5-g90', 'porsche-taycan-turbo-gt', 'tesla-model-3-perf', 'audi-rs6-avant'],
  },
  {
    label: 'Hypercar Kings',
    ids: ['bugatti-chiron-ss', 'koenigsegg-jesko-absolut', 'rimac-nevera', 'lamborghini-revuelto'],
  },
  {
    label: 'German Icons',
    ids: ['bmw-m5-g90', 'bmw-m4-comp-g82', 'porsche-911-carrera-992', 'mercedes-amg-g63'],
  },
  {
    label: 'JDM Legends',
    ids: ['nissan-gtr-nismo', 'toyota-gr-supra-30', 'honda-civic-type-r-fl5', 'mazda-mx5-miata'],
  },
];

function getNumericBest(
  values: (number | null)[],
  mode: 'max' | 'min'
): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  if (valid.length < 2) return null;
  const unique = new Set(valid);
  if (unique.size < 2) return null;
  return mode === 'max' ? Math.max(...valid) : Math.min(...valid);
}

export function CompareView({
  vehicles,
  isFavorite,
  onToggleFavorite,
  onExplore3D,
  onViewDetails,
}: CompareViewProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    DEFAULT_SELECTED.filter((id) => vehicles.some((v) => v.id === id)).slice(0, 4)
  );
  const [activeMetric, setActiveMetric] = useState<ChartMetric>('horsepower');

  const compared = useMemo(
    () =>
      selectedIds
        .map((id) => vehicles.find((v) => v.id === id))
        .filter((v): v is VehicleRecord => Boolean(v)),
    [selectedIds, vehicles]
  );

  const availableToAdd = useMemo(
    () => vehicles.filter((v) => !selectedIds.includes(v.id)),
    [vehicles, selectedIds]
  );

  const handleReplace = (slotIndex: number, newId: string) => {
    setSelectedIds((prev) => prev.map((id, idx) => (idx === slotIndex ? newId : id)));
  };

  const handleRemove = (slotIndex: number) => {
    setSelectedIds((prev) => prev.filter((_, idx) => idx !== slotIndex));
  };

  const handleAdd = () => {
    if (selectedIds.length >= 4 || availableToAdd.length === 0) return;
    setSelectedIds((prev) => [...prev, availableToAdd[0].id]);
  };

  const bestHp = getNumericBest(
    compared.map((v) => v.horsepower),
    'max'
  );
  const bestTorque = getNumericBest(
    compared.map((v) => v.torqueNm),
    'max'
  );
  const bestAccel = getNumericBest(
    compared.map((v) => v.zeroToHundredSec),
    'min'
  );
  const bestSpeed = getNumericBest(
    compared.map((v) => v.topSpeedKmh),
    'max'
  );
  const bestWeight = getNumericBest(
    compared.map((v) => v.weightKg),
    'min'
  );
  const lowestPrice = getNumericBest(
    compared.map((v) => v.priceNumeric),
    'min'
  );

  const getMetricValue = (v: VehicleRecord, metric: ChartMetric): number | null => {
    if (metric === 'powerToWeight') {
      return Math.round((v.horsepower / (v.weightKg / 1000)) * 10) / 10;
    }
    return v[metric];
  };

  const bestPtW = getNumericBest(
    compared.map((v) => getMetricValue(v, 'powerToWeight')),
    'max'
  );

  const metricCfg = CHART_METRICS.find((m) => m.id === activeMetric) ?? CHART_METRICS[0];
  const chartValues = compared.map((v) => ({
    vehicle: v,
    value: getMetricValue(v, activeMetric),
  }));
  const maxChartVal = Math.max(
    1,
    ...chartValues.map((d) => (typeof d.value === 'number' ? d.value : 0))
  );
  const bestChartVal = getNumericBest(
    chartValues.map((d) => d.value),
    metricCfg.lowerIsBetter ? 'min' : 'max'
  );

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-8 md:flex-row md:items-end">
        <div>
          <p className="text-xs font-medium text-[#00F0FF]">
            Comparison 2.0 · Up to 4 Vehicles
          </p>
          <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Side-by-Side Engineering Spec Matrix
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
            Compare verified production references alongside CARVERSE 3D demo concepts.
            Cyan highlights indicate category leaders; amber highlights mark lowest mass,
            price, or quickest sprint times.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <span className="font-mono-tech text-xs text-white/50">
            {compared.length} / 4 slots active
          </span>
          {selectedIds.length < 4 && availableToAdd.length > 0 && (
            <button
              type="button"
              onClick={handleAdd}
              className="flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#00F0FF] px-4 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#5df6ff]"
            >
              <Plus className="h-4 w-4" />
              <span>Add Vehicle</span>
            </button>
          )}
        </div>
      </div>

      {/* Quick Matchup Battle Presets */}
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-xs text-white/45">Quick Matchups:</span>
        {BATTLE_PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() =>
              setSelectedIds(preset.ids.filter((id) => vehicles.some((v) => v.id === id)))
            }
            className="rounded-md border border-white/14 bg-[#0d0f14] px-3 py-1.5 text-xs font-medium text-white/80 transition-colors hover:border-[#00F0FF] hover:text-[#00F0FF]"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* Vehicle Slot Controls */}
      {compared.length === 0 ? (
        <div className="mt-10 rounded-xl border border-white/10 bg-[#0d0f14] p-10 text-center">
          <p className="text-sm text-white/70">No vehicles selected for comparison.</p>
          <button
            type="button"
            onClick={handleAdd}
            className="mt-4 rounded-lg bg-white px-4 py-2 text-xs font-semibold text-[#070709]"
          >
            Add First Vehicle
          </button>
        </div>
      ) : (
        <>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {compared.map((v, idx) => (
              <div
                key={`${v.id}-${idx}`}
                className="flex flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0d0f14]"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                  <VehicleMedia
                    vehicle={v}
                    className="h-full w-full object-cover"
                    compact
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0d0f14] via-transparent to-transparent" />
                  <div className="absolute right-2 top-2 flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(v.id)}
                      aria-label="Toggle favorite"
                      className={`flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                        isFavorite(v.id)
                          ? 'border-[#00F0FF]/60 bg-[#061318]/90 text-[#00F0FF]'
                          : 'border-white/20 bg-black/70 text-white/80 hover:border-white/40'
                      }`}
                    >
                      <Bookmark
                        className={`h-3.5 w-3.5 ${
                          isFavorite(v.id) ? 'fill-[#00F0FF]' : ''
                        }`}
                      />
                    </button>
                    {compared.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemove(idx)}
                        aria-label={`Remove ${v.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-black/70 text-white/80 transition-colors hover:border-[#FF6B00] hover:text-[#FF9D42]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="absolute bottom-2 left-3 right-3 text-[11px] font-medium text-white/85">
                    <span
                      className={
                        v.verificationStatus === 'verified-production'
                          ? 'text-[#00F0FF]'
                          : 'text-[#FF9D42]'
                      }
                    >
                      {v.verificationStatus === 'verified-production'
                        ? 'Verified Production'
                        : 'Demo Concept'}
                    </span>
                    <span aria-hidden="true"> · </span>
                    <span>{v.countryOfOrigin}</span>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-3 p-4">
                  <div>
                    <label
                      htmlFor={`compare-slot-${idx}`}
                      className="block text-[10px] font-medium text-white/45"
                    >
                      Replace Slot {idx + 1}
                    </label>
                    <select
                      id={`compare-slot-${idx}`}
                      value={v.id}
                      onChange={(e) => handleReplace(idx, e.target.value)}
                      className="mt-1 w-full rounded-lg border border-white/15 bg-[#13161d] px-2.5 py-2 text-xs font-medium text-white outline-none focus:border-[#00F0FF]"
                    >
                      {vehicles.map((opt) => (
                        <option
                          key={opt.id}
                          value={opt.id}
                          disabled={opt.id !== v.id && selectedIds.includes(opt.id)}
                        >
                          {opt.brand} {opt.name} ({opt.year})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="mt-auto flex gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onViewDetails(v)}
                      className="min-h-[34px] flex-1 rounded-lg border border-white/15 text-[11px] font-medium text-white/85 transition-colors hover:border-white/35"
                    >
                      Specs
                    </button>
                    <button
                      type="button"
                      onClick={() => onExplore3D(v)}
                      className="flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-lg bg-white/10 text-[11px] font-medium text-white transition-colors hover:bg-[#00F0FF] hover:text-[#070709]"
                    >
                      <Rotate3d className="h-3.5 w-3.5" />
                      <span>3D View</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Interactive SVG Performance Bar Charts */}
          <div className="mt-10 rounded-xl border border-white/12 bg-[#0d0f14] p-5 sm:p-6">
            <div className="flex flex-col justify-between gap-4 border-b border-white/10 pb-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2.5">
                <BarChart3 className="h-4 w-4 text-[#00F0FF]" />
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    Interactive Performance Benchmark
                  </h2>
                  <p className="text-xs text-white/50">
                    {metricCfg.lowerIsBetter
                      ? 'Lower bars indicate quicker acceleration.'
                      : 'Higher bars indicate greater output or velocity.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {CHART_METRICS.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActiveMetric(m.id)}
                    className={`min-h-[34px] rounded-md px-3 text-xs font-medium transition-colors ${
                      activeMetric === m.id
                        ? 'bg-white text-[#070709]'
                        : 'border border-white/12 text-white/65 hover:border-white/30 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-6 space-y-4">
              {chartValues.map(({ vehicle, value }) => {
                const isNA = value === null || typeof value !== 'number';
                const pct = isNA ? 0 : Math.max(4, (value / maxChartVal) * 100);
                const isLeader = !isNA && bestChartVal !== null && value === bestChartVal;
                const barColor = isLeader
                  ? metricCfg.lowerIsBetter
                    ? '#FF6B00'
                    : '#00F0FF'
                  : '#384152';

                return (
                  <div
                    key={vehicle.id}
                    className="grid grid-cols-1 items-center gap-2 sm:grid-cols-[200px_1fr_92px] sm:gap-4"
                  >
                    <div className="truncate text-xs font-medium text-white/85">
                      {vehicle.brand} {vehicle.name}
                    </div>
                    <div className="h-6 w-full overflow-hidden rounded-md bg-white/[0.06]">
                      <svg
                        viewBox="0 0 100 10"
                        preserveAspectRatio="none"
                        className="h-full w-full"
                        role="img"
                        aria-label={`${vehicle.name} ${metricCfg.label}: ${
                          isNA ? 'Not published' : `${value} ${metricCfg.unit}`
                        }`}
                      >
                        {!isNA && (
                          <rect
                            x="0"
                            y="0"
                            width={pct}
                            height="10"
                            fill={barColor}
                            className="transition-all duration-300"
                          />
                        )}
                      </svg>
                    </div>
                    <div
                      className={`font-mono-tech text-right text-xs font-medium ${
                        isLeader
                          ? metricCfg.lowerIsBetter
                            ? 'text-[#FF9D42]'
                            : 'text-[#00F0FF]'
                          : 'text-white/75'
                      }`}
                    >
                      {isNA ? 'N/A' : `${value.toLocaleString()} ${metricCfg.unit}`}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Comprehensive Spec Matrix Table */}
          <div className="mt-8 overflow-x-auto rounded-xl border border-white/12 bg-[#0d0f14]">
            <table className="w-full min-w-[680px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-white/12 bg-white/[0.03]">
                  <th className="w-48 px-4 py-3.5 font-medium text-white/50">
                    Specification
                  </th>
                  {compared.map((v) => (
                    <th
                      key={v.id}
                      className="px-4 py-3.5 font-display text-sm font-semibold text-white"
                    >
                      {v.brand} {v.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/8">
                <tr>
                  <td className="px-4 py-3 text-white/55">Verification Status</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`px-4 py-3 font-medium ${
                        v.verificationStatus === 'verified-production'
                          ? 'text-[#00F0FF]'
                          : 'text-[#FF9D42]'
                      }`}
                    >
                      {v.verificationStatus === 'verified-production'
                        ? 'Verified Production'
                        : 'Demo Concept'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Country of Origin</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/85">
                      {v.countryOfOrigin} · {v.year}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Engine / Powertrain</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/85">
                      {v.powertrain}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Horsepower</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`font-mono-tech px-4 py-3 font-medium ${
                        bestHp !== null && v.horsepower === bestHp
                          ? 'bg-[#00F0FF]/10 text-[#00F0FF]'
                          : 'text-white/85'
                      }`}
                    >
                      {v.horsepower.toLocaleString()} PS
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Power-to-Weight</td>
                  {compared.map((v) => {
                    const ptw = getMetricValue(v, 'powerToWeight') ?? 0;
                    return (
                      <td
                        key={v.id}
                        className={`font-mono-tech px-4 py-3 font-medium ${
                          bestPtW !== null && ptw === bestPtW
                            ? 'bg-[#00F0FF]/10 text-[#00F0FF]'
                            : 'text-white/85'
                        }`}
                      >
                        {ptw.toFixed(1)} PS/t
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Peak Torque</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`font-mono-tech px-4 py-3 font-medium ${
                        bestTorque !== null && v.torqueNm === bestTorque
                          ? 'bg-[#00F0FF]/10 text-[#00F0FF]'
                          : 'text-white/85'
                      }`}
                    >
                      {v.torqueNm !== null ? `${v.torqueNm.toLocaleString()} Nm` : 'N/A'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">0–100 km/h</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`font-mono-tech px-4 py-3 font-medium ${
                        bestAccel !== null && v.zeroToHundredSec === bestAccel
                          ? 'bg-[#FF6B00]/12 text-[#FF9D42]'
                          : 'text-white/85'
                      }`}
                    >
                      {v.zeroToHundredSec.toFixed(1)} s
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Top Speed</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`font-mono-tech px-4 py-3 font-medium ${
                        bestSpeed !== null && v.topSpeedKmh === bestSpeed
                          ? 'bg-[#00F0FF]/10 text-[#00F0FF]'
                          : 'text-white/85'
                      }`}
                    >
                      {v.topSpeedKmh} km/h
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Transmission</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/85">
                      {v.transmissionLabel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Drivetrain</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/85">
                      {v.drivetrain}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Dimensions (L×W×H)</td>
                  {compared.map((v) => (
                    <td key={v.id} className="font-mono-tech px-4 py-3 text-white/75">
                      {v.dimensionsLabel}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Curb / Dry Weight</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`font-mono-tech px-4 py-3 font-medium ${
                        bestWeight !== null && v.weightKg === bestWeight
                          ? 'bg-[#FF6B00]/12 text-[#FF9D42]'
                          : 'text-white/85'
                      }`}
                    >
                      {v.weightKg.toLocaleString()} kg
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Economy / Range</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/80">
                      {v.fuelEconomyOrRange}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">EV Battery & Charging</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/75">
                      {v.batteryCharging ? (
                        <div>
                          <div>{v.batteryCharging.capacity}</div>
                          <div className="text-[11px] text-white/45">
                            {v.batteryCharging.maxChargeRate}
                          </div>
                        </div>
                      ) : (
                        <span className="text-white/40">—</span>
                      )}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Price & Market</td>
                  {compared.map((v) => (
                    <td
                      key={v.id}
                      className={`font-mono-tech px-4 py-3 font-medium ${
                        lowestPrice !== null && v.priceNumeric === lowestPrice
                          ? 'bg-[#FF6B00]/12 text-[#FF9D42]'
                          : 'text-white/85'
                      }`}
                    >
                      <div>{v.priceFormatted}</div>
                      <div className="font-sans text-[10px] font-normal text-white/45">
                        {v.marketCurrency}
                      </div>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">3D Inspection Mode</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3 text-white/80">
                      {v.model3d.supportsMeshRaycasting
                        ? '32-Mesh + Configurator'
                        : 'Hotspot Fallback'}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="px-4 py-3 text-white/55">Reference Source</td>
                  {compared.map((v) => (
                    <td key={v.id} className="px-4 py-3">
                      {v.sourceUrl ? (
                        <a
                          href={v.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[#00F0FF] hover:underline"
                        >
                          <span>Manufacturer</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-white/40">Internal Demo</span>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
