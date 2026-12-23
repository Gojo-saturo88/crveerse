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
  Orbit,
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
import {
  selectPrimaryModelFile,
  type CustomModelRequest,
} from '../../three/modelLoader';
import type {
  BodyKitType,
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
  WheelFinishType,
  WheelStyleType,
  WindowTintType,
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
  initialFinishId?: string;
  initialCustomHex?: string | null;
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
    id: 'obsidian-spotlight',
    label: 'Obsidian Spotlight',
    desc: 'Overhead key spot & cyan/orange accents',
  },
  {
    id: 'neutral-engineering',
    label: 'Neutral Engineering',
    desc: 'High-contrast CAD cyclorama',
  },
  { id: 'daylight-studio', label: 'Daylight Studio', desc: 'Natural skylight illumination' },
];

const BODY_KIT_OPTIONS: { id: BodyKitType; label: string; desc: string }[] = [
  { id: 'stock', label: 'Stock', desc: 'Factory silhouette' },
  { id: 'aero-carbon', label: 'Aero Carbon', desc: 'Splitter, skirts & strakes' },
  { id: 'track-pack', label: 'Track Pack', desc: 'Canards, blades & GT wing' },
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

const WHEEL_FINISH_OPTIONS: { id: WheelFinishType; label: string; hex: string }[] = [
  { id: 'gunmetal', label: 'Gunmetal', hex: '#4b525e' },
  { id: 'silver', label: 'Silver', hex: '#cfd6df' },
  { id: 'gloss-black', label: 'Black', hex: '#14171c' },
  { id: 'bronze', label: 'Bronze', hex: '#8f6b43' },
];

const CALIPER_SWATCHES: { name: string; hex: string }[] = [
  { name: 'Circuit Orange', hex: '#e65a00' },
  { name: 'Racing Red', hex: '#d91f26' },
  { name: 'Speed Yellow', hex: '#e6b800' },
  { name: 'Electric Cyan', hex: '#00c4d4' },
  { name: 'Acid Green', hex: '#52c41a' },
  { name: 'Titanium Grey', hex: '#6c7582' },
];

const WINDOW_TINT_OPTIONS: { id: WindowTintType; label: string }[] = [
  { id: 'clear', label: 'Clear' },
  { id: 'smoked', label: 'Smoked' },
  { id: 'limo', label: 'Dark' },
];

const INTERIOR_OPTIONS: { id: InteriorColorType; label: string; hex: string }[] = [
  { id: 'obsidian', label: 'Obsidian', hex: '#1a1c22' },
  { id: 'cognac', label: 'Cognac', hex: '#7a4424' },
  { id: 'slate', label: 'Slate', hex: '#434f61' },
  { id: 'crimson', label: 'Crimson', hex: '#741e29' },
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
  initialFinishId,
  initialCustomHex = null,
  onSaveConfig,
  isFavorite = false,
  onToggleFavorite,
}: InteractiveCarViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastVehicleIdRef = useRef<string>(vehicle.id);
  const toastTimerRef = useRef<number | null>(null);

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
    const targetId = initialFinishId ?? initialConfig?.finishId ?? vehicle.defaultFinishId;
    return (
      vehicle.availableFinishes.find((f) => f.id === targetId) ??
      vehicle.availableFinishes[0]
    );
  });

  const [customPaintHex, setCustomPaintHex] = useState<string | null>(
    initialCustomHex ?? initialConfig?.customPaintHex ?? null
  );
  const [hexDraft, setHexDraft] = useState<string>(
    (initialCustomHex ?? initialConfig?.customPaintHex ?? selectedFinish.hex).toUpperCase()
  );

  const [paintFinishType, setPaintFinishType] = useState<PaintFinishType>(
    initialConfig?.paintFinishType ?? 'metallic'
  );
  const [wheelStyle, setWheelStyle] = useState<WheelStyleType>(
    initialConfig?.wheelStyle ?? 'y-spoke'
  );
  const [wheelFinish, setWheelFinish] = useState<WheelFinishType>(
    initialConfig?.wheelFinish ?? 'gunmetal'
  );
  const [caliperColor, setCaliperColor] = useState<string>(
    initialConfig?.caliperColor ?? '#e65a00'
  );
  const [windowTint, setWindowTint] = useState<WindowTintType>(
    initialConfig?.windowTint ?? 'smoked'
  );
  const [interiorColor, setInteriorColor] = useState<InteriorColorType>(
    initialConfig?.interiorColor ?? 'obsidian'
  );
  const [spoilerVisible, setSpoilerVisible] = useState<boolean>(
    initialConfig?.spoilerVisible ?? true
  );
  const [bodyKit, setBodyKit] = useState<BodyKitType>(
    initialConfig?.bodyKit ?? 'stock'
  );
  const [configSavedNotice, setConfigSavedNotice] = useState(false);
  const [statusToast, setStatusToast] = useState<string | null>(null);
  const [studioTab, setStudioTab] = useState<'configurator' | 'studio'>('configurator');

  const showToast = useCallback((message: string) => {
    setStatusToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setStatusToast(null), 1900);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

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
  const [cinematicOrbit, setCinematicOrbit] = useState(false);
  const [cutawayMode, setCutawayMode] = useState(false);
  const [panelsOpen, setPanelsOpen] = useState(false);
  const [explodeIntensity, setExplodeIntensity] = useState(0);
  const [showExplodeControls, setShowExplodeControls] = useState(false);
  const [showStudioPanel, setShowStudioPanel] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [partDrawerOpen, setPartDrawerOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ComponentCategory | 'All'>('All');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);

  const [hovered, setHovered] = useState<HoverPayload | null>(null);
  const [selectedId, setSelectedId] = useState<ComponentId | null>(null);
  const [selectedMeta, setSelectedMeta] = useState<{
    sourceMode: 'raycast-mesh' | 'hotspot-fallback';
    matchedMeshName?: string;
  }>({
    sourceMode: vehicle.model3d.supportsMeshRaycasting ? 'raycast-mesh' : 'hotspot-fallback',
  });

  const [customModelRequest, setCustomModelRequest] = useState<CustomModelRequest | null>(null);

  const [modelStatus, setModelStatus] = useState<SceneModelStatus>({
    mode: vehicle.model3d.mode,
    mappedCount: vehicle.model3d.supportsMeshRaycasting ? COMPONENT_LIST.length : 0,
    supportsExplodedView: Boolean(vehicle.model3d.supportsExplodedView),
    loading: false,
    progress: 100,
    error: null,
    diagnostics: null,
  });

  // Reset state cleanly ONLY when switching to a different vehicle (never on Save Build!)
  useEffect(() => {
    if (lastVehicleIdRef.current === vehicle.id) return;
    lastVehicleIdRef.current = vehicle.id;

    const targetId = initialFinishId ?? initialConfig?.finishId ?? vehicle.defaultFinishId;
    const nextFinish =
      vehicle.availableFinishes.find((f) => f.id === targetId) ??
      vehicle.availableFinishes[0];
    const nextCustomHex = initialCustomHex ?? initialConfig?.customPaintHex ?? null;

    setSelectedFinish(nextFinish);
    setCustomPaintHex(nextCustomHex);
    setHexDraft((nextCustomHex ?? nextFinish.hex).toUpperCase());
    setPaintFinishType(initialConfig?.paintFinishType ?? 'metallic');
    setWheelStyle(initialConfig?.wheelStyle ?? 'y-spoke');
    setWheelFinish(initialConfig?.wheelFinish ?? 'gunmetal');
    setCaliperColor(initialConfig?.caliperColor ?? '#e65a00');
    setWindowTint(initialConfig?.windowTint ?? 'smoked');
    setInteriorColor(initialConfig?.interiorColor ?? 'obsidian');
    setSpoilerVisible(initialConfig?.spoilerVisible ?? true);
    setBodyKit(initialConfig?.bodyKit ?? 'stock');
    setLightingPreset(initialConfig?.lightingPreset ?? 'dark-cinematic');
    setSelectedId(null);
    setHovered(null);
    setCutawayMode(false);
    setPanelsOpen(false);
    setExplodeIntensity(0);
    setCinematicOrbit(false);
    setPartVisibility(DEFAULT_VISIBILITY);
    setActiveView('studio');
    setCameraRequest((prev) => ({
      position: CAMERA_PRESETS.studio.position,
      target: CAMERA_PRESETS.studio.target,
      nonce: prev.nonce + 1,
    }));
  }, [vehicle, initialConfig, initialFinishId, initialCustomHex]);

  // Keyboard shortcuts: C Paint & Style, O Orbit turntable, R reset camera, H dock, Esc close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
        return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      } else if (e.key === 'c' || e.key === 'C') {
        setStudioTab('configurator');
        setShowStudioPanel((prev) => !prev);
        setShowExplodeControls(false);
      } else if (e.key === 'o' || e.key === 'O') {
        setCinematicOrbit((prev) => {
          showToast(prev ? 'Cinematic orbit paused' : 'Cinematic orbit enabled');
          return !prev;
        });
      } else if (e.key === 'r' || e.key === 'R') {
        setActiveView('studio');
        setCinematicOrbit(false);
        setCameraRequest((prev) => ({
          position: CAMERA_PRESETS.studio.position,
          target: CAMERA_PRESETS.studio.target,
          nonce: prev.nonce + 1,
        }));
      } else if (e.key === 'Escape') {
        if (selectedId) setSelectedId(null);
        else if (showStudioPanel) setShowStudioPanel(false);
        else if (showExplodeControls) setShowExplodeControls(false);
        else if (partDrawerOpen) setPartDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedId, partDrawerOpen, showStudioPanel, showExplodeControls, showToast]);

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

  const activePaintHex = customPaintHex ?? selectedFinish.hex;
  const activePaintName = customPaintHex ? 'Custom Paint' : selectedFinish.name;

  const applyPresetSwatch = useCallback(
    (swatch: PaintFinish) => {
      setSelectedFinish(swatch);
      setCustomPaintHex(null);
      setHexDraft(swatch.hex.toUpperCase());
      showToast(`Paint: ${swatch.name}`);
    },
    [showToast]
  );

  const applyCustomHex = useCallback((hex: string) => {
    const normalized = hex.startsWith('#') ? hex : `#${hex}`;
    setHexDraft(normalized.toUpperCase());
    if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
      setCustomPaintHex(normalized.toLowerCase());
    }
  }, []);

  const resetConfiguration = useCallback(() => {
    const defaultFinish =
      vehicle.availableFinishes.find((f) => f.id === vehicle.defaultFinishId) ??
      vehicle.availableFinishes[0];
    setSelectedFinish(defaultFinish);
    setCustomPaintHex(null);
    setHexDraft(defaultFinish.hex.toUpperCase());
    setPaintFinishType('metallic');
    setWheelStyle('y-spoke');
    setWheelFinish('gunmetal');
    setCaliperColor('#e65a00');
    setWindowTint('smoked');
    setInteriorColor('obsidian');
    setSpoilerVisible(true);
    setBodyKit('stock');
    setLightingPreset('dark-cinematic');
    setPartVisibility(DEFAULT_VISIBILITY);
    setCutawayMode(false);
    setPanelsOpen(false);
    setShowLabels(false);
    setCinematicOrbit(false);
    setExplodeIntensity(0);
    setSelectedId(null);
    setActiveView('studio');
    setCameraRequest((prev) => ({
      position: CAMERA_PRESETS.studio.position,
      target: CAMERA_PRESETS.studio.target,
      nonce: prev.nonce + 1,
    }));
    showToast('Configuration reset');
  }, [vehicle, showToast]);

  const handleSaveCurrentConfig = useCallback(() => {
    if (!onSaveConfig) return;
    onSaveConfig(vehicle.id, {
      finishId: selectedFinish.id,
      customPaintHex: customPaintHex ?? undefined,
      paintFinishType,
      wheelStyle,
      wheelFinish,
      caliperColor,
      windowTint,
      interiorColor,
      spoilerVisible,
      bodyKit,
      lightingPreset,
    });
    setConfigSavedNotice(true);
    showToast('Build saved to My Garage');
    window.setTimeout(() => setConfigSavedNotice(false), 2200);
  }, [
    onSaveConfig,
    vehicle.id,
    selectedFinish.id,
    customPaintHex,
    paintFinishType,
    wheelStyle,
    wheelFinish,
    caliperColor,
    windowTint,
    interiorColor,
    spoilerVisible,
    bodyKit,
    lightingPreset,
    showToast,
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

  const handleModelFilesUpload = useCallback(
    (fileList: FileList | File[] | null) => {
      if (!fileList) return;
      const files = Array.from(fileList);
      if (files.length === 0) return;

      const primary = selectPrimaryModelFile(files);
      if (!primary) {
        setModelStatus((prev) => ({
          ...prev,
          error: 'Select or drop a .glb or .gltf file (include companion .bin and texture files for multi-file .gltf bundles).',
        }));
        return;
      }

      setCustomModelRequest({
        primaryFile: primary,
        files,
        displayName: primary.name,
        nonce: Date.now(),
      });
      setExplodeIntensity(0);
      setSelectedId(null);
      setHovered(null);
      setCinematicOrbit(false);
      showToast(`Loading ${primary.name}`);
    },
    [showToast]
  );

  const handleRestoreDemoRig = useCallback(() => {
    setCustomModelRequest(null);
    setExplodeIntensity(0);
    setSelectedId(null);
    setHovered(null);
    setCameraRequest((prev) => ({
      position: CAMERA_PRESETS.studio.position,
      target: CAMERA_PRESETS.studio.target,
      nonce: prev.nonce + 1,
    }));
    showToast('Restored built-in procedural rig');
  }, [showToast]);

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
      ? `External ${modelStatus.diagnostics?.format.toUpperCase() ?? 'GLB'} · ${modelStatus.mappedCount} mapped`
      : modelStatus.mode === 'external-glb-fallback'
        ? `External ${modelStatus.diagnostics?.format.toUpperCase() ?? 'GLB'} · Hotspot Mode`
        : modelStatus.mode === 'hotspot-fallback'
          ? 'Procedural Demo · Hotspot Mode'
          : 'Procedural Demo Rig · 32 Parts';

  const isFallbackView = force2DFallback || contextLost;
  const explodeSupported = modelStatus.supportsExplodedView && !isFallbackView;
  // Paint works on all showroom silhouettes AND any uploaded GLB/GLTF exposing named paint meshes
  const paintSupported =
    !isFallbackView &&
    (!customModelRequest || (modelStatus.glbPaintMeshCount ?? 0) > 0);
  // Trim/wheel/caliper/tint/spoiler/body-kit work on all built-in procedural silhouettes
  const trimCustomizationSupported = !isFallbackView && !customModelRequest;

  return (
    <div
      ref={containerRef}
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          if (!isDraggingFiles) setIsDraggingFiles(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsDraggingFiles(false);
        }
      }}
      onDrop={(e) => {
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          setIsDraggingFiles(false);
          handleModelFilesUpload(e.dataTransfer.files);
        }
      }}
      className={`relative w-full overflow-hidden bg-[#050507] text-white ${
        embedded
          ? 'h-[min(78vh,740px)] rounded-xl border border-white/10'
          : 'fixed inset-0 z-50 h-screen'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept=".glb,.gltf,.bin,.png,.jpg,.jpeg,.webp"
        className="hidden"
        onChange={(e) => {
          handleModelFilesUpload(e.target.files);
          e.target.value = '';
        }}
      />

      {isDraggingFiles && (
        <div className="pointer-events-none absolute inset-0 z-50 flex items-center justify-center bg-[#05070a]/88 p-6">
          <div className="flex max-w-md flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-[#00F0FF] bg-[#08131a]/95 px-8 py-10 text-center">
            <Upload className="h-9 w-9 text-[#00F0FF]" />
            <div className="font-display text-lg font-semibold text-white">
              Drop 3D Vehicle Model
            </div>
            <p className="text-xs leading-relaxed text-white/65">
              Supports single-file <span className="font-mono-tech text-[#00F0FF]">.glb</span> (including Draco/Meshopt) or multi-file{' '}
              <span className="font-mono-tech text-[#00F0FF]">.gltf</span> bundles dropped together with <span className="font-mono-tech">.bin</span> and texture images.
            </p>
          </div>
        </div>
      )}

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
              <div
                style={{
                  background: `radial-gradient(circle at 80% 25%, ${activePaintHex}44, transparent 58%)`,
                }}
                className="pointer-events-none absolute inset-0"
              />
              <div className="absolute right-4 top-4 flex items-center gap-2 rounded-lg border border-white/15 bg-black/75 px-3 py-1.5 backdrop-blur-md">
                <span
                  style={{ backgroundColor: activePaintHex }}
                  className="h-3.5 w-3.5 rounded-full border border-white/40"
                />
                <span className="text-xs font-medium text-white">{activePaintName}</span>
                <span className="font-mono-tech text-[10px] text-white/55">
                  {paintFinishType}
                </span>
              </div>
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
                customPaintHex={customPaintHex}
                paintFinishType={paintFinishType}
                wheelStyle={wheelStyle}
                wheelFinish={wheelFinish}
                caliperColor={caliperColor}
                windowTint={windowTint}
                interiorColor={interiorColor}
                spoilerVisible={spoilerVisible}
                bodyKit={bodyKit}
                lightingPreset={lightingPreset}
                cutawayMode={cutawayMode}
                panelsOpen={panelsOpen}
                explodeIntensity={explodeIntensity}
                partVisibility={partVisibility}
                showLabels={showLabels}
                cinematicOrbit={cinematicOrbit}
                isSoftwareGl={webglProbe.isSoftwareGl}
                lowPerformanceMode={lowPerformanceMode}
                customModelRequest={customModelRequest}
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
            {customModelRequest?.displayName && (
              <div className="font-mono-tech text-xs text-white/50">
                {customModelRequest.displayName}
              </div>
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
                  setStudioTab('configurator');
                  setShowStudioPanel((p) => !p);
                  setShowExplodeControls(false);
                }}
                className={`flex h-10 items-center gap-2 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                  showStudioPanel
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/90 hover:border-white/30'
                }`}
              >
                <span
                  style={{ backgroundColor: activePaintHex }}
                  className="h-3 w-3 shrink-0 rounded-full border border-white/40"
                />
                <span className="hidden sm:inline">Paint &amp; Style</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCinematicOrbit((p) => {
                    showToast(p ? 'Cinematic orbit paused' : 'Cinematic orbit enabled');
                    return !p;
                  });
                }}
                title="Toggle cinematic auto-orbit camera (O)"
                className={`hidden h-10 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium whitespace-nowrap transition-colors md:flex ${
                  cinematicOrbit
                    ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                    : 'border-white/14 bg-[#0d0f14]/94 text-white/88 hover:border-white/30'
                }`}
              >
                <Orbit className="h-3.5 w-3.5" />
                <span>Orbit</span>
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
        <div className="animate-fade-fast fixed right-3 top-16 z-30 max-h-[76vh] w-[min(340px,calc(100vw-1.5rem))] overflow-y-auto rounded-xl border border-white/14 bg-[#0b0d12]/96 p-4 shadow-2xl sm:right-5 sm:top-20">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              {studioTab === 'configurator' ? (
                <Palette className="h-4 w-4 text-[#00F0FF]" />
              ) : (
                <Sun className="h-4 w-4 text-[#00F0FF]" />
              )}
              <h3 className="font-display text-sm font-semibold text-white">
                {studioTab === 'configurator' ? 'Color & Style Studio' : 'Studio & Quality'}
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

          <div className="mt-3 grid grid-cols-2 gap-1 rounded-lg bg-white/[0.06] p-1">
            <button
              type="button"
              onClick={() => setStudioTab('configurator')}
              className={`min-h-[32px] rounded-md text-xs font-medium transition-colors ${
                studioTab === 'configurator'
                  ? 'bg-white text-[#070709]'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Paint &amp; Style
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
              Studio &amp; GPU
            </button>
          </div>

          {studioTab === 'configurator' ? (
            <div className="mt-4 space-y-4">
              {!paintSupported && (
                <div className="rounded-lg border border-[#FF9D42]/30 bg-[#1a130c]/90 p-2.5 text-[11px] leading-relaxed text-[#ffd7b0]">
                  This uploaded GLB did not expose named body/paint meshes (such as body, hood, or door), so automatic repainting is disabled.
                </div>
              )}

              {paintSupported && customModelRequest && (
                <div className="rounded-lg border border-[#00F0FF]/30 bg-[#08161b]/95 p-2.5 text-[11px] leading-relaxed text-[#b8f7ff]">
                  Matched {modelStatus.glbPaintMeshCount} paintable material(s) in your uploaded {modelStatus.diagnostics?.format.toUpperCase() ?? 'GLB'}. Trim, wheels, body kit, and spoiler toggles apply to built-in procedural rigs only.
                </div>
              )}

              {/* Body Colour Presets + Live Custom Color Wheel & Hex Input */}
              <div>
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-white/60">Body Paint Colour</span>
                  <span className="text-[11px] font-medium text-white">{activePaintName}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {vehicle.availableFinishes.map((swatch) => {
                    const active = !customPaintHex && selectedFinish.id === swatch.id;
                    return (
                      <button
                        key={swatch.id}
                        type="button"
                        disabled={!paintSupported}
                        onClick={() => applyPresetSwatch(swatch)}
                        title={`${swatch.name} (${swatch.hex})`}
                        style={{ backgroundColor: swatch.hex }}
                        className={`h-7 w-7 rounded-full border transition-transform ${
                          active
                            ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/50'
                            : 'border-white/30 hover:scale-105'
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      />
                    );
                  })}
                </div>

                {/* Live Custom Color Picker + Hex Code Field */}
                <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/12 bg-white/[0.04] p-2">
                  <label className="relative flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border border-white/25">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(activePaintHex) ? activePaintHex : '#00b8d4'}
                      disabled={!paintSupported}
                      onChange={(e) => applyCustomHex(e.target.value)}
                      aria-label="Pick custom body paint colour"
                      className="h-12 w-12 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                  <div className="min-w-0 flex-1">
                    <div className="text-[10px] text-white/45">Custom Hex Colour</div>
                    <input
                      type="text"
                      value={hexDraft}
                      disabled={!paintSupported}
                      maxLength={7}
                      onChange={(e) => applyCustomHex(e.target.value)}
                      onBlur={() => {
                        if (!/^#[0-9a-fA-F]{6}$/.test(hexDraft)) {
                          setHexDraft(activePaintHex.toUpperCase());
                        }
                      }}
                      placeholder="#00B8D4"
                      aria-label="Custom body paint hex code"
                      className="font-mono-tech w-full bg-transparent text-xs font-medium text-white outline-none disabled:opacity-40"
                    />
                  </div>
                  {customPaintHex && (
                    <button
                      type="button"
                      onClick={() => applyPresetSwatch(selectedFinish)}
                      className="rounded px-2 py-1 text-[10px] font-medium text-white/60 hover:bg-white/10 hover:text-white"
                    >
                      Preset
                    </button>
                  )}
                </div>
              </div>

              {/* Paint Surface Finish */}
              <div>
                <div className="mb-1.5 text-xs font-medium text-white/60">
                  Paint Surface Finish
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {FINISH_TYPES.map((ft) => (
                    <button
                      key={ft.id}
                      type="button"
                      disabled={!paintSupported}
                      onClick={() => {
                        setPaintFinishType(ft.id);
                        showToast(`Finish: ${ft.label}`);
                      }}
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

              {/* Brake Caliper Colour */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-white/60">Brake Calipers</span>
                  <span className="font-mono-tech text-[10px] text-white/45">
                    {caliperColor.toUpperCase()}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {CALIPER_SWATCHES.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      disabled={!trimCustomizationSupported}
                      onClick={() => setCaliperColor(c.hex)}
                      title={c.name}
                      style={{ backgroundColor: c.hex }}
                      className={`h-6 w-6 rounded-full border transition-transform ${
                        caliperColor.toLowerCase() === c.hex.toLowerCase()
                          ? 'scale-110 border-white ring-2 ring-[#00F0FF]/55'
                          : 'border-white/25 hover:scale-105'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    />
                  ))}
                  <label
                    title="Custom caliper colour"
                    className="flex h-6 w-6 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-dashed border-white/35 text-[10px] text-white/70"
                  >
                    <input
                      type="color"
                      value={caliperColor}
                      disabled={!trimCustomizationSupported}
                      onChange={(e) => setCaliperColor(e.target.value)}
                      className="h-10 w-10 cursor-pointer border-0 bg-transparent p-0"
                    />
                  </label>
                </div>
              </div>

              {/* Wheel Style & Rim Finish */}
              <div className="space-y-2.5">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-white/60">
                    Wheel Design
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WHEEL_STYLES.map((ws) => (
                      <button
                        key={ws.id}
                        type="button"
                        disabled={!trimCustomizationSupported}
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

                <div>
                  <div className="mb-1.5 text-xs font-medium text-white/60">
                    Rim Finish
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {WHEEL_FINISH_OPTIONS.map((wf) => (
                      <button
                        key={wf.id}
                        type="button"
                        disabled={!trimCustomizationSupported}
                        onClick={() => setWheelFinish(wf.id)}
                        className={`flex flex-col items-center gap-1 rounded-lg border py-1.5 text-[10px] font-medium transition-colors ${
                          wheelFinish === wf.id
                            ? 'border-[#00F0FF] bg-[#00F0FF]/12 text-white'
                            : 'border-white/12 text-white/65 hover:border-white/30'
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        <span
                          style={{ backgroundColor: wf.hex }}
                          className="h-3.5 w-3.5 rounded-full border border-white/30"
                        />
                        <span>{wf.label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Window Tint & Interior Trim */}
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <div className="mb-1.5 text-xs font-medium text-white/60">
                    Window Tint
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {WINDOW_TINT_OPTIONS.map((wt) => (
                      <button
                        key={wt.id}
                        type="button"
                        disabled={!trimCustomizationSupported}
                        onClick={() => setWindowTint(wt.id)}
                        className={`min-h-[32px] rounded-md border text-[11px] font-medium transition-colors ${
                          windowTint === wt.id
                            ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                            : 'border-white/12 text-white/70 hover:border-white/30'
                        } disabled:cursor-not-allowed disabled:opacity-40`}
                      >
                        {wt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-1.5 text-xs font-medium text-white/60">
                    Interior Upholstery
                  </div>
                  <div className="grid grid-cols-4 gap-1.5">
                    {INTERIOR_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!trimCustomizationSupported}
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
              </div>

              {/* Exterior Aero Body Kit Selector */}
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-medium text-white/60">Exterior Body Kit</span>
                  <span className="text-[10px] text-white/45">
                    {BODY_KIT_OPTIONS.find((b) => b.id === bodyKit)?.desc}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {BODY_KIT_OPTIONS.map((bk) => (
                    <button
                      key={bk.id}
                      type="button"
                      disabled={!trimCustomizationSupported}
                      onClick={() => {
                        setBodyKit(bk.id);
                        showToast(`Body kit: ${bk.label}`);
                      }}
                      className={`min-h-[34px] rounded-md border px-2 text-[11px] font-medium transition-colors ${
                        bodyKit === bk.id
                          ? 'border-[#00F0FF] bg-[#00F0FF]/18 text-[#00F0FF]'
                          : 'border-white/12 text-white/70 hover:border-white/30'
                      } disabled:cursor-not-allowed disabled:opacity-40`}
                    >
                      {bk.label}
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
                  disabled={!trimCustomizationSupported}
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
                    disabled={!paintSupported}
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

      {/* Subtle Live Toast Feedback (color changes / saved build) */}
      {statusToast && (
        <div className="animate-fade-fast pointer-events-none fixed left-1/2 top-20 z-40 flex -translate-x-1/2 items-center gap-2 rounded-lg border border-[#00F0FF]/40 bg-[#0b0e14]/96 px-3.5 py-2 text-xs font-medium text-white shadow-xl">
          <span
            style={{ backgroundColor: activePaintHex }}
            className="h-2.5 w-2.5 rounded-full border border-white/40"
          />
          <span>{statusToast}</span>
        </div>
      )}

      {/* External GLB / GLTF Model Diagnostics Card */}
      {customModelRequest && modelStatus.diagnostics && !isFallbackView && !showStudioPanel && !partDrawerOpen && (
        <div className="fixed left-3 top-16 z-20 w-[min(278px,calc(100vw-1.5rem))] rounded-xl border border-[#00F0FF]/30 bg-[#0a0f15]/95 p-3 text-[11px] text-white/80 shadow-xl sm:left-5 sm:top-20">
          <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
            <div className="min-w-0">
              <div className="truncate font-medium text-white">
                {modelStatus.diagnostics.fileName}
              </div>
              <div className="font-mono-tech text-[10px] uppercase text-[#00F0FF]">
                {modelStatus.diagnostics.format} · {modelStatus.diagnostics.dimensionsMeters.join('×')}m
              </div>
            </div>
            <button
              type="button"
              onClick={handleRestoreDemoRig}
              className="shrink-0 rounded border border-white/15 px-2 py-1 text-[10px] text-white/75 hover:border-[#FF9D42] hover:text-[#FF9D42]"
            >
              Restore
            </button>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-1.5 text-center">
            <div className="rounded bg-white/[0.04] px-1.5 py-1">
              <div className="font-mono-tech text-xs font-semibold text-white">
                {modelStatus.diagnostics.meshCount}
              </div>
              <div className="text-[9px] text-white/45">Meshes</div>
            </div>
            <div className="rounded bg-white/[0.04] px-1.5 py-1">
              <div className="font-mono-tech text-xs font-semibold text-white">
                {modelStatus.diagnostics.triangleCount >= 1000
                  ? `${(modelStatus.diagnostics.triangleCount / 1000).toFixed(1)}k`
                  : modelStatus.diagnostics.triangleCount}
              </div>
              <div className="text-[9px] text-white/45">Tris</div>
            </div>
            <div className="rounded bg-white/[0.04] px-1.5 py-1">
              <div className="font-mono-tech text-xs font-semibold text-white">
                {modelStatus.mappedCount}
              </div>
              <div className="text-[9px] text-white/45">Mapped</div>
            </div>
          </div>
          {modelStatus.diagnostics.missingTextures.length > 0 && (
            <div className="mt-2 rounded border border-[#FF6B00]/35 bg-[#1a1009] px-2 py-1.5 text-[10px] leading-snug text-[#ffd2b5]">
              Missing textures: {modelStatus.diagnostics.missingTextures.join(', ')}. Drop companion files with your .gltf.
            </div>
          )}
        </div>
      )}

      {/* Hotspot Fallback Banner */}
      {modelStatus.mode.includes('fallback') && !customModelRequest && !isFallbackView && (
        <div className="pointer-events-none fixed left-3 top-16 z-20 max-w-xs rounded-lg border border-[#FF9D42]/30 bg-[#18120c]/95 px-3.5 py-2 text-xs leading-relaxed text-[#ffd7b0] sm:left-5 sm:top-20">
          Showing calibrated{' '}
          <strong className="font-semibold text-white">hotspot anchors</strong> for
          inspection. Paint &amp; finish controls remain live.
        </div>
      )}

      {/* Error Toast */}
      {modelStatus.error && (
        <div className="fixed left-1/2 top-20 z-40 flex max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-lg border border-[#FF6B00]/40 bg-[#1c100a]/96 px-4 py-2 text-xs text-[#ffd2b5]">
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

          <div className="flex w-full flex-col gap-2.5 rounded-xl border border-white/14 bg-[#0b0d12]/95 px-3 py-2.5 shadow-2xl md:flex-row md:items-center md:justify-between md:gap-3 md:px-4">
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
                title="Reset camera (R)"
                className="ml-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-white/12 text-white/65 transition-colors hover:border-white/30 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="hidden h-5 w-px bg-white/12 md:block" />

            {/* Live Paint Swatches + Custom Color Picker + GLB Import Row */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                {vehicle.availableFinishes.map((swatch) => {
                  const active = !customPaintHex && selectedFinish.id === swatch.id;
                  return (
                    <button
                      key={swatch.id}
                      type="button"
                      disabled={!paintSupported}
                      title={`${swatch.name} (${swatch.hex})`}
                      aria-label={`Paint colour ${swatch.name}`}
                      onClick={() => applyPresetSwatch(swatch)}
                      style={{ backgroundColor: swatch.hex }}
                      className={`h-7 w-7 shrink-0 rounded-full border transition-transform sm:h-6 sm:w-6 ${
                        active
                          ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/50'
                          : 'border-white/30 hover:scale-105'
                      } disabled:cursor-not-allowed disabled:opacity-35`}
                    />
                  );
                })}
                {/* Instant Custom Color Wheel Button */}
                <label
                  title="Pick any custom paint colour"
                  className={`relative flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-full border transition-transform hover:scale-105 sm:h-6 sm:w-6 ${
                    customPaintHex
                      ? 'scale-110 border-[#00F0FF] ring-2 ring-[#00F0FF]/50'
                      : 'border-white/35'
                  }`}
                  style={{
                    background:
                      customPaintHex ??
                      'conic-gradient(#ff3b30, #ff9500, #ffcc00, #34c759, #00c7be, #007aff, #af52de, #ff3b30)',
                  }}
                >
                  <input
                    type="color"
                    value={/^#[0-9a-fA-F]{6}$/.test(activePaintHex) ? activePaintHex : '#00b8d4'}
                    disabled={!paintSupported}
                    onChange={(e) => applyCustomHex(e.target.value)}
                    aria-label="Custom body paint colour picker"
                    className="h-10 w-10 cursor-pointer opacity-0"
                  />
                </label>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setStudioTab('configurator');
                    setShowStudioPanel(true);
                    setShowExplodeControls(false);
                  }}
                  title="Open Color & Style Studio (C)"
                  className="hidden min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-medium text-white/90 whitespace-nowrap transition-colors hover:border-[#00F0FF]/60 hover:text-[#00F0FF] sm:flex"
                >
                  <Sliders className="h-3.5 w-3.5" />
                  <span className="font-mono-tech text-[11px]">{activePaintHex.toUpperCase()}</span>
                </button>
                {customModelRequest && (
                  <button
                    type="button"
                    onClick={handleRestoreDemoRig}
                    className="text-[11px] text-[#FF9D42] underline-offset-2 hover:underline whitespace-nowrap"
                  >
                    Restore Demo
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  title="Upload .glb or multi-file .gltf bundle (.bin + textures)"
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
