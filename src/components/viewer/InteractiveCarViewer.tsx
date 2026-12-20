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
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Expand,
  Eye,
  List,
  Maximize2,
  Minimize2,
  Palette,
  RotateCcw,
  Scan,
  Sliders,
  Sun,
  Tag,
  Upload,
  X,
} from 'lucide-react';
import { COMPONENT_CATEGORIES, COMPONENT_LIST } from '../../data/components';
import type {
  CameraViewPreset,
  ComponentCategory,
  ComponentId,
  GraphicsQualityMode,
  InteriorColorType,
  PaintFinish,
  PaintFinishType,
  PartVisibilityState,
  ResolvedComponentInfo,
  SavedCarConfiguration,
  StudioLightingPreset,
  VehicleRecord,
  WheelStyleType,
} from '../../types/car';
import { resolveComponentInfo } from '../../utils/componentMapper';
import { probeWebGLCapabilities } from '../../utils/webgl';
import {
  CAMERA_PRESETS,
  CarScene,
  type CameraTargetRequest,
  type HoverPayload,
  type SceneModelStatus,
} from './CarScene';
import { ComponentInfoPanel } from './ComponentInfoPanel';

interface InteractiveCarViewerProps {
  vehicle: VehicleRecord;
  onClose?: () => void;
  embedded?: boolean;
  graphicsMode?: GraphicsQualityMode;
  onGraphicsModeChange?: (mode: GraphicsQualityMode) => void;
  initialConfig?: SavedCarConfiguration;
  onSaveConfig?: (
    vehicleId: string,
    config: Omit<SavedCarConfiguration, 'savedAt'>
  ) => void;
  isFavorite?: boolean;
  onToggleFavorite?: (vehicleId: string) => void;
}

const STUDIO_PRESETS: { id: StudioLightingPreset; label: string; desc: string }[] = [
  { id: 'dark-cinematic', label: 'Dark Cinematic', desc: 'Obsidian studio rim lighting' },
  {
    id: 'neutral-engineering',
    label: 'Neutral Engineering',
    desc: 'High-contrast CAD cyclorama',
  },
  { id: 'daylight-studio', label: 'Daylight Studio', desc: 'Natural skylight illumination' },
];

const FINISH_TYPES: { id: PaintFinishType; label: string }[] = [
  { id: 'metallic', label: 'Metallic' },
  { id: 'matte', label: 'Matte' },
  { id: 'gloss', label: 'Gloss' },
  { id: 'pearlescent', label: 'Pearl' },
];

const WHEEL_STYLES: { id: WheelStyleType; label: string }[] = [
  { id: 'y-spoke', label: 'Y-Spoke' },
  { id: 'aero-disc', label: 'Aero Disc' },
  { id: 'split-5', label: 'Split 5' },
];

const INTERIOR_OPTIONS: { id: InteriorColorType; label: string; hex: string }[] = [
  { id: 'obsidian', label: 'Obsidian', hex: '#1a1c22' },
  { id: 'cognac', label: 'Cognac', hex: '#6e3f22' },
  { id: 'slate', label: 'Slate', hex: '#38414e' },
  { id: 'crimson', label: 'Crimson', hex: '#5c1a22' },
];

const GRAPHICS_MODES: { id: GraphicsQualityMode; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'low', label: 'Low' },
  { id: 'high', label: 'High' },
];

const DEFAULT_VISIBILITY: PartVisibilityState = {
  exterior: true,
  engine: true,
  braking: true,
  interior: true,
};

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
          <p className="mt-1 text-xs text-white/50">
            Switch to 2D Inspection Mode using the top bar.
          </p>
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
  graphicsMode: controlledGraphicsMode,
  onGraphicsModeChange,
  initialConfig,
  onSaveConfig,
  isFavorite = false,
  onToggleFavorite,
}: InteractiveCarViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const webglProbe = useMemo(() => probeWebGLCapabilities(), []);
  const [localGraphicsMode, setLocalGraphicsMode] = useState<GraphicsQualityMode>('auto');
  const activeGraphicsMode = controlledGraphicsMode ?? localGraphicsMode;
  const setGraphicsMode = useCallback(
    (mode: GraphicsQualityMode) => {
      if (onGraphicsModeChange) onGraphicsModeChange(mode);
      else setLocalGraphicsMode(mode);
    },
    [onGraphicsModeChange]
  );

  const lowPerformanceMode =
    activeGraphicsMode === 'low' ||
    (activeGraphicsMode === 'auto' && webglProbe.isSoftwareGl);

  const [force2DFallback, setForce2DFallback] = useState(!webglProbe.supported);
  const [contextLost, setContextLost] = useState(false);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)');
    setIsTouchDevice(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsTouchDevice(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const [selectedFinish, setSelectedFinish] = useState<PaintFinish>(() => {
    const targetId = initialConfig?.finishId ?? vehicle.defaultFinishId;
    return (
      vehicle.availableFinishes.find((f) => f.id === targetId) ??
      vehicle.availableFinishes[0]
    );
  });

  const [paintFinishType, setPaintFinishType] = useState<PaintFinishType>(
    initialConfig?.paintFinishType ?? 'metallic'
  );
  const [wheelStyle, setWheelStyle] = useState<WheelStyleType>(
    initialConfig?.wheelStyle ?? 'y-spoke'
  );
  const [interiorColor, setInteriorColor] = useState<InteriorColorType>(
    initialConfig?.interiorColor ?? 'obsidian'
  );
  const [spoilerVisible, setSpoilerVisible] = useState<boolean>(
    initialConfig?.spoilerVisible ?? true
  );
  const [configSavedNotice, setConfigSavedNotice] = useState(false);
  const [studioTab, setStudioTab] = useState<'configurator' | 'studio'>('configurator');

  const [lightingPreset, setLightingPreset] = useState<StudioLightingPreset>(
    initialConfig?.lightingPreset ?? 'dark-cinematic'
  );
  const [partVisibility, setPartVisibility] =
    useState<PartVisibilityState>(DEFAULT_VISIBILITY);

  const [activeView, setActiveView] = useState<CameraViewPreset>('studio');
  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest>({
    position: CAMERA_PRESETS.studio.position,
    target: CAMERA_PRESETS.studio.target,
    nonce: 0,
  });

  const [showLabels, setShowLabels] = useState(false);
  const [cutawayMode, setCutawayMode] = useState(false);
  const [panelsOpen, setPanelsOpen] = useState(false);
  const [explodeIntensity, setExplodeIntensity] = useState(0);
  const [showExplodeControls, setShowExplodeControls] = useState(false);
  const [showStudioPanel, setShowStudioPanel] = useState(false);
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

  const [modelStatus, setModelStatus] = useState<SceneModelStatus>({
    mode: vehicle.model3d.mode,
    mappedCount: vehicle.model3d.supportsMeshRaycasting ? COMPONENT_LIST.length : 0,
    supportsExplodedView: Boolean(vehicle.model3d.supportsExplodedView),
    loading: false,
    progress: 100,
    error: null,
  });

  // Reset state cleanly if vehicle prop switches (restoring saved config if available)
  useEffect(() => {
    const targetId = initialConfig?.finishId ?? vehicle.defaultFinishId;
    const nextFinish =
      vehicle.availableFinishes.find((f) => f.id === targetId) ??
      vehicle.availableFinishes[0];
    setSelectedFinish(nextFinish);
    setPaintFinishType(initialConfig?.paintFinishType ?? 'metallic');
    setWheelStyle(initialConfig?.wheelStyle ?? 'y-spoke');
    setInteriorColor(initialConfig?.interiorColor ?? 'obsidian');
    setSpoilerVisible(initialConfig?.spoilerVisible ?? true);
    setLightingPreset(initialConfig?.lightingPreset ?? 'dark-cinematic');
    setSelectedId(null);
    setHovered(null);
    setCutawayMode(false);
    setPanelsOpen(false);
    setExplodeIntensity(0);
    setPartVisibility(DEFAULT_VISIBILITY);
    setActiveView('studio');
    setCameraRequest((prev) => ({
      position: CAMERA_PRESETS.studio.position,
      target: CAMERA_PRESETS.studio.target,
      nonce: prev.nonce + 1,
    }));
  }, [vehicle, initialConfig]);

  useEffect(() => {
    return () => {
      if (customGlbUrl) URL.revokeObjectURL(customGlbUrl);
    };
  }, [customGlbUrl]);

  // Keyboard shortcuts: H toggles bottom dock, Escape closes active drawer/panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
        return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (selectedId) setSelectedId(null);
        else if (showStudioPanel) setShowStudioPanel(false);
        else if (showExplodeControls) setShowExplodeControls(false);
        else if (partDrawerOpen) setPartDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, partDrawerOpen, showStudioPanel, showExplodeControls]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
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
      setExplodeIntensity(0);
    }
    const cfg = CAMERA_PRESETS[preset];
    setCameraRequest((prev) => ({
      position: cfg.position,
      target: cfg.target,
      nonce: prev.nonce + 1,
    }));
  }, []);

  const triggerExplode = useCallback((amount: number) => {
    setExplodeIntensity(amount);
    if (amount > 0.35) {
      // Smoothly pull camera slightly back so full exploded silhouette stays framed
      setCameraRequest((prev) => ({
        position: [6.4, 3.1, 6.2],
        target: [0, 0.72, 0],
        nonce: prev.nonce + 1,
      }));
    }
  }, []);

  const resetConfiguration = useCallback(() => {
    const defaultFinish =
      vehicle.availableFinishes.find((f) => f.id === vehicle.defaultFinishId) ??
      vehicle.availableFinishes[0];
    setSelectedFinish(defaultFinish);
    setPaintFinishType('metallic');
    setWheelStyle('y-spoke');
    setInteriorColor('obsidian');
    setSpoilerVisible(true);
    setLightingPreset('dark-cinematic');
    setPartVisibility(DEFAULT_VISIBILITY);
    setCutawayMode(false);
    setPanelsOpen(false);
    setShowLabels(false);
    setExplodeIntensity(0);
    setSelectedId(null);
    setActiveView('studio');
    setCameraRequest((prev) => ({
      position: CAMERA_PRESETS.studio.position,
      target: CAMERA_PRESETS.studio.target,
      nonce: prev.nonce + 1,
    }));
  }, [vehicle]);

  const handleSaveCurrentConfig = useCallback(() => {
    if (!onSaveConfig) return;
    onSaveConfig(vehicle.id, {
      finishId: selectedFinish.id,
      paintFinishType,
      wheelStyle,
      interiorColor,
      spoilerVisible,
      lightingPreset,
    });
    setConfigSavedNotice(true);
    window.setTimeout(() => setConfigSavedNotice(false), 2200);
  }, [
    onSaveConfig,
    vehicle.id,
    selectedFinish.id,
    paintFinishType,
    wheelStyle,
    interiorColor,
    spoilerVisible,
    lightingPreset,
  ]);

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
    if (comp.requiresCutaway) setCutawayMode(true);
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
    setExplodeIntensity(0);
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
  const explodeSupported = modelStatus.supportsExplodedView && !isFallbackView;
  const customizationSupported =
    !isFallbackView &&
    !customGlbUrl &&
    Boolean(vehicle.model3d.supportsCustomization) &&
    modelStatus.mode === 'procedural-multi-mesh';

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-[#050507] text-white ${
        embedded
          ? 'h-[min(78vh,740px)] rounded-xl border border-white/10'
          : 'fixed inset-0 z-50 h-screen'
      }`}
    >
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

      {/* ═══════════════ 3D CANVAS (touch-none prevents accidental page scroll) ═══════════════ */}
      {isFallbackView ? (
        <div className="flex h-full w-full flex-col items-center justify-center overflow-y-auto bg-[#07080b] p-5 pt-20 pb-24">
          <div className="w-full max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-2xl font-semibold text-white">
                  {vehicle.brand} {vehicle.name} — 2D Inspection View
                </h3>
                <p className="mt-1 text-sm text-white/60">
                  WebGL is unavailable or paused. Select any assembly below to inspect verified specifications.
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
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex flex-wrap gap-2">
                {[
                  'engine',
                  'brake_discs',
                  'brake_calipers',
                  'wheels',
                  'spoiler',
                  'steering_wheel',
                ].map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      handleSelectComponent(id as ComponentId, 'hotspot-fallback')
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedId === id
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-white/25 bg-black/75 text-white/90 hover:border-[#00F0FF] hover:text-[#00F0FF]'
                    }`}
                  >
                    {COMPONENT_LIST.find((c) => c.id === id)?.name}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="h-full w-full touch-none">
          <ViewerErrorBoundary>
            <Canvas
              shadows={!webglProbe.isSoftwareGl && !lowPerformanceMode}
              dpr={lowPerformanceMode ? 1 : [1, 2]}
              camera={{
                position: CAMERA_PRESETS.studio.position,
                fov: 38,
                near: 0.1,
                far: 90,
              }}
              gl={{
                antialias: !lowPerformanceMode,
                powerPreference: lowPerformanceMode ? 'low-power' : 'high-performance',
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
                paintFinishType={paintFinishType}
                wheelStyle={wheelStyle}
                interiorColor={interiorColor}
                spoilerVisible={spoilerVisible}
                lightingPreset={lightingPreset}
                cutawayMode={cutawayMode}
                panelsOpen={panelsOpen}
                explodeIntensity={explodeIntensity}
                partVisibility={partVisibility}
                showLabels={showLabels}
                isSoftwareGl={webglProbe.isSoftwareGl}
                lowPerformanceMode={lowPerformanceMode}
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
        </div>
      )}

      {/* Model loading overlay with live progress bar */}
      {modelStatus.loading && (
        <div className="pointer-events-none absolute inset-0 z-40 flex items-center justify-center bg-[#050507]/88">
          <div className="flex w-64 flex-col items-center gap-3 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/15 border-t-[#00F0FF]" />
            <div className="text-sm font-medium text-white">
              Loading 3D model… {modelStatus.progress}%
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
              <div
                style={{ width: `${modelStatus.progress}%` }}
                className="h-full bg-[#00F0FF] transition-all duration-150"
              />
            </div>
            {customGlbName && (
              <div className="font-mono-tech text-xs text-white/50">{customGlbName}</div>
            )}
          </div>
        </div>
      )}

      {/* Top Overlay Header (responsive & touch-friendly >= 40px targets) */}
      <div className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 p-3 sm:gap-4 sm:p-5">
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Back to showroom"
              className="flex h-10 items-center gap-1.5 rounded-lg border border-white/14 bg-[#0d0f14]/94 px-3 text-sm font-medium text-white/88 transition-colors hover:border-white/30 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline whitespace-nowrap">Back</span>
            </button>
          )}
          <div className="rounded-lg border border-white/12 bg-[#0d0f14]/92 px-3 py-1.5 sm:px-3.5 sm:py-2">
            <div className="flex items-center gap-1.5 text-[10px] text-white/55 sm:text-[11px]">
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
            <h2 className="font-display text-sm font-semibold leading-tight text-white sm:text-lg">
              {vehicle.name}
            </h2>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(vehicle.id)}
              aria-label={isFavorite ? 'Remove from garage' : 'Save to garage'}
              title={isFavorite ? 'Saved in Garage' : 'Save to Garage'}
              className={`flex h-10 w-10 items-center justify-center rounded-lg border transition-colors ${
                isFavorite
                  ? 'border-[#00F0FF]/60 bg-[#00F0FF]/16 text-[#00F0FF]'
                  : 'border-white/14 bg-[#0d0f14]/94 text-white/80 hover:border-white/30 hover:text-white'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isFavorite ? 'fill-[#00F0FF]' : ''}`} />
            </button>
          )}

          <button
            type="button"
            onClick={() => setPartDrawerOpen((p) => !p)}
            aria-label="Open parts directory"
            className={`flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
              partDrawerOpen
                ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Parts (32)</span>
          </button>

          {!isFallbackView && (
            <>
              <button
                type="button"
                onClick={() => {
                  setShowExplodeControls((p) => !p);
                  setShowStudioPanel(false);
                }}
                className={`flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
                  showExplodeControls || explodeIntensity > 0
                    ? 'border-[#FF6B00] bg-[#FF6B00]/22 text-[#FF9D42]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
                }`}
              >
                <Expand className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Explode</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowStudioPanel((p) => !p);
                  setShowExplodeControls(false);
                }}
                className={`flex h-10 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap transition-colors sm:px-3 ${
                  showStudioPanel
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
                }`}
              >
                <Sliders className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Configure</span>
              </button>

              <button
                type="button"
                onClick={() => setCutawayMode((p) => !p)}
                className={`hidden h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors lg:flex ${
                  cutawayMode
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
                }`}
              >
                <Scan className="h-3.5 w-3.5" />
                <span>X-Ray</span>
              </button>

              <button
                type="button"
                onClick={() => setPanelsOpen((p) => !p)}
                className={`hidden h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors lg:flex ${
                  panelsOpen
                    ? 'border-[#FF6B00] bg-[#FF6B00]/22 text-[#FF9D42]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
                }`}
              >
                <DoorOpen className="h-3.5 w-3.5" />
                <span>{panelsOpen ? 'Close Panels' : 'Open Panels'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowLabels((p) => !p)}
                className={`hidden h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors xl:flex ${
                  showLabels
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
                }`}
              >
                <Tag className="h-3.5 w-3.5" />
                <span>Labels</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => setForce2DFallback((p) => !p)}
            title="Toggle 2D fallback view"
            className="hidden h-10 items-center gap-1.5 rounded-lg border border-white/14 bg-[#0d0f14]/94 px-3 text-xs font-medium text-white/80 whitespace-nowrap transition-colors hover:border-white/30 hover:text-white sm:flex"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>{isFallbackView ? '3D' : '2D'}</span>
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/14 bg-[#0d0f14]/94 text-white/88 transition-colors hover:border-white/30 hover:text-white"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4" />
            ) : (
              <Maximize2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {/* ═══════════════ EXPLODED VIEW CONTROL POPOVER ═══════════════ */}
      {showExplodeControls && !isFallbackView && (
        <div className="animate-fade-fast fixed right-3 top-16 z-30 w-[min(300px,calc(100vw-1.5rem))] rounded-xl border border-white/14 bg-[#0d0f14]/96 p-4 shadow-2xl sm:right-5 sm:top-20">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">
                Exploded View
              </h3>
              <p className="text-[11px] text-white/50">
                Exterior · Engine · Braking · Interior
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowExplodeControls(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-white/55 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {!explodeSupported ? (
            <div className="mt-3 rounded-lg border border-[#FF9D42]/30 bg-[#1a130c] p-3 text-xs leading-relaxed text-[#ffd7b0]">
              This model does not contain separately named sub-meshes. Exploded inspection is unavailable for fused single-mesh models. Load a multi-part GLB or switch to <strong>GT-R8 Apex</strong> or <strong>Volta E-RS</strong>.
            </div>
          ) : (
            <div className="mt-3.5 space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => triggerExplode(1)}
                  className={`min-h-[38px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    explodeIntensity >= 0.9
                      ? 'bg-[#FF6B00] text-white'
                      : 'border border-white/15 bg-white/6 text-white hover:border-[#FF6B00]'
                  }`}
                >
                  Explode
                </button>
                <button
                  type="button"
                  onClick={() => triggerExplode(0)}
                  className={`min-h-[38px] rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                    explodeIntensity === 0
                      ? 'bg-white text-[#070709]'
                      : 'border border-white/15 bg-white/6 text-white hover:border-white/40'
                  }`}
                >
                  Assemble
                </button>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="text-white/60">Explosion Intensity</span>
                  <span className="font-mono-tech font-medium text-[#00F0FF]">
                    {Math.round(explodeIntensity * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.01}
                  value={explodeIntensity}
                  onChange={(e) => setExplodeIntensity(parseFloat(e.target.value))}
                  aria-label="Explosion intensity"
                  className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15 accent-[#FF6B00]"
                />
              </div>

              <button
                type="button"
                onClick={() => {
                  setExplodeIntensity(0);
                  applyCameraPreset('studio');
                }}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/12 py-2 text-xs text-white/75 transition-colors hover:border-white/30 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset Assembly</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ═══════════════ 3D CONFIGURATOR & STUDIO POPOVER ═══════════════ */}
      {showStudioPanel && !isFallbackView && (
        <div className="animate-fade-fast fixed right-3 top-16 z-30 max-h-[76vh] w-[min(324px,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-white/14 bg-[#0d0f14]/97 p-4 shadow-2xl sm:right-5 sm:top-20">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              {studioTab === 'configurator' ? (
                <Palette className="h-4 w-4 text-[#00F0FF]" />
              ) : (
                <Sun className="h-4 w-4 text-[#00F0FF]" />
              )}
              <h3 className="font-display text-sm font-semibold text-white">
                {studioTab === 'configurator' ? '3D Configurator' : 'Studio & Quality'}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowStudioPanel(false)}
              className="flex h-7 w-7 items-center justify-center rounded-md text-white/55 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-white/[0.05] p-1">
            <button
              type="button"
              onClick={() => setStudioTab('configurator')}
              className={`min-h-[32px] rounded-md text-xs font-medium transition-colors ${
                studioTab === 'configurator'
                  ? 'bg-white text-[#070709]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Configurator
            </button>
            <button
              type="button"
              onClick={() => setStudioTab('studio')}
              className={`min-h-[32px] rounded-md text-xs font-medium transition-colors ${
                studioTab === 'studio'
                  ? 'bg-white text-[#070709]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Studio & GPU
            </button>
          </div>

          {studioTab === 'configurator' ? (
            <div className="mt-4 space-y-4">
              {!customizationSupported && (
                <div className="rounded-lg border border-[#FF9D42]/30 bg-[#1a130c] p-2.5 text-[11px] leading-relaxed text-[#ffd7b0]">
                  {customGlbUrl
                    ? 'Custom imported GLB models do not expose standardized paint, wheel, or trim groups. Controls are disabled so no changes are faked.'
                    : 'This fallback vehicle model is single-mesh. Wheel swaps, interior trim, and spoiler toggles require GT-R8 Apex or Volta E-RS.'}
                </div>
              )}

              {/* Paint Surface Finish */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-white/55">
                  Paint Surface Finish
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {FINISH_TYPES.map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      disabled={!customizationSupported}
                      onClick={() => setPaintFinishType(ft.id)}
                      className={`min-h-[34px] rounded-md border px-1.5 text-[11px] font-medium transition-colors ${
                        paintFinishType === ft.id
                          ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                          : 'border-white/12 text-white/70 hover:border-white/30'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Paint Colour */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-white/55">Body Colour</span>
                  <span className="text-[11px] text-white/75">{selectedFinish.name}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {vehicle.availableFinishes.map((swatch) => (
                    <button
                      key={swatch.id}
                      type="button"
                      disabled={!customizationSupported}
                      onClick={() => setSelectedFinish(swatch)}
                      title={swatch.name}
                      style={{ backgroundColor: swatch.hex }}
                      className={`h-7 w-7 rounded-full border transition-transform ${
                        selectedFinish.id === swatch.id
                          ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/45'
                          : 'border-white/25 hover:scale-105'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    />
                  ))}
                </div>
              </div>

              {/* Wheel Style */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-white/55">
                  Wheel & Rim Design
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {WHEEL_STYLES.map((ws) => (
                    <button
                      key={ws.id}
                      type="button"
                      disabled={!customizationSupported}
                      onClick={() => setWheelStyle(ws.id)}
                      className={`min-h-[34px] rounded-md border px-2 text-[11px] font-medium transition-colors ${
                        wheelStyle === ws.id
                          ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                          : 'border-white/12 text-white/70 hover:border-white/30'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {ws.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Interior Trim Colour */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-white/55">
                  Interior Upholstery
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {INTERIOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!customizationSupported}
                      onClick={() => setInteriorColor(opt.id)}
                      className={`flex flex-col items-center gap-1 rounded-lg border py-2 text-[10px] font-medium transition-colors ${
                        interiorColor === opt.id
                          ? 'border-[#00F0FF] bg-[#00F0FF]/12 text-white'
                          : 'border-white/12 text-white/65 hover:border-white/30'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      <span
                        style={{ backgroundColor: opt.hex }}
                        className="h-4 w-4 rounded-full border border-white/25"
                      />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Rear Aero Wing Toggle */}
              <div className="flex items-center justify-between rounded-lg border border-white/10 bg-white/[0.03] px-3 py-2.5">
                <div>
                  <div className="text-xs font-medium text-white">Rear Aero Spoiler</div>
                  <div className="text-[10px] text-white/45">
                    Swan-neck carbon wing assembly
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!customizationSupported}
                  onClick={() => setSpoilerVisible((p) => !p)}
                  className={`min-h-[30px] rounded-md border px-2.5 text-[11px] font-medium transition-colors ${
                    spoilerVisible
                      ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                      : 'border-white/15 text-white/60'
                  } disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  {spoilerVisible ? 'Installed' : 'Removed'}
                </button>
              </div>

              <div className="flex gap-2 pt-1">
                {onSaveConfig && (
                  <button
                    type="button"
                    disabled={!customizationSupported}
                    onClick={handleSaveCurrentConfig}
                    className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#00F0FF] px-3 text-xs font-semibold text-[#070709] transition-colors hover:bg-[#5ef6ff] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    {configSavedNotice ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Saved to Garage</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>Save Build</span>
                      </>
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetConfiguration}
                  title="Reset configuration"
                  className="flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg border border-white/15 px-3 text-xs font-medium text-white/85 transition-colors hover:border-[#00F0FF] hover:text-[#00F0FF]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Studio Lighting Presets */}
              <div>
                <div className="mb-2 text-xs font-medium text-white/55">
                  Lighting Environment
                </div>
                <div className="space-y-1.5">
                  {STUDIO_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setLightingPreset(preset.id)}
                      className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left transition-colors ${
                        lightingPreset === preset.id
                          ? 'border-[#00F0FF] bg-[#00F0FF]/14 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      <div>
                        <div className="text-xs font-medium">{preset.label}</div>
                        <div className="text-[10px] text-white/45">{preset.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Graphics Quality (Low-End GPU Support) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-white/55">Graphics Quality</span>
                  <span className="font-mono-tech text-[10px] text-white/45">
                    {lowPerformanceMode ? 'Low-End Active' : 'Standard DPR'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {GRAPHICS_MODES.map((gm) => (
                    <button
                      key={gm.id}
                      type="button"
                      onClick={() => setGraphicsMode(gm.id)}
                      className={`min-h-[34px] rounded-md border text-xs font-medium transition-colors ${
                        activeGraphicsMode === gm.id
                          ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                          : 'border-white/12 text-white/70 hover:border-white/30'
                      }`}
                    >
                      {gm.label}
                    </button>
                  ))}
                </div>
                <p className="mt-1.5 text-[10px] leading-relaxed text-white/45">
                  Low mode locks DPR to 1, disables dynamic shadows, and reduces reflection resolution for smoother frame rates on older GPUs (e.g. GT 610 / Intel Core i3).
                </p>
              </div>

              {/* Part Visibility Toggles */}
              <div>
                <div className="mb-2 text-xs font-medium text-white/55">
                  Assembly Visibility
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      ['exterior', 'Exterior'],
                      ['engine', 'Engine'],
                      ['braking', 'Braking'],
                      ['interior', 'Interior'],
                    ] as const
                  ).map(([key, label]) => {
                    const active = partVisibility[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          setPartVisibility((prev) => ({ ...prev, [key]: !prev[key] }))
                        }
                        className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? 'border-white/25 bg-white/12 text-white'
                            : 'border-white/10 bg-transparent text-white/40 line-through'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quick Mode Switches */}
              <div>
                <div className="mb-2 text-xs font-medium text-white/55">Display Modes</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCutawayMode((p) => !p)}
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      cutawayMode
                        ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                        : 'border-white/12 text-white/75 hover:border-white/30'
                    }`}
                  >
                    X-Ray Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setPanelsOpen((p) => !p)}
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      panelsOpen
                        ? 'border-[#FF6B00] bg-[#FF6B00]/22 text-[#FF9D42]'
                        : 'border-white/12 text-white/75 hover:border-white/30'
                    }`}
                  >
                    {panelsOpen ? 'Close Panels' : 'Open Panels'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowLabels((p) => !p)}
                    className={`min-h-[36px] rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                      showLabels
                        ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                        : 'border-white/12 text-white/75 hover:border-white/30'
                    }`}
                  >
                    Part Labels
                  </button>
                  <button
                    type="button"
                    onClick={() => setForce2DFallback((p) => !p)}
                    className="min-h-[36px] rounded-lg border border-white/12 px-2.5 py-1.5 text-xs font-medium text-white/75 hover:border-white/30"
                  >
                    2D View
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Hotspot Fallback Banner */}
      {modelStatus.mode.includes('fallback') && !isFallbackView && (
        <div className="pointer-events-none fixed left-3 top-16 z-20 max-w-xs rounded-lg border border-[#FF9D42]/30 bg-[#18120c]/92 px-3.5 py-2 text-xs leading-relaxed text-[#ffd7b0] sm:left-5 sm:top-20">
          Single-mesh model detected. Showing calibrated{' '}
          <strong className="font-semibold text-white">hotspot fallback anchors</strong>{' '}
          instead of mesh raycasting or exploded view.
        </div>
      )}

      {/* Error Toast */}
      {modelStatus.error && (
        <div className="fixed left-1/2 top-20 z-40 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-lg border border-[#FF6B00]/40 bg-[#1c100a]/95 px-4 py-2 text-xs text-[#ffd2b5]">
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

      {/* Desktop Cursor-following Hover Tooltip (suppressed on touch devices!) */}
      {hovered && hoveredInfo && !isTouchDevice && !isFallbackView && (
        <div
          style={{
            transform: `translate3d(${Math.min(
              hovered.screenX + 18,
              window.innerWidth - 260
            )}px, ${Math.min(hovered.screenY + 18, window.innerHeight - 160)}px, 0)`,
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

      {/* Left Collapsible Component Directory Drawer */}
      {partDrawerOpen && (
        <aside className="fixed bottom-24 left-3 top-16 z-30 flex w-[min(290px,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-xl border border-white/14 bg-[#0d0f14]/97 text-white shadow-2xl sm:left-4 sm:top-20">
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
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/10 text-white/60 hover:text-white"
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
                className={`shrink-0 rounded-md px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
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
                    handleFocusComponent(resolveComponentInfo(comp.id, vehicle, src));
                    if (isTouchDevice) setPartDrawerOpen(false);
                  }}
                  className={`flex min-h-[44px] w-full items-center justify-between rounded-lg px-2.5 py-2 text-left transition-colors ${
                    isSelected
                      ? 'bg-[#FF6B00]/18 text-white'
                      : 'text-white/75 hover:bg-white/6 hover:text-white'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">{comp.name}</div>
                    <div className="truncate text-[10px] text-white/45">
                      {comp.category}
                    </div>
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

      {/* Selected Component Info Panel (responsive bottom sheet on mobile) */}
      {selectedInfo && (
        <ComponentInfoPanel
          key={selectedInfo.id}
          component={selectedInfo}
          onClose={() => setSelectedId(null)}
          onFocusCamera={handleFocusComponent}
        />
      )}

      {/* ═══════════════ RESPONSIVE COLLAPSIBLE BOTTOM CONTROL DOCK ═══════════════ */}
      {!isFallbackView && (
        <div
          className={`fixed bottom-3 left-1/2 z-30 flex w-[min(1040px,96vw)] -translate-x-1/2 flex-col items-center transition-transform duration-200 sm:bottom-4 ${
            dockCollapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={() => setDockCollapsed((prev) => !prev)}
            className="mb-1 flex items-center gap-1.5 rounded-t-lg border border-b-0 border-white/14 bg-[#0d0f14]/94 px-3 py-1 text-[11px] font-medium text-white/75 transition-colors hover:text-white"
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

          <div className="flex w-full flex-col gap-2.5 rounded-xl border border-white/14 bg-[#0d0f14]/95 px-3 py-2.5 shadow-2xl md:flex-row md:items-center md:justify-between md:gap-3 md:px-4">
            {/* Scrollable touch-friendly Camera View Presets */}
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5 md:pb-0">
              {(Object.keys(CAMERA_PRESETS) as CameraViewPreset[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => applyCameraPreset(key)}
                  className={`min-h-[34px] shrink-0 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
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
                className="ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/12 text-white/65 transition-colors hover:border-white/30 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden h-5 w-px bg-white/12 md:block" />

            {/* Paint Finish Swatches + GLB Import Row */}
            <div className="flex items-center justify-between gap-3">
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
                      className={`h-7 w-7 shrink-0 rounded-full border transition-transform sm:h-6 sm:w-6 ${
                        active
                          ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/45'
                          : 'border-white/25 hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>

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
                  className="flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white/88 whitespace-nowrap transition-colors hover:border-[#00F0FF]/60 hover:text-[#00F0FF]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>GLB/GLTF</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
