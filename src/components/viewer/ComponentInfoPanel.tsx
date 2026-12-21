import { useState } from 'react';
import { Crosshair, Layers, X } from 'lucide-react';
import type { ResolvedComponentInfo } from '../../types/car';

interface ComponentInfoPanelProps {
  component: ResolvedComponentInfo;
  onClose: () => void;
  onFocusCamera: (component: ResolvedComponentInfo) => void;
}

export function ComponentInfoPanel({
  component,
  onClose,
  onFocusCamera,
}: ComponentInfoPanelProps) {
  const [imgError, setImgError] = useState(false);

  return (
    <aside
      aria-label="Component details"
      className="animate-panel-in fixed inset-x-3 bottom-3 z-40 flex max-h-[62vh] flex-col overflow-hidden rounded-xl border border-white/15 bg-[#0b0d12]/88 text-[#f2f3f5] shadow-2xl backdrop-blur-xl sm:inset-x-auto sm:bottom-24 sm:right-4 sm:top-20 sm:max-h-none sm:w-[min(344px,calc(100vw-2rem))]"
    >
      {/* Panel header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-5 py-3.5 sm:py-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs text-white/55">
            <span>{component.category}</span>
            <span aria-hidden="true">·</span>
            <span
              className={
                component.sourceMode === 'raycast-mesh'
                  ? 'text-[#00F0FF]'
                  : 'text-[#FF9D42]'
              }
            >
              {component.sourceMode === 'raycast-mesh' ? '3D Mesh' : 'Hotspot Anchor'}
            </span>
          </div>
          <h3 className="mt-1 truncate font-display text-lg font-semibold tracking-tight text-white sm:text-xl">
            {component.name}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close component panel"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/12 text-white/65 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Scrollable engineering content */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:space-y-5">
        {component.image && !imgError ? (
          <div className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border border-white/10 bg-[#14171f] sm:aspect-[4/3]">
            <img
              src={component.image}
              alt={`${component.name} engineering reference`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-gradient-to-t from-black/75 to-transparent" />
          </div>
        ) : (
          <div className="flex aspect-[16/7] w-full items-center justify-between rounded-lg border border-white/10 bg-gradient-to-br from-[#12161e] to-[#0a0c10] px-4">
            <div>
              <div className="text-xs text-white/45">Assembly Category</div>
              <div className="mt-0.5 text-sm font-medium text-white/85">
                {component.category}
              </div>
            </div>
            <Layers className="h-6 w-6 text-[#FF6B00]/80" />
          </div>
        )}

        <div>
          <h4 className="text-xs font-medium text-white/45">Overview</h4>
          <p className="mt-1.5 text-sm leading-relaxed text-white/82">
            {component.description}
          </p>
        </div>

        <div className="border-t border-white/8 pt-4">
          <h4 className="text-xs font-medium text-white/45">Engineering Function</h4>
          <p className="mt-1.5 text-sm leading-relaxed text-white/78">
            {component.function}
          </p>
        </div>

        {(component.material || component.relatedTechnology) && (
          <div className="grid grid-cols-1 gap-3 border-t border-white/8 pt-4">
            {component.material && (
              <div>
                <div className="text-xs text-white/45">Material</div>
                <div className="mt-0.5 text-sm text-white/90">{component.material}</div>
              </div>
            )}
            {component.relatedTechnology && (
              <div>
                <div className="text-xs text-white/45">Related Technology</div>
                <div className="mt-0.5 text-sm text-[#00F0FF]/90">
                  {component.relatedTechnology}
                </div>
              </div>
            )}
          </div>
        )}

        {component.specs.length > 0 && (
          <div className="border-t border-white/8 pt-4">
            <h4 className="text-xs font-medium text-white/45">Known Specifications</h4>
            <dl className="mt-2 divide-y divide-white/8 border-y border-white/8">
              {component.specs.map((spec) => (
                <div
                  key={spec.label}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <dt className="text-white/55">{spec.label}</dt>
                  <dd className="font-mono-tech text-right font-medium text-white/92">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}

        {component.matchedMeshName && (
          <div className="text-[11px] text-white/40">
            Mesh node:{' '}
            <span className="font-mono-tech text-white/60">
              {component.matchedMeshName}
            </span>
          </div>
        )}
      </div>

      {/* Footer action */}
      <div className="border-t border-white/10 px-5 py-3">
        <button
          type="button"
          onClick={() => onFocusCamera(component)}
          className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-lg bg-[#FF6B00] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#ff7d1f] focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
        >
          <Crosshair className="h-4 w-4" />
          <span>Focus Component</span>
        </button>
      </div>
    </aside>
  );
}
