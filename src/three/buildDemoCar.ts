import * as THREE from 'three';
import type {
  BodyKitType,
  ComponentId,
  PaintFinish,
  PartVisibilityState,
  WheelStyleType,
} from '../types/car';
import type { ProceduralTexturePack } from './proceduralTextures';

export interface ExplodeEntry {
  group: THREE.Object3D;
  origin: THREE.Vector3;
  offset: THREE.Vector3;
}

export interface BuiltCarRig {
  root: THREE.Group;
  /** All individual raycastable meshes (each carries userData.componentId) */
  interactiveMeshes: THREE.Mesh[];
  /** Exterior painted meshes whose color/finish responds to the color picker */
  paintMeshes: THREE.Mesh[];
  /** Exterior shell materials that smoothly fade in X-Ray / cutaway mode */
  cutawayMaterials: THREE.MeshPhysicalMaterial[];
  /** Glass material */
  glassMaterial: THREE.MeshPhysicalMaterial;
  /** Paint material (shared instance for crisp color/metalness updates) */
  paintMaterial: THREE.MeshPhysicalMaterial;
  /** Interior upholstery material (shared across seats, dashboard, steering wheel) */
  interiorMaterial: THREE.MeshPhysicalMaterial;
  /** Brake caliper paint material */
  caliperMaterial: THREE.MeshPhysicalMaterial;
  /** Wheel rim spoke & barrel materials */
  wheelAlloyMaterial: THREE.MeshPhysicalMaterial;
  machinedAlloyMaterial: THREE.MeshPhysicalMaterial;
  /** Rear swan-neck wing group for live spoiler toggle */
  spoilerGroup: THREE.Group;
  /** Swap wheel rim design live without rebuilding geometry */
  setWheelStyle: (style: WheelStyleType) => void;
  /** Toggle exterior aero body-kit assemblies (stock / aero-carbon / track-pack) */
  setBodyKit: (kit: BodyKitType) => void;
  /** Pivot groups for opening hood & doors */
  bonnetPivot: THREE.Group;
  engineCoverPivot: THREE.Group;
  doorLeftPivot: THREE.Group;
  doorRightPivot: THREE.Group;
  /** Category groups for instant part visibility toggling */
  categoryGroups: Record<keyof PartVisibilityState, THREE.Object3D[]>;
  /** Calibrated outward offset vectors for Exploded View animation */
  explodeEntries: ExplodeEntry[];
  /** Component-id to array of meshes map for cyan/orange highlight outlines */
  componentMeshMap: Map<ComponentId, THREE.Mesh[]>;
  dispose: () => void;
}

function createHelicalSpringGeometry(
  radius: number,
  height: number,
  turns: number,
  tubeRadius: number
): THREE.TubeGeometry {
  const pts: THREE.Vector3[] = [];
  const samples = turns * 12;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const angle = t * turns * Math.PI * 2;
    pts.push(
      new THREE.Vector3(Math.cos(angle) * radius, (t - 0.5) * height, Math.sin(angle) * radius)
    );
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, samples, tubeRadius, 8, false);
}

function createTyreGeometry(outerR: number, innerR: number, width: number): THREE.LatheGeometry {
  const hw = width / 2;
  const bulge = width * 0.062;
  const pts = [
    new THREE.Vector2(innerR, -hw * 0.9),
    new THREE.Vector2(innerR + (outerR - innerR) * 0.45, -hw - bulge),
    new THREE.Vector2(outerR - 0.018, -hw * 0.94),
    new THREE.Vector2(outerR, -hw * 0.72),
    new THREE.Vector2(outerR, hw * 0.72),
    new THREE.Vector2(outerR - 0.018, hw * 0.94),
    new THREE.Vector2(innerR + (outerR - innerR) * 0.45, hw + bulge),
    new THREE.Vector2(innerR, hw * 0.9),
  ];
  const geo = new THREE.LatheGeometry(pts, 44);
  geo.rotateZ(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ultra-detailed, photorealistically shaded GT supercar rig with 32 individually
 * identifiable, raycastable components AND calibrated non-overlapping Exploded View offsets
 * separating Exterior, Engine, Braking/Suspension, and Interior assemblies cleanly.
 * Coordinate system: +Z = Front, -Z = Rear, +Y = Up (wheels sit flush on Y = 0), X = Width.
 */
export function buildDemoCar(
  textures: ProceduralTexturePack,
  initialFinish: PaintFinish,
  options: {
    silhouetteStyle?: 'apex-gt' | 'strada-gt' | 'volta-ev' | 'sedan' | 'suv' | 'wagon';
    isSoftwareGl?: boolean;
    fusedFallbackOnly?: boolean;
  } = {}
): BuiltCarRig {
  const { silhouetteStyle = 'apex-gt', isSoftwareGl = false, fusedFallbackOnly = false } = options;
  const isSedan = silhouetteStyle === 'sedan';
  const isSuv = silhouetteStyle === 'suv';
  const isWagon = silhouetteStyle === 'wagon';
  const isTall = isSuv;
  const yLift = isSuv ? 0.22 : isSedan || isWagon ? 0.08 : 0;

  const root = new THREE.Group();
  root.name = 'carverse_vehicle_root';

  const interactiveMeshes: THREE.Mesh[] = [];
  const paintMeshes: THREE.Mesh[] = [];
  const cutawayMaterials: THREE.MeshPhysicalMaterial[] = [];
  const componentMeshMap = new Map<ComponentId, THREE.Mesh[]>();
  const explodeEntries: ExplodeEntry[] = [];
  const categoryGroups: Record<keyof PartVisibilityState, THREE.Object3D[]> = {
    exterior: [],
    engine: [],
    braking: [],
    interior: [],
  };
  const wheelStyleGroups: Record<WheelStyleType, THREE.Group[]> = {
    'y-spoke': [],
    'aero-disc': [],
    'split-5': [],
  };

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  const registerExplode = (
    group: THREE.Object3D,
    offset: [number, number, number],
    category: keyof PartVisibilityState
  ) => {
    categoryGroups[category].push(group);
    if (!fusedFallbackOnly) {
      explodeEntries.push({
        group,
        origin: group.position.clone(),
        offset: new THREE.Vector3(offset[0], offset[1], offset[2]),
      });
    }
    root.add(group);
    return group;
  };

  // Upgraded Photorealistic PBR Materials
  const paintMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialFinish.hex),
      metalness: initialFinish.metalness,
      roughness: initialFinish.roughness,
      clearcoat: initialFinish.clearcoat,
      clearcoatRoughness: initialFinish.clearcoatRoughness,
      reflectivity: 1.0,
      envMapIntensity: 1.45,
      transparent: false,
      opacity: 1,
    })
  );
  cutawayMaterials.push(paintMaterial);

  const carbonMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.carbonAlbedo,
      bumpMap: textures.carbonBump,
      bumpScale: 0.008,
      metalness: 0.38,
      roughness: 0.34,
      clearcoat: 0.78,
      clearcoatRoughness: 0.16,
      envMapIntensity: 1.2,
      transparent: false,
      opacity: 1,
    })
  );
  cutawayMaterials.push(carbonMat);

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x101216,
      metalness: 0.28,
      roughness: 0.62,
    })
  );

  const alloyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x4b525e,
      metalness: 0.94,
      roughness: 0.2,
      clearcoat: 0.5,
      clearcoatRoughness: 0.18,
      envMapIntensity: 1.5,
    })
  );

  const machinedAlloyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xc9d0da,
      metalness: 0.96,
      roughness: 0.16,
      clearcoat: 0.25,
      envMapIntensity: 1.6,
    })
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa4998e,
      metalness: 0.92,
      roughness: 0.24,
      envMapIntensity: 1.45,
    })
  );

  const engineBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8b929d,
      metalness: 0.86,
      roughness: 0.32,
      envMapIntensity: 1.35,
    })
  );

  const tyreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x15171b,
      bumpMap: textures.tyreTreadBump,
      bumpScale: 0.014,
      metalness: 0.06,
      roughness: 0.86,
    })
  );

  const glassMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c1420,
      metalness: 0.1,
      roughness: 0.04,
      transmission: isSoftwareGl ? 0 : 0.76,
      thickness: 0.14,
      ior: 1.52,
      transparent: true,
      opacity: isSoftwareGl ? 0.5 : 0.92,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      envMapIntensity: 1.5,
    })
  );

  const grilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grilleMap,
      metalness: 0.68,
      roughness: 0.44,
    })
  );

  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6f8ff,
      emissive: 0xdff6ff,
      emissiveIntensity: 2.4,
      roughness: 0.12,
      metalness: 0.25,
    })
  );

  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff1e2d,
      emissive: 0xff1224,
      emissiveIntensity: 2.6,
      roughness: 0.16,
      metalness: 0.15,
    })
  );

  const caliperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe65a00,
      metalness: 0.48,
      roughness: 0.24,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
    })
  );

  const brakeDiscMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.brakeDiscMap,
      metalness: 0.68,
      roughness: 0.36,
    })
  );

  const springMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      metalness: 0.76,
      roughness: 0.24,
    })
  );

  const alcantaraMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x1a1c22,
      metalness: 0.04,
      roughness: 0.94,
      sheen: 0.35,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color(0x3a3f4a),
    })
  );

  const batteryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2c3b,
      metalness: 0.8,
      roughness: 0.28,
    })
  );

  const hvOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.28,
      roughness: 0.38,
    })
  );

  const radiatorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.radiatorFinMap,
      metalness: 0.84,
      roughness: 0.35,
    })
  );

  const clusterScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.clusterScreenMap,
      emissive: 0xffffff,
      emissiveMap: textures.clusterScreenMap,
      emissiveIntensity: 1.2,
      roughness: 0.14,
    })
  );

  const infoScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.infotainmentScreenMap,
      emissive: 0xffffff,
      emissiveMap: textures.infotainmentScreenMap,
      emissiveIntensity: 1.1,
      roughness: 0.14,
    })
  );

  const registerMesh = (
    mesh: THREE.Mesh,
    componentId: ComponentId,
    opts?: { isPaint?: boolean; castShadow?: boolean }
  ) => {
    mesh.name = `${componentId}_${mesh.name || 'part'}`;
    mesh.castShadow = opts?.castShadow ?? true;
    mesh.receiveShadow = true;

    if (!fusedFallbackOnly) {
      mesh.userData.componentId = componentId;
      interactiveMeshes.push(mesh);
      const list = componentMeshMap.get(componentId) ?? [];
      list.push(mesh);
      componentMeshMap.set(componentId, list);
    }

    if (opts?.isPaint) {
      paintMeshes.push(mesh);
    }
    return mesh;
  };

  // Structural inner chassis floor tub (stationary anchor center for Exploded View!)
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'chassis_tub';
  const floorGeo = trackGeo(new THREE.BoxGeometry(1.56, 0.08, 3.8));
  const floorMesh = new THREE.Mesh(floorGeo, darkTrimMat);
  floorMesh.position.set(0, 0.18, 0.02);
  floorMesh.receiveShadow = true;
  floorMesh.castShadow = true;
  chassisGroup.add(floorMesh);

  for (const side of [-1, 1]) {
    const skirtGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.1, 2.02));
    const skirt = new THREE.Mesh(skirtGeo, carbonMat);
    skirt.position.set(side * 0.91, 0.19, 0.02);
    skirt.castShadow = true;
    chassisGroup.add(skirt);
  }
  root.add(chassisGroup);

  // ══════════════════ SCULPTED SIDE BODY FLANKS (Exterior) ══════════════════
  const bodyZLen =
    silhouetteStyle === 'strada-gt' || isSedan || isWagon ? 1.06 : isSuv ? 1.02 : 1.0;
  const frontZ = 1.38;
  const rearZ = -1.36;
  const flankBelt = isSuv ? 1.12 : isSedan || isWagon ? 0.9 : 0.79;
  const rearShoulder = isSuv ? 1.14 : isWagon ? 0.94 : isSedan ? 0.92 : 0.89;

  const sideShape = new THREE.Shape();
  sideShape.moveTo(-2.22 * bodyZLen, 0.24 + yLift * 0.4);
  sideShape.lineTo(-1.82, 0.2 + yLift * 0.4);
  sideShape.absarc(rearZ, 0.365 + yLift * 0.35, isSuv ? 0.46 : 0.415, Math.PI + 0.35, -0.35, true);
  sideShape.lineTo(0.95, 0.18 + yLift * 0.4);
  sideShape.absarc(frontZ, 0.35 + yLift * 0.35, isSuv ? 0.45 : 0.4, Math.PI + 0.35, -0.35, true);
  sideShape.lineTo(2.26, 0.24 + yLift * 0.4);
  if (isSuv) {
    sideShape.lineTo(2.3, 1.06);
    sideShape.quadraticCurveTo(2.24, 1.14, 1.98, 1.14);
    sideShape.lineTo(1.02, 1.14);
    sideShape.lineTo(-1.02, 1.14);
    sideShape.lineTo(-2.14, 1.14);
    sideShape.lineTo(-2.24, 0.28);
  } else {
    sideShape.quadraticCurveTo(2.34, 0.48 + yLift * 0.5, 2.1, 0.62 + yLift * 0.7);
    sideShape.bezierCurveTo(1.85, 0.78 + yLift * 0.8, 1.48, 0.86 + yLift * 0.8, 1.05, flankBelt);
    sideShape.bezierCurveTo(0.45, flankBelt - 0.02, -0.45, flankBelt, -0.95, rearShoulder);
    sideShape.bezierCurveTo(-1.35, rearShoulder + 0.06, -1.78, rearShoulder + 0.04, -2.18, 0.82 + yLift * 0.6);
    sideShape.quadraticCurveTo(-2.31, 0.68 + yLift * 0.5, -2.22 * bodyZLen, 0.24 + yLift * 0.4);
  }

  const sideFlankGeo = trackGeo(
    new THREE.ExtrudeGeometry(sideShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 4,
      curveSegments: 24,
    })
  );
  sideFlankGeo.rotateY(-Math.PI / 2);

  for (const side of [-1, 1]) {
    const flankGroup = new THREE.Group();
    const flank = new THREE.Mesh(sideFlankGeo, paintMaterial);
    flank.position.set(side === -1 ? -0.62 : 0.9, 0, 0);
    flank.name = side === -1 ? 'left_fender_quarter' : 'right_fender_quarter';
    flank.castShadow = true;
    flank.receiveShadow = true;
    paintMeshes.push(flank);
    flankGroup.add(flank);

    const scoopGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.56));
    const scoop = new THREE.Mesh(scoopGeo, darkTrimMat);
    scoop.position.set(side * 0.93, 0.56, -0.62);
    scoop.rotation.y = side * -0.14;
    flankGroup.add(scoop);

    registerExplode(flankGroup, [side * 0.72, 0.42, 0], 'exterior');
  }

  // ══════════════════ 1. FRONT BUMPER & SPLITTER ══════════════════
  const frontBumperGroup = new THREE.Group();
  const bumperMainGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.26, 0.42));
  const bumperMain = registerMesh(new THREE.Mesh(bumperMainGeo, paintMaterial), 'front_bumper', {
    isPaint: true,
  });
  bumperMain.position.set(0, 0.42, 2.08);
  frontBumperGroup.add(bumperMain);

  const splitterGeo = trackGeo(new THREE.BoxGeometry(1.94, 0.045, 0.48));
  const splitter = registerMesh(new THREE.Mesh(splitterGeo, carbonMat), 'front_bumper');
  splitter.position.set(0, 0.17, 2.15);
  frontBumperGroup.add(splitter);

  for (const side of [-1, 1]) {
    const canardGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.03, 0.28));
    const canard = registerMesh(new THREE.Mesh(canardGeo, carbonMat), 'front_bumper');
    canard.position.set(side * 0.94, 0.29, 2.1);
    canard.rotation.z = side * 0.25;
    frontBumperGroup.add(canard);
  }
  registerExplode(frontBumperGroup, [0, -0.06, 1.08], 'exterior');

  // ══════════════════ 2. FRONT GRILLE ══════════════════
  const grilleGroup = new THREE.Group();
  const grilleGeo = trackGeo(
    new THREE.BoxGeometry(isSedan ? 1.18 : 1.36, isSuv ? 0.42 : isSedan ? 0.32 : 0.2, 0.08)
  );
  const grilleMesh = registerMesh(new THREE.Mesh(grilleGeo, grilleMat), 'front_grille');
  grilleMesh.position.set(0, isSuv ? 0.78 : isSedan ? 0.46 : 0.31, 2.28);
  grilleGroup.add(grilleMesh);

  const bladeGeo = trackGeo(
    new THREE.BoxGeometry(isSedan ? 0.05 : 1.32, isSedan ? 0.3 : 0.025, 0.1)
  );
  const grilleBlade = registerMesh(new THREE.Mesh(bladeGeo, darkTrimMat), 'front_grille');
  grilleBlade.position.set(0, isSuv ? 0.78 : isSedan ? 0.46 : 0.31, 2.29);
  grilleGroup.add(grilleBlade);
  registerExplode(grilleGroup, [0, -0.04, 1.48], 'exterior');

  // ══════════════════ 3. HEADLIGHTS ══════════════════
  for (const side of [-1, 1]) {
    const hlGroup = new THREE.Group();
    const housingGeo = trackGeo(
      new THREE.BoxGeometry(isSuv ? 0.26 : 0.46, isSuv ? 0.22 : 0.09, 0.32)
    );
    const housing = registerMesh(new THREE.Mesh(housingGeo, darkTrimMat), 'headlights');
    housing.position.set(side * 0.68, isSuv ? 0.84 : isSedan ? 0.68 : 0.59, isSuv ? 2.15 : 2.04);
    housing.rotation.y = side * (isSuv ? -0.04 : -0.22);
    housing.rotation.x = isSuv ? 0 : 0.2;
    hlGroup.add(housing);

    const drlGeo = trackGeo(
      new THREE.BoxGeometry(
        silhouetteStyle === 'volta-ev' ? 0.85 : isSuv ? 0.22 : 0.42,
        isSuv ? 0.045 : 0.028,
        0.06
      )
    );
    const drl = registerMesh(new THREE.Mesh(drlGeo, headlightMat), 'headlights');
    drl.position.set(
      silhouetteStyle === 'volta-ev' ? side * 0.42 : side * 0.68,
      isSuv ? 0.84 : isSedan ? 0.68 : 0.59,
      isSuv ? 2.3 : 2.18
    );
    drl.rotation.y = silhouetteStyle === 'volta-ev' || isSuv ? 0 : side * -0.22;
    hlGroup.add(drl);
    registerExplode(hlGroup, [side * 0.28, 0.18, 0.96], 'exterior');
  }

  // ══════════════════ 4. BONNET / HOOD (Hinged Pivot + Explode) ══════════════════
  const bonnetPivot = new THREE.Group();
  bonnetPivot.name = 'bonnet_pivot';
  bonnetPivot.position.set(0, isSuv ? 1.15 : isSedan || isWagon ? 0.89 : 0.77, 0.94);

  const hoodShape = new THREE.Shape();
  if (isSuv) {
    hoodShape.moveTo(0, 0);
    hoodShape.lineTo(1.24, -0.04);
    hoodShape.lineTo(1.24, -0.09);
    hoodShape.lineTo(0, -0.05);
    hoodShape.closePath();
  } else {
    hoodShape.moveTo(0, 0);
    hoodShape.bezierCurveTo(0.45, -0.02, 0.92, -0.1, 1.24, -0.22);
    hoodShape.lineTo(1.22, -0.26);
    hoodShape.bezierCurveTo(0.88, -0.15, 0.45, -0.07, 0, -0.05);
    hoodShape.closePath();
  }

  const hoodGeo = trackGeo(
    new THREE.ExtrudeGeometry(hoodShape, {
      depth: 1.32,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.025,
      bevelSegments: 4,
    })
  );
  hoodGeo.rotateY(-Math.PI / 2);
  const hoodMesh = registerMesh(new THREE.Mesh(hoodGeo, paintMaterial), 'bonnet', {
    isPaint: true,
  });
  hoodMesh.position.set(0.66, 0.02, 0);
  bonnetPivot.add(hoodMesh);

  const hoodVentGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.025, 0.24));
  const hoodVent = registerMesh(new THREE.Mesh(hoodVentGeo, carbonMat), 'bonnet');
  hoodVent.position.set(0, isSuv ? 0.01 : -0.09, 0.68);
  hoodVent.rotation.x = isSuv ? 0.02 : 0.2;
  bonnetPivot.add(hoodVent);
  registerExplode(bonnetPivot, [0, 0.95, 0.46], 'exterior');

  // ══════════════════ 5. ROOF & PILLARS ══════════════════
  const roofGroup = new THREE.Group();
  const roofShape = new THREE.Shape();
  if (isSuv) {
    roofShape.moveTo(-2.12, 1.15);
    roofShape.lineTo(-2.02, 1.84);
    roofShape.lineTo(0.56, 1.84);
    roofShape.lineTo(0.68, 1.74);
    roofShape.lineTo(-1.94, 1.74);
    roofShape.lineTo(-2.02, 1.15);
    roofShape.closePath();
  } else if (isWagon) {
    roofShape.moveTo(-2.14, 0.95);
    roofShape.bezierCurveTo(-2.02, 1.36, -1.6, 1.44, -0.8, 1.44);
    roofShape.lineTo(0.28, 1.38);
    roofShape.lineTo(0.32, 1.32);
    roofShape.lineTo(-1.74, 1.36);
    roofShape.lineTo(-2.06, 0.95);
    roofShape.closePath();
  } else if (isSedan) {
    roofShape.moveTo(-1.58, 0.94);
    roofShape.bezierCurveTo(-1.12, 1.38, -0.58, 1.44, 0.26, 1.38);
    roofShape.lineTo(0.3, 1.32);
    roofShape.bezierCurveTo(-0.56, 1.36, -1.08, 1.3, -1.52, 0.9);
    roofShape.closePath();
  } else {
    roofShape.moveTo(-1.12, 0.88);
    roofShape.bezierCurveTo(-0.78, 1.18, -0.35, 1.24, 0.14, 1.21);
    roofShape.lineTo(0.18, 1.16);
    roofShape.bezierCurveTo(-0.34, 1.18, -0.76, 1.12, -1.12, 0.82);
    roofShape.closePath();
  }

  const roofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: isSuv ? 1.48 : isSedan || isWagon ? 1.24 : 1.12,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.035,
      bevelSegments: 5,
    })
  );
  roofGeo.rotateY(-Math.PI / 2);
  const roofMesh = registerMesh(
    new THREE.Mesh(roofGeo, silhouetteStyle === 'apex-gt' ? carbonMat : paintMaterial),
    'roof',
    { isPaint: silhouetteStyle !== 'apex-gt' }
  );
  roofMesh.position.set(isSuv ? 0.74 : isSedan || isWagon ? 0.62 : 0.56, 0, 0);
  roofGroup.add(roofMesh);

  for (const side of [-1, 1]) {
    const aPillarGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.06, isSuv ? 0.72 : 0.92));
    const aPillar = registerMesh(new THREE.Mesh(aPillarGeo, darkTrimMat), 'roof');
    aPillar.position.set(
      side * (isSuv ? 0.72 : 0.62),
      isSuv ? 1.45 : isSedan || isWagon ? 1.12 : 0.99,
      isSuv ? 0.72 : 0.56
    );
    aPillar.rotation.x = isSuv ? 1.18 : 0.45;
    aPillar.rotation.z = side * (isSuv ? 0.03 : 0.12);
    roofGroup.add(aPillar);
  }
  registerExplode(roofGroup, [0, 1.38, 0], 'exterior');

  // Engine Deck Cover (rear hinged)
  const engineCoverPivot = new THREE.Group();
  engineCoverPivot.name = 'engine_cover_pivot';
  engineCoverPivot.position.set(0, 0.94, -0.58);

  const deckGeo = trackGeo(new THREE.BoxGeometry(1.16, 0.055, 1.15));
  const deckMesh = registerMesh(new THREE.Mesh(deckGeo, paintMaterial), 'rear_bumper', {
    isPaint: true,
  });
  deckMesh.position.set(0, -0.04, -0.62);
  deckMesh.rotation.x = -0.08;
  engineCoverPivot.add(deckMesh);

  const engineGlassGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.03, 0.78));
  const engineGlass = registerMesh(new THREE.Mesh(engineGlassGeo, glassMaterial), 'windows');
  engineGlass.position.set(0, 0.0, -0.54);
  engineGlass.rotation.x = -0.08;
  engineCoverPivot.add(engineGlass);
  registerExplode(engineCoverPivot, [0, 1.16, -0.62], 'exterior');

  // ══════════════════ 6. WINDOWS (Windscreen & Side Glass) ══════════════════
  const windowsGroup = new THREE.Group();
  const windshieldGeo = trackGeo(
    new THREE.BoxGeometry(isSuv ? 1.48 : 1.24, 0.03, isSuv ? 0.68 : 0.98)
  );
  const windshield = registerMesh(new THREE.Mesh(windshieldGeo, glassMaterial), 'windows');
  windshield.position.set(
    0,
    isSuv ? 1.46 : isSedan || isWagon ? 1.14 : 1.0,
    isSuv ? 0.72 : 0.58
  );
  windshield.rotation.x = isSuv ? 1.18 : 0.47;
  windshield.renderOrder = 3;
  windowsGroup.add(windshield);

  for (const side of [-1, 1]) {
    const sideWinShape = new THREE.Shape();
    if (isSuv) {
      sideWinShape.moveTo(-1.92, 1.16);
      sideWinShape.lineTo(0.76, 1.16);
      sideWinShape.lineTo(0.56, 1.72);
      sideWinShape.lineTo(-1.92, 1.72);
      sideWinShape.closePath();
    } else if (isWagon) {
      sideWinShape.moveTo(-1.82, 0.92);
      sideWinShape.lineTo(0.8, 0.9);
      sideWinShape.lineTo(0.28, 1.32);
      sideWinShape.lineTo(-1.66, 1.34);
      sideWinShape.closePath();
    } else if (isSedan) {
      sideWinShape.moveTo(-1.32, 0.9);
      sideWinShape.lineTo(0.8, 0.9);
      sideWinShape.quadraticCurveTo(0.26, 1.32, -0.35, 1.34);
      sideWinShape.quadraticCurveTo(-0.98, 1.3, -1.32, 0.9);
    } else {
      sideWinShape.moveTo(-0.56, 0.8);
      sideWinShape.lineTo(0.76, 0.78);
      sideWinShape.quadraticCurveTo(0.32, 1.12, -0.06, 1.14);
      sideWinShape.quadraticCurveTo(-0.46, 1.1, -0.56, 0.8);
    }
    const sideWinGeo = trackGeo(
      new THREE.ExtrudeGeometry(sideWinShape, { depth: 0.025, bevelEnabled: false })
    );
    sideWinGeo.rotateY(-Math.PI / 2);
    const sideWin = registerMesh(new THREE.Mesh(sideWinGeo, glassMaterial), 'windows');
    sideWin.position.set(side * (isSuv ? 0.76 : isSedan || isWagon ? 0.72 : 0.67), 0.01, 0);
    sideWin.rotation.z = side * (isSuv ? -0.02 : -0.18);
    sideWin.renderOrder = 3;
    windowsGroup.add(sideWin);
  }
  registerExplode(windowsGroup, [0, 1.62, 0.28], 'exterior');

  // ══════════════════ 7. DOORS (Left & Right Hinged + Explode) ══════════════════
  const makeDoor = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.93, 0.52, 0.72);
    const doorGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.54, 1.26));
    const doorMesh = registerMesh(new THREE.Mesh(doorGeo, paintMaterial), 'doors', {
      isPaint: true,
    });
    doorMesh.name = side === -1 ? 'door_left' : 'door_right';
    doorMesh.position.set(side * 0.03, 0, -0.63);
    pivot.add(doorMesh);

    const handleGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.036, 0.2));
    const handle = registerMesh(new THREE.Mesh(handleGeo, darkTrimMat), 'doors');
    handle.position.set(side * 0.095, 0.14, -0.96);
    pivot.add(handle);

    const creaseGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.11, 0.96));
    const crease = registerMesh(new THREE.Mesh(creaseGeo, carbonMat), 'doors');
    crease.position.set(side * 0.085, -0.14, -0.64);
    crease.rotation.z = side * 0.15;
    pivot.add(crease);

    return pivot;
  };

  const doorLeftPivot = registerExplode(makeDoor(-1), [-1.18, 0.18, 0], 'exterior') as THREE.Group;
  const doorRightPivot = registerExplode(makeDoor(1), [1.18, 0.18, 0], 'exterior') as THREE.Group;

  // ══════════════════ 8. SIDE MIRRORS ══════════════════
  for (const side of [-1, 1]) {
    const mirGroup = new THREE.Group();
    const stalkGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.07));
    const stalk = registerMesh(new THREE.Mesh(stalkGeo, darkTrimMat), 'side_mirrors');
    stalk.position.set(side * 0.94, 0.82, 0.66);
    stalk.rotation.z = side * 0.35;
    mirGroup.add(stalk);

    const capGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.16));
    const cap = registerMesh(new THREE.Mesh(capGeo, carbonMat), 'side_mirrors');
    cap.position.set(side * 1.04, 0.87, 0.64);
    cap.rotation.y = side * -0.18;
    mirGroup.add(cap);

    registerExplode(mirGroup, [side * 1.48, 0.42, 0.25], 'exterior');
  }

  // ══════════════════ 9. REAR BUMPER, TAIL LIGHTS, DIFFUSER & EXHAUST ══════════════════
  const rearBumperGroup = new THREE.Group();
  const rearBumperGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.42, 0.28));
  const rearBumper = registerMesh(new THREE.Mesh(rearBumperGeo, paintMaterial), 'rear_bumper', {
    isPaint: true,
  });
  rearBumper.position.set(0, 0.56, -2.14);
  rearBumperGroup.add(rearBumper);

  for (const side of [-1, 1]) {
    const rVentGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.18, 0.08));
    const rVent = registerMesh(new THREE.Mesh(rVentGeo, grilleMat), 'rear_bumper');
    rVent.position.set(side * 0.58, 0.56, -2.26);
    rearBumperGroup.add(rVent);
  }
  registerExplode(rearBumperGroup, [0, -0.02, -1.06], 'exterior');

  const tailLightsGroup = new THREE.Group();
  const tlHousingGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.085, 0.1));
  const tlHousing = registerMesh(new THREE.Mesh(tlHousingGeo, darkTrimMat), 'tail_lights');
  tlHousing.position.set(0, 0.76, -2.24);
  tailLightsGroup.add(tlHousing);

  const tlBladeGeo = trackGeo(new THREE.BoxGeometry(1.7, 0.032, 0.06));
  const tlBlade = registerMesh(new THREE.Mesh(tlBladeGeo, taillightMat), 'tail_lights');
  tlBlade.position.set(0, 0.76, -2.28);
  tailLightsGroup.add(tlBlade);
  registerExplode(tailLightsGroup, [0, 0.28, -1.42], 'exterior');

  const diffuserGroup = new THREE.Group();
  const diffBaseGeo = trackGeo(new THREE.BoxGeometry(1.76, 0.18, 0.34));
  const diffBase = registerMesh(new THREE.Mesh(diffBaseGeo, carbonMat), 'rear_diffuser');
  diffBase.position.set(0, 0.23, -2.1);
  diffBase.rotation.x = 0.24;
  diffuserGroup.add(diffBase);

  for (let i = -2.5; i <= 2.5; i += 1) {
    const finGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.2, 0.42));
    const fin = registerMesh(new THREE.Mesh(finGeo, carbonMat), 'rear_diffuser');
    fin.position.set(i * 0.26, 0.2, -2.13);
    fin.rotation.x = 0.18;
    diffuserGroup.add(fin);
  }
  registerExplode(diffuserGroup, [0, -0.34, -1.2], 'exterior');

  const exhaustTipsGroup = new THREE.Group();
  [-0.46, -0.32, 0.32, 0.46].forEach((ox) => {
    const tipGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.22, 20, 1, true));
    tipGeo.rotateX(Math.PI / 2);
    const tip = registerMesh(new THREE.Mesh(tipGeo, titaniumMat), 'exhaust');
    tip.position.set(ox, 0.35, -2.24);
    exhaustTipsGroup.add(tip);

    const boreGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 16));
    boreGeo.rotateX(Math.PI / 2);
    const bore = registerMesh(new THREE.Mesh(boreGeo, darkTrimMat), 'exhaust');
    bore.position.set(ox, 0.35, -2.22);
    exhaustTipsGroup.add(bore);
  });
  registerExplode(exhaustTipsGroup, [0, -0.14, -1.52], 'exterior');

  // ══════════════════ 10. SWAN-NECK REAR SPOILER ══════════════════
  const spoilerGroup = new THREE.Group();
  const wingGeo = trackGeo(new THREE.BoxGeometry(1.76, 0.04, 0.34));
  const wingMesh = registerMesh(new THREE.Mesh(wingGeo, carbonMat), 'spoiler');
  wingMesh.position.set(0, 1.04, -2.12);
  wingMesh.rotation.x = 0.12;
  spoilerGroup.add(wingMesh);

  for (const side of [-1, 1]) {
    const epGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.16, 0.4));
    const ep = registerMesh(new THREE.Mesh(epGeo, carbonMat), 'spoiler');
    ep.position.set(side * 0.88, 1.01, -2.12);
    spoilerGroup.add(ep);

    const strutGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.26, 0.16));
    const strut = registerMesh(new THREE.Mesh(strutGeo, darkTrimMat), 'spoiler');
    strut.position.set(side * 0.38, 0.94, -2.02);
    strut.rotation.x = -0.35;
    spoilerGroup.add(strut);
  }
  registerExplode(spoilerGroup, [0, 0.96, -0.92], 'exterior');

  // ══════════════════ 10B. BODY-KIT AERO ASSEMBLIES (Aero Carbon & Track Pack) ══════════════════
  const aeroCarbonKitGroup = new THREE.Group();
  aeroCarbonKitGroup.name = 'bodykit_aero_carbon';
  aeroCarbonKitGroup.visible = false;

  // Extended carbon front splitter blade
  const aeroSplitterGeo = trackGeo(new THREE.BoxGeometry(1.94, 0.028, 0.38));
  const aeroSplitter = registerMesh(new THREE.Mesh(aeroSplitterGeo, carbonMat), 'front_bumper');
  aeroSplitter.position.set(0, 0.165 + yLift * 0.4, 2.27);
  aeroCarbonKitGroup.add(aeroSplitter);

  // Extended carbon side aero skirts (left & right)
  for (const side of [-1, 1]) {
    const skirtGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.032, 1.98));
    const skirt = registerMesh(new THREE.Mesh(skirtGeo, carbonMat), 'doors');
    skirt.position.set(side * 0.94, 0.175 + yLift * 0.4, 0.02);
    aeroCarbonKitGroup.add(skirt);

    const rearSkirtFinGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.14, 0.22));
    const rearSkirtFin = registerMesh(new THREE.Mesh(rearSkirtFinGeo, carbonMat), 'doors');
    rearSkirtFin.position.set(side * 1.0, 0.24 + yLift * 0.4, -0.84);
    aeroCarbonKitGroup.add(rearSkirtFin);
  }

  // Aggressive rear diffuser strakes
  for (const dx of [-0.62, -0.34, 0, 0.34, 0.62]) {
    const strakeGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.15, 0.36));
    const strake = registerMesh(new THREE.Mesh(strakeGeo, carbonMat), 'rear_diffuser');
    strake.position.set(dx, 0.23 + yLift * 0.4, -2.14);
    strake.rotation.x = 0.2;
    aeroCarbonKitGroup.add(strake);
  }
  registerExplode(aeroCarbonKitGroup, [0, -0.22, -0.4], 'exterior');

  const trackPackKitGroup = new THREE.Group();
  trackPackKitGroup.name = 'bodykit_track_pack';
  trackPackKitGroup.visible = false;

  // Front twin dive-plane canards + wider splitter endplates
  for (const side of [-1, 1]) {
    const upperCanardGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.022, 0.34));
    const upperCanard = registerMesh(new THREE.Mesh(upperCanardGeo, carbonMat), 'front_bumper');
    upperCanard.position.set(side * 0.96, 0.43 + yLift * 0.45, 2.02);
    upperCanard.rotation.z = side * 0.24;
    upperCanard.rotation.y = side * 0.22;
    trackPackKitGroup.add(upperCanard);

    const splitterPlateGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.16, 0.36));
    const splitterPlate = registerMesh(new THREE.Mesh(splitterPlateGeo, carbonMat), 'front_bumper');
    splitterPlate.position.set(side * 0.97, 0.24 + yLift * 0.4, 2.26);
    trackPackKitGroup.add(splitterPlate);

    // Wide rear track aero winglet blades
    const sideBladeGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.024, 1.05));
    const sideBlade = registerMesh(new THREE.Mesh(sideBladeGeo, carbonMat), 'doors');
    sideBlade.position.set(side * 1.02, 0.2 + yLift * 0.4, -0.15);
    trackPackKitGroup.add(sideBlade);

    // Aggressive rear wing endplate extensions
    const extEpGeo = trackGeo(new THREE.BoxGeometry(0.032, 0.28, 0.52));
    const extEp = registerMesh(new THREE.Mesh(extEpGeo, carbonMat), 'spoiler');
    extEp.position.set(side * 0.99, 1.08, -2.14);
    trackPackKitGroup.add(extEp);
  }

  // Track Pack upper Gurney flap + wider carbon wing bar
  const trackWingGeo = trackGeo(new THREE.BoxGeometry(1.98, 0.035, 0.42));
  const trackWing = registerMesh(new THREE.Mesh(trackWingGeo, carbonMat), 'spoiler');
  trackWing.position.set(0, 1.13, -2.15);
  trackWing.rotation.x = 0.18;
  trackPackKitGroup.add(trackWing);

  const gurneyGeo = trackGeo(new THREE.BoxGeometry(1.96, 0.055, 0.024));
  const gurney = registerMesh(new THREE.Mesh(gurneyGeo, carbonMat), 'spoiler');
  gurney.position.set(0, 1.175, -2.35);
  trackPackKitGroup.add(gurney);

  registerExplode(trackPackKitGroup, [0, 0.85, -0.78], 'exterior');

  // ══════════════════ 11. WHEELS, TYRES, BRAKES, SUSPENSION, SHOCKS (Separately Exploded!) ══════════════════
  const wheelConfigs = [
    { id: 'fl', x: -0.88, z: frontZ, outerR: isTall ? 0.42 : 0.35, innerR: isTall ? 0.29 : 0.255, width: 0.28, side: -1 },
    { id: 'fr', x: 0.88, z: frontZ, outerR: isTall ? 0.42 : 0.35, innerR: isTall ? 0.29 : 0.255, width: 0.28, side: 1 },
    { id: 'rl', x: -0.9, z: rearZ, outerR: isTall ? 0.42 : 0.365, innerR: isTall ? 0.29 : 0.268, width: 0.32, side: -1 },
    { id: 'rr', x: 0.9, z: rearZ, outerR: isTall ? 0.42 : 0.365, innerR: isTall ? 0.29 : 0.268, width: 0.32, side: 1 },
  ];

  const springGeo = trackGeo(createHelicalSpringGeometry(0.042, 0.26, 7, 0.008));

  wheelConfigs.forEach((wc) => {
    // Separate Tyre Group (separates furthest outboard like CAD reference!)
    const tyreGroup = new THREE.Group();
    tyreGroup.position.set(wc.x, wc.outerR, wc.z);
    const tyreGeo = trackGeo(createTyreGeometry(wc.outerR, wc.innerR, wc.width));
    const tyre = registerMesh(new THREE.Mesh(tyreGeo, tyreMat), 'tyres');
    tyre.name = `tyre_${wc.id}`;
    tyreGroup.add(tyre);
    registerExplode(tyreGroup, [wc.side * 1.48, 0, wc.z > 0 ? 0.14 : -0.14], 'exterior');

    // Separate Forged Rim Wheel Group
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(wc.x, wc.outerR, wc.z);
    const barrelGeo = trackGeo(
      new THREE.CylinderGeometry(wc.innerR, wc.innerR, wc.width * 0.84, 32, 1, true)
    );
    barrelGeo.rotateZ(Math.PI / 2);
    wheelGroup.add(registerMesh(new THREE.Mesh(barrelGeo, alloyMat), 'wheels'));

    const lipGeo = trackGeo(new THREE.TorusGeometry(wc.innerR - 0.008, 0.014, 12, 36));
    lipGeo.rotateY(Math.PI / 2);
    const lip = registerMesh(new THREE.Mesh(lipGeo, machinedAlloyMat), 'wheels');
    lip.position.x = wc.side * (wc.width * 0.42);
    wheelGroup.add(lip);

    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.072, 0.06, 18));
    hubGeo.rotateZ(Math.PI / 2);
    const hub = registerMesh(new THREE.Mesh(hubGeo, machinedAlloyMat), 'wheels');
    hub.position.x = wc.side * (wc.width * 0.34);
    wheelGroup.add(hub);

    const ySpokeGroup = new THREE.Group();
    for (let s = 0; s < 5; s++) {
      const baseAngle = (s / 5) * Math.PI * 2;
      for (const fork of [-0.17, 0.17]) {
        const spokeGeo = trackGeo(new THREE.BoxGeometry(0.028, wc.innerR - 0.04, 0.024));
        const spoke = registerMesh(new THREE.Mesh(spokeGeo, alloyMat), 'wheels');
        const ang = baseAngle + fork;
        const dist = wc.innerR * 0.52;
        spoke.position.set(
          wc.side * (wc.width * 0.35),
          Math.cos(ang) * dist,
          Math.sin(ang) * dist
        );
        spoke.rotation.x = ang;
        ySpokeGroup.add(spoke);
      }
    }
    wheelGroup.add(ySpokeGroup);
    wheelStyleGroups['y-spoke'].push(ySpokeGroup);

    const aeroDiscGroup = new THREE.Group();
    aeroDiscGroup.visible = false;
    const discFaceGeo = trackGeo(new THREE.CylinderGeometry(wc.innerR - 0.014, wc.innerR - 0.014, 0.022, 32));
    discFaceGeo.rotateZ(Math.PI / 2);
    const discFace = registerMesh(new THREE.Mesh(discFaceGeo, carbonMat), 'wheels');
    discFace.position.x = wc.side * (wc.width * 0.36);
    aeroDiscGroup.add(discFace);
    const aeroRingGeo = trackGeo(new THREE.TorusGeometry(wc.innerR * 0.62, 0.014, 10, 28));
    aeroRingGeo.rotateY(Math.PI / 2);
    const aeroRing = registerMesh(new THREE.Mesh(aeroRingGeo, machinedAlloyMat), 'wheels');
    aeroRing.position.x = wc.side * (wc.width * 0.38);
    aeroDiscGroup.add(aeroRing);
    for (let v = 0; v < 8; v++) {
      const ang = (v / 8) * Math.PI * 2;
      const vaneGeo = trackGeo(new THREE.BoxGeometry(0.018, wc.innerR * 0.52, 0.028));
      const vane = registerMesh(new THREE.Mesh(vaneGeo, alloyMat), 'wheels');
      vane.position.set(
        wc.side * (wc.width * 0.375),
        Math.cos(ang) * (wc.innerR * 0.54),
        Math.sin(ang) * (wc.innerR * 0.54)
      );
      vane.rotation.x = ang + 0.32;
      aeroDiscGroup.add(vane);
    }
    wheelGroup.add(aeroDiscGroup);
    wheelStyleGroups['aero-disc'].push(aeroDiscGroup);

    const splitFiveGroup = new THREE.Group();
    splitFiveGroup.visible = false;
    for (let s = 0; s < 5; s++) {
      const baseAngle = (s / 5) * Math.PI * 2;
      for (const offset of [-0.045, 0.045]) {
        const spokeGeo = trackGeo(new THREE.BoxGeometry(0.032, wc.innerR - 0.03, 0.022));
        const spoke = registerMesh(new THREE.Mesh(spokeGeo, machinedAlloyMat), 'wheels');
        const ang = baseAngle + offset;
        const dist = wc.innerR * 0.5;
        spoke.position.set(
          wc.side * (wc.width * 0.36),
          Math.cos(ang) * dist,
          Math.sin(ang) * dist
        );
        spoke.rotation.x = ang;
        splitFiveGroup.add(spoke);
      }
    }
    wheelGroup.add(splitFiveGroup);
    wheelStyleGroups['split-5'].push(splitFiveGroup);

    registerExplode(wheelGroup, [wc.side * 1.02, 0, wc.z > 0 ? 0.14 : -0.14], 'exterior');

    // Separate Brake Disc Group
    const discGroup = new THREE.Group();
    discGroup.position.set(wc.x, wc.outerR, wc.z);
    const discR = wc.innerR * 0.78;
    const discGeo = trackGeo(new THREE.CylinderGeometry(discR, discR, 0.032, 36));
    discGeo.rotateZ(Math.PI / 2);
    const disc = registerMesh(new THREE.Mesh(discGeo, brakeDiscMat), 'brake_discs');
    disc.position.x = wc.side * 0.02;
    discGroup.add(disc);
    registerExplode(discGroup, [wc.side * 0.62, 0, wc.z > 0 ? 0.14 : -0.14], 'braking');

    // Separate Brake Caliper Group
    const calGroup = new THREE.Group();
    calGroup.position.set(wc.x, wc.outerR, wc.z);
    const calGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.155, 0.11));
    const caliper = registerMesh(new THREE.Mesh(calGeo, caliperMat), 'brake_calipers');
    caliper.position.set(wc.side * 0.035, 0.06, wc.z > 0 ? -discR * 0.8 : discR * 0.8);
    caliper.rotation.x = wc.z > 0 ? 0.38 : -0.38;
    calGroup.add(caliper);
    registerExplode(calGroup, [wc.side * 0.78, 0.24, wc.z > 0 ? 0.14 : -0.14], 'braking');

    // Separate Double-Wishbone Suspension Group
    const suspGroup = new THREE.Group();
    suspGroup.position.set(wc.x, wc.outerR, wc.z);
    const armLen = 0.34;
    for (const yOff of [-0.09, 0.11]) {
      for (const zOff of [-0.09, 0.09]) {
        const armGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, armLen, 10));
        armGeo.rotateZ(Math.PI / 2);
        const arm = registerMesh(new THREE.Mesh(armGeo, machinedAlloyMat), 'suspension');
        arm.position.set(-wc.side * 0.18, yOff, zOff * 0.65);
        arm.rotation.y = wc.side * zOff * 1.4;
        suspGroup.add(arm);
      }
    }
    registerExplode(suspGroup, [wc.side * 0.34, -0.18, wc.z > 0 ? 0.1 : -0.1], 'braking');

    // Separate Coilover Shock Absorber Group
    const shockGroup = new THREE.Group();
    shockGroup.position.set(wc.x, wc.outerR, wc.z);
    const damperGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 14));
    const damper = registerMesh(new THREE.Mesh(damperGeo, alloyMat), 'shock_absorbers');
    damper.position.set(-wc.side * 0.22, 0.16, 0);
    damper.rotation.z = wc.side * -0.22;
    shockGroup.add(damper);

    const springMesh = registerMesh(new THREE.Mesh(springGeo, springMat), 'shock_absorbers');
    springMesh.position.set(-wc.side * 0.22, 0.18, 0);
    springMesh.rotation.z = wc.side * -0.22;
    shockGroup.add(springMesh);
    registerExplode(shockGroup, [wc.side * 0.32, 0.36, wc.z > 0 ? 0.1 : -0.1], 'braking');
  });

  // ══════════════════ 12. ENGINE & PERFORMANCE BAY (Separately Exploded!) ══════════════════
  // Engine Block Group
  const engineBlockGroup = new THREE.Group();
  const engineBlockGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.34, 0.68));
  const engineBlock = registerMesh(new THREE.Mesh(engineBlockGeo, engineBlockMat), 'engine');
  engineBlock.position.set(0, 0.48, -0.84);
  engineBlockGroup.add(engineBlock);

  for (const side of [-1, 1]) {
    const bankGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.64));
    const bank = registerMesh(new THREE.Mesh(bankGeo, engineBlockMat), 'engine');
    bank.position.set(side * 0.24, 0.6, -0.84);
    bank.rotation.z = side * -0.58;
    engineBlockGroup.add(bank);

    const coilGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.03, 0.5));
    const coil = registerMesh(new THREE.Mesh(coilGeo, hvOrangeMat), 'engine');
    coil.position.set(side * 0.28, 0.68, -0.84);
    coil.rotation.z = side * -0.58;
    engineBlockGroup.add(coil);
  }
  registerExplode(engineBlockGroup, [0, 0.58, -0.28], 'engine');

  // Separate Intake Plenum Assembly (lifts higher above engine block!)
  const intakeGroup = new THREE.Group();
  for (const side of [-1, 1]) {
    const plenumGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.12, 0.56));
    const plenum = registerMesh(new THREE.Mesh(plenumGeo, carbonMat), 'engine');
    plenum.position.set(side * 0.15, 0.76, -0.84);
    intakeGroup.add(plenum);
  }
  registerExplode(intakeGroup, [0, 0.96, -0.28], 'engine');

  // Separate Twin Turbochargers (fan left & right outward from engine)
  for (const side of [-1, 1]) {
    const turboGroup = new THREE.Group();
    const scrollGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.042, 14, 24));
    scrollGeo.rotateY(Math.PI / 2);
    const turbo = registerMesh(new THREE.Mesh(scrollGeo, machinedAlloyMat), 'turbocharger');
    turbo.position.set(side * 0.38, 0.56, -0.96);
    turboGroup.add(turbo);

    const turbineGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 16));
    turbineGeo.rotateZ(Math.PI / 2);
    const turbine = registerMesh(new THREE.Mesh(turbineGeo, titaniumMat), 'turbocharger');
    turbine.position.set(side * 0.44, 0.56, -0.96);
    turboGroup.add(turbine);

    const chargeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.38, 0.63, -0.9),
      new THREE.Vector3(side * 0.34, 0.79, -0.68),
      new THREE.Vector3(side * 0.16, 0.77, -0.62),
    ]);
    const pipeGeo = trackGeo(new THREE.TubeGeometry(chargeCurve, 18, 0.028, 10, false));
    turboGroup.add(registerMesh(new THREE.Mesh(pipeGeo, titaniumMat), 'turbocharger'));

    registerExplode(turboGroup, [side * 0.52, 0.72, -0.35], 'engine');
  }

  // Separate Front Radiator Group
  const radGroup = new THREE.Group();
  const radGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.34, 0.08));
  const rad = registerMesh(new THREE.Mesh(radGeo, radiatorMat), 'radiator');
  rad.position.set(0, 0.4, 1.88);
  rad.rotation.x = -0.35;
  radGroup.add(rad);

  for (const side of [-1, 1]) {
    const fanGeo = trackGeo(new THREE.TorusGeometry(0.12, 0.018, 10, 24));
    const fan = registerMesh(new THREE.Mesh(fanGeo, darkTrimMat), 'radiator');
    fan.position.set(side * 0.22, 0.41, 1.82);
    fan.rotation.x = -0.35;
    radGroup.add(fan);
  }
  registerExplode(radGroup, [0, 0.22, 0.65], 'engine');

  // Separate Floor Battery Pack (drops cleanly below chassis!)
  const batteryGroup = new THREE.Group();
  const batGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.11, 1.38));
  const battery = registerMesh(new THREE.Mesh(batGeo, batteryMat), 'battery');
  battery.position.set(0, 0.28, 0.18);
  batteryGroup.add(battery);

  for (const side of [-0.34, 0.34]) {
    const railGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.025, 1.18));
    const rail = registerMesh(new THREE.Mesh(railGeo, hvOrangeMat), 'battery');
    rail.position.set(side, 0.345, 0.18);
    batteryGroup.add(rail);
  }
  registerExplode(batteryGroup, [0, -0.45, 0], 'engine');

  // Separate Dual-Clutch Transmission Group
  const transGroup = new THREE.Group();
  const transGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 16));
  transGeo.rotateX(Math.PI / 2);
  const transmission = registerMesh(new THREE.Mesh(transGeo, engineBlockMat), 'transmission');
  transmission.position.set(0, 0.4, -1.42);
  transGroup.add(transmission);
  registerExplode(transGroup, [0, 0.32, -0.78], 'engine');

  // Separate Titanium Exhaust System Pipes
  for (const side of [-1, 1]) {
    const exGroup = new THREE.Group();
    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.4, 0.52, -1.02),
      new THREE.Vector3(side * 0.46, 0.38, -1.36),
      new THREE.Vector3(side * 0.4, 0.34, -1.78),
      new THREE.Vector3(side * 0.39, 0.35, -2.14),
    ]);
    const exPipeGeo = trackGeo(new THREE.TubeGeometry(exCurve, 22, 0.034, 10, false));
    exGroup.add(registerMesh(new THREE.Mesh(exPipeGeo, titaniumMat), 'exhaust_system'));

    const catGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.3, 16));
    catGeo.rotateX(Math.PI / 2);
    const cat = registerMesh(new THREE.Mesh(catGeo, titaniumMat), 'exhaust_system');
    cat.position.set(side * 0.42, 0.36, -1.68);
    exGroup.add(cat);
    registerExplode(exGroup, [side * 0.42, -0.26, -0.62], 'engine');
  }

  // ══════════════════ 13. INTERIOR COCKPIT (Layered Upward!) ══════════════════
  const dashGroup = new THREE.Group();
  const dashGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.24, 0.38));
  const dashboard = registerMesh(new THREE.Mesh(dashGeo, alcantaraMat), 'dashboard');
  dashboard.position.set(0, 0.78, 0.64);
  dashGroup.add(dashboard);

  const dashTrimGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.05, 0.06));
  const dashTrim = registerMesh(new THREE.Mesh(dashTrimGeo, carbonMat), 'dashboard');
  dashTrim.position.set(0, 0.8, 0.45);
  dashGroup.add(dashTrim);
  registerExplode(dashGroup, [0, 0.64, 0.28], 'interior');

  const clusterGroup = new THREE.Group();
  const clusterGeo = trackGeo(new THREE.PlaneGeometry(0.36, 0.13));
  const cluster = registerMesh(new THREE.Mesh(clusterGeo, clusterScreenMat), 'instrument_cluster');
  cluster.position.set(-0.36, 0.87, 0.47);
  cluster.rotation.y = Math.PI;
  cluster.rotation.x = 0.1;
  clusterGroup.add(cluster);
  registerExplode(clusterGroup, [0, 0.82, 0.26], 'interior');

  const infoGroup = new THREE.Group();
  const infoGeo = trackGeo(new THREE.PlaneGeometry(0.22, 0.27));
  const infoScreen = registerMesh(new THREE.Mesh(infoGeo, infoScreenMat), 'infotainment_screen');
  infoScreen.position.set(0, 0.74, 0.42);
  infoScreen.rotation.y = Math.PI;
  infoScreen.rotation.x = 0.28;
  infoGroup.add(infoScreen);
  registerExplode(infoGroup, [0, 0.78, 0.12], 'interior');

  const swGroup = new THREE.Group();
  swGroup.position.set(-0.36, 0.81, 0.32);
  swGroup.rotation.x = -0.32;
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.018, 12, 32));
  swGroup.add(registerMesh(new THREE.Mesh(rimGeo, alcantaraMat), 'steering_wheel'));

  const swHubGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 16));
  swHubGeo.rotateX(Math.PI / 2);
  swGroup.add(registerMesh(new THREE.Mesh(swHubGeo, carbonMat), 'steering_wheel'));

  const swStripeGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.036, 0.042));
  const swStripe = registerMesh(new THREE.Mesh(swStripeGeo, hvOrangeMat), 'steering_wheel');
  swStripe.position.set(0, 0.145, 0);
  swGroup.add(swStripe);

  const colGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.24, 12));
  colGeo.rotateX(Math.PI / 2);
  const col = registerMesh(new THREE.Mesh(colGeo, darkTrimMat), 'steering_wheel');
  col.position.set(0, 0, 0.12);
  swGroup.add(col);
  registerExplode(swGroup, [0, 0.78, -0.14], 'interior');

  const consoleGroup = new THREE.Group();
  const consoleGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.82));
  const consoleMesh = registerMesh(new THREE.Mesh(consoleGeo, carbonMat), 'centre_console');
  consoleMesh.position.set(0, 0.48, 0.06);
  consoleGroup.add(consoleMesh);
  registerExplode(consoleGroup, [0, 0.42, 0], 'interior');

  const shifterGroup = new THREE.Group();
  const shifterBaseGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.03, 0.14));
  const shifterBase = registerMesh(new THREE.Mesh(shifterBaseGeo, machinedAlloyMat), 'gear_selector');
  shifterBase.position.set(0, 0.6, 0.2);
  shifterGroup.add(shifterBase);

  const shifterKnobGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.09, 0.056));
  const shifterKnob = registerMesh(new THREE.Mesh(shifterKnobGeo, machinedAlloyMat), 'gear_selector');
  shifterKnob.position.set(0, 0.65, 0.2);
  shifterKnob.rotation.x = -0.18;
  shifterGroup.add(shifterKnob);
  registerExplode(shifterGroup, [0, 0.62, -0.05], 'interior');

  for (const side of [-1, 1]) {
    const seatGroup = new THREE.Group();
    const sx = side * 0.36;
    const cushionGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.11, 0.48));
    const cushion = registerMesh(new THREE.Mesh(cushionGeo, alcantaraMat), 'seats');
    cushion.position.set(sx, 0.42, -0.02);
    seatGroup.add(cushion);

    const backrestGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.58, 0.11));
    const backrest = registerMesh(new THREE.Mesh(backrestGeo, alcantaraMat), 'seats');
    backrest.position.set(sx, 0.69, -0.25);
    backrest.rotation.x = -0.24;
    seatGroup.add(backrest);

    const bolsterLGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.5, 0.18));
    for (const bs of [-1, 1]) {
      const bolster = registerMesh(new THREE.Mesh(bolsterLGeo, alcantaraMat), 'seats');
      bolster.position.set(sx + bs * 0.2, 0.66, -0.18);
      bolster.rotation.x = -0.24;
      seatGroup.add(bolster);
    }

    const shellBackGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.6, 0.035));
    const shellBack = registerMesh(new THREE.Mesh(shellBackGeo, carbonMat), 'seats');
    shellBack.position.set(sx, 0.7, -0.31);
    shellBack.rotation.x = -0.24;
    seatGroup.add(shellBack);

    registerExplode(seatGroup, [side * 0.26, 0.56, -0.02], 'interior');
  }

  return {
    root,
    interactiveMeshes,
    paintMeshes,
    cutawayMaterials,
    glassMaterial,
    paintMaterial,
    interiorMaterial: alcantaraMat,
    caliperMaterial: caliperMat,
    wheelAlloyMaterial: alloyMat,
    machinedAlloyMaterial: machinedAlloyMat,
    spoilerGroup,
    setWheelStyle: (style: WheelStyleType) => {
      (Object.keys(wheelStyleGroups) as WheelStyleType[]).forEach((key) => {
        const show = key === style;
        wheelStyleGroups[key].forEach((grp) => {
          grp.visible = show;
        });
      });
    },
    setBodyKit: (kit: BodyKitType) => {
      aeroCarbonKitGroup.visible = kit === 'aero-carbon' || kit === 'track-pack';
      trackPackKitGroup.visible = kit === 'track-pack';
    },
    bonnetPivot,
    engineCoverPivot,
    doorLeftPivot,
    doorRightPivot,
    categoryGroups,
    explodeEntries,
    componentMeshMap,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
