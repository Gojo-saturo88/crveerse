import {
  Component,
  type ErrorInfo,
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Canvas } from '@react-three/fiber';
import {
  AlertTriangle,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Eye,
  List,
  Maximize2,
  Minimize2,
  RotateCcw,
  Scan,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { COMPONENT_CATEGORIES, COMPONENT_LIST } from '../../data/components';
import type {
  CameraViewPreset,
  ComponentCategory,
  ComponentId,
  PaintFinish,
  ResolvedComponentInfo,
  VehicleRecord,
} from '../../types/car';
import { resolveComponentInfo } from '../../utils/componentMapper';
import { probeWebGLCapabilities } from '../../utils/webgl';
import { CAMERA_PRESETS, CarScene, type CameraTargetRequest, type HoverPayload } from './CarScene';
import { ComponentInfoPanel } from './ComponentInfoPanel';

interface InteractiveCarViewerProps {
  vehicle: VehicleRecord;
  onClose?: () => void;
  embedded?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

class ViewerErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };
  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }
  componentDidCatch(_err: Error, _info: ErrorInfo) {
    // Handled gracefully by fallback UI
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#070709] p-6 text-center text-white/80">
          <AlertTriangle className="mb-3 h-7 w-7 text-[#FF6B00]" />
          <p className="text-sm font-medium">3D viewport encountered a rendering issue.</p>
          <p className="mt-1 text-xs text-white/50">Switch to 2D Inspection Mode using the top bar.</p>
        </div>
      );
    }
    return this.props.children;
  }
}

export function InteractiveCarViewer({
  vehicle,
  onClose,
  embedded = false,
}: InteractiveCarViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const webglProbe = useMemo(() => probeWebGLCapabilities(), []);
  const [force2DFallback, setForce2DFallback] = useState(!webglProbe.supported);
  const [contextLost, setContextLost] = useState(false);

  const [selectedFinish, setSelectedFinish] = useState<PaintFinish>(() => {
    return (
      vehicle.availableFinishes.find((f) => f.id === vehicle.defaultFinishId) ??
      vehicle.availableFinishes[0]
    );
  });

  const [activeView, setActiveView] = useState<CameraViewPreset>('studio');
  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest>({
    position: CAMERA_PRESETS.studio.position,
    target: CAMERA_PRESETS.studio.target,
    nonce: 0,
  });

  const [showLabels, setShowLabels] = useState(false);
  const [cutawayMode, setCutawayMode] = useState(false);
  const [panelsOpen, setPanelsOpen] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [partDrawerOpen, setPartDrawerOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ComponentCategory | 'All'>('All');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const [hovered, setHovered] = useState<HoverPayload | null>(null);
  const [selectedId, setSelectedId] = useState<ComponentId | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<{
    sourceMode: 'raycast-mesh' | 'hotspot-fallback';
    matchedMeshName?: string;
  }>({
    sourceMode: vehicle.model3d.supportsMeshRaycasting ? 'raycast-mesh' : 'hotspot-fallback',
  });

  const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
  const [customGlbName, setCustomGlbName] = useState<string | null>(null);

  const [modelStatus, setModelStatus] = useState<{
    mode:
      | 'procedural-multi-mesh'
      | 'hotspot-fallback'
      | 'external-glb-mapped'
      | 'external-glb-fallback';
    mappedCount: number;
    loading: boolean;
    error: string | null;
  }>({
    mode: vehicle.model3d.mode,
    mappedCount: vehicle.model3d.supportsMeshRaycasting ? COMPONENT_LIST.length : 0,
    loading: false,
    error: null,
  });

  // Reset state cleanly if vehicle prop switches
  useEffect(() => {
    const nextFinish =
      vehicle.availableFinishes.find((f) => f.id === vehicle.defaultFinishId) ??
      vehicle.availableFinishes[0];
    setSelectedFinish(nextFinish);
    setSelectedId(null);
    setHovered(null);
    setCutawayMode(false);
    setPanelsOpen(false);
    setActiveView('studio');
    setCameraRequest((prev) => ({
      position: CAMERA_PRESETS.studio.position,
      target: CAMERA_PRESETS.studio.target,
      nonce: prev.nonce + 1,
    }));
  }, [vehicle]);

  // Revoke any object URL created for uploaded GLB/GLTF files
  useEffect(() => {
    return () => {
      if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
    };
  }, [customGlbUrl]);

  // Keyboard shortcut: 'H' hides/shows bottom dock, 'Escape' closes selected panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (selectedId) setSelectedId(null);
        else if (partDrawerOpen) setPartDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, partDrawerOpen]);

  // Listen to browser fullscreen exit
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (!document.fullscreenElement) {
        await containerRef.current.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fallback visual toggle inside sandboxed iframes
      setIsFullscreen((prev) => !prev);
    }
  };

  const applyCameraPreset = useCallback((preset: CameraViewPreset) => {
    setActiveView(preset);
    if (preset === 'engine') {
      setCutawayMode(true);
      setPanelsOpen(true);
    } else if (preset === 'interior') {
      setCutawayMode(false);
    }
    const cfg = CAMERA_PRESETS[preset];
    setCameraRequest((prev) => ({
      position: cfg.position,
      target: cfg.target,
      nonce: prev.nonce + 1,
    }));
  }, []);

  const handleSelectComponent = useCallback(
    (
      componentId: ComponentId | null,
      sourceMode: 'raycast-mesh' | 'hotspot-fallback',
      matchedMeshName?: string
    ) => {
      setSelectedId(componentId);
      setSelectedMeta({ sourceMode, matchedMeshName });
    },
    []
  );

  const handleFocusComponent = useCallback((comp: ResolvedComponentInfo) => {
    if (comp.requiresCutaway) {
      setCutawayMode(true);
    }
    if (comp.focusCamera) {
      setCameraRequest((prev) => ({
        position: comp.focusCamera!.position,
        target: comp.focusCamera!.target,
        nonce: prev.nonce + 1,
      }));
    } else {
      const [x, y, z] = comp.anchor;
      setCameraRequest((prev) => ({
        position: [x + 1.8, y + 1.0, z + 2.2],
        target: [x, y, z],
        nonce: prev.nonce + 1,
      }));
    }
  }, []);

  const handleGlbUpload = (file: File | null) => {
    if (!file) return;
    if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
    const url = URL.createObjectURL(file);
    setCustomGlbUrl(url);
    setCustomGlbName(file.name);
    setSelectedId(null);
    setHovered(null);
  };

  const hoveredInfo = useMemo(() => {
    if (!hovered) return null;
    return resolveComponentInfo(
      hovered.componentId,
      vehicle,
      hovered.sourceMode,
      hovered.matchedMeshName
    );
  }, [hovered, vehicle]);

  const selectedInfo = useMemo(() => {
    if (!selectedId) return null;
    return resolveComponentInfo(
      selectedId,
      vehicle,
      selectedMeta.sourceMode,
      selectedMeta.matchedMeshName
    );
  }, [selectedId, selectedMeta, vehicle]);

  const filteredComponents = useMemo(() => {
    if (activeCategory === 'All') return COMPONENT_LIST;
    return COMPONENT_LIST.filter((c) => c.category === activeCategory);
  }, [activeCategory]);

  const modeLabel =
    modelStatus.mode === 'external-glb-mapped'
      ? `GLB Raycast · ${modelStatus.mappedCount} mapped`
      : modelStatus.mode === 'external-glb-fallback'
        ? 'Hotspot Fallback · Unmapped GLB'
        : modelStatus.mode === 'hotspot-fallback'
          ? 'Hotspot Fallback Mode'
          : '32-Mesh Raycast Active';

  const isFallbackView = force2DFallback || contextLost;

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-[#050507] text-white ${
        embedded ? 'h-[min(78vh,740px)] rounded-xl border border-white/10' : 'fixed inset-0 z-50 h-screen'
      }`}
    >
      {/* Hidden GLB/GLTF file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf"
        className="hidden"
        onChange={(e) => {
          handleGlbUpload(e.target.files?.[0] ?? null);
          e.target.value = '';
        }}
      />

      {/* ═══════════════ 3D CANVAS OR 2D FALLBACK ═══════════════ */}
      {isFallbackView ? (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#07080b] p-6 pt-20 pb-24">
          <div className="w-full max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-semibold text-white">
                  {vehicle.brand} {vehicle.name} — 2D Inspection View
                </h3>
                <p className="mt-1 text-sm text-white/60">
                  WebGL is unavailable or paused. Select any engineering assembly below to inspect specifications.
                </p>
              </div>
              {webglProbe.supported && (
                <button
                  type="button"
                  onClick={() => {
                    setContextLost(false);
                    setForce2DFallback(false);
                  }}
                  className="rounded-lg border border-[#00F0FF]/40 bg-[#00F0FF]/10 px-4 py-2 text-xs font-medium text-[#00F0FF] transition-colors hover:bg-[#00F0FF]/20"
                >
                  Return to 3D View
                </button>
              )}
            </div>

            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl border border-white/10 bg-[#0e1015]">
              <img
                src={vehicle.heroImage}
                alt={`${vehicle.brand} ${vehicle.name} studio render`}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
                {['engine', 'brake_discs', 'brake_calipers', 'wheels', 'spoiler', 'steering_wheel'].map(
                  (id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleSelectComponent(id as ComponentId, 'hotspot-fallback')}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        selectedId === id
                          ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                          : 'border-white/25 bg-black/75 text-white/90 hover:border-[#00F0FF] hover:text-[#00F0FF]'
                      }`}
                    >
                      {COMPONENT_LIST.find((c) => c.id === id)?.name}
                    </button>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <ViewerErrorBoundary>
          <Canvas
            shadows={!webglProbe.isSoftwareGl}
            dpr={webglProbe.isSoftwareGl ? 1 : [1, 2]}
            camera={{
              position: CAMERA_PRESETS.studio.position,
              fov: 38,
              near: 0.1,
              far: 80,
            }}
            gl={{
              antialias: !webglProbe.isSoftwareGl,
              powerPreference: 'high-performance',
              toneMapping: 4, // ACESFilmicToneMapping
              toneMappingExposure: 1.08,
            }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener('webglcontextlost', (e) => {
                e.preventDefault();
                setContextLost(true);
              });
              gl.domElement.addEventListener('webglcontextrestored', () => {
                setContextLost(false);
              });
            }}
          >
            <CarScene
              vehicle={vehicle}
              finish={selectedFinish}
              cutawayMode={cutawayMode}
              panelsOpen={panelsOpen}
              showLabels={showLabels}
              isSoftwareGl={webglProbe.isSoftwareGl}
              customGlbUrl={customGlbUrl}
              cameraRequest={cameraRequest}
              hoveredId={hovered?.componentId ?? null}
              selectedId={selectedId}
              onHover={setHovered}
              onSelect={handleSelectComponent}
              onModelStatus={setModelStatus}
            />
          </Canvas>
        </ViewerErrorBoundary>
      )}

      {/* Model loading overlay */}
      {modelStatus.loading && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#050507]/85">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-[#00F0FF]" />
            <div className="text-sm font-medium text-white">Loading 3D model…</div>
            {customGlbName && (
              <div className="font-mono-tech text-xs text-white/50">{customGlbName}</div>
            )}
          </div>
        </div>
      )}

      {/* Top Overlay Header (minimal, clean, unobstructed center) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-4 p-4 sm:p-5">
        {/* Top-left title & honest mode indicator */}
        <div className="pointer-events-auto flex items-center gap-3">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to showroom"
              className="flex h-10 items-center gap-2 rounded-lg border border-white/12 bg-[#0d0f14]/92 px-3.5 text-sm font-medium text-white/85 transition-colors hover:border-white/30 hover:text-white focus-visible:outline-2 focus-visible:outline-[#00F0FF]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline whitespace-nowrap">Back</span>
            </button>
          )}
          <div className="rounded-lg border border-white/10 bg-[#0d0f14]/90 px-3.5 py-2">
            <div className="flex items-center gap-2 text-[11px] text-white/55">
              <span>{vehicle.brand}</span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  modelStatus.mode.includes('fallback')
                    ? 'text-[#FF9D42]'
                    : 'text-[#00F0FF]'
                }
              >
                {modeLabel}
              </span>
            </div>
            <h2 className="font-display text-base font-semibold leading-tight text-white sm:text-lg">
              {vehicle.name}
            </h2>
          </div>
        </div>

        {/* Top-right compact engineering toggles */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setPartDrawerOpen((p) => !p)}
            className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
              partDrawerOpen
                ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                : 'border-white/12 bg-[#0d0f14]/92 text-white/85 hover:border-white/30'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Parts (32)</span>
          </button>

          {!isFallbackView && (
            <>
              <button
                type="button"
                onClick={() => setShowLabels((p) => !p)}
                className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  showLabels
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/12 bg-[#0d0f14]/92 text-white/85 hover:border-white/30'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Labels</span>
              </button>

              <button
                type="button"
                onClick={() => setCutawayMode((p) => !p)}
                className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  cutawayMode
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/12 bg-[#0d0f14]/92 text-white/85 hover:border-white/30'
                }`}
              >
                <Scan className="h-3.5 w-3.5" />
                <span className="hidden md:inline">X-Ray</span>
              </button>

              <button
                type="button"
                onClick={() => setPanelsOpen((p) => !p)}
                className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  panelsOpen
                    ? 'border-[#FF6B00] bg-[#FF6B00]/22 text-[#FF9D42]'
                    : 'border-white/12 bg-[#0d0f14]/92 text-white/85 hover:border-white/30'
                }`}
              >
                <DoorOpen className="h-3.5 w-3.5" />
                <span className="hidden md:inline">{panelsOpen ? 'Close Panels' : 'Open Panels'}</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setForce2DFallback((p) => !p)}
            title="Toggle 2D fallback view"
            className="flex h-10 items-center gap-1.5 rounded-lg border border-white/12 bg-[#0d0f14]/92 px-3 text-xs font-medium text-white/80 whitespace-nowrap transition-colors hover:border-white/30 hover:text-white"
          >
            <Eye className="h-3.5 w-3.5" />
            <span className="hidden lg:inline">{isFallbackView ? '3D' : '2D'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/12 bg-[#0d0f14]/92 text-white/85 transition-colors hover:border-white/30 hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* Transparent notice banner when in Hotspot Fallback Mode */}
      {modelStatus.mode.includes('fallback') && !isFallbackView && (
        <div className="pointer-events-none fixed left-4 top-20 z-20 max-w-xs rounded-lg border border-[#FF9D42]/30 bg-[#18120c]/92 px-3.5 py-2 text-xs leading-relaxed text-[#ffd7b0]">
          This model does not expose individually named sub-meshes. Showing calibrated{' '}
          <strong className="font-semibold text-white">hotspot fallback anchors</strong>{' '}
          instead of mesh raycasting.
        </div>
      )}

      {/* Optional error toast for invalid GLB upload */}
      {modelStatus.error && (
        <div className="fixed left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#FF6B00]/40 bg-[#1c100a]/95 px-4 py-2 text-xs text-[#ffd2b5]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#FF6B00]" />
          <span>{modelStatus.error}</span>
          <button
            type="button"
            onClick={() => setModelStatus((prev) => ({ ...prev, error: null }))}
            className="ml-1 text-white/60 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Cursor-following Hover Tooltip (electric cyan accent) */}
      {hovered && hoveredInfo && !isFallbackView && (
        <div
          style={{
            transform: `translate3d(${Math.min(
              hovered.screenX + 18,
              window.innerWidth - 260
            )}px, ${Math.min(hovered.screenY + 18, window.innerHeight - 150)}px, 0)`,
          }}
          className="pointer-events-none fixed left-0 top-0 z-40 w-[238px] overflow-hidden rounded-lg border border-[#00F0FF]/65 bg-[#090c11]/96 shadow-2xl"
        >
          {hoveredInfo.image && (
            <div className="h-20 w-full overflow-hidden border-b border-white/10">
              <img
                src={hoveredInfo.image}
                alt={hoveredInfo.name}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <div className="px-3 py-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-medium text-[#00F0FF]">
                {hoveredInfo.category}
              </span>
              <span className="text-[10px] text-white/45">Click to inspect</span>
            </div>
            <div className="mt-0.5 font-display text-sm font-semibold text-white">
              {hoveredInfo.name}
            </div>
            <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-white/70">
              {hoveredInfo.shortExplanation}
            </p>
            {hoveredInfo.specs[0] && (
              <div className="mt-1.5 flex items-center justify-between border-t border-white/10 pt-1.5 text-[10px]">
                <span className="text-white/45">{hoveredInfo.specs[0].label}</span>
                <span className="font-mono-tech text-white/90">
                  {hoveredInfo.specs[0].value}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Left Collapsible Component Directory Drawer (closed by default) */}
      {partDrawerOpen && (
        <aside className="fixed bottom-24 left-4 top-20 z-30 flex w-[min(290px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-white/12 bg-[#0d0f14]/96 text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Component Directory
              </h3>
              <p className="text-[11px] text-white/50">
                {COMPONENT_LIST.length} documented assemblies
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPartDrawerOpen(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/10 text-white/60 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex gap-1 overflow-x-auto border-b border-white/8 p-2">
            {(['All', ...COMPONENT_CATEGORIES] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium whitespace-nowrap transition-colors ${
                  activeCategory === cat
                    ? 'bg-white text-[#070709]'
                    : 'text-white/60 hover:bg-white/8 hover:text-white'
                }`}
              >
                {cat === 'Engine & Performance'
                  ? 'Engine'
                  : cat === 'Braking & Suspension'
                    ? 'Brakes'
                    : cat}
              </button>
            ))}
          </div>

          <div className="flex-1 divide-y divide-white/6 overflow-y-auto px-2 py-1">
            {filteredComponents.map((comp) => {
              const isSelected = selectedId === comp.id;
              return (
                <button
                  key={comp.id}
                  type="button"
                  onClick={() => {
                    const src = modelStatus.mode.includes('fallback')
                      ? 'hotspot-fallback'
                      : 'raycast-mesh';
                    handleSelectComponent(comp.id, src);
                    handleFocusComponent(
                      resolveComponentInfo(comp.id, vehicle, src)
                    );
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#FF6B00]/18 text-white'
                      : 'text-white/75 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">{comp.name}</div>
                    <div className="truncate text-[10px] text-white/45">{comp.category}</div>
                  </div>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      isSelected ? 'bg-[#FF6B00]' : 'bg-white/18'
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </aside>
      )}

      {/* Right Slide-In Component Information Panel (appears only on selection) */}
      {selectedInfo && (
        <ComponentInfoPanel
          key={selectedInfo.id}
          component={selectedInfo}
          onClose={() => setSelectedId(null)}
          onFocusCamera={handleFocusComponent}
        />
      )}

      {/* ═══════════════ UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK ═══════════════ */}
      {!isFallbackView && (
        <div
          className={`fixed bottom-4 left-1/2 z-30 flex w-[min(980px,96vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200 ${
            dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="mb-1 flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/12 bg-[#0d0f14]/94 px-3 py-1 text-[11px] font-medium text-white/70 transition-colors hover:text-white"
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>Show Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-xl border border-white/12 bg-[#0d0f14]/94 px-3.5 py-2.5 shadow-2xl">
            {/* Camera View Presets */}
            <div className="flex flex-wrap items-center gap-1">
              {(Object.keys(CAMERA_PRESETS) as CameraViewPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyCameraPreset(key)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                    activeView === key
                      ? 'bg-white text-[#070709]'
                      : 'text-white/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {CAMERA_PRESETS[key].label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => applyCameraPreset('studio')}
                aria-label="Reset camera"
                title="Reset camera"
                className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-md border border-white/12 text-white/65 transition-colors hover:border-white/30 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden h-5 w-px bg-white/12 lg:block" />

            {/* Paint Finish Swatches */}
            <div className="flex items-center gap-1.5">
              {vehicle.availableFinishes.map((swatch) => {
                const active = selectedFinish.id === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    title={swatch.name}
                    aria-label={`Paint colour ${swatch.name}`}
                    onClick={() => setSelectedFinish(swatch)}
                    style={{ backgroundColor: swatch.hex }}
                    className={`h-6 w-6 rounded-full border transition-transform ${
                      active
                        ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/45'
                        : 'border-white/25 hover:scale-105'
                    }`}
                  />
                );
              })}
              <span className="ml-1 hidden text-xs text-white/55 xl:inline">
                {selectedFinish.name}
              </span>
            </div>

            <div className="hidden h-5 w-px bg-white/12 lg:block" />

            {/* Load Custom GLB / GLTF */}
            <div className="flex items-center gap-2">
              {customGlbUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setCustomGlbUrl(null);
                    setCustomGlbName(null);
                  }}
                  className="text-[11px] text-[#FF9D42] underline-offset-2 hover:underline whitespace-nowrap"
                >
                  Restore Demo
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white/85 whitespace-nowrap transition-colors hover:border-[#00F0FF]/60 hover:text-[#00F0FF]"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Load GLB/GLTF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
