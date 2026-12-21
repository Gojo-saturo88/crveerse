import { useEffect, useRef, useState } from 'react';
import { AudioLines, Flame, Pause, Play, Volume2 } from 'lucide-react';
import type { EngineSoundProfileId } from '../types/car';

interface EngineProfile {
  id: EngineSoundProfileId;
  name: string;
  subtitle: string;
  description: string;
  baseHzAt1000: number;
  harmonicRatio: number;
  subRatio: number;
  oscType: OscillatorType;
  filterBaseHz: number;
  redlineRpm: number;
}

const PROFILES: EngineProfile[] = [
  {
    id: 'v8',
    name: 'Twin-Turbo V8',
    subtitle: 'BMW M5 S68 / AMG V8 Profile',
    description:
      'Deep cross-plane rumble building into thick midrange boost and aggressive high-RPM bark.',
    baseHzAt1000: 66.6,
    harmonicRatio: 2.0,
    subRatio: 0.5,
    oscType: 'sawtooth',
    filterBaseHz: 420,
    redlineRpm: 7200,
  },
  {
    id: 'v12',
    name: 'NA V12 Screamer',
    subtitle: 'Lamborghini Revuelto / V12 Profile',
    description:
      'Soaring twelve-cylinder harmonic howl climbing effortlessly toward a 9,500 RPM crescendo.',
    baseHzAt1000: 100,
    harmonicRatio: 1.5,
    subRatio: 0.5,
    oscType: 'sawtooth',
    filterBaseHz: 580,
    redlineRpm: 9500,
  },
  {
    id: 'w16',
    name: 'Quad-Turbo W16',
    subtitle: 'Bugatti Chiron Super Sport Profile',
    description:
      'Dense orchestral low-end wave stacked with four-turbocharged air rush and massive torque authority.',
    baseHzAt1000: 78,
    harmonicRatio: 1.33,
    subRatio: 0.5,
    oscType: 'sawtooth',
    filterBaseHz: 360,
    redlineRpm: 7100,
  },
  {
    id: 'inline6',
    name: 'Inline-6 Turbo',
    subtitle: 'BMW M4 / Supra / GT-R Profile',
    description:
      'Smooth even firing intervals producing a silky layered midrange sweep.',
    baseHzAt1000: 50,
    harmonicRatio: 1.5,
    subRatio: 0.5,
    oscType: 'sawtooth',
    filterBaseHz: 340,
    redlineRpm: 7200,
  },
  {
    id: 'boxer6',
    name: 'Boxer Flat-6',
    subtitle: 'Porsche 911 Horizontally Opposed',
    description:
      'Crisp metallic upper-register rasp rising sharply past 5,000 RPM.',
    baseHzAt1000: 52,
    harmonicRatio: 2.5,
    subRatio: 1.0,
    oscType: 'triangle',
    filterBaseHz: 480,
    redlineRpm: 7800,
  },
  {
    id: 'electric',
    name: '800V Electric Motor',
    subtitle: 'Volta E-RS / Rimac Nevera / Taycan',
    description:
      'Clean dual-sine inverter harmonic tracking rotor speed without combustion pulses.',
    baseHzAt1000: 140,
    harmonicRatio: 2.02,
    subRatio: 0.5,
    oscType: 'sine',
    filterBaseHz: 1100,
    redlineRpm: 8500,
  },
];

const VEHICLE_SOUND_PRESETS: { label: string; profile: EngineSoundProfileId; idleRpm: number }[] = [
  { label: 'BMW M5 (G90)', profile: 'v8', idleRpm: 1800 },
  { label: 'Lamborghini Revuelto', profile: 'v12', idleRpm: 2600 },
  { label: 'Bugatti Chiron SS', profile: 'w16', idleRpm: 1600 },
  { label: 'Nissan GT-R NISMO', profile: 'inline6', idleRpm: 2200 },
  { label: 'Porsche 911 (992.2)', profile: 'boxer6', idleRpm: 2100 },
  { label: 'Rimac Nevera', profile: 'electric', idleRpm: 1400 },
];

export function SoundStudioView() {
  const [profileId, setProfileId] = useState<EngineSoundProfileId>('v8');
  const [rpm, setRpm] = useState<number>(2200);
  const [volume, setVolume] = useState<number>(0.28);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isRevving, setIsRevving] = useState(false);
  const [activeVehiclePreset, setActiveVehiclePreset] = useState<string>('BMW M5 (G90)');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{
    oscMain: OscillatorNode;
    oscHarm: OscillatorNode;
    oscSub: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null>(null);
  const revRafRef = useRef<number | null>(null);

  const activeProfile = PROFILES.find((p) => p.id === profileId) ?? PROFILES[0];

  const stopAudio = () => {
    try {
      if (nodesRef.current) {
        nodesRef.current.oscMain.stop();
        nodesRef.current.oscHarm.stop();
        nodesRef.current.oscSub.stop();
        nodesRef.current = null;
      }
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => undefined);
      }
      audioCtxRef.current = null;
    } catch {
      // Ignore teardown errors
    }
    setIsPlaying(false);
    setIsRevving(false);
  };

  useEffect(() => {
    return () => {
      if (revRafRef.current) cancelAnimationFrame(revRafRef.current);
      stopAudio();
    };
  }, []);

  const updateAudioParams = (p: EngineProfile, nextRpm: number, nextVol: number) => {
    const ctx = audioCtxRef.current;
    const nodes = nodesRef.current;
    if (!ctx || !nodes) return;

    const factor = nextRpm / 1000;
    const mainHz = p.baseHzAt1000 * factor;
    const t = ctx.currentTime;

    nodes.oscMain.type = p.oscType;
    nodes.oscHarm.type = p.id === 'electric' ? 'sine' : 'triangle';
    nodes.oscMain.frequency.setTargetAtTime(mainHz, t, 0.035);
    nodes.oscHarm.frequency.setTargetAtTime(mainHz * p.harmonicRatio, t, 0.035);
    nodes.oscSub.frequency.setTargetAtTime(mainHz * p.subRatio, t, 0.035);
    nodes.filter.frequency.setTargetAtTime(p.filterBaseHz + nextRpm * 0.24, t, 0.04);
    nodes.gain.gain.setTargetAtTime(nextVol * 0.34, t, 0.035);
  };

  const startAudio = () => {
    try {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      const ctx = new AudioCtor();
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.Q.value = activeProfile.id === 'electric' ? 2.5 : 4.2;

      const gain = ctx.createGain();
      gain.gain.value = 0.001;

      const oscMain = ctx.createOscillator();
      const oscHarm = ctx.createOscillator();
      const oscSub = ctx.createOscillator();

      oscMain.type = activeProfile.oscType;
      oscHarm.type = activeProfile.id === 'electric' ? 'sine' : 'triangle';
      oscSub.type = 'sine';

      const harmGain = ctx.createGain();
      harmGain.gain.value = activeProfile.id === 'electric' ? 0.35 : 0.45;
      const subGain = ctx.createGain();
      subGain.gain.value = activeProfile.id === 'electric' ? 0.2 : 0.55;

      oscMain.connect(filter);
      oscHarm.connect(harmGain);
      harmGain.connect(filter);
      oscSub.connect(subGain);
      subGain.connect(filter);

      filter.connect(gain);
      gain.connect(ctx.destination);

      oscMain.start();
      oscHarm.start();
      oscSub.start();

      audioCtxRef.current = ctx;
      nodesRef.current = { oscMain, oscHarm, oscSub, filter, gain };
      updateAudioParams(activeProfile, rpm, volume);
      setIsPlaying(true);
    } catch {
      setIsPlaying(false);
    }
  };

  useEffect(() => {
    if (isPlaying) {
      updateAudioParams(activeProfile, rpm, volume);
    }
  }, [activeProfile, rpm, volume, isPlaying]);

  // Smooth interactive Hold-to-Rev throttle with gentle redline limiter bounce
  useEffect(() => {
    if (!isRevving) return;
    let frame = 0;
    const step = () => {
      frame += 1;
      setRpm((prev) => {
        if (prev < activeProfile.redlineRpm - 180) {
          return Math.min(activeProfile.redlineRpm, prev + 165);
        }
        return frame % 6 < 3 ? activeProfile.redlineRpm : activeProfile.redlineRpm - 420;
      });
      revRafRef.current = requestAnimationFrame(step);
    };
    revRafRef.current = requestAnimationFrame(step);
    return () => {
      if (revRafRef.current) cancelAnimationFrame(revRafRef.current);
    };
  }, [isRevving, activeProfile.redlineRpm]);

  const handleSelectVehiclePreset = (preset: (typeof VEHICLE_SOUND_PRESETS)[number]) => {
    setActiveVehiclePreset(preset.label);
    setProfileId(preset.profile);
    setRpm(preset.idleRpm);
  };

  const handleStartRev = () => {
    if (!isPlaying) startAudio();
    setIsRevving(true);
  };

  const handleStopRev = () => {
    setIsRevving(false);
  };

  const redlineRatio = rpm / activeProfile.redlineRpm;
  const bars = Array.from({ length: 28 }, (_, i) => {
    const wave = Math.abs(Math.sin((i + 1) * 0.48 + rpm / 400));
    const energy = isPlaying ? Math.min(1, redlineRatio * 0.72 + wave * 0.42) : 0.12;
    return Math.round(energy * 100);
  });

  return (
    <section className="mx-auto max-w-[1400px] px-4 py-10 sm:px-6 lg:px-10">
      <div className="border-b border-white/10 pb-8">
        <div className="flex items-center gap-2 text-xs font-medium text-[#FF9D42]">
          <AudioLines className="h-4 w-4" />
          <span>Simulated Audio Synthesis · Web Audio API (No Recorded Samples)</span>
        </div>
        <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Engine Sound Studio
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">
          Pick a vehicle preset or engine layout—from the BMW M5 Twin-Turbo V8 to the
          Bugatti W16 and Lamborghini NA V12—and hold the rev button to sweep up to redline.
        </p>

        {/* Vehicle Quick-Select Chips */}
        <div className="mt-5 flex flex-wrap gap-2">
          {VEHICLE_SOUND_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => handleSelectVehiclePreset(preset)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeVehiclePreset === preset.label
                  ? 'bg-[#00F0FF] text-[#070709]'
                  : 'border border-white/14 bg-[#0d0f14] text-white/75 hover:border-[#00F0FF]/60 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Engine Profile Picker */}
        <div className="space-y-2.5">
          {PROFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => {
                setProfileId(p.id);
                setRpm((prev) => Math.min(prev, p.redlineRpm));
              }}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                profileId === p.id
                  ? 'border-[#00F0FF] bg-[#00F0FF]/12 text-white'
                  : 'border-white/12 bg-[#0d0f14] text-white/75 hover:border-white/30'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-base font-semibold">{p.name}</span>
                <span className="font-mono-tech text-[10px] text-white/45">
                  {(p.redlineRpm / 1000).toFixed(1)}k
                </span>
              </div>
              <div className="mt-0.5 text-[11px] text-white/50">{p.subtitle}</div>
            </button>
          ))}
        </div>

        {/* Synth Console */}
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-white/12 bg-[#0d0f14] p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="text-xs text-[#00F0FF]">{activeVehiclePreset}</div>
                <h2 className="mt-0.5 font-display text-2xl font-semibold text-white">
                  {activeProfile.name}
                </h2>
                <p className="mt-1 max-w-xl text-sm text-white/60">
                  {activeProfile.description}
                </p>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-medium text-white/45">
                  Simulated RPM
                </div>
                <div
                  className={`font-mono-tech text-3xl font-semibold transition-colors ${
                    redlineRatio > 0.88 ? 'text-[#FF6B00]' : 'text-[#00F0FF]'
                  }`}
                >
                  {rpm.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Visualizer Bars */}
            <div className="mt-8 flex h-32 items-end gap-1 rounded-xl border border-white/10 bg-[#07090d] p-4">
              {bars.map((pct, i) => (
                <div
                  key={i}
                  style={{ height: `${Math.max(8, pct)}%` }}
                  className={`flex-1 rounded-t-sm transition-all duration-75 ${
                    isPlaying
                      ? redlineRatio > 0.86
                        ? 'bg-[#FF6B00]'
                        : 'bg-[#00F0FF]'
                      : 'bg-white/15'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="space-y-5">
            {/* RPM Slider */}
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-white/65">RPM / Throttle Load</span>
                <span className="font-mono-tech text-white/80">
                  800 — {activeProfile.redlineRpm.toLocaleString()} RPM
                </span>
              </div>
              <input
                type="range"
                min={800}
                max={activeProfile.redlineRpm}
                step={50}
                value={Math.min(rpm, activeProfile.redlineRpm)}
                onChange={(e) => setRpm(Number(e.target.value))}
                aria-label="Simulated RPM"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#00F0FF]"
              />
            </div>

            {/* Playback, Hold-to-Rev & Volume Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={isPlaying ? stopAudio : startAudio}
                  className={`flex min-h-[42px] items-center gap-2 rounded-lg px-5 text-sm font-semibold transition-colors ${
                    isPlaying
                      ? 'border border-white/20 bg-white/10 text-white hover:bg-white/18'
                      : 'bg-[#00F0FF] text-[#070709] hover:bg-[#5ef6ff]'
                  }`}
                >
                  {isPlaying ? (
                    <>
                      <Pause className="h-4 w-4" />
                      <span>Stop</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      <span>Start Engine</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onMouseDown={handleStartRev}
                  onMouseUp={handleStopRev}
                  onMouseLeave={handleStopRev}
                  onTouchStart={handleStartRev}
                  onTouchEnd={handleStopRev}
                  className={`flex min-h-[42px] select-none items-center gap-2 rounded-lg px-5 text-sm font-semibold transition-transform active:scale-95 ${
                    isRevving
                      ? 'bg-[#ff4500] text-white'
                      : 'bg-[#FF6B00] text-white hover:bg-[#ff7e24]'
                  }`}
                >
                  <Flame className="h-4 w-4" />
                  <span>{isRevving ? 'Redline!' : 'Hold to Rev'}</span>
                </button>
              </div>

              <div className="flex items-center gap-3">
                <Volume2 className="h-4 w-4 text-white/55" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.02}
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  aria-label="Output volume"
                  className="h-1.5 w-32 cursor-pointer appearance-none rounded-lg bg-white/15 accent-white"
                />
                <span className="font-mono-tech w-9 text-right text-xs text-white/65">
                  {Math.round(volume * 100)}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
