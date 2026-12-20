import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Environment, Html, Lightformer, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { CAR_COMPONENTS, COMPONENT_LIST } from '../../data/components';
import { buildDemoCar, type BuiltCarRig } from '../../three/buildDemoCar';
import { createProceduralTextures } from '../../three/proceduralTextures';
import type {
  CameraViewPreset,
  ComponentId,
  PaintFinish,
  VehicleRecord,
} from '../../types/car';
import { mapMeshNameToComponentId } from '../../utils/componentMapper';

export interface HoverPayload {
  componentId: ComponentId;
  matchedMeshName?: string;
  screenX: number;
  screenY: number;
  sourceMode: 'raycast-mesh' | 'hotspot-fallback';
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

// Reusable math objects outside the frame loop (zero per-frame GC)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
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

interface CarSceneProps {
  vehicle: VehicleRecord;
  finish: PaintFinish;
  cutawayMode: boolean;
  panelsOpen: boolean;
  showLabels: boolean;
  isSoftwareGl: boolean;
  customGlbUrl: string | null;
  cameraRequest: CameraTargetRequest;
  hoveredId: ComponentId | null;
  selectedId: ComponentId | null;
  onHover: (payload: HoverPayload | null) => void;
  onSelect: (
    componentId: ComponentId | null,
    sourceMode: 'raycast-mesh' | 'hotspot-fallback',
    matchedMeshName?: string
  ) => void;
  onModelStatus: (info: {
    mode: 'procedural-multi-mesh' | 'hotspot-fallback' | 'external-glb-mapped' | 'external-glb-fallback';
    mappedCount: number;
    loading: boolean;
    error: string | null;
  }) => void;
}

export function CarScene({
  vehicle,
  finish,
  cutawayMode,
  panelsOpen,
  showLabels,
  isSoftwareGl,
  customGlbUrl,
  cameraRequest,
  hoveredId,
  selectedId,
  onHover,
  onSelect,
  onModelStatus,
}: CarSceneProps) {
  const { camera, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const activeTransitionRef = useRef<{
    position: [number, number, number];
    target: [number, number, number];
    active: boolean;
  }>({
    position: CAMERA_PRESETS.studio.position,
    target: CAMERA_PRESETS.studio.target,
    active: false,
  });

  // Track pointer drag vs click
  const pointerDownRef = useRef<{ x: number; y: number } | null>(null);
  const lastRaycastTimeRef = useRef(0);

  // Highlight outline references
  const hoverOutlinesRef = useRef<OutlineOverlay[]>([]);
  const selectOutlinesRef = useRef<OutlineOverlay[]>([]);

  // Loaded custom GLB scene state
  const [externalModel, setExternalModel] = useState<{
    scene: THREE.Group;
    interactiveMeshes: THREE.Mesh[];
    componentMeshMap: Map<ComponentId, THREE.Mesh[]>;
    mappedCount: number;
  } | null>(null);

  // Procedural textures generated once per renderer
  const textures = useMemo(() => {
    const maxAniso = gl.capabilities.getMaxAnisotropy ? gl.capabilities.getMaxAnisotropy() : 4;
    return createProceduralTextures(Math.min(maxAniso, 8));
  }, [gl]);

  useEffect(() => {
    return () => {
      textures.dispose();
    };
  }, [textures]);

  // Procedural vehicle rig (built cleanly per vehicle silhouette/mode)
  const isFallbackDemo = vehicle.model3d.mode === 'hotspot-fallback' && !customGlbUrl;
  const demoRig = useMemo<BuiltCarRig>(() => {
    return buildDemoCar(textures, finish, {
      silhouetteStyle: vehicle.model3d.silhouetteStyle,
      isSoftwareGl,
      fusedFallbackOnly: isFallbackDemo,
    });
    // Build once per vehicle/fallback mode change; finish updates via effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textures, vehicle.id, vehicle.model3d.silhouetteStyle, isFallbackDemo, isSoftwareGl]);

  useEffect(() => {
    return () => {
      demoRig.dispose();
    };
  }, [demoRig]);

  // Sync paint finish dynamically with zero geometry rebuild
  useEffect(() => {
    demoRig.paintMaterial.color.set(finish.hex);
    demoRig.paintMaterial.metalness = finish.metalness;
    demoRig.paintMaterial.roughness = finish.roughness;
    demoRig.paintMaterial.clearcoat = finish.clearcoat;
    demoRig.paintMaterial.clearcoatRoughness = finish.clearcoatRoughness;
    demoRig.paintMaterial.needsUpdate = true;
  }, [demoRig, finish]);

  // Load optional custom GLB / GLTF model if supplied
  useEffect(() => {
    if (!customGlbUrl) {
      setExternalModel(null);
      if (vehicle.model3d.mode === 'hotspot-fallback') {
        onModelStatus({
          mode: 'hotspot-fallback',
          mappedCount: 0,
          loading: false,
          error: null,
        });
      } else {
        onModelStatus({
          mode: 'procedural-multi-mesh',
          mappedCount: demoRig.componentMeshMap.size,
          loading: false,
          error: null,
        });
      }
      return;
    }

    let cancelled = false;
    onModelStatus({
      mode: 'external-glb-fallback',
      mappedCount: 0,
      loading: true,
      error: null,
    });

    const loader = new GLTFLoader();
    loader.load(
      customGlbUrl,
      (gltf) => {
        if (cancelled) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Normalize longest dimension to ~4.6m car scale & seat bottom flush on Y = 0
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scaleFactor = 4.6 / maxDim;
        model.scale.setScalar(scaleFactor);
        model.position.set(
          -center.x * scaleFactor,
          -box.min.y * scaleFactor,
          -center.z * scaleFactor
        );

        const interactiveMeshes: THREE.Mesh[] = [];
        const componentMeshMap = new Map<ComponentId, THREE.Mesh[]>();

        model.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            const mapped = mapMeshNameToComponentId(mesh.name, mesh.userData?.componentId);
            if (mapped) {
              mesh.userData.componentId = mapped;
              interactiveMeshes.push(mesh);
              const arr = componentMeshMap.get(mapped) ?? [];
              arr.push(mesh);
              componentMeshMap.set(mapped, arr);
            }
          }
        });

        setExternalModel({
          scene: model,
          interactiveMeshes,
          componentMeshMap,
          mappedCount: componentMeshMap.size,
        });

        onModelStatus({
          mode: componentMeshMap.size > 0 ? 'external-glb-mapped' : 'external-glb-fallback',
          mappedCount: componentMeshMap.size,
          loading: false,
          error: null,
        });
      },
      undefined,
      () => {
        if (cancelled) return;
        setExternalModel(null);
        onModelStatus({
          mode: vehicle.model3d.mode,
          mappedCount: demoRig.componentMeshMap.size,
          loading: false,
          error: 'Could not load that GLB/GLTF file. Showing default vehicle model instead.',
        });
      }
    );

    return () => {
      cancelled = true;
    };
  }, [customGlbUrl, vehicle.model3d.mode, demoRig, onModelStatus]);

  // Active raycastable targets
  const activeMeshMap = externalModel ? externalModel.componentMeshMap : demoRig.componentMeshMap;
  const activeInteractiveMeshes = externalModel
    ? externalModel.interactiveMeshes
    : demoRig.interactiveMeshes;
  const isHotspotMode = externalModel
    ? externalModel.mappedCount === 0
    : isFallbackDemo;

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

  // Trigger camera transition whenever cameraRequest changes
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

  // Real Three.js Raycaster pointer listeners attached directly to renderer canvas
  useEffect(() => {
    const dom = gl.domElement;

    const performRaycast = (clientX: number, clientY: number) => {
      if (isHotspotMode || activeInteractiveMeshes.length === 0) return null;
      const rect = dom.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(activeInteractiveMeshes, false);
      if (hits.length === 0) return null;
      const hitMesh = hits[0].object as THREE.Mesh;
      const compId = hitMesh.userData.componentId as ComponentId | undefined;
      if (!compId || !(compId in CAR_COMPONENTS)) return null;
      return { compId, meshName: hitMesh.name };
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (isHotspotMode) {
        dom.style.cursor = 'grab';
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
        });
      } else {
        dom.style.cursor = 'grab';
        onHover(null);
      }
    };

    const handlePointerLeave = () => {
      onHover(null);
    };

    const handlePointerDown = (e: PointerEvent) => {
      pointerDownRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!pointerDownRef.current) return;
      const dx = e.clientX - pointerDownRef.current.x;
      const dy = e.clientY - pointerDownRef.current.y;
      pointerDownRef.current = null;
      // Ignore camera drag releases (> 6px travel)
      if (Math.hypot(dx, dy) > 6) return;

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

  // Smooth per-frame damping: camera preset transitions, X-Ray shell opacity, panel hinges
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);

    // 1. Camera glide transition (stops smoothly upon arrival)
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

    // 2. Smooth X-Ray / Cutaway shell transparency on exterior panels
    if (!externalModel) {
      const targetBodyOpacity = cutawayMode ? 0.16 : 1.0;
      const shouldTransparent = cutawayMode || demoRig.paintMaterial.opacity < 0.99;

      for (const mat of demoRig.cutawayMaterials) {
        const nextOpacity = THREE.MathUtils.damp(mat.opacity, targetBodyOpacity, 7.0, dt);
        mat.opacity = Math.abs(nextOpacity - targetBodyOpacity) < 0.005 ? targetBodyOpacity : nextOpacity;
        const wantTransparent = shouldTransparent && mat.opacity < 0.995;
        if (mat.transparent !== wantTransparent) {
          mat.transparent = wantTransparent;
          mat.depthWrite = !wantTransparent;
          mat.needsUpdate = true;
        }
      }

      // 3. Smooth hood, engine cover, and dihedral door hinges
      const hoodTarget = panelsOpen ? -0.62 : 0;
      const engineTarget = panelsOpen ? 0.72 : 0;
      const doorTarget = panelsOpen ? 0.56 : 0;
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

  // Determine which label / hotspot pins to display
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
    // When labels are toggled on, show curated clear anchors across all 4 categories
    if (cutawayMode) {
      return COMPONENT_LIST.filter(
        (c) =>
          c.category === 'Engine & Performance' ||
          c.category === 'Braking & Suspension' ||
          c.id === 'steering_wheel' ||
          c.id === 'instrument_cluster' ||
          c.id === 'seats'
      );
    }
    return COMPONENT_LIST.filter(
      (c) =>
        c.id === 'front_bumper' ||
        c.id === 'bonnet' ||
        c.id === 'headlights' ||
        c.id === 'wheels' ||
        c.id === 'brake_calipers' ||
        c.id === 'doors' ||
        c.id === 'roof' ||
        c.id === 'spoiler' ||
        c.id === 'rear_diffuser' ||
        c.id === 'exhaust' ||
        c.id === 'tail_lights' ||
        c.id === 'side_mirrors'
    );
  }, [isHotspotMode, showLabels, cutawayMode, vehicle.model3d.fallbackHotspotIds]);

  return (
    <>
      <color attach="background" args={['#050507']} />
      <fog attach="fog" args={['#050507', 12, 26]} />

      {/* Studio 3-point lighting rig + warm/cool contrast */}
      <hemisphereLight args={['#a9c4e6', '#181412', 0.65]} />
      <directionalLight
        position={[6.5, 9.0, 5.5]}
        intensity={2.2}
        color="#fff5e6"
        castShadow={!isSoftwareGl}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-4.5}
        shadow-camera-right={4.5}
        shadow-camera-top={4.5}
        shadow-camera-bottom={-4.5}
        shadow-camera-near={1}
        shadow-camera-far={24}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
      <directionalLight position={[-6, 4, -5]} intensity={1.15} color="#cce8ff" />
      <directionalLight position={[0, 4.5, -7.5]} intensity={1.3} color="#e2f2ff" />

      {/* Procedural studio softbox reflections (zero external HDR 404s) */}
      <Environment resolution={256} frames={1} environmentIntensity={0.9}>
        <Lightformer
          form="rect"
          intensity={3.0}
          position={[0, 7, 1.5]}
          rotation={[Math.PI / 2, 0, 0]}
          scale={[10, 3.5, 1]}
          color="#f8fbff"
        />
        <Lightformer
          form="rect"
          intensity={1.8}
          position={[-7, 3.5, 2]}
          rotation={[0, Math.PI / 2.2, 0]}
          scale={[8, 2, 1]}
          color="#dceeff"
        />
        <Lightformer
          form="rect"
          intensity={2.0}
          position={[7, 3.5, -1.5]}
          rotation={[0, -Math.PI / 2.2, 0]}
          scale={[8, 2, 1]}
          color="#fff0dd"
        />
      </Environment>

      {/* Active 3D Vehicle Model */}
      {externalModel ? (
        <primitive object={externalModel.scene} />
      ) : (
        <primitive object={demoRig.root} />
      )}

      {/* Grounded showroom floor + soft radial contact shadow + subtle precision ring */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.004, 0]} receiveShadow>
        <planeGeometry args={[48, 48]} />
        <meshStandardMaterial color="#07080b" roughness={0.62} metalness={0.35} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <planeGeometry args={[3.4, 6.2]} />
        <meshBasicMaterial
          map={textures.floorShadowMap}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.006, 0]}>
        <ringGeometry args={[3.05, 3.08, 96]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.1} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
        <ringGeometry args={[3.45, 3.462, 96]} />
        <meshBasicMaterial color="#00F0FF" transparent opacity={0.16} depthWrite={false} />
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

      {/* Orbit Controls — cancel automated camera glide on user drag start */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enableDamping={!isSoftwareGl}
        dampingFactor={0.06}
        minDistance={0.55}
        maxDistance={12}
        maxPolarAngle={Math.PI / 2 - 0.03}
        onStart={() => {
          activeTransitionRef.current.active = false;
        }}
      />
    </>
  );
}
