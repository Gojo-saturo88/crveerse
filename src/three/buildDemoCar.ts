import * as THREE from 'three';
import type { ComponentId, PaintFinish } from '../types/car';
import type { ProceduralTexturePack } from './proceduralTextures';

export interface BuiltCarRig {
  root: THREE.Group;
  /** All individual raycastable meshes (each carries userData.componentId) */
  interactiveMeshes: THREE.Mesh[];
  /** Exterior painted meshes whose color/finish responds to the color picker */
  paintMeshes: THREE.Mesh[];
  /** Exterior shell materials that smoothly fade in X-Ray / cutaway mode */
  cutawayMaterials: THREE.MeshPhysicalMaterial[];
  /** Glass materials (faded further in cutaway mode) */
  glassMaterial: THREE.MeshPhysicalMaterial;
  /** Paint material (shared instance for crisp color/metalness updates) */
  paintMaterial: THREE.MeshPhysicalMaterial;
  /** Pivot groups for opening hood & doors */
  bonnetPivot: THREE.Group;
  engineCoverPivot: THREE.Group;
  doorLeftPivot: THREE.Group;
  doorRightPivot: THREE.Group;
  /** Component-id to array of meshes map for cyan/orange highlight outlines */
  componentMeshMap: Map<ComponentId, THREE.Mesh[]>;
  dispose: () => void;
}

/**
 * Helper to create a helical coilover spring using TubeGeometry along a spiral curve.
 */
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

/**
 * Helper to create a realistic sculpted low-profile tyre profile via LatheGeometry.
 */
function createTyreGeometry(outerR: number, innerR: number, width: number): THREE.LatheGeometry {
  const hw = width / 2;
  const bulge = width * 0.06;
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
  const geo = new THREE.LatheGeometry(pts, 40);
  geo.rotateZ(Math.PI / 2); // Align wheel axis along X
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an ultra-detailed, sculptural GT supercar rig with 32 individually identifiable,
 * raycastable components across Exterior, Engine & Performance, Braking & Suspension, and Interior.
 * Coordinate system: +Z = Front, -Z = Rear, +Y = Up (wheels sit flush on Y = 0), X = Width.
 */
export function buildDemoCar(
  textures: ProceduralTexturePack,
  initialFinish: PaintFinish,
  options: {
    silhouetteStyle?: 'apex-gt' | 'strada-gt' | 'volta-ev';
    isSoftwareGl?: boolean;
    fusedFallbackOnly?: boolean;
  } = {}
): BuiltCarRig {
  const { silhouetteStyle = 'apex-gt', isSoftwareGl = false, fusedFallbackOnly = false } = options;

  const root = new THREE.Group();
  root.name = 'carverse_vehicle_root';

  const interactiveMeshes: THREE.Mesh[] = [];
  const paintMeshes: THREE.Mesh[] = [];
  const cutawayMaterials: THREE.MeshPhysicalMaterial[] = [];
  const componentMeshMap = new Map<ComponentId, THREE.Mesh[]>();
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

  // Shared PBR Materials
  const paintMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(initialFinish.hex),
      metalness: initialFinish.metalness,
      roughness: initialFinish.roughness,
      clearcoat: initialFinish.clearcoat,
      clearcoatRoughness: initialFinish.clearcoatRoughness,
      envMapIntensity: 1.35,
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
      metalness: 0.35,
      roughness: 0.38,
      clearcoat: 0.65,
      clearcoatRoughness: 0.22,
      transparent: false,
      opacity: 1,
    })
  );
  cutawayMaterials.push(carbonMat);

  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x121418,
      metalness: 0.25,
      roughness: 0.68,
    })
  );

  const alloyMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x454a54,
      metalness: 0.92,
      roughness: 0.24,
      clearcoat: 0.4,
      clearcoatRoughness: 0.2,
    })
  );

  const machinedAlloyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xbec5cf,
      metalness: 0.95,
      roughness: 0.2,
    })
  );

  const titaniumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x9b9288,
      metalness: 0.92,
      roughness: 0.26,
    })
  );

  const engineBlockMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x868d98,
      metalness: 0.85,
      roughness: 0.36,
    })
  );

  const tyreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16181c,
      bumpMap: textures.tyreTreadBump,
      bumpScale: 0.012,
      metalness: 0.05,
      roughness: 0.88,
    })
  );

  const glassMaterial = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0x0c131d,
      metalness: 0.08,
      roughness: 0.06,
      transmission: isSoftwareGl ? 0 : 0.72,
      thickness: 0.14,
      ior: 1.5,
      transparent: true,
      opacity: isSoftwareGl ? 0.52 : 0.92,
      depthWrite: false,
      clearcoat: 1.0,
      clearcoatRoughness: 0.05,
    })
  );

  const grilleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.grilleMap,
      metalness: 0.6,
      roughness: 0.5,
    })
  );

  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xdff6ff,
      emissive: 0xd6f4ff,
      emissiveIntensity: 2.2,
      roughness: 0.15,
      metalness: 0.2,
    })
  );

  const taillightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff1e2d,
      emissive: 0xff1224,
      emissiveIntensity: 2.4,
      roughness: 0.18,
      metalness: 0.15,
    })
  );

  const caliperMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xe65a00,
      metalness: 0.45,
      roughness: 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.15,
    })
  );

  const brakeDiscMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.brakeDiscMap,
      metalness: 0.62,
      roughness: 0.42,
    })
  );

  const springMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xff6b00,
      metalness: 0.72,
      roughness: 0.28,
    })
  );

  const alcantaraMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1a1c21,
      metalness: 0.04,
      roughness: 0.94,
    })
  );

  const batteryMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2b38,
      metalness: 0.78,
      roughness: 0.32,
    })
  );

  const hvOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf97316,
      metalness: 0.25,
      roughness: 0.42,
    })
  );

  const radiatorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.radiatorFinMap,
      metalness: 0.82,
      roughness: 0.38,
    })
  );

  const clusterScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.clusterScreenMap,
      emissive: 0xffffff,
      emissiveMap: textures.clusterScreenMap,
      emissiveIntensity: 1.15,
      roughness: 0.15,
    })
  );

  const infoScreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.infotainmentScreenMap,
      emissive: 0xffffff,
      emissiveMap: textures.infotainmentScreenMap,
      emissiveIntensity: 1.05,
      roughness: 0.15,
    })
  );

  const registerMesh = (
    mesh: THREE.Mesh,
    componentId: ComponentId,
    options?: { isPaint?: boolean; castShadow?: boolean }
  ) => {
    mesh.name = `${componentId}_${mesh.name || 'part'}`;
    mesh.castShadow = options?.castShadow ?? true;
    mesh.receiveShadow = true;

    if (!fusedFallbackOnly) {
      mesh.userData.componentId = componentId;
      interactiveMeshes.push(mesh);
      const list = componentMeshMap.get(componentId) ?? [];
      list.push(mesh);
      componentMeshMap.set(componentId, list);
    }

    if (options?.isPaint) {
      paintMeshes.push(mesh);
    }
    return mesh;
  };

  // Structural inner chassis floor (always visible under cutaway)
  const chassisGroup = new THREE.Group();
  chassisGroup.name = 'chassis_tub';
  const floorGeo = trackGeo(new THREE.BoxGeometry(1.56, 0.08, 3.8));
  const floorMesh = new THREE.Mesh(floorGeo, darkTrimMat);
  floorMesh.position.set(0, 0.18, 0.02);
  floorMesh.receiveShadow = true;
  floorMesh.castShadow = true;
  chassisGroup.add(floorMesh);

  // Rocker side skirts (left & right)
  for (const side of [-1, 1]) {
    const skirtGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.1, 2.02));
    const skirt = new THREE.Mesh(skirtGeo, carbonMat);
    skirt.position.set(side * 0.91, 0.19, 0.02);
    skirt.castShadow = true;
    chassisGroup.add(skirt);
  }
  root.add(chassisGroup);

  // ══════════════════ SCULPTED BODY PROFILE & FENDERS ══════════════════
  const bodyZLen = silhouetteStyle === 'strada-gt' ? 1.05 : 1.0;
  const frontZ = 1.38;
  const rearZ = -1.36;

  // Main sculpted side body fenders via ExtrudeGeometry with real curved wheel-arch cutouts
  const sideShape = new THREE.Shape();
  // Shape coordinates: x = Z (+front to right), y = Y (up)
  sideShape.moveTo(-2.22 * bodyZLen, 0.24);
  // Under rear bumper
  sideShape.lineTo(-1.82, 0.2);
  // Rear wheel arch cutout (center -1.36, radius ~0.415)
  sideShape.absarc(rearZ, 0.365, 0.415, Math.PI + 0.35, -0.35, true);
  // Rocker line between wheels
  sideShape.lineTo(0.95, 0.18);
  // Front wheel arch cutout (center +1.38, radius ~0.40)
  sideShape.absarc(frontZ, 0.35, 0.4, Math.PI + 0.35, -0.35, true);
  // Lower front nose
  sideShape.lineTo(2.26, 0.24);
  // Front fascia curve rising to headlight
  sideShape.quadraticCurveTo(2.34, 0.48, 2.1, 0.62);
  // Sculpted front fender arch over wheel
  sideShape.bezierCurveTo(1.85, 0.78, 1.48, 0.86, 1.05, 0.78);
  // Waistline slope toward rear haunch
  sideShape.bezierCurveTo(0.45, 0.76, -0.45, 0.79, -0.95, 0.89);
  // Muscular rear haunch over rear wheel
  sideShape.bezierCurveTo(-1.35, 0.96, -1.78, 0.94, -2.18, 0.82);
  // Rear tail taper
  sideShape.quadraticCurveTo(-2.31, 0.68, -2.22 * bodyZLen, 0.24);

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
  // Rotate so shape X maps to +Z, extrusion depth maps to X
  sideFlankGeo.rotateY(-Math.PI / 2);

  const leftFlank = new THREE.Mesh(sideFlankGeo, paintMaterial);
  leftFlank.position.set(-0.62, 0, 0);
  leftFlank.name = 'left_fender_quarter';
  leftFlank.castShadow = true;
  leftFlank.receiveShadow = true;
  paintMeshes.push(leftFlank);
  root.add(leftFlank);

  const rightFlank = new THREE.Mesh(sideFlankGeo, paintMaterial);
  rightFlank.position.set(0.9, 0, 0);
  rightFlank.name = 'right_fender_quarter';
  rightFlank.castShadow = true;
  rightFlank.receiveShadow = true;
  paintMeshes.push(rightFlank);
  root.add(rightFlank);

  // Subtle side aero intake scoops ahead of rear fenders
  for (const side of [-1, 1]) {
    const scoopGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.34, 0.56));
    const scoop = new THREE.Mesh(scoopGeo, darkTrimMat);
    scoop.position.set(side * 0.93, 0.56, -0.62);
    scoop.rotation.y = side * -0.14;
    root.add(scoop);
  }

  // ══════════════════ 1. FRONT BUMPER & SPLITTER ══════════════════
  const frontBumperGroup = new THREE.Group();
  const bumperMainGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.26, 0.42));
  const bumperMain = registerMesh(new THREE.Mesh(bumperMainGeo, paintMaterial), 'front_bumper', {
    isPaint: true,
  });
  bumperMain.name = 'front_bumper_shell';
  bumperMain.position.set(0, 0.42, 2.08);
  frontBumperGroup.add(bumperMain);

  const splitterGeo = trackGeo(new THREE.BoxGeometry(1.94, 0.045, 0.48));
  const splitter = registerMesh(new THREE.Mesh(splitterGeo, carbonMat), 'front_bumper');
  splitter.name = 'front_splitter_lip';
  splitter.position.set(0, 0.17, 2.15);
  frontBumperGroup.add(splitter);

  // Corner aero canard fins
  for (const side of [-1, 1]) {
    const canardGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.03, 0.28));
    const canard = registerMesh(new THREE.Mesh(canardGeo, carbonMat), 'front_bumper');
    canard.position.set(side * 0.94, 0.29, 2.1);
    canard.rotation.z = side * 0.25;
    frontBumperGroup.add(canard);
  }
  root.add(frontBumperGroup);

  // ══════════════════ 2. FRONT GRILLE ══════════════════
  const grilleGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.2, 0.08));
  const grilleMesh = registerMesh(new THREE.Mesh(grilleGeo, grilleMat), 'front_grille');
  grilleMesh.name = 'front_grille_mesh';
  grilleMesh.position.set(0, 0.31, 2.28);
  root.add(grilleMesh);

  // Horizontal active aero blade inside grille
  const bladeGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.025, 0.1));
  const grilleBlade = registerMesh(new THREE.Mesh(bladeGeo, darkTrimMat), 'front_grille');
  grilleBlade.position.set(0, 0.31, 2.29);
  root.add(grilleBlade);

  // ══════════════════ 3. HEADLIGHTS ══════════════════
  for (const side of [-1, 1]) {
    const housingGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.09, 0.32));
    const housing = registerMesh(new THREE.Mesh(housingGeo, darkTrimMat), 'headlights');
    housing.position.set(side * 0.68, 0.59, 2.04);
    housing.rotation.y = side * -0.22;
    housing.rotation.x = 0.2;
    root.add(housing);

    // Sharp LED DRL signature blade
    const drlGeo = trackGeo(
      new THREE.BoxGeometry(silhouetteStyle === 'volta-ev' ? 0.85 : 0.42, 0.028, 0.06)
    );
    const drl = registerMesh(new THREE.Mesh(drlGeo, headlightMat), 'headlights');
    drl.position.set(
      silhouetteStyle === 'volta-ev' ? side * 0.42 : side * 0.68,
      0.59,
      2.18
    );
    drl.rotation.y = silhouetteStyle === 'volta-ev' ? 0 : side * -0.22;
    root.add(drl);
  }

  // ══════════════════ 4. BONNET / HOOD (Hinged Pivot!) ══════════════════
  const bonnetPivot = new THREE.Group();
  bonnetPivot.name = 'bonnet_pivot';
  bonnetPivot.position.set(0, 0.77, 0.94);

  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0, 0);
  hoodShape.bezierCurveTo(0.45, -0.02, 0.92, -0.1, 1.24, -0.22);
  hoodShape.lineTo(1.22, -0.26);
  hoodShape.bezierCurveTo(0.88, -0.15, 0.45, -0.07, 0, -0.05);
  hoodShape.closePath();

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
  hoodMesh.name = 'bonnet_shell';
  hoodMesh.position.set(0.66, 0.02, 0);
  bonnetPivot.add(hoodMesh);

  // Subtle hood aero extraction vent
  const hoodVentGeo = trackGeo(new THREE.BoxGeometry(0.48, 0.025, 0.24));
  const hoodVent = registerMesh(new THREE.Mesh(hoodVentGeo, carbonMat), 'bonnet');
  hoodVent.position.set(0, -0.09, 0.68);
  hoodVent.rotation.x = 0.2;
  bonnetPivot.add(hoodVent);
  root.add(bonnetPivot);

  // ══════════════════ 5. ROOF & FASTBACK DECK ══════════════════
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.12, 0.88);
  roofShape.bezierCurveTo(-0.78, 1.18, -0.35, 1.24, 0.14, 1.21);
  roofShape.lineTo(0.18, 1.16);
  roofShape.bezierCurveTo(-0.34, 1.18, -0.76, 1.12, -1.12, 0.82);
  roofShape.closePath();

  const roofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.12,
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
  roofMesh.name = 'roof_panel';
  roofMesh.position.set(0.56, 0, 0);
  root.add(roofMesh);

  // A-pillars & C-pillars connecting roof cleanly to fenders
  for (const side of [-1, 1]) {
    const aPillarGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.06, 0.92));
    const aPillar = registerMesh(new THREE.Mesh(aPillarGeo, darkTrimMat), 'roof');
    aPillar.position.set(side * 0.62, 0.99, 0.56);
    aPillar.rotation.x = 0.45;
    aPillar.rotation.z = side * 0.12;
    root.add(aPillar);
  }

  // Rear engine deck cover (hinged behind cabin for cutaway & open-panels inspection)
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

  // Clear louvered window panel above engine bay
  const engineGlassGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.03, 0.78));
  const engineGlass = registerMesh(new THREE.Mesh(engineGlassGeo, glassMaterial), 'windows');
  engineGlass.position.set(0, 0.0, -0.54);
  engineGlass.rotation.x = -0.08;
  engineCoverPivot.add(engineGlass);
  root.add(engineCoverPivot);

  // ══════════════════ 6. WINDOWS (Windscreen & Side Glass) ══════════════════
  const windshieldGeo = trackGeo(new THREE.BoxGeometry(1.22, 0.03, 0.98));
  const windshield = registerMesh(new THREE.Mesh(windshieldGeo, glassMaterial), 'windows');
  windshield.name = 'windscreen_glass';
  windshield.position.set(0, 1.0, 0.58);
  windshield.rotation.x = 0.47;
  windshield.renderOrder = 3;
  root.add(windshield);

  for (const side of [-1, 1]) {
    const sideWinShape = new THREE.Shape();
    sideWinShape.moveTo(-0.56, 0.8);
    sideWinShape.lineTo(0.76, 0.78);
    sideWinShape.quadraticCurveTo(0.32, 1.12, -0.06, 1.14);
    sideWinShape.quadraticCurveTo(-0.46, 1.1, -0.56, 0.8);
    const sideWinGeo = trackGeo(
      new THREE.ExtrudeGeometry(sideWinShape, { depth: 0.025, bevelEnabled: false })
    );
    sideWinGeo.rotateY(-Math.PI / 2);
    const sideWin = registerMesh(new THREE.Mesh(sideWinGeo, glassMaterial), 'windows');
    sideWin.position.set(side * 0.67, 0.01, 0);
    sideWin.rotation.z = side * -0.18;
    sideWin.renderOrder = 3;
    root.add(sideWin);
  }

  // ══════════════════ 7. DOORS (Left & Right Hinged Pivots) ══════════════════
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

    // Flush aero door handle
    const handleGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.036, 0.2));
    const handle = registerMesh(new THREE.Mesh(handleGeo, darkTrimMat), 'doors');
    handle.position.set(side * 0.095, 0.14, -0.96);
    pivot.add(handle);

    // Lower sculpted door crease blade
    const creaseGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.11, 0.96));
    const crease = registerMesh(new THREE.Mesh(creaseGeo, carbonMat), 'doors');
    crease.position.set(side * 0.085, -0.14, -0.64);
    crease.rotation.z = side * 0.15;
    pivot.add(crease);

    return pivot;
  };

  const doorLeftPivot = makeDoor(-1);
  const doorRightPivot = makeDoor(1);
  root.add(doorLeftPivot);
  root.add(doorRightPivot);

  // ══════════════════ 8. SIDE MIRRORS ══════════════════
  for (const side of [-1, 1]) {
    const stalkGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.04, 0.07));
    const stalk = registerMesh(new THREE.Mesh(stalkGeo, darkTrimMat), 'side_mirrors');
    stalk.position.set(side * 0.94, 0.82, 0.66);
    stalk.rotation.z = side * 0.35;
    root.add(stalk);

    const capGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.09, 0.16));
    const cap = registerMesh(new THREE.Mesh(capGeo, carbonMat), 'side_mirrors');
    cap.position.set(side * 1.04, 0.87, 0.64);
    cap.rotation.y = side * -0.18;
    root.add(cap);
  }

  // ══════════════════ 9. REAR BUMPER, TAIL LIGHTS, DIFFUSER & EXHAUST ══════════════════
  const rearBumperGeo = trackGeo(new THREE.BoxGeometry(1.88, 0.42, 0.28));
  const rearBumper = registerMesh(new THREE.Mesh(rearBumperGeo, paintMaterial), 'rear_bumper', {
    isPaint: true,
  });
  rearBumper.name = 'rear_bumper_fascia';
  rearBumper.position.set(0, 0.56, -2.14);
  root.add(rearBumper);

  // Rear heat extraction vents
  for (const side of [-1, 1]) {
    const rVentGeo = trackGeo(new THREE.BoxGeometry(0.46, 0.18, 0.08));
    const rVent = registerMesh(new THREE.Mesh(rVentGeo, grilleMat), 'rear_bumper');
    rVent.position.set(side * 0.58, 0.56, -2.26);
    root.add(rVent);
  }

  // Full-width sculpted LED tail light blade
  const tlHousingGeo = trackGeo(new THREE.BoxGeometry(1.78, 0.085, 0.1));
  const tlHousing = registerMesh(new THREE.Mesh(tlHousingGeo, darkTrimMat), 'tail_lights');
  tlHousing.position.set(0, 0.76, -2.24);
  root.add(tlHousing);

  const tlBladeGeo = trackGeo(new THREE.BoxGeometry(1.7, 0.032, 0.06));
  const tlBlade = registerMesh(new THREE.Mesh(tlBladeGeo, taillightMat), 'tail_lights');
  tlBlade.position.set(0, 0.76, -2.28);
  root.add(tlBlade);

  // Rear Diffuser with 6 vertical ground-effect strakes
  const diffBaseGeo = trackGeo(new THREE.BoxGeometry(1.76, 0.18, 0.34));
  const diffBase = registerMesh(new THREE.Mesh(diffBaseGeo, carbonMat), 'rear_diffuser');
  diffBase.position.set(0, 0.23, -2.1);
  diffBase.rotation.x = 0.24;
  root.add(diffBase);

  for (let i = -2.5; i <= 2.5; i += 1) {
    const finGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.2, 0.42));
    const fin = registerMesh(new THREE.Mesh(finGeo, carbonMat), 'rear_diffuser');
    fin.position.set(i * 0.26, 0.2, -2.13);
    fin.rotation.x = 0.18;
    root.add(fin);
  }

  // Quad brushed titanium exhaust tips (skip on pure EV aesthetic subtly? Keep present for demo completeness)
  const exhaustTipOffsets = [-0.46, -0.32, 0.32, 0.46];
  exhaustTipOffsets.forEach((ox) => {
    const tipGeo = trackGeo(new THREE.CylinderGeometry(0.048, 0.052, 0.22, 20, 1, true));
    tipGeo.rotateX(Math.PI / 2);
    const tip = registerMesh(new THREE.Mesh(tipGeo, titaniumMat), 'exhaust');
    tip.position.set(ox, 0.35, -2.24);
    root.add(tip);

    const boreGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.12, 16));
    boreGeo.rotateX(Math.PI / 2);
    const bore = registerMesh(new THREE.Mesh(boreGeo, darkTrimMat), 'exhaust');
    bore.position.set(ox, 0.35, -2.22);
    root.add(bore);
  });

  // ══════════════════ 10. SWAN-NECK REAR SPOILER ══════════════════
  const wingGeo = trackGeo(new THREE.BoxGeometry(1.76, 0.04, 0.34));
  const wingMesh = registerMesh(new THREE.Mesh(wingGeo, carbonMat), 'spoiler');
  wingMesh.name = 'rear_wing_airfoil';
  wingMesh.position.set(0, 1.04, -2.12);
  wingMesh.rotation.x = 0.12;
  root.add(wingMesh);

  for (const side of [-1, 1]) {
    // Endplate
    const epGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.16, 0.4));
    const ep = registerMesh(new THREE.Mesh(epGeo, carbonMat), 'spoiler');
    ep.position.set(side * 0.88, 1.01, -2.12);
    root.add(ep);
    // Swan-neck upright strut
    const strutGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.26, 0.16));
    const strut = registerMesh(new THREE.Mesh(strutGeo, darkTrimMat), 'spoiler');
    strut.position.set(side * 0.38, 0.94, -2.02);
    strut.rotation.x = -0.35;
    root.add(strut);
  }

  // ══════════════════ 11. WHEELS, TYRES, BRAKES, SUSPENSION, SHOCKS ══════════════════
  const wheelConfigs = [
    { id: 'fl', x: -0.88, z: frontZ, outerR: 0.35, innerR: 0.255, width: 0.28, side: -1 },
    { id: 'fr', x: 0.88, z: frontZ, outerR: 0.35, innerR: 0.255, width: 0.28, side: 1 },
    { id: 'rl', x: -0.9, z: rearZ, outerR: 0.365, innerR: 0.268, width: 0.32, side: -1 },
    { id: 'rr', x: 0.9, z: rearZ, outerR: 0.365, innerR: 0.268, width: 0.32, side: 1 },
  ];

  const springGeo = trackGeo(createHelicalSpringGeometry(0.042, 0.26, 7, 0.008));

  wheelConfigs.forEach((wc) => {
    const cornerGroup = new THREE.Group();
    cornerGroup.name = `wheel_corner_${wc.id}`;
    cornerGroup.position.set(wc.x, wc.outerR, wc.z);

    // Performance Tyre
    const tyreGeo = trackGeo(createTyreGeometry(wc.outerR, wc.innerR, wc.width));
    const tyre = registerMesh(new THREE.Mesh(tyreGeo, tyreMat), 'tyres');
    tyre.name = `tyre_${wc.id}`;
    cornerGroup.add(tyre);

    // Outer Forged Rim Barrel
    const barrelGeo = trackGeo(
      new THREE.CylinderGeometry(wc.innerR, wc.innerR, wc.width * 0.84, 32, 1, true)
    );
    barrelGeo.rotateZ(Math.PI / 2);
    const barrel = registerMesh(new THREE.Mesh(barrelGeo, alloyMat), 'wheels');
    cornerGroup.add(barrel);

    // Machined rim lip face
    const lipGeo = trackGeo(new THREE.TorusGeometry(wc.innerR - 0.008, 0.014, 12, 36));
    lipGeo.rotateY(Math.PI / 2);
    const lip = registerMesh(new THREE.Mesh(lipGeo, machinedAlloyMat), 'wheels');
    lip.position.x = wc.side * (wc.width * 0.42);
    cornerGroup.add(lip);

    // Centre-lock hub nut
    const hubGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.072, 0.06, 18));
    hubGeo.rotateZ(Math.PI / 2);
    const hub = registerMesh(new THREE.Mesh(hubGeo, machinedAlloyMat), 'wheels');
    hub.position.x = wc.side * (wc.width * 0.34);
    cornerGroup.add(hub);

    // 10 Forged Y-Spokes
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
        cornerGroup.add(spoke);
      }
    }

    // Cross-drilled Carbon-Ceramic Brake Disc
    const discR = wc.innerR * 0.78;
    const discGeo = trackGeo(new THREE.CylinderGeometry(discR, discR, 0.032, 36));
    discGeo.rotateZ(Math.PI / 2);
    const disc = registerMesh(new THREE.Mesh(discGeo, brakeDiscMat), 'brake_discs');
    disc.position.x = wc.side * 0.02;
    cornerGroup.add(disc);

    // 6-Piston Forged Monobloc Orange Brake Caliper
    const calGeo = trackGeo(new THREE.BoxGeometry(0.088, 0.155, 0.11));
    const caliper = registerMesh(new THREE.Mesh(calGeo, caliperMat), 'brake_calipers');
    caliper.position.set(
      wc.side * 0.035,
      0.06,
      wc.z > 0 ? -discR * 0.8 : discR * 0.8
    );
    caliper.rotation.x = wc.z > 0 ? 0.38 : -0.38;
    cornerGroup.add(caliper);

    // Double-Wishbone Suspension Control Arms (inboard from wheel upright)
    const armLen = 0.34;
    for (const yOff of [-0.09, 0.11]) {
      for (const zOff of [-0.09, 0.09]) {
        const armGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, armLen, 10));
        armGeo.rotateZ(Math.PI / 2);
        const arm = registerMesh(new THREE.Mesh(armGeo, machinedAlloyMat), 'suspension');
        arm.position.set(-wc.side * 0.18, yOff, zOff * 0.65);
        arm.rotation.y = wc.side * zOff * 1.4;
        cornerGroup.add(arm);
      }
    }

    // Coilover Shock Absorber + Helical Titanium Spring
    const damperGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.34, 14));
    const damper = registerMesh(new THREE.Mesh(damperGeo, alloyMat), 'shock_absorbers');
    damper.position.set(-wc.side * 0.22, 0.16, 0);
    damper.rotation.z = wc.side * -0.22;
    cornerGroup.add(damper);

    const springMesh = registerMesh(new THREE.Mesh(springGeo, springMat), 'shock_absorbers');
    springMesh.position.set(-wc.side * 0.22, 0.18, 0);
    springMesh.rotation.z = wc.side * -0.22;
    cornerGroup.add(springMesh);

    root.add(cornerGroup);
  });

  // ══════════════════ 12. ENGINE & PERFORMANCE BAY ══════════════════
  // V8 Engine Block & Carbon Intake Plenums (mid-mounted behind seats)
  const engineBlockGeo = trackGeo(new THREE.BoxGeometry(0.58, 0.34, 0.68));
  const engineBlock = registerMesh(new THREE.Mesh(engineBlockGeo, engineBlockMat), 'engine');
  engineBlock.position.set(0, 0.48, -0.84);
  root.add(engineBlock);

  for (const side of [-1, 1]) {
    // Angled cylinder banks
    const bankGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.64));
    const bank = registerMesh(new THREE.Mesh(bankGeo, engineBlockMat), 'engine');
    bank.position.set(side * 0.24, 0.6, -0.84);
    bank.rotation.z = side * -0.58;
    root.add(bank);

    // Carbon intake plenum chambers
    const plenumGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.12, 0.56));
    const plenum = registerMesh(new THREE.Mesh(plenumGeo, carbonMat), 'engine');
    plenum.position.set(side * 0.15, 0.76, -0.84);
    root.add(plenum);

    // Orange coil-pack accent strip
    const coilGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.03, 0.5));
    const coil = registerMesh(new THREE.Mesh(coilGeo, hvOrangeMat), 'engine');
    coil.position.set(side * 0.28, 0.68, -0.84);
    coil.rotation.z = side * -0.58;
    root.add(coil);

    // Twin Turbochargers
    const scrollGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.042, 14, 24));
    scrollGeo.rotateY(Math.PI / 2);
    const turbo = registerMesh(new THREE.Mesh(scrollGeo, machinedAlloyMat), 'turbocharger');
    turbo.position.set(side * 0.38, 0.56, -0.96);
    root.add(turbo);

    const turbineGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.11, 16));
    turbineGeo.rotateZ(Math.PI / 2);
    const turbine = registerMesh(new THREE.Mesh(turbineGeo, titaniumMat), 'turbocharger');
    turbine.position.set(side * 0.44, 0.56, -0.96);
    root.add(turbine);

    // Brushed titanium charge pipe sweeping forward to intake plenum
    const chargeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.38, 0.63, -0.9),
      new THREE.Vector3(side * 0.34, 0.79, -0.68),
      new THREE.Vector3(side * 0.16, 0.77, -0.62),
    ]);
    const pipeGeo = trackGeo(new THREE.TubeGeometry(chargeCurve, 18, 0.028, 10, false));
    const pipe = registerMesh(new THREE.Mesh(pipeGeo, titaniumMat), 'turbocharger');
    root.add(pipe);
  }

  // Angled Front Radiator & Twin Cooling Fans
  const radGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.34, 0.08));
  const rad = registerMesh(new THREE.Mesh(radGeo, radiatorMat), 'radiator');
  rad.position.set(0, 0.4, 1.88);
  rad.rotation.x = -0.35;
  root.add(rad);

  for (const side of [-1, 1]) {
    const fanGeo = trackGeo(new THREE.TorusGeometry(0.12, 0.018, 10, 24));
    const fan = registerMesh(new THREE.Mesh(fanGeo, darkTrimMat), 'radiator');
    fan.position.set(side * 0.22, 0.41, 1.82);
    fan.rotation.x = -0.35;
    root.add(fan);
  }

  // Structural Floor Battery Pack
  const batGeo = trackGeo(new THREE.BoxGeometry(1.12, 0.11, 1.38));
  const battery = registerMesh(new THREE.Mesh(batGeo, batteryMat), 'battery');
  battery.position.set(0, 0.28, 0.18);
  root.add(battery);

  // High-voltage busbar orange rails on battery top
  for (const side of [-0.34, 0.34]) {
    const railGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.025, 1.18));
    const rail = registerMesh(new THREE.Mesh(railGeo, hvOrangeMat), 'battery');
    rail.position.set(side, 0.345, 0.18);
    root.add(rail);
  }

  // 8-Speed Dual-Clutch Transaxle Transmission
  const transGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 16));
  transGeo.rotateX(Math.PI / 2);
  const transmission = registerMesh(new THREE.Mesh(transGeo, engineBlockMat), 'transmission');
  transmission.position.set(0, 0.4, -1.42);
  root.add(transmission);

  // Exhaust System (Tubular headers + catalytic canisters routing to quad tips)
  for (const side of [-1, 1]) {
    const exCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.4, 0.52, -1.02),
      new THREE.Vector3(side * 0.46, 0.38, -1.36),
      new THREE.Vector3(side * 0.4, 0.34, -1.78),
      new THREE.Vector3(side * 0.39, 0.35, -2.14),
    ]);
    const exPipeGeo = trackGeo(new THREE.TubeGeometry(exCurve, 22, 0.034, 10, false));
    const exPipe = registerMesh(new THREE.Mesh(exPipeGeo, titaniumMat), 'exhaust_system');
    root.add(exPipe);

    const catGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.072, 0.3, 16));
    catGeo.rotateX(Math.PI / 2);
    const cat = registerMesh(new THREE.Mesh(catGeo, titaniumMat), 'exhaust_system');
    cat.position.set(side * 0.42, 0.36, -1.68);
    root.add(cat);
  }

  // ══════════════════ 13. INTERIOR COCKPIT ══════════════════
  // Dashboard wing cowl
  const dashGeo = trackGeo(new THREE.BoxGeometry(1.36, 0.24, 0.38));
  const dashboard = registerMesh(new THREE.Mesh(dashGeo, alcantaraMat), 'dashboard');
  dashboard.position.set(0, 0.78, 0.64);
  root.add(dashboard);

  const dashTrimGeo = trackGeo(new THREE.BoxGeometry(1.32, 0.05, 0.06));
  const dashTrim = registerMesh(new THREE.Mesh(dashTrimGeo, carbonMat), 'dashboard');
  dashTrim.position.set(0, 0.8, 0.45);
  root.add(dashTrim);

  // Digital Instrument Cluster (Left-hand drive driver side)
  const clusterGeo = trackGeo(new THREE.PlaneGeometry(0.36, 0.13));
  const cluster = registerMesh(new THREE.Mesh(clusterGeo, clusterScreenMat), 'instrument_cluster');
  cluster.position.set(-0.36, 0.87, 0.47);
  cluster.rotation.y = Math.PI;
  cluster.rotation.x = 0.1;
  root.add(cluster);

  // Angled Infotainment Portrait Screen
  const infoGeo = trackGeo(new THREE.PlaneGeometry(0.22, 0.27));
  const infoScreen = registerMesh(new THREE.Mesh(infoGeo, infoScreenMat), 'infotainment_screen');
  infoScreen.position.set(0, 0.74, 0.42);
  infoScreen.rotation.y = Math.PI;
  infoScreen.rotation.x = 0.28;
  root.add(infoScreen);

  // Flat-Bottom Carbon & Alcantara Steering Wheel
  const swGroup = new THREE.Group();
  swGroup.position.set(-0.36, 0.81, 0.32);
  swGroup.rotation.x = -0.32;

  const rimGeo = trackGeo(new THREE.TorusGeometry(0.145, 0.018, 12, 32));
  const rim = registerMesh(new THREE.Mesh(rimGeo, alcantaraMat), 'steering_wheel');
  swGroup.add(rim);

  const swHubGeo = trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.04, 16));
  swHubGeo.rotateX(Math.PI / 2);
  const swHub = registerMesh(new THREE.Mesh(swHubGeo, carbonMat), 'steering_wheel');
  swGroup.add(swHub);

  // Top-centre signal orange stripe
  const swStripeGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.036, 0.042));
  const swStripe = registerMesh(new THREE.Mesh(swStripeGeo, hvOrangeMat), 'steering_wheel');
  swStripe.position.set(0, 0.145, 0);
  swGroup.add(swStripe);

  // Steering column shaft
  const colGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.032, 0.24, 12));
  colGeo.rotateX(Math.PI / 2);
  const col = registerMesh(new THREE.Mesh(colGeo, darkTrimMat), 'steering_wheel');
  col.position.set(0, 0, 0.12);
  swGroup.add(col);
  root.add(swGroup);

  // Centre Console Structural Bridge
  const consoleGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.82));
  const consoleMesh = registerMesh(new THREE.Mesh(consoleGeo, carbonMat), 'centre_console');
  consoleMesh.position.set(0, 0.48, 0.06);
  root.add(consoleMesh);

  // Machined Billet Gear Selector
  const shifterBaseGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.03, 0.14));
  const shifterBase = registerMesh(new THREE.Mesh(shifterBaseGeo, machinedAlloyMat), 'gear_selector');
  shifterBase.position.set(0, 0.6, 0.2);
  root.add(shifterBase);

  const shifterKnobGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.09, 0.056));
  const shifterKnob = registerMesh(new THREE.Mesh(shifterKnobGeo, machinedAlloyMat), 'gear_selector');
  shifterKnob.position.set(0, 0.65, 0.2);
  shifterKnob.rotation.x = -0.18;
  root.add(shifterKnob);

  // Twin Sculpted Carbon Bucket Seats
  for (const side of [-1, 1]) {
    const sx = side * 0.36;
    const cushionGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.11, 0.48));
    const cushion = registerMesh(new THREE.Mesh(cushionGeo, alcantaraMat), 'seats');
    cushion.position.set(sx, 0.42, -0.02);
    root.add(cushion);

    const backrestGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.58, 0.11));
    const backrest = registerMesh(new THREE.Mesh(backrestGeo, alcantaraMat), 'seats');
    backrest.position.set(sx, 0.69, -0.25);
    backrest.rotation.x = -0.24;
    root.add(backrest);

    const bolsterLGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.5, 0.18));
    for (const bs of [-1, 1]) {
      const bolster = registerMesh(new THREE.Mesh(bolsterLGeo, alcantaraMat), 'seats');
      bolster.position.set(sx + bs * 0.2, 0.66, -0.18);
      bolster.rotation.x = -0.24;
      root.add(bolster);
    }

    const shellBackGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.6, 0.035));
    const shellBack = registerMesh(new THREE.Mesh(shellBackGeo, carbonMat), 'seats');
    shellBack.position.set(sx, 0.7, -0.31);
    shellBack.rotation.x = -0.24;
    root.add(shellBack);
  }

  return {
    root,
    interactiveMeshes,
    paintMeshes,
    cutawayMaterials,
    glassMaterial,
    paintMaterial,
    bonnetPivot,
    engineCoverPivot,
    doorLeftPivot,
    doorRightPivot,
    componentMeshMap,
    dispose: () => {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
