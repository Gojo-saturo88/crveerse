import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAR_COMPONENTS, COMPONENT_LIST } from '../../data/components';
import { buildDemoCar, type BuiltCarRig } from '../../three/buildDemoCar';
import {
  loadVehicleAsset,
  type CustomModelRequest,
  type LoadedModelDiagnostics,
  type LoadedModelResult,
} from '../../three/modelLoader';
import { createProceduralTextures } from '../../three/proceduralTextures';
import type {
  BodyKitType,
  CameraViewPreset,
  ComponentId,
  InteriorColorType,
  PaintFinish,
  PaintFinishType,
  PartVisibilityState,
  StudioLightingPreset,
  VehicleRecord,
  WheelFinishType,
  WheelStyleType,
  WindowTintType,
} from '../../types/car';

const INTERIOR_COLORS: Record<InteriorColorType, { hex: string; sheen: string }> = {
  obsidian: { hex: '#1a1c22', sheen: '#3a3f4a' },
  cognac: { hex: '#7a4424', sheen: '#a86436' },
  slate: { hex: '#434f61', sheen: '#6b7d94' },
  crimson: { hex: '#741e29', sheen: '#ab3440' },
};

const WHEEL_FINISHES: Record<
  WheelFinishType,
  { alloy: string; machined: string; metalness: number; roughness: number }
> = {
  gunmetal: { alloy: '#4b525e', machined: '#c9d0da', metalness: 0.94, roughness: 0.22 },
  silver: { alloy: '#cfd6df', machined: '#f1f5f9', metalness: 0.96, roughness: 0.14 },
  'gloss-black': { alloy: '#12151a', machined: '#2e333c', metalness: 0.85, roughness: 0.12 },
  bronze: { alloy: '#8f6b43', machined: '#c7a274', metalness: 0.92, roughness: 0.22 },
};

const WINDOW_TINTS: Record<WindowTintType, { color: string; opacity: number; transmission: number }> = {
  clear: { color: '#1b2b3d', opacity: 0.36, transmission: 0.82 },
  smoked: { color: '#0c1420', opacity: 0.58, transmission: 0.62 },
  limo: { color: '#05070a', opacity: 0.84, transmission: 0.24 },
};

const GLB_PAINT_KEYWORDS = [
  'body',
  'paint',
  'carpaint',
  'car_paint',
  'chassis',
  'exterior',
  'shell',
  'hood',
  'bonnet',
  'door',
  'fender',
  'bumper',
  'roof',
  'trunk',
  'spoiler',
  'wing',
  'quarter',
];

export interface HoverPayload {
  componentId: ComponentId;
  matchedMeshName?: string;
  screenX: number;
  screenY: number;
  sourceMode: 'raycast-mesh' | 'hotspot-fallback';
  isTouch?: boolean;
}

export interface CameraTargetRequest {
  position: [number, number, number];
  target: [number, number, number];
  nonce: number;
}

export const CAMERA_PRESETS: Record<
  CameraViewPreset,
  { position: [number, number, number]; target: [number, number, number]; label: string }
> = {
  studio: { position: [4.2, 1.85, 4.4], target: [0, 0.55, 0], label: '3/4 View' },
  front: { position: [0, 1.05, 5.1], target: [0, 0.52, 0.4], label: 'Front' },
  rear: { position: [0, 1.12, -5.1], target: [0, 0.58, -0.4], label: 'Rear' },
  side: { position: [5.4, 1.1, 0], target: [0, 0.55, 0], label: 'Side' },
  top: { position: [0, 6.2, 0.25], target: [0, 0.2, 0], label: 'Top' },
  interior: { position: [0.05, 1.02, -0.26], target: [-0.12, 0.78, 0.62], label: 'Interior' },
  engine: { position: [2.1, 1.85, -2.3], target: [0, 0.6, -0.82], label: 'Engine Bay' },
};

const LIGHTING_CONFIGS: Record<
  StudioLightingPreset,
  {
    bg: string;
    fogColor: string;
    floorColor: string;
    floorRoughness: number;
    floorMetalness: number;
    ringColor: string;
    ringOpacity: number;
    accentRingColor: string;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    keyColor: string;
    keyIntensity: number;
    keyPos: [number, number, number];
    fillColor: string;
    fillIntensity: number;
    rimColor: string;
    rimIntensity: number;
    envIntensity: number;
    shadowOpacity: number;
  }
> = {
  'dark-cinematic': {
    bg: '#080a0f',
    fogColor: '#080a0f',
    floorColor: '#0c0f15',
    floorRoughness: 0.48,
    floorMetalness: 0.48,
    ringColor: '#ffffff',
    ringOpacity: 0.12,
    accentRingColor: '#00F0FF',
    hemiSky: '#c6daf5',
    hemiGround: '#1e1b18',
    hemiIntensity: 0.85,
    keyColor: '#fff6ea',
    keyIntensity: 2.75,
    keyPos: [6.5, 9.0, 5.5],
    fillColor: '#d7eeff',
    fillIntensity: 1.45,
    rimColor: '#e8f4ff',
    rimIntensity: 1.65,
    envIntensity: 1.25,
    shadowOpacity: 0.85,
  },
  'obsidian-spotlight': {
    bg: '#050608',
    fogColor: '#050608',
    floorColor: '#090b10',
    floorRoughness: 0.28,
    floorMetalness: 0.65,
    ringColor: '#00F0FF',
    ringOpacity: 0.22,
    accentRingColor: '#FF6B00',
    hemiSky: '#b7d5f6',
    hemiGround: '#111014',
    hemiIntensity: 0.55,
    keyColor: '#f5fbff',
    keyIntensity: 2.35,
    keyPos: [0, 10.5, 1.5],
    fillColor: '#7be8f6',
    fillIntensity: 1.05,
    rimColor: '#ffb380',
    rimIntensity: 1.55,
    envIntensity: 1.4,
    shadowOpacity: 0.92,
  },
  'neutral-engineering': {
    bg: '#dfe3e8',
    fogColor: '#dfe3e8',
    floorColor: '#d2d7de',
    floorRoughness: 0.72,
    floorMetalness: 0.08,
    ringColor: '#1f2937',
    ringOpacity: 0.12,
    accentRingColor: '#0284c7',
    hemiSky: '#ffffff',
    hemiGround: '#9aa2ad',
    hemiIntensity: 1.15,
    keyColor: '#ffffff',
    keyIntensity: 1.85,
    keyPos: [7.5, 11, 6.5],
    fillColor: '#e2e8f0',
    fillIntensity: 1.1,
    rimColor: '#f8fafc',
    rimIntensity: 0.9,
    envIntensity: 0.75,
    shadowOpacity: 0.36,
  },
  'daylight-studio': {
    bg: '#c7d2df',
    fogColor: '#c7d2df',
    floorColor: '#adb7c4',
    floorRoughness: 0.48,
    floorMetalness: 0.2,
    ringColor: '#1e293b',
    ringOpacity: 0.14,
    accentRingColor: '#ea580c',
    hemiSky: '#e0f2fe',
    hemiGround: '#6b7280',
    hemiIntensity: 1.05,
    keyColor: '#fff1d6',
    keyIntensity: 2.55,
    keyPos: [8, 10, 4],
    fillColor: '#bfdbfe',
    fillIntensity: 0.95,
    rimColor: '#fff7ed',
    rimIntensity: 1.05,
    envIntensity: 0.9,
    shadowOpacity: 0.48,
  },
};

// Reusable math objects outside the frame loop (zero per-frame GC)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _pointerNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();

interface OutlineOverlay {
  mesh: THREE.Mesh;
  line: THREE.LineSegments;
}

function createEdgesOverlay(mesh: THREE.Mesh, colorHex: number): OutlineOverlay {
  const edges = new THREE.EdgesGeometry(mesh.geometry, 24);
  const mat = new THREE.LineBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: colorHex === 0x00f0ff ? 0.96 : 1.0,
    depthTest: true,
  });
  const line = new THREE.LineSegments(edges, mat);
  line.name = 'highlight_outline';
  line.renderOrder = 999;
  mesh.add(line);
  return { mesh, line };
}

function disposeOutlineOverlay(ov: OutlineOverlay) {
  ov.mesh.remove(ov.line);
  ov.line.geometry.dispose();
  (ov.line.material as THREE.Material).dispose();
}

export interface SceneModelStatus {
  mode:
    | 'procedural-multi-mesh'
    | 'hotspot-fallback'
    | 'external-glb-mapped'
    | 'external-glb-fallback';
  mappedCount: number;
  glbPaintMeshCount?: number;
  supportsExplodedView: boolean;
  loading: boolean;
  progress: number;
  error: string | null;
  diagnostics?: LoadedModelDiagnostics | null;
}

interface CarSceneProps {
  vehicle: VehicleRecord;
  finish: PaintFinish;
  customPaintHex: string | null;
  paintFinishType: PaintFinishType;
  wheelStyle: WheelStyleType;
  wheelFinish: WheelFinishType;
  caliperColor: string;
  windowTint: WindowTintType;
  interiorColor: InteriorColorType;
  spoilerVisible: boolean;
  bodyKit: BodyKitType;
  lightingPreset: StudioLightingPreset;
  cutawayMode: boolean;
  panelsOpen: boolean;
  explodeIntensity: number; // 0 to 1
  partVisibility: PartVisibilityState;
  showLabels: boolean;
  cinematicOrbit: boolean;
  isSoftwareGl: boolean;
  lowPerformanceMode: boolean;
  customModelRequest: CustomModelRequest | null;
  cameraRequest: CameraTargetRequest;
  hoveredId: ComponentId | null;
  selectedId: ComponentId | null;
  onHover: (payload: HoverPayload | null) => void;
  onSelect: (
    componentId: ComponentId | null,
    sourceMode: 'raycast-mesh' | 'hotspot-fallback',
    matchedMeshName?: string
  ) => void;
  onModelStatus: (info: SceneModelStatus) => void;
}

export function CarScene({
  vehicle,
  finish,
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
  cutawayMode,
  panelsOpen,
  explodeIntensity,
  partVisibility,
  showLabels,
  cinematicOrbit,
  isSoftwareGl,
  lowPerformanceMode,
  customModelRequest,
  cameraRequest,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  onModelStatus,
}: CarSceneProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const currentExplodeRef = useRef(0);
  const activeTransitionRef = useRef<{
    position: [number, number, number];
    target: [number, number, number];
    active: boolean;
  }>({
    position: CAMERA_PRESETS.studio.position,
    target: CAMERA_PRESETS.studio.target,
    active: false,
  });

  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const lastRaycastTimeRef = useRef(0);
  const hoverOutlinesRef = useRef<OutlineOverlay[]>([]);
  const selectOutlinesRef = useRef<OutlineOverlay[]>([]);

  const [externalModel, setExternalModel] = useState<LoadedModelResult | null>(null);
  const lightCfg = LIGHTING_CONFIGS[lightingPreset];

  const textures = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy ? gl.capabilities.getMaxAnisotropy() : 4;
    return createProceduralTextures(Math.min(maxAniso, 8));
  }, [gl]);

  useEffect(() => {
    return () => textures.dispose();
  }, [textures]);

  const isFallbackDemo = vehicle.model3d.mode === 'hotspot-fallback' && !customModelRequest;
  const demoRig = useMemo<BuiltCarRig>(() => {
    return buildDemoCar(textures, finish, {
      silhouetteStyle: vehicle.model3d.silhouetteStyle,
      isSoftwareGl,
      fusedFallbackOnly: isFallbackDemo,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures, vehicle.id, vehicle.model3d.silhouetteStyle, isFallbackDemo, isSoftwareGl]);

  useEffect(() => {
    return () => demoRig.dispose();
  }, [demoRig]);

  const glbPaintMatsRef = useRef<THREE.MeshStandardMaterial[]>([]);

  // Sync dynamic paint finish & surface type on demoRig (works on all showroom vehicles)
  useEffect(() => {
    const activeHex = customPaintHex ?? finish.hex;
    const mat = demoRig.paintMaterial;
    mat.color.set(activeHex);

    if (paintFinishType === 'matte') {
      mat.metalness = 0.12;
      mat.roughness = 0.78;
      mat.clearcoat = 0.04;
      mat.clearcoatRoughness = 0.72;
      mat.iridescence = 0;
      mat.envMapIntensity = 0.75;
    } else if (paintFinishType === 'gloss') {
      mat.metalness = 0.12;
      mat.roughness = 0.09;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.03;
      mat.iridescence = 0;
      mat.envMapIntensity = 1.65;
    } else if (paintFinishType === 'pearlescent') {
      mat.metalness = 0.68;
      mat.roughness = 0.16;
      mat.clearcoat = 1.0;
      mat.clearcoatRoughness = 0.05;
      mat.iridescence = 1.0;
      mat.iridescenceIOR = 1.42;
      mat.envMapIntensity = 1.75;
    } else {
      // metallic (default)
      mat.metalness = finish.metalness;
      mat.roughness = finish.roughness;
      mat.clearcoat = finish.clearcoat;
      mat.clearcoatRoughness = finish.clearcoatRoughness;
      mat.iridescence = 0;
      mat.envMapIntensity = 1.5;
    }
    mat.needsUpdate = true;

    // Also tint matched exterior paint meshes when a custom GLB is loaded
    if (externalModel && glbPaintMatsRef.current.length > 0) {
      for (const glbMat of glbPaintMatsRef.current) {
        glbMat.color.set(activeHex);
        if (paintFinishType === 'matte') {
          glbMat.metalness = 0.15;
          glbMat.roughness = 0.75;
        } else if (paintFinishType === 'gloss') {
          glbMat.metalness = 0.18;
          glbMat.roughness = 0.1;
        } else if (paintFinishType === 'pearlescent') {
          glbMat.metalness = 0.7;
          glbMat.roughness = 0.18;
        } else {
          glbMat.metalness = finish.metalness;
          glbMat.roughness = finish.roughness;
        }
        glbMat.needsUpdate = true;
      }
    }
  }, [demoRig, finish, customPaintHex, paintFinishType, externalModel]);

  // Sync wheel style, wheel finish, caliper accent, window tint, interior trim & spoiler on demoRig
  useEffect(() => {
    if (externalModel) return;
    demoRig.setWheelStyle(wheelStyle);
  }, [demoRig, wheelStyle, externalModel]);

  useEffect(() => {
    if (externalModel) return;
    const wf = WHEEL_FINISHES[wheelFinish];
    demoRig.wheelAlloyMaterial.color.set(wf.alloy);
    demoRig.wheelAlloyMaterial.metalness = wf.metalness;
    demoRig.wheelAlloyMaterial.roughness = wf.roughness;
    demoRig.wheelAlloyMaterial.needsUpdate = true;
    demoRig.machinedAlloyMaterial.color.set(wf.machined);
    demoRig.machinedAlloyMaterial.needsUpdate = true;
  }, [demoRig, wheelFinish, externalModel]);

  useEffect(() => {
    if (externalModel) return;
    demoRig.caliperMaterial.color.set(caliperColor);
    demoRig.caliperMaterial.needsUpdate = true;
  }, [demoRig, caliperColor, externalModel]);

  useEffect(() => {
    if (externalModel) return;
    const tint = WINDOW_TINTS[windowTint];
    demoRig.glassMaterial.color.set(tint.color);
    demoRig.glassMaterial.opacity = isSoftwareGl || lowPerformanceMode ? tint.opacity : Math.max(0.55, tint.opacity);
    demoRig.glassMaterial.transmission = isSoftwareGl || lowPerformanceMode ? 0 : tint.transmission;
    demoRig.glassMaterial.needsUpdate = true;
  }, [demoRig, windowTint, isSoftwareGl, lowPerformanceMode, externalModel]);

  useEffect(() => {
    if (externalModel) return;
    const preset = INTERIOR_COLORS[interiorColor];
    demoRig.interiorMaterial.color.set(preset.hex);
    demoRig.interiorMaterial.sheenColor.set(preset.sheen);
    demoRig.interiorMaterial.needsUpdate = true;
  }, [demoRig, interiorColor, externalModel]);

  useEffect(() => {
    if (externalModel) return;
    demoRig.spoilerGroup.visible = spoilerVisible;
  }, [demoRig, spoilerVisible, externalModel]);

  useEffect(() => {
    if (externalModel) return;
    demoRig.setBodyKit(bodyKit);
  }, [demoRig, bodyKit, externalModel]);

  // Sync category visibility toggles
  useEffect(() => {
    (Object.keys(partVisibility) as Array<keyof PartVisibilityState>).forEach((key) => {
      const visible = partVisibility[key];
      demoRig.categoryGroups[key].forEach((obj) => {
        obj.visible = visible;
      });
    });
  }, [demoRig, partVisibility]);

  // Load optional custom GLB / multi-file GLTF via upgraded CARVERSE 3.0 pipeline
  useEffect(() => {
    if (!customModelRequest) {
      setExternalModel((prev) => {
        prev?.dispose();
        return null;
      });
      glbPaintMatsRef.current = [];
      if (vehicle.model3d.mode === 'hotspot-fallback') {
        onModelStatus({
          mode: 'hotspot-fallback',
          mappedCount: 0,
          supportsExplodedView: false,
          loading: false,
          progress: 100,
          error: null,
          diagnostics: null,
        });
      } else {
        onModelStatus({
          mode: 'procedural-multi-mesh',
          mappedCount: demoRig.componentMeshMap.size,
          supportsExplodedView: true,
          loading: false,
          progress: 100,
          error: null,
          diagnostics: null,
        });
      }
      return;
    }

    const controller = new AbortController();
    const maxAniso = gl.capabilities.getMaxAnisotropy ? gl.capabilities.getMaxAnisotropy() : 4;

    onModelStatus({
      mode: 'external-glb-fallback',
      mappedCount: 0,
      supportsExplodedView: false,
      loading: true,
      progress: 0,
      error: null,
      diagnostics: null,
    });

    loadVehicleAsset(customModelRequest, {
      maxAnisotropy: Math.min(maxAniso, 8),
      signal: controller.signal,
      onProgress: (percent) => {
        onModelStatus({
          mode: 'external-glb-fallback',
          mappedCount: 0,
          supportsExplodedView: false,
          loading: true,
          progress: percent,
          error: null,
          diagnostics: null,
        });
      },
    })
      .then((result) => {
        const matchedMats = new Set<THREE.MeshStandardMaterial>();
        result.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            const nameL = mesh.name.toLowerCase();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              const matNameL = (m?.name || '').toLowerCase();
              const isPaintMesh = GLB_PAINT_KEYWORDS.some(
                (kw) => nameL.includes(kw) || matNameL.includes(kw)
              );
              if (
                isPaintMesh &&
                m &&
                'color' in m &&
                'roughness' in m &&
                'metalness' in m
              ) {
                matchedMats.add(m as THREE.MeshStandardMaterial);
              }
            });
          }
        });
        glbPaintMatsRef.current = Array.from(matchedMats);

        setExternalModel((prev) => {
          prev?.dispose();
          return result;
        });

        // Smoothly auto-frame camera to normalized model bounding box
        activeTransitionRef.current = {
          position: result.autoFramePosition,
          target: result.autoFrameTarget,
          active: true,
        };

        onModelStatus({
          mode: result.mappedCount > 0 ? 'external-glb-mapped' : 'external-glb-fallback',
          mappedCount: result.mappedCount,
          glbPaintMeshCount: glbPaintMatsRef.current.length,
          supportsExplodedView: result.supportsExplodedView,
          loading: false,
          progress: 100,
          error: null,
          diagnostics: result.diagnostics,
        });
      })
      .catch((err) => {
        if (err?.name === 'AbortError') return;
        setExternalModel(null);
        glbPaintMatsRef.current = [];
        onModelStatus({
          mode: vehicle.model3d.mode,
          mappedCount: demoRig.componentMeshMap.size,
          supportsExplodedView: vehicle.model3d.mode === 'procedural-multi-mesh',
          loading: false,
          progress: 0,
          error:
            err instanceof Error
              ? err.message
              : 'Could not load that GLB/GLTF model. Showing default vehicle rig instead.',
          diagnostics: null,
        });
      });

    return () => {
      controller.abort();
    };
  }, [customModelRequest, vehicle.model3d.mode, demoRig, gl, onModelStatus]);

  const activeMeshMap = externalModel ? externalModel.componentMeshMap : demoRig.componentMeshMap;
  const activeInteractiveMeshes = externalModel
    ? externalModel.interactiveMeshes
    : demoRig.interactiveMeshes;
  const isHotspotMode = externalModel ? externalModel.mappedCount === 0 : isFallbackDemo;

  // Apply electric cyan hover outlines (#00F0FF)
  useEffect(() => {
    hoverOutlinesRef.current.forEach(disposeOutlineOverlay);
    hoverOutlinesRef.current = [];
    if (!hoveredId || hoveredId === selectedId || isHotspotMode) return;
    const meshes = activeMeshMap.get(hoveredId);
    if (!meshes) return;
    hoverOutlinesRef.current = meshes.map((m) => createEdgesOverlay(m, 0x00f0ff));
    return () => {
      hoverOutlinesRef.current.forEach(disposeOutlineOverlay);
      hoverOutlinesRef.current = [];
    };
  }, [hoveredId, selectedId, activeMeshMap, isHotspotMode]);

  // Apply signal orange selected outlines (#FF6B00)
  useEffect(() => {
    selectOutlinesRef.current.forEach(disposeOutlineOverlay);
    selectOutlinesRef.current = [];
    if (!selectedId || isHotspotMode) return;
    const meshes = activeMeshMap.get(selectedId);
    if (!meshes) return;
    selectOutlinesRef.current = meshes.map((m) => createEdgesOverlay(m, 0xff6b00));
    return () => {
      selectOutlinesRef.current.forEach(disposeOutlineOverlay);
      selectOutlinesRef.current = [];
    };
  }, [selectedId, activeMeshMap, isHotspotMode]);

  // Smooth camera transition trigger
  useEffect(() => {
    if (cameraRequest.nonce === 0) {
      camera.position.set(...cameraRequest.position);
      if (controlsRef.current) {
        controlsRef.current.target.set(...cameraRequest.target);
        controlsRef.current.update();
      }
      return;
    }
    activeTransitionRef.current = {
      position: cameraRequest.position,
      target: cameraRequest.target,
      active: true,
    };
  }, [camera, cameraRequest]);

  // Real Three.js Raycaster pointer listeners (touch-friendly!)
  useEffect(() => {
    const dom = gl.domElement;

    const performRaycast = (clientX: number, clientY: number) => {
      if (isHotspotMode || activeInteractiveMeshes.length === 0) return null;
      const rect = dom.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const visibleTargets = activeInteractiveMeshes.filter((m) => {
        let cur: THREE.Object3D | null = m;
        while (cur) {
          if (!cur.visible) return false;
          cur = cur.parent;
        }
        return true;
      });
      const hits = _raycaster.intersectObjects(visibleTargets, false);
      if (hits.length === 0) return null;
      const hitMesh = hits[0].object as THREE.Mesh;
      const compId = hitMesh.userData.componentId as ComponentId | undefined;
      if (!compId || !(compId in CAR_COMPONENTS)) return null;
      return { compId, meshName: hitMesh.name };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || isHotspotMode) {
        if (!isHotspotMode) dom.style.cursor = 'grab';
        return;
      }
      const now = performance.now();
      if (now - lastRaycastTimeRef.current < 32) return;
      lastRaycastTimeRef.current = now;

      const hit = performRaycast(e.clientX, e.clientY);
      if (hit) {
        dom.style.cursor = 'pointer';
        onHover({
          componentId: hit.compId,
          matchedMeshName: hit.meshName,
          screenX: e.clientX,
          screenY: e.clientY,
          sourceMode: 'raycast-mesh',
          isTouch: false,
        });
      } else {
        dom.style.cursor = 'grab';
        onHover(null);
      }
    };

    const handlePointerLeave = () => onHover(null);

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      const dx = e.clientX - pointerDownRef.current.x;
      const dy = e.clientY - pointerDownRef.current.y;
      pointerDownRef.current = null;
      // Ignore orbit drag / pinch releases
      if (Math.hypot(dx, dy) > 8) return;
      if (isHotspotMode) return;

      const hit = performRaycast(e.clientX, e.clientY);
      if (hit) {
        onSelect(hit.compId, 'raycast-mesh', hit.meshName);
      }
    };

    dom.addEventListener('pointermove', handlePointerMove);
    dom.addEventListener('pointerleave', handlePointerLeave);
    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('pointerup', handlePointerUp);

    return () => {
      dom.removeEventListener('pointermove', handlePointerMove);
      dom.removeEventListener('pointerleave', handlePointerLeave);
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('pointerup', handlePointerUp);
    };
  }, [gl, camera, activeInteractiveMeshes, isHotspotMode, onHover, onSelect]);

  // Smooth exponential damping loop: Camera, Exploded View, X-Ray, and Articulated Panels
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // 1. Camera glide transition
    if (activeTransitionRef.current.active && controlsRef.current) {
      _camGoalPos.set(...activeTransitionRef.current.position);
      _camGoalTarget.set(...activeTransitionRef.current.target);
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoalPos.x, 5.2, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoalPos.y, 5.2, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoalPos.z, 5.2, dt);
      controlsRef.current.target.x = THREE.MathUtils.damp(
        controlsRef.current.target.x,
        _camGoalTarget.x,
        5.5,
        dt
      );
      controlsRef.current.target.y = THREE.MathUtils.damp(
        controlsRef.current.target.y,
        _camGoalTarget.y,
        5.5,
        dt
      );
      controlsRef.current.target.z = THREE.MathUtils.damp(
        controlsRef.current.target.z,
        _camGoalTarget.z,
        5.5,
        dt
      );
      controlsRef.current.update();

      if (
        camera.position.distanceTo(_camGoalPos) < 0.025 &&
        controlsRef.current.target.distanceTo(_camGoalTarget) < 0.02
      ) {
        activeTransitionRef.current.active = false;
      }
    }

    // 2. Smooth Exploded View animation along defined local vectors
    const targetExplode = isHotspotMode ? 0 : explodeIntensity;
    currentExplodeRef.current = THREE.MathUtils.damp(
      currentExplodeRef.current,
      targetExplode,
      5.2,
      dt
    );
    if (Math.abs(currentExplodeRef.current - targetExplode) < 0.001) {
      currentExplodeRef.current = targetExplode;
    }

    const t = currentExplodeRef.current;
    if (externalModel && externalModel.supportsExplodedView) {
      for (const entry of externalModel.explodeEntries) {
        _tmpVec.copy(entry.origin).addScaledVector(entry.offset, t);
        entry.object.position.copy(_tmpVec);
      }
    } else if (!externalModel) {
      for (const entry of demoRig.explodeEntries) {
        _tmpVec.copy(entry.origin).addScaledVector(entry.offset, t);
        entry.group.position.copy(_tmpVec);
      }

      // 3. Smooth X-Ray shell transparency
      const targetBodyOpacity = cutawayMode ? 0.16 : 1.0;
      const shouldTransparent = cutawayMode || demoRig.paintMaterial.opacity < 0.99;

      for (const mat of demoRig.cutawayMaterials) {
        const nextOpacity = THREE.MathUtils.damp(mat.opacity, targetBodyOpacity, 7.0, dt);
        mat.opacity =
          Math.abs(nextOpacity - targetBodyOpacity) < 0.005 ? targetBodyOpacity : nextOpacity;
        const wantTransparent = shouldTransparent && mat.opacity < 0.995;
        if (mat.transparent !== wantTransparent) {
          mat.transparent = wantTransparent;
          mat.depthWrite = !wantTransparent;
          mat.needsUpdate = true;
        }
      }

      // 4. Hinged Hood / Engine Deck / Doors (smoothly flatten slightly when exploded)
      const hingeScale = 1 - Math.min(1, t * 1.4);
      const hoodTarget = panelsOpen ? -0.62 * hingeScale : 0;
      const engineTarget = panelsOpen ? 0.72 * hingeScale : 0;
      const doorTarget = panelsOpen ? 0.56 * hingeScale : 0;
      demoRig.bonnetPivot.rotation.x = THREE.MathUtils.damp(
        demoRig.bonnetPivot.rotation.x,
        hoodTarget,
        6.0,
        dt
      );
      demoRig.engineCoverPivot.rotation.x = THREE.MathUtils.damp(
        demoRig.engineCoverPivot.rotation.x,
        engineTarget,
        6.0,
        dt
      );
      demoRig.doorLeftPivot.rotation.y = THREE.MathUtils.damp(
        demoRig.doorLeftPivot.rotation.y,
        -doorTarget,
        6.0,
        dt
      );
      demoRig.doorRightPivot.rotation.y = THREE.MathUtils.damp(
        demoRig.doorRightPivot.rotation.y,
        doorTarget,
        6.0,
        dt
      );
    }
  });

  const visiblePins = useMemo(() => {
    if (isHotspotMode) {
      const ids = vehicle.model3d.fallbackHotspotIds ?? [
        'front_bumper',
        'bonnet',
        'headlights',
        'wheels',
        'brake_calipers',
        'roof',
        'doors',
        'tail_lights',
        'rear_diffuser',
        'steering_wheel',
      ];
      return ids.map((id) => CAR_COMPONENTS[id]);
    }
    if (!showLabels) return [];
    if (cutawayMode || explodeIntensity > 0.25) {
      return COMPONENT_LIST.filter(
        (c) =>
          c.category === 'Engine & Performance' ||
          c.category === 'Braking & Suspension' ||
          c.id === 'steering_wheel' ||
          c.id === 'instrument_cluster' ||
          c.id === 'seats'
      );
    }
    return COMPONENT_LIST.filter((c) =>
      [
        'front_bumper',
        'bonnet',
        'headlights',
        'wheels',
        'brake_calipers',
        'doors',
        'roof',
        'spoiler',
        'rear_diffuser',
        'exhaust',
        'tail_lights',
        'side_mirrors',
      ].includes(c.id)
    );
  }, [isHotspotMode, showLabels, cutawayMode, explodeIntensity, vehicle.model3d.fallbackHotspotIds]);

  const isLightStudio =
    lightingPreset === 'neutral-engineering' || lightingPreset === 'daylight-studio';
  const isSpotlightStudio = lightingPreset === 'obsidian-spotlight';

  return (
    <>
      <color attach="background" args={[lightCfg.bg]} />
      <fog attach="fog" args={[lightCfg.fogColor, 14, 32]} />

      {/* Studio 3-point lighting rig driven by active preset */}
      <hemisphereLight
        args={[lightCfg.hemiSky, lightCfg.hemiGround, lightCfg.hemiIntensity]}
      />
      <directionalLight
        position={lightCfg.keyPos}
        intensity={lightCfg.keyIntensity}
        color={lightCfg.keyColor}
        castShadow={!isSoftwareGl && !lowPerformanceMode}
        shadow-mapSize={lowPerformanceMode ? [512, 512] : [2048, 2048]}
        shadow-camera-left={-5.5}
        shadow-camera-right={5.5}
        shadow-camera-top={5.5}
        shadow-camera-bottom={-5.5}
        shadow-camera-near={1}
        shadow-camera-far={28}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight
        position={[-6.5, 4.5, -5.0]}
        intensity={lightCfg.fillIntensity}
        color={lightCfg.fillColor}
      />
      <directionalLight
        position={[0, 4.8, -8]}
        intensity={lightCfg.rimIntensity}
        color={lightCfg.rimColor}
      />
      {isSpotlightStudio && !lowPerformanceMode && (
        <spotLight
          position={[0, 8.8, 0.4]}
          angle={0.46}
          penumbra={0.68}
          intensity={38}
          distance={20}
          decay={1.8}
          color="#f2fbff"
        />
      )}

      {/* Procedural softbox reflections tuned per preset (zero external HDR 404s) */}
      <Environment
        resolution={lowPerformanceMode ? 64 : 256}
        frames={1}
        environmentIntensity={lightCfg.envIntensity}
      >
        <Lightformer
          form="rect"
          intensity={isLightStudio ? 2.4 : 3.2}
          position={[0, 7, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[11, 3.8, 1]}
          color="#f8fbff"
        />
        <Lightformer
          form="rect"
          intensity={isLightStudio ? 1.5 : 1.9}
          position={[-7, 3.5, 2]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[8.5, 2.2, 1]}
          color={lightingPreset === 'daylight-studio' ? '#dbeafe' : '#e2eeff'}
        />
        <Lightformer
          form="rect"
          intensity={isLightStudio ? 1.7 : 2.1}
          position={[7, 3.5, -1.5]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[8.5, 2.2, 1]}
          color={lightingPreset === 'daylight-studio' ? '#ffedd5' : '#fff0dd'}
        />
      </Environment>

      {/* Active 3D Vehicle Model */}
      {externalModel ? (
        <primitive object={externalModel.scene} />
      ) : (
        <primitive object={demoRig.root} />
      )}

      {/* Grounded showroom floor + soft radial contact shadow + subtle precision rings */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <planeGeometry args={[56, 56]} />
        <meshStandardMaterial
          color={lightCfg.floorColor}
          roughness={lightCfg.floorRoughness}
          metalness={lightCfg.floorMetalness}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <planeGeometry args={[3.6 + explodeIntensity * 2.2, 6.4 + explodeIntensity * 2.2]} />
        <meshBasicMaterial
          map={textures.floorShadowMap}
          transparent
          opacity={lightCfg.shadowOpacity * (1 - explodeIntensity * 0.25)}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[3.05, 3.08, 96]} />
        <meshBasicMaterial
          color={lightCfg.ringColor}
          transparent
          opacity={lightCfg.ringOpacity}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[3.45, 3.462, 96]} />
        <meshBasicMaterial
          color={lightCfg.accentRingColor}
          transparent
          opacity={isLightStudio ? 0.22 : 0.16}
          depthWrite={false}
        />
      </mesh>

      {/* Interactive 3D Part Labels / Hotspot Fallback Anchors */}
      {visiblePins.map((comp) => {
        const isSelected = selectedId === comp.id;
        const isHovered = hoveredId === comp.id;
        const pinSource = isHotspotMode ? 'hotspot-fallback' : 'raycast-mesh';

        return (
          <Html
            key={comp.id}
            position={comp.anchor}
            center
            distanceFactor={8.5}
            zIndexRange={[10, 0]}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelect(comp.id, pinSource);
              }}
              onPointerEnter={(e) => {
                if (e.pointerType === 'touch') return;
                e.stopPropagation();
                onHover({
                  componentId: comp.id,
                  screenX: e.clientX,
                  screenY: e.clientY,
                  sourceMode: pinSource,
                });
              }}
              onPointerLeave={() => onHover(null)}
              className={`group flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-medium tracking-tight transition-colors ${
                isSelected
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : isHovered
                    ? 'border-[#00F0FF] bg-[#08161c]/95 text-[#00F0FF]'
                    : 'border-white/25 bg-[#0a0c10]/90 text-white/90 hover:border-[#00F0FF] hover:text-[#00F0FF]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isSelected
                    ? 'bg-white'
                    : isHotspotMode
                      ? 'bg-[#FF9D42]'
                      : 'bg-[#00F0FF]'
                }`}
              />
              <span>{comp.name}</span>
            </button>
          </Html>
        );
      })}

      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping={!isSoftwareGl && !lowPerformanceMode}
        dampingFactor={0.06}
        autoRotate={cinematicOrbit && !isSoftwareGl && !lowPerformanceMode}
        autoRotateSpeed={0.9}
        minDistance={0.55}
        maxDistance={15}
        maxPolarAngle={Math.PI / 2 - 0.03}
        onStart={() => {
          activeTransitionRef.current.active = false;
        }}
      />
    </>
  );
}
