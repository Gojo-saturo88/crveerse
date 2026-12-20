import { useEffect, useState } from 'react';
import { Pause, Play, Wrench } from 'lucide-react';

type LabTab =
  | 'four-stroke'
  | 'forced-induction'
  | 'drivetrain'
  | 'suspension'
  | 'electric';

const FOUR_STROKE_STEPS = [
  {
    name: 'Intake',
    angleRange: '0°–180°',
    intakeOpen: true,
    exhaustOpen: false,
    spark: false,
    color: '#00F0FF',
    desc: 'Intake valve opens as the piston travels downward, drawing an atomized air-fuel charge into the cylinder.',
  },
  {
    name: 'Compression',
    angleRange: '180°–360°',
    intakeOpen: false,
    exhaustOpen: false,
    spark: false,
    color: '#93c5fd',
    desc: 'Both valves seal shut while the upward-moving piston compresses the charge to raise pressure and temperature.',
  },
  {
    name: 'Power',
    angleRange: '360°–540°',
    intakeOpen: false,
    exhaustOpen: false,
    spark: true,
    color: '#FF6B00',
    desc: 'Spark ignition combusts the compressed charge, driving the piston sharply downward to turn the crankshaft.',
  },
  {
    name: 'Exhaust',
    angleRange: '540°–720°',
    intakeOpen: false,
    exhaustOpen: true,
    spark: false,
    color: '#94a3b8',
    desc: 'Exhaust valve opens as the piston rises again, expelling spent combustion gases into the manifold.',
  },
];

const LAB_TABS: { id: LabTab; label: string }[] = [
  { id: 'four-stroke', label: '4-Stroke Cycle' },
  { id: 'forced-induction', label: 'Turbo vs Supercharger' },
  { id: 'drivetrain', label: 'Drivetrain & DCT' },
  { id: 'suspension', label: 'Suspension & Brakes' },
  { id: 'electric', label: 'EV Architecture' },
];

export function EngineeringLabView() {
  const [tab, setTab] = useState<LabTab>('four-stroke');

  // Four-stroke animation state
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [crankDeg, setCrankDeg] = useState(40); // 0 to 720

  // Forced induction state
  const [inductionMode, setInductionMode] = useState<'turbo' | 'supercharger'>('turbo');
  // Drivetrain state
  const [driveMode, setDriveMode] = useState<'RWD' | 'FWD' | 'AWD'>('AWD');
  // Electric state
  const [evFlow, setEvFlow] = useState<'drive' | 'regen'>('drive');
  // Suspension focus node
  const [suspNode, setSuspNode] = useState<'wishbone' | 'coilover' | 'disc' | 'caliper'>(
    'coilover'
  );

  useEffect(() => {
    if (tab !== 'four-stroke' || !playing) return;
    let rafId = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      setCrankDeg((prev) => (prev + dt * 110 * speed) % 720);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [tab, playing, speed]);

  const strokeIndex = Math.min(3, Math.floor(crankDeg / 180));
  const stroke = FOUR_STROKE_STEPS[strokeIndex];
  const rad = (crankDeg * Math.PI) / 180;
  // Piston stroke Y inside SVG cylinder: TDC = 88, BDC = 178
  const pistonY = 133 - Math.cos(rad) * 44;
  const crankCx = 160;
  const crankCy = 250;
  const crankPinX = crankCx + Math.sin(rad) * 28;
  const crankPinY = crankCy - Math.cos(rad) * 28;

  const suspDetails = {
    wishbone:
      'Upper and lower forged aluminum control arms guide wheel camber gain under compression while isolating braking and cornering loads.',
    coilover:
      'Concentric coil spring and hydraulic damper control ride height, absorb road bumps, and tune pitch/roll stiffness.',
    disc: 'Cross-drilled or slotted carbon-ceramic rotor dissipates kinetic energy as heat without thermal fade under repeated stops.',
    caliper:
      'Multi-piston monobloc caliper clamps brake pads symmetrically onto both rotor faces with minimal flex.',
  };

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-white/10 pb-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#00F0FF]">
          <Wrench className="h-4 w-4" />
          <span>Simplified Educational Diagrams · Interactive Lab</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Engineering Laboratory
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
          Explore core automotive subsystems through interactive schematic animations.
          All schematics are simplified educational representations rather than CAD scale
          blueprints.
        </p>
      </div>

      {/* Lab Tabs */}
      <div className="mt-6 flex flex-wrap gap-2">
        {LAB_TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`min-h-[38px] rounded-lg px-4 text-xs font-medium transition-colors ${
              tab === t.id
                ? 'bg-white text-[#070709]'
                : 'border border-white/12 bg-[#0d0f14] text-white/70 hover:border-white/30 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6 rounded-xl border border-white/12 bg-[#0d0f14] p-5 sm:p-8">
        {tab === 'four-stroke' && (
          <div className="grid gap-8 lg:grid-cols-[360px_1fr] lg:items-center">
            <div className="rounded-xl border border-white/10 bg-[#07090d] p-4">
              <svg
                viewBox="0 0 320 310"
                className="mx-auto w-full max-w-[340px]"
                role="img"
                aria-label="Simplified animated four-stroke internal combustion engine diagram"
              >
                {/* Cylinder wall */}
                <rect
                  x="104"
                  y="60"
                  width="112"
                  height="168"
                  fill="#0d1118"
                  stroke="#334155"
                  strokeWidth="3"
                />
                {/* Chamber tint */}
                <rect
                  x="106"
                  y="62"
                  width="108"
                  height={Math.max(12, pistonY - 62)}
                  fill={stroke.color}
                  fillOpacity={stroke.spark ? 0.42 : stroke.intakeOpen ? 0.25 : 0.14}
                />
                {/* Intake valve */}
                <line
                  x1="130"
                  y1={stroke.intakeOpen ? 46 : 32}
                  x2="130"
                  y2={stroke.intakeOpen ? 76 : 62}
                  stroke="#00F0FF"
                  strokeWidth="3"
                />
                <rect
                  x="116"
                  y={stroke.intakeOpen ? 75 : 61}
                  width="28"
                  height="5"
                  fill="#00F0FF"
                />
                {/* Exhaust valve */}
                <line
                  x1="190"
                  y1={stroke.exhaustOpen ? 46 : 32}
                  x2="190"
                  y2={stroke.exhaustOpen ? 76 : 62}
                  stroke="#94a3b8"
                  strokeWidth="3"
                />
                <rect
                  x="176"
                  y={stroke.exhaustOpen ? 75 : 61}
                  width="28"
                  height="5"
                  fill="#94a3b8"
                />
                {/* Spark plug */}
                <rect x="155" y="34" width="10" height="28" fill="#cbd5e1" />
                {stroke.spark && (
                  <circle cx="160" cy="69" r="10" fill="#FF6B00" opacity="0.9" />
                )}
                {/* Connecting rod */}
                <line
                  x1="160"
                  y1={pistonY + 18}
                  x2={crankPinX}
                  y2={crankPinY}
                  stroke="#94a3b8"
                  strokeWidth="8"
                  strokeLinecap="round"
                />
                {/* Piston head */}
                <rect
                  x="110"
                  y={pistonY}
                  width="100"
                  height="32"
                  rx="4"
                  fill="#475569"
                  stroke="#cbd5e1"
                  strokeWidth="2"
                />
                <circle cx="160" cy={pistonY + 18} r="5" fill="#0f172a" />
                {/* Crankcase circle */}
                <circle
                  cx={crankCx}
                  cy={crankCy}
                  r="42"
                  fill="#0d1118"
                  stroke="#334155"
                  strokeWidth="2"
                />
                <line
                  x1={crankCx}
                  y1={crankCy}
                  x2={crankPinX}
                  y2={crankPinY}
                  stroke="#e2e8f0"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <circle cx={crankCx} cy={crankCy} r="6" fill="#00F0FF" />
                <circle cx={crankPinX} cy={crankPinY} r="5" fill="#FF6B00" />

                <text x="116" y="24" fill="#00F0FF" fontSize="10" fontFamily="monospace">
                  IN
                </text>
                <text x="180" y="24" fill="#94a3b8" fontSize="10" fontFamily="monospace">
                  EX
                </text>
              </svg>
            </div>

            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="font-display text-2xl font-semibold text-white">
                    {stroke.name} Stroke
                  </h2>
                  <span className="font-mono-tech text-xs text-white/55">
                    {Math.round(crankDeg)}° / 720° · {stroke.angleRange}
                  </span>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{stroke.desc}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {FOUR_STROKE_STEPS.map((s, idx) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setCrankDeg(idx * 180 + 60);
                    }}
                    className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                      strokeIndex === idx
                        ? 'border-[#00F0FF] bg-[#00F0FF]/12 text-white'
                        : 'border-white/12 text-white/60 hover:border-white/30'
                    }`}
                  >
                    <div className="text-xs font-semibold">{s.name}</div>
                    <div className="font-mono-tech mt-0.5 text-[10px] text-white/45">
                      {s.angleRange}
                    </div>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#00F0FF] px-4 text-xs font-semibold text-[#070709]"
                >
                  {playing ? (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Pause Cycle</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Play Cycle</span>
                    </>
                  )}
                </button>

                <div className="flex items-center gap-2 text-xs text-white/60">
                  <span>Speed</span>
                  {[0.5, 1, 2].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => setSpeed(sp)}
                      className={`rounded-md border px-2.5 py-1.5 font-mono-tech text-xs ${
                        speed === sp
                          ? 'border-white bg-white text-[#070709]'
                          : 'border-white/15 text-white/70 hover:border-white/30'
                      }`}
                    >
                      {sp}×
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'forced-induction' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {inductionMode === 'turbo'
                    ? 'Exhaust-Driven Turbocharger'
                    : 'Belt-Driven Supercharger'}
                </h2>
                <p className="mt-1 text-sm text-white/60">
                  Compare how both forced-induction layouts compress intake air to raise
                  cylinder density and power output.
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setInductionMode('turbo')}
                  className={`min-h-[36px] rounded-lg px-4 text-xs font-medium ${
                    inductionMode === 'turbo'
                      ? 'bg-[#00F0FF] text-[#070709]'
                      : 'border border-white/15 text-white/70'
                  }`}
                >
                  Turbocharger
                </button>
                <button
                  type="button"
                  onClick={() => setInductionMode('supercharger')}
                  className={`min-h-[36px] rounded-lg px-4 text-xs font-medium ${
                    inductionMode === 'supercharger'
                      ? 'bg-[#FF6B00] text-white'
                      : 'border border-white/15 text-white/70'
                  }`}
                >
                  Supercharger
                </button>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#07090d] p-5">
                <svg viewBox="0 0 420 180" className="w-full">
                  <rect x="20" y="65" width="90" height="50" rx="6" fill="#1e293b" stroke="#00F0FF" strokeWidth="1.5" />
                  <text x="65" y="94" textAnchor="middle" fill="#e2e8f0" fontSize="11">
                    {inductionMode === 'turbo' ? 'Exhaust Gas' : 'Crank Pulley'}
                  </text>

                  <line x1="110" y1="90" x2="165" y2="90" stroke={inductionMode === 'turbo' ? '#FF6B00' : '#00F0FF'} strokeWidth="3" strokeDasharray="6 4" />

                  <circle cx="205" cy="90" r="38" fill="#131924" stroke={inductionMode === 'turbo' ? '#FF6B00' : '#00F0FF'} strokeWidth="2.5" />
                  <text x="205" y="87" textAnchor="middle" fill="#ffffff" fontSize="10" fontWeight="600">
                    {inductionMode === 'turbo' ? 'Turbine &' : 'Belt'}
                  </text>
                  <text x="205" y="102" textAnchor="middle" fill="#94a3b8" fontSize="10">
                    Compressor
                  </text>

                  <line x1="243" y1="90" x2="298" y2="90" stroke="#00F0FF" strokeWidth="3" />

                  <rect x="298" y="60" width="102" height="60" rx="6" fill="#1e293b" stroke="#475569" strokeWidth="1.5" />
                  <text x="349" y="87" textAnchor="middle" fill="#ffffff" fontSize="11">
                    Intercooler →
                  </text>
                  <text x="349" y="103" textAnchor="middle" fill="#00F0FF" fontSize="10">
                    Engine Intake
                  </text>
                </svg>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] text-white/45">Energy Source</div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {inductionMode === 'turbo'
                      ? 'Waste exhaust flow'
                      : 'Engine crankshaft belt'}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] text-white/45">Throttle Response</div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {inductionMode === 'turbo'
                      ? 'Brief spool-up lag'
                      : 'Immediate linear boost'}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] text-white/45">Thermal Efficiency</div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {inductionMode === 'turbo'
                      ? 'Higher (reclaims energy)'
                      : 'Moderate (parasitic drag)'}
                  </div>
                </div>
                <div className="rounded-lg border border-white/10 bg-white/[0.03] p-4">
                  <div className="text-[11px] text-white/45">Acoustic Character</div>
                  <div className="mt-1 text-sm font-semibold text-white">
                    {inductionMode === 'turbo'
                      ? 'Whoosh & spool whistle'
                      : 'Rising mechanical whine'}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {tab === 'drivetrain' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {driveMode} Torque Delivery Path
                </h2>
                <p className="mt-1 text-sm text-white/60">
                  Switch drivetrain layouts to visualize which axles receive engine
                  torque via the dual-clutch transmission and differentials.
                </p>
              </div>
              <div className="flex gap-2">
                {(['FWD', 'RWD', 'AWD'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setDriveMode(m)}
                    className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold ${
                      driveMode === m
                        ? 'bg-[#00F0FF] text-[#070709]'
                        : 'border border-white/15 text-white/70'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090d] p-6">
              <svg viewBox="0 0 520 180" className="mx-auto w-full max-w-[540px]">
                {/* Chassis outline */}
                <rect x="60" y="32" width="400" height="116" rx="18" fill="none" stroke="#334155" strokeWidth="2" />
                {/* Front Axle */}
                <line x1="145" y1="22" x2="145" y2="158" stroke={driveMode === 'FWD' || driveMode === 'AWD' ? '#00F0FF' : '#334155'} strokeWidth="5" />
                <rect x="126" y="10" width="38" height="16" rx="4" fill={driveMode === 'FWD' || driveMode === 'AWD' ? '#00F0FF' : '#475569'} />
                <rect x="126" y="154" width="38" height="16" rx="4" fill={driveMode === 'FWD' || driveMode === 'AWD' ? '#00F0FF' : '#475569'} />

                {/* Rear Axle */}
                <line x1="375" y1="22" x2="375" y2="158" stroke={driveMode === 'RWD' || driveMode === 'AWD' ? '#00F0FF' : '#334155'} strokeWidth="5" />
                <rect x="356" y="10" width="38" height="16" rx="4" fill={driveMode === 'RWD' || driveMode === 'AWD' ? '#00F0FF' : '#475569'} />
                <rect x="356" y="154" width="38" height="16" rx="4" fill={driveMode === 'RWD' || driveMode === 'AWD' ? '#00F0FF' : '#475569'} />

                {/* Driveshaft */}
                <line x1="145" y1="90" x2="375" y2="90" stroke={driveMode === 'RWD' || driveMode === 'AWD' ? '#FF6B00' : '#334155'} strokeWidth="6" />
                {/* Engine + DCT block */}
                <rect x="115" y="70" width="90" height="40" rx="6" fill="#1e293b" stroke="#94a3b8" strokeWidth="1.5" />
                <text x="160" y="94" textAnchor="middle" fill="#ffffff" fontSize="10" fontFamily="monospace">
                  ENG · DCT
                </text>
              </svg>
              <p className="mt-4 text-center text-xs text-white/60">
                {driveMode === 'FWD' &&
                  'Front-Wheel Drive concentrates packaging up front for cabin space and predictable traction in wet weather.'}
                {driveMode === 'RWD' &&
                  'Rear-Wheel Drive separates steering duties (front) from propulsion duties (rear) for balanced handling feel.'}
                {driveMode === 'AWD' &&
                  'All-Wheel Drive splits torque dynamically across all four tyres for maximum launch grip and corner-exit traction.'}
              </p>
            </div>
          </div>
        )}

        {tab === 'suspension' && (
          <div className="grid gap-6 md:grid-cols-[1.2fr_1fr] md:items-center">
            <div className="rounded-xl border border-white/10 bg-[#07090d] p-5">
              <svg viewBox="0 0 380 220" className="mx-auto w-full max-w-[380px]">
                {/* Chassis mount */}
                <rect x="30" y="30" width="32" height="160" fill="#1e293b" stroke="#475569" />
                {/* Wishbone arms */}
                <line x1="62" y1="68" x2="220" y2="78" stroke={suspNode === 'wishbone' ? '#00F0FF' : '#94a3b8'} strokeWidth="6" strokeLinecap="round" />
                <line x1="62" y1="164" x2="220" y2="152" stroke={suspNode === 'wishbone' ? '#00F0FF' : '#94a3b8'} strokeWidth="6" strokeLinecap="round" />
                {/* Coilover */}
                <line x1="88" y1="54" x2="188" y2="156" stroke={suspNode === 'coilover' ? '#FF6B00' : '#cbd5e1'} strokeWidth="8" strokeLinecap="round" />
                {/* Upright */}
                <rect x="216" y="68" width="22" height="96" rx="4" fill="#475569" />
                {/* Brake disc */}
                <circle cx="288" cy="116" r="64" fill="#1e293b" stroke={suspNode === 'disc' ? '#00F0FF' : '#64748b'} strokeWidth="5" />
                <circle cx="288" cy="116" r="24" fill="#07090d" stroke="#475569" strokeWidth="2" />
                {/* Caliper */}
                <path
                  d="M236 80 L262 80 L262 152 L236 152 Z"
                  fill={suspNode === 'caliper' ? '#FF6B00' : '#b45309'}
                  stroke="#fed7aa"
                  strokeWidth="1.5"
                />
              </svg>
            </div>

            <div className="space-y-3">
              <h2 className="font-display text-2xl font-semibold text-white">
                Corner Assembly Breakdown
              </h2>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    ['wishbone', 'Wishbones'],
                    ['coilover', 'Coilover Shock'],
                    ['disc', 'Brake Disc'],
                    ['caliper', 'Caliper'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setSuspNode(id)}
                    className={`min-h-[38px] rounded-lg border px-3 text-xs font-medium ${
                      suspNode === id
                        ? 'border-[#00F0FF] bg-[#00F0FF]/15 text-[#00F0FF]'
                        : 'border-white/12 text-white/70 hover:border-white/30'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <p className="rounded-lg border border-white/10 bg-white/[0.03] p-4 text-sm leading-relaxed text-white/75">
                {suspDetails[suspNode]}
              </p>
            </div>
          </div>
        )}

        {tab === 'electric' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
                  800V Electric Powertrain Flow
                </h2>
                <p className="mt-1 text-sm text-white/60">
                  Toggle between acceleration (battery discharge) and deceleration
                  (regenerative braking energy recovery).
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setEvFlow('drive')}
                  className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold ${
                    evFlow === 'drive'
                      ? 'bg-[#00F0FF] text-[#070709]'
                      : 'border border-white/15 text-white/70'
                  }`}
                >
                  Drive Discharge
                </button>
                <button
                  type="button"
                  onClick={() => setEvFlow('regen')}
                  className={`min-h-[36px] rounded-lg px-4 text-xs font-semibold ${
                    evFlow === 'regen'
                      ? 'bg-[#FF6B00] text-white'
                      : 'border border-white/15 text-white/70'
                  }`}
                >
                  Regenerative Braking
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#07090d] p-6">
              <div className="grid gap-4 text-center sm:grid-cols-3">
                <div className="rounded-lg border border-[#00F0FF]/40 bg-[#0d141c] p-5">
                  <div className="font-mono-tech text-xs text-[#00F0FF]">DC · 800V</div>
                  <div className="mt-1 font-display text-lg font-semibold text-white">
                    Structural Battery Pack
                  </div>
                  <p className="mt-1 text-xs text-white/55">
                    {evFlow === 'drive'
                      ? 'Discharging stored DC energy'
                      : 'Re-absorbing recovered charge'}
                  </p>
                </div>

                <div className="rounded-lg border border-white/20 bg-[#12161e] p-5">
                  <div className="font-mono-tech text-xs text-[#FF9D42]">
                    {evFlow === 'drive' ? 'DC → 3-Phase AC →' : '← 3-Phase AC → DC'}
                  </div>
                  <div className="mt-1 font-display text-lg font-semibold text-white">
                    Silicon-Carbide Inverter
                  </div>
                  <p className="mt-1 text-xs text-white/55">
                    Modulates voltage frequency to control motor torque and speed.
                  </p>
                </div>

                <div className="rounded-lg border border-white/20 bg-[#12161e] p-5">
                  <div className="font-mono-tech text-xs text-white/70">
                    Permanent Magnet
                  </div>
                  <div className="mt-1 font-display text-lg font-semibold text-white">
                    Traction Motor
                  </div>
                  <p className="mt-1 text-xs text-white/55">
                    {evFlow === 'drive'
                      ? 'Converts electrical power into instant axle torque.'
                      : 'Acts as a generator, slowing the car while recharging.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
