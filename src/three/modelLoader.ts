import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { ComponentId } from '../types/car';
import { mapMeshNameToComponentId } from '../utils/componentMapper';

export interface LoadedModelResult {
  scene: THREE.Group;
  interactiveMeshes: THREE.Mesh[];
  componentMeshMap: Map<ComponentId, THREE.Mesh[]>;
  mappedCount: number;
  totalMeshCount: number;
  supportsExplodedView: boolean;
  explodeEntries: Array<{
    object: THREE.Object3D;
    origin: THREE.Vector3;
    offset: THREE.Vector3;
  }>;
  dispose: () => void;
}

const EXPLODE_DIR_BY_COMPONENT: Partial<Record<ComponentId, [number, number, number]>> = {
  front_bumper: [0, -0.08, 1.15],
  front_grille: [0, -0.05, 1.5],
  headlights: [0, 0.14, 1.05],
  bonnet: [0, 0.72, 0.45],
  radiator: [0, 0.12, 0.92],
  roof: [0, 1.18, 0],
  windows: [0, 1.48, 0.12],
  doors: [0.95, 0.12, 0],
  side_mirrors: [1.3, 0.35, 0.2],
  wheels: [1.05, 0, 0],
  tyres: [1.45, 0, 0],
  brake_discs: [0.68, 0, 0],
  brake_calipers: [0.8, 0.22, 0],
  suspension: [0.38, -0.22, 0],
  shock_absorbers: [0.35, 0.38, 0],
  spoiler: [0, 0.92, -0.85],
  rear_bumper: [0, -0.05, -1.1],
  tail_lights: [0, 0.28, -1.35],
  rear_diffuser: [0, -0.35, -1.18],
  exhaust: [0, -0.18, -1.32],
  exhaust_system: [0, -0.45, -0.6],
  engine: [0, 0.85, -0.3],
  turbocharger: [0.55, 0.85, -0.3],
  transmission: [0, 0.38, -0.95],
  battery: [0, -0.58, 0],
  seats: [0, 0.68, 0],
  dashboard: [0, 0.8, 0.3],
  instrument_cluster: [0, 0.96, 0.28],
  infotainment_screen: [0, 0.92, 0.16],
  steering_wheel: [0, 0.92, -0.2],
  gear_selector: [0, 0.72, -0.08],
  centre_console: [0, 0.56, 0],
};

/**
 * Reusable GLB/GLTF model loading pipeline with real progress reporting,
 * bounding normalization, GPU texture anisotropy tuning, automatic component mapping,
 * calibrated exploded-view offsets (only for genuinely mapped separate meshes), and safe cleanup.
 */
export function loadVehicleGltf(
  url: string,
  options: {
    maxAnisotropy?: number;
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  } = {}
): Promise<LoadedModelResult> {
  const { maxAnisotropy = 4, onProgress, signal } = options;

  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();

    loader.load(
      url,
      (gltf) => {
        if (signal?.aborted) {
          disposeGltfTree(gltf.scene);
          reject(new DOMException('Model load aborted', 'AbortError'));
          return;
        }

        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        // Normalize longest dimension to ~4.6m vehicle scale & ground bottom flush at Y = 0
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
        const explodeEntries: LoadedModelResult['explodeEntries'] = [];
        let totalMeshCount = 0;

        model.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;
          totalMeshCount += 1;
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          // Optimize texture anisotropy for razor-sharp grazing reflections
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            const std = m as THREE.MeshStandardMaterial;
            if (std.map) std.map.anisotropy = maxAnisotropy;
            if (std.normalMap) std.normalMap.anisotropy = maxAnisotropy;
            if (std.roughnessMap) std.roughnessMap.anisotropy = maxAnisotropy;
          });

          const mapped = mapMeshNameToComponentId(mesh.name, mesh.userData?.componentId);
          if (mapped) {
            mesh.userData.componentId = mapped;
            interactiveMeshes.push(mesh);
            const arr = componentMeshMap.get(mapped) ?? [];
            arr.push(mesh);
            componentMeshMap.set(mapped, arr);

            // Derive lateral sign honestly from mesh world position for symmetric explode
            const baseVec = EXPLODE_DIR_BY_COMPONENT[mapped];
            if (baseVec) {
              const worldPos = new THREE.Vector3();
              mesh.getWorldPosition(worldPos);
              const signX = worldPos.x < -0.05 ? -1 : worldPos.x > 0.05 ? 1 : 0;
              explodeEntries.push({
                object: mesh,
                origin: mesh.position.clone(),
                offset: new THREE.Vector3(
                  (baseVec[0] * (signX === 0 ? 1 : signX)) / scaleFactor,
                  baseVec[1] / scaleFactor,
                  baseVec[2] / scaleFactor
                ),
              });
            }
          }
        });

        onProgress?.(100);

        resolve({
          scene: model,
          interactiveMeshes,
          componentMeshMap,
          mappedCount: componentMeshMap.size,
          totalMeshCount,
          // Only honestly advertise Exploded View when multiple distinct assemblies are mapped
          supportsExplodedView: componentMeshMap.size >= 4 && explodeEntries.length >= 4,
          explodeEntries,
          dispose: () => disposeGltfTree(model),
        });
      },
      (xhr) => {
        if (xhr.lengthComputable && xhr.total > 0) {
          onProgress?.(Math.min(99, Math.round((xhr.loaded / xhr.total) * 100)));
        }
      },
      (err) => {
        reject(err instanceof Error ? err : new Error('Failed to parse GLB/GLTF asset'));
      }
    );
  });
}

function disposeGltfTree(root: THREE.Object3D) {
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (!mat) return;
      const std = mat as THREE.MeshStandardMaterial;
      std.map?.dispose();
      std.normalMap?.dispose();
      std.roughnessMap?.dispose();
      std.metalnessMap?.dispose();
      mat.dispose();
    });
  });
}
