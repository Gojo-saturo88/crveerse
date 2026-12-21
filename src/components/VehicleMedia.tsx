import { useState } from 'react';
import type { ShowroomBodyStyle, VehicleRecord } from '../types/car';

interface VehicleMediaProps {
  vehicle: VehicleRecord;
  src?: string;
  alt?: string;
  className?: string;
  compact?: boolean;
}

const SILHOUETTE_PATHS: Record<ShowroomBodyStyle, { body: string; glass: string; wheels: [number, number] }> = {
  Coupe: {
    body: 'M24,112 L42,108 Q50,86 78,82 L134,76 Q172,50 226,50 Q276,50 318,74 L356,82 Q376,90 378,108 L368,114 L334,114 A22,22 0 0 0 290,114 L126,114 A22,22 0 0 0 82,114 L32,114 Z',
    glass: 'M144,75 Q176,55 224,55 Q264,55 294,74 Z',
    wheels: [104, 312],
  },
  Sedan: {
    body: 'M24,112 L34,92 Q48,80 96,76 L142,48 Q188,45 256,48 Q288,54 316,74 L362,82 Q378,90 378,110 L368,114 L336,114 A22,22 0 0 0 292,114 L126,114 A22,22 0 0 0 82,114 L32,114 Z',
    glass: 'M116,74 L148,54 Q190,52 248,54 Q276,58 296,74 Z',
    wheels: [104, 314],
  },
  SUV: {
    body: 'M30,112 L36,78 Q46,68 96,66 L124,34 L344,34 Q362,36 368,60 L372,112 L338,114 A25,25 0 0 0 288,114 L128,114 A25,25 0 0 0 78,114 L38,114 Z',
    glass: 'M112,64 L134,42 L336,42 Q350,44 352,64 Z',
    wheels: [103, 313],
  },
  Wagon: {
    body: 'M24,112 L36,88 Q54,78 104,74 L144,44 L344,44 Q362,48 368,78 L374,112 L336,114 A22,22 0 0 0 292,114 L126,114 A22,22 0 0 0 82,114 L32,114 Z',
    glass: 'M122,72 L150,51 L336,51 Q348,54 352,72 Z',
    wheels: [104, 314],
  },
  Hatchback: {
    body: 'M36,112 L48,88 Q62,78 112,74 L152,44 L304,44 Q334,52 350,82 L360,112 L326,114 A22,22 0 0 0 282,114 L132,114 A22,22 0 0 0 88,114 L46,114 Z',
    glass: 'M130,72 L158,51 L298,51 Q318,56 328,72 Z',
    wheels: [110, 304],
  },
  Convertible: {
    body: 'M24,112 L40,94 Q56,82 108,78 L144,58 L162,76 L268,76 Q298,74 336,78 Q372,82 378,108 L368,114 L334,114 A22,22 0 0 0 290,114 L126,114 A22,22 0 0 0 82,114 L32,114 Z',
    glass: 'M132,76 L146,60 L156,76 Z',
    wheels: [104, 312],
  },
  Roadster: {
    body: 'M34,112 L48,92 Q66,80 120,76 L154,58 L170,76 L252,76 Q284,74 320,80 Q358,86 364,108 L354,114 L320,114 A21,21 0 0 0 278,114 L130,114 A21,21 0 0 0 88,114 L42,114 Z',
    glass: 'M140,76 L154,60 L164,76 Z',
    wheels: [109, 299],
  },
  Pickup: {
    body: 'M22,112 L28,78 Q42,68 92,66 L122,36 L228,36 L236,68 L366,68 Q376,72 378,110 L368,114 L336,114 A25,25 0 0 0 286,114 L126,114 A25,25 0 0 0 76,114 L32,114 Z',
    glass: 'M110,64 L130,43 L218,43 L222,64 Z',
    wheels: [101, 311],
  },
};

export function VehicleMedia({
  vehicle,
  src,
  alt,
  className = 'h-full w-full object-cover',
  compact = false,
}: VehicleMediaProps) {
  const [failed, setFailed] = useState(false);
  const imageSrc = src ?? vehicle.heroImage;
  const shouldShowPoster = vehicle.useStudioPoster || !imageSrc || failed;

  if (!shouldShowPoster) {
    return (
      <img
        src={imageSrc}
        alt={alt ?? `${vehicle.brand} ${vehicle.name}`}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={className}
      />
    );
  }

  const defaultFinish =
    vehicle.availableFinishes.find((f) => f.id === vehicle.defaultFinishId) ??
    vehicle.availableFinishes[0];
  const accentHex = defaultFinish?.hex ?? '#00F0FF';
  const shape = SILHOUETTE_PATHS[vehicle.bodyStyleTag] ?? SILHOUETTE_PATHS.Coupe;

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0a0c11] select-none"
      style={{
        backgroundImage: `radial-gradient(ellipse 78% 68% at 50% 62%, ${accentHex}2a 0%, rgba(10,12,17,0.92) 68%, #07080b 100%)`,
      }}
      role="img"
      aria-label={`${vehicle.brand} ${vehicle.name} studio silhouette`}
    >
      {/* Subtle architectural floor grid lines */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 opacity-20"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.1) 1px, transparent 1px)',
          backgroundSize: '36px 24px',
          maskImage: 'linear-gradient(to top, rgba(0,0,0,0.8), transparent)',
        }}
      />

      {/* Top overhead LED light strip reflection */}
      <div
        className="pointer-events-none absolute left-1/2 top-4 h-[2px] w-1/2 -translate-x-1/2 rounded-full opacity-55"
        style={{
          background: `linear-gradient(90deg, transparent, ${accentHex}, #ffffff, ${accentHex}, transparent)`,
        }}
      />

      {/* Quiet studio watermark header */}
      {!compact && (
        <div className="relative z-10 flex items-center justify-between px-4 pt-3.5 text-[11px] text-white/55">
          <span className="font-medium tracking-wide text-white/70">{vehicle.brand}</span>
          <span className="font-mono-tech">{vehicle.bodyStyleTag}</span>
        </div>
      )}

      {/* Crisp automotive vector silhouette */}
      <div className="relative z-10 flex flex-1 items-center justify-center px-6">
        <svg
          viewBox="0 0 400 148"
          className={compact ? 'h-full max-h-[82px] w-auto' : 'w-full max-w-[330px]'}
          fill="none"
          aria-hidden="true"
        >
          {/* Ground reflection line */}
          <ellipse cx="200" cy="133" rx="164" ry="4" fill={accentHex} opacity="0.22" />
          <line x1="20" y1="132" x2="380" y2="132" stroke="rgba(255,255,255,0.18)" strokeWidth="1" />

          {/* Main body silhouette */}
          <path
            d={shape.body}
            fill="rgba(16,19,26,0.9)"
            stroke={accentHex}
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Side glasshouse */}
          <path d={shape.glass} fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.28)" strokeWidth="1.2" />

          {/* Subtle shoulder character crease */}
          <path
            d="M54,88 Q198,80 344,90"
            stroke="rgba(255,255,255,0.26)"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Wheels */}
          {shape.wheels.map((cx) => (
            <g key={cx}>
              <circle cx={cx} cy="112" r="20" fill="#0d0f14" stroke="rgba(255,255,255,0.55)" strokeWidth="2.5" />
              <circle cx={cx} cy="112" r="12.5" fill="none" stroke="rgba(255,255,255,0.25)" strokeWidth="1.2" />
              <circle cx={cx} cy="112" r="3.5" fill={accentHex} />
            </g>
          ))}
        </svg>
      </div>

      {/* Bottom spec strip inside poster */}
      {!compact && (
        <div className="relative z-10 flex items-end justify-between px-4 pb-3 text-[11px]">
          <span className="truncate font-display text-sm font-semibold text-white/90">
            {vehicle.name}
          </span>
          <span className="font-mono-tech shrink-0 text-white/60">
            {vehicle.keyStats.power}
          </span>
        </div>
      )}
    </div>
  );
}
