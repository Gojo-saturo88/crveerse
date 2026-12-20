import { useEffect, useRef, useState } from 'react';
import { AudioLines, Pause, Play, Volume2 } from 'lucide-react';

type EngineProfileId = 'inline6' | 'v8' | 'boxer6' | 'electric';

interface EngineProfile {
  id: EngineProfileId;
  name: string;
  subtitle: string;
  description: string;
  baseHzAt1000: number;
  harmonicRatio: number;
  subRatio: number;
  oscType: OscillatorType;
  filterBaseHz: number;
}

const PROFILES: EngineProfile[] = [
  {
    id: 'inline6',
    name: 'Inline-6',
    subtitle: 'Balanced 3.0L Turbo Profile',
    description:
      'Smooth even firing intervals produce a layered mid-range harmonic sweep reminiscent of straight-six coupes.',
    baseHzAt1000: 50,
    harmonicRatio: 1.5,
    subRatio: 0.5,
    oscType: 'sawtooth',
    filterBaseHz: 320,
  },
  {
    id: 'v8',
    name: 'V8 / V12',
    subtitle: 'Cross-Plane & Multi-Bank Profile',
    description:
      'Deep low-frequency rumble transitioning into an urgent high-RPM crescendo with broad harmonic energy.',
    baseHzAt1000: 66.6,
    harmonicRatio: 2.0,
    subRatio: 0.5,
    oscType: 'sawtooth',
    filterBaseHz: 420,
  },
  {
    id: 'boxer6',
    name: 'Boxer Flat-6',
    subtitle: 'Horizontally Opposed Profile',
    description:
      'Crisp, metallic upper-register rasp rising sharply past 5,000 RPM.',
    baseHzAt1000: 52,
    harmonicRatio: 2.5,
    subRatio: 1.0,
    oscType: 'triangle',
    filterBaseHz: 480,
  },
  {
    id: 'electric',
    name: 'Electric Motor',
    subtitle: '800V Inverter & Gearset Whine',
    description:
      'Clean dual-sine harmonic pitch tracking simulated rotor speed without combustion pulses.',
    baseHzAt1000: 140,
    harmonicRatio: 2.02,
    subRatio: 0.5,
    oscType: 'sine',
    filterBaseHz: 1100,
  },
];

export function SoundStudioView() {
  const [profileId, setProfileId] = useState<EngineProfileId>('v8');
  const [rpm, setRpm] = useState<number>(2400);
  const [volume, setVolume] = useState<number>(0.28);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const nodesRef = useRef<{
    oscMain: OscillatorNode;
    oscHarm: OscillatorNode;
    oscSub: OscillatorNode;
    filter: BiquadFilterNode;
    gain: GainNode;
  } | null>(null);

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
      // Ignore audio teardown errors
    }
    setIsPlaying(false);
  };

  useEffect(() => {
    return () => stopAudio();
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
    nodes.oscMain.frequency.setTargetAtTime(mainHz, t, 0.04);
    nodes.oscHarm.frequency.setTargetAtTime(mainHz * p.harmonicRatio, t, 0.04);
    nodes.oscSub.frequency.setTargetAtTime(mainHz * p.subRatio, t, 0.04);
    nodes.filter.frequency.setTargetAtTime(p.filterBaseHz + nextRpm * 0.22, t, 0.05);
    nodes.gain.gain.setTargetAtTime(nextVol * 0.35, t, 0.04);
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

  const bars = Array.from({ length: 24 }, (_, i) => {
    const wave = Math.abs(Math.sin((i + 1) * 0.45 + rpm / 420));
    const energy = isPlaying ? Math.min(1, (rpm / 8500) * 0.7 + wave * 0.45) : 0.12;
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
          Audition synthesized acoustic profiles for Inline, V-layout, Boxer, and
          Electric motors. Drag the RPM throttle slider in real time to hear harmonic
          frequency shifts.
        </p>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[320px_1fr]">
        {/* Engine Profile Picker */}
        <div className="space-y-2.5">
          {PROFILES.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setProfileId(p.id)}
              className={`w-full rounded-xl border p-4 text-left transition-colors ${
                profileId === p.id
                  ? 'border-[#00F0FF] bg-[#00F0FF]/12 text-white'
                  : 'border-white/12 bg-[#0d0f14] text-white/75 hover:border-white/30'
              }`}
            >
              <div className="font-display text-base font-semibold">{p.name}</div>
              <div className="mt-0.5 text-[11px] text-white/50">{p.subtitle}</div>
            </button>
          ))}
        </div>

        {/* Synth Console */}
        <div className="flex flex-col justify-between gap-6 rounded-xl border border-white/12 bg-[#0d0f14] p-6 sm:p-8">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-semibold text-white">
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
                <div className="font-mono-tech text-3xl font-semibold text-[#00F0FF]">
                  {rpm.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Visualizer Bars */}
            <div className="mt-8 flex h-28 items-end gap-1 rounded-xl border border-white/10 bg-[#07090d] p-4">
              {bars.map((pct, i) => (
                <div
                  key={i}
                  style={{ height: `${Math.max(8, pct)}%` }}
                  className={`flex-1 rounded-t-sm transition-all duration-100 ${
                    isPlaying
                      ? rpm > 6800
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
                  800 — 8,500 RPM
                </span>
              </div>
              <input
                type="range"
                min={800}
                max={8500}
                step={50}
                value={rpm}
                onChange={(e) => setRpm(Number(e.target.value))}
                aria-label="Simulated RPM"
                className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#00F0FF]"
              />
            </div>

            {/* Playback & Volume Row */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={isPlaying ? stopAudio : startAudio}
                className={`flex min-h-[42px] items-center gap-2 rounded-lg px-6 text-sm font-semibold transition-colors ${
                  isPlaying
                    ? 'bg-[#FF6B00] text-white hover:bg-[#ff8329]'
                    : 'bg-[#00F0FF] text-[#070709] hover:bg-[#5ef6ff]'
                }`}
              >
                {isPlaying ? (
                  <>
                    <Pause className="h-4 w-4" />
                    <span>Pause Audio</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" />
                    <span>Play Synthesized Audio</span>
                  </>
                )}
              </button>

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
