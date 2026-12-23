import * as THREE from 'three';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import type { ComponentId } from '../types/car';
import { mapMeshNameToComponentId } from '../utils/componentMapper';

export interface CustomModelRequest {
  /** Primary .glb or .gltf file (multi-file .gltf bundles pass companion .bin / textures in files[]) */
  primaryFile?: File;
  /** All dropped or selected files for resolving relative .bin and texture URIs */
  files?: File[];
  /** Optional direct URL (if loading from an already-hosted asset) */
  url?: string;
  /** Display name shown in the HUD and diagnostics panel */
  displayName: string;
  /** Unique load id so re-uploading the same filename still triggers a clean reload */
  nonce: number;
}

export interface LoadedModelDiagnostics {
  format: 'glb' | 'gltf';
  fileName: string;
  meshCount: number;
  triangleCount: number;
  materialCount: number;
  textureCount: number;
  missingTextures: string[];
  hasAnimations: boolean;
  dimensionsMeters: [number, number, number];
  scaleApplied: number;
}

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
  autoFramePosition: [number, number, number];
  autoFrameTarget: [number, number, number];
  diagnostics: LoadedModelDiagnostics;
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

function normalizeResourceKey(raw: string): string {
  const clean = decodeURIComponent(raw.split('?')[0].split('#')[0])
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .toLowerCase();
  return clean;
}

function getBasename(raw: string): string {
  const norm = normalizeResourceKey(raw);
  const idx = norm.lastIndexOf('/');
  return idx >= 0 ? norm.slice(idx + 1) : norm;
}

/**
 * Picks the primary .glb or .gltf file from a dropped/selected File list.
 */
export function selectPrimaryModelFile(files: File[]): File | null {
  const glb = files.find((f) => f.name.toLowerCase().endsWith('.glb'));
  if (glb) return glb;
  const gltf = files.find((f) => f.name.toLowerCase().endsWith('.gltf'));
  return gltf ?? null;
}

/**
 * CARVERSE 3.0 GLB/GLTF model loading pipeline:
 * - Single-file .glb and multi-file .gltf bundles (.bin + external textures via blob URL map)
 * - Self-hosted local Draco decoder (/draco/) & bundled Meshopt decoder (zero external CDN calls)
 * - Bounding-box normalization (grounded flush at Y=0, scaled to ~4.6m vehicle length)
 * - Automatic camera framing computation
 * - Model validation & diagnostics (mesh/triangle/material/texture counts, missing textures)
 * - Calibrated exploded-view offsets only when separate named sub-meshes exist
 * - Complete memory & blob URL disposal on unload
 */
export function loadVehicleAsset(
  request: CustomModelRequest | string,
  options: {
    maxAnisotropy?: number;
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
  } = {}
): Promise<LoadedModelResult> {
  const { maxAnisotropy = 4, onProgress, signal } = options;
  const req: CustomModelRequest =
    typeof request === 'string'
      ? { url: request, displayName: request.split('/').pop() || 'model.glb', nonce: 0 }
      : request;

  return new Promise((resolve, reject) => {
    const blobUrlsToRevoke: string[] = [];
    const missingTextureSet = new Set<string>();
    const fileLookupByPath = new Map<string, string>();
    const fileLookupByName = new Map<string, string>();

    const cleanupBlobs = () => {
      for (const u of blobUrlsToRevoke) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      }
      blobUrlsToRevoke.length = 0;
    };

    const registerBlob = (file: File) => {
      const url = URL.createObjectURL(file);
      blobUrlsToRevoke.push(url);
      return url;
    };

    // Build lookup map for multi-file .gltf dependencies (.bin + textures)
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        const blobUrl = registerBlob(file);
        const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
        fileLookupByPath.set(normalizeResourceKey(relPath), blobUrl);
        fileLookupByPath.set(normalizeResourceKey(file.name), blobUrl);
        fileLookupByName.set(getBasename(file.name), blobUrl);
      }
    }

    let entryUrl = req.url ?? '';
    let detectedFormat: 'glb' | 'gltf' = 'glb';
    if (req.primaryFile) {
      const lower = req.primaryFile.name.toLowerCase();
      detectedFormat = lower.endsWith('.gltf') ? 'gltf' : 'glb';
      const rel =
        (req.primaryFile as File & { webkitRelativePath?: string }).webkitRelativePath ||
        req.primaryFile.name;
      entryUrl =
        fileLookupByPath.get(normalizeResourceKey(rel)) ?? registerBlob(req.primaryFile);
    } else if (entryUrl.toLowerCase().includes('.gltf')) {
      detectedFormat = 'gltf';
    }

    if (!entryUrl) {
      cleanupBlobs();
      reject(new Error('No valid .glb or .gltf file was provided.'));
      return;
    }

    const manager = new THREE.LoadingManager();
    manager.setURLModifier((url) => {
      if (url.startsWith('blob:') || url.startsWith('data:')) return url;
      if (url.includes('/draco/')) return url;

      const key = normalizeResourceKey(url);
      if (fileLookupByPath.has(key)) return fileLookupByPath.get(key)!;

      const base = getBasename(url);
      if (fileLookupByName.has(base)) return fileLookupByName.get(base)!;

      // Track unresolved local texture / asset URIs honestly
      if (detectedFormat === 'gltf' && /\.(png|jpe?g|webp|bmp|tga|ktx2|dds|bin)$/i.test(base)) {
        missingTextureSet.add(base);
      }
      return url;
    });

    manager.onError = (url) => {
      const base = getBasename(url);
      if (base && !base.startsWith('draco_')) {
        missingTextureSet.add(base);
      }
    };

    const dracoLoader = new DRACOLoader(manager);
    dracoLoader.setDecoderPath('/draco/');

    const loader = new GLTFLoader(manager);
    loader.setDRACOLoader(dracoLoader);
    loader.setMeshoptDecoder(MeshoptDecoder);

    const disposeLoaders = () => {
      try {
        dracoLoader.dispose();
      } catch {
        // ignore
      }
    };

    loader.load(
      entryUrl,
      (gltf) => {
        disposeLoaders();

        if (signal?.aborted) {
          disposeGltfTree(gltf.scene);
          cleanupBlobs();
          reject(new DOMException('Model load aborted', 'AbortError'));
          return;
        }

        const model = gltf.scene;
        model.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);

        if (!Number.isFinite(size.x) || size.lengthSq() === 0) {
          disposeGltfTree(model);
          cleanupBlobs();
          reject(new Error('The uploaded 3D file contains no visible geometry.'));
          return;
        }

        // Normalize longest dimension to ~4.6m vehicle scale & ground bottom flush at Y = 0
        const maxDim = Math.max(size.x, size.y, size.z, 0.001);
        const scaleFactor = 4.6 / maxDim;
        model.scale.setScalar(scaleFactor);
        model.position.set(
          -center.x * scaleFactor,
          -box.min.y * scaleFactor,
          -center.z * scaleFactor
        );
        model.updateMatrixWorld(true);

        const normalizedBox = new THREE.Box3().setFromObject(model);
        const normSize = new THREE.Vector3();
        const normCenter = new THREE.Vector3();
        normalizedBox.getSize(normSize);
        normalizedBox.getCenter(normCenter);

        // Compute clean 3/4 camera framing from normalized bounding box
        const radius = Math.max(normSize.x, normSize.y, normSize.z) * 0.65;
        const camDist = THREE.MathUtils.clamp(radius * 2.15, 3.8, 7.6);
        const autoFrameTarget: [number, number, number] = [
          normCenter.x,
          Math.max(0.45, normCenter.y * 0.92),
          normCenter.z,
        ];
        const autoFramePosition: [number, number, number] = [
          autoFrameTarget[0] + camDist * 0.72,
          autoFrameTarget[1] + Math.max(1.2, normSize.y * 0.95),
          autoFrameTarget[2] + camDist * 0.74,
        ];

        const interactiveMeshes: THREE.Mesh[] = [];
        const componentMeshMap = new Map<ComponentId, THREE.Mesh[]>();
        const explodeEntries: LoadedModelResult['explodeEntries'] = [];
        const uniqueMaterials = new Set<THREE.Material>();
        const uniqueTextures = new Set<THREE.Texture>();
        let totalMeshCount = 0;
        let triangleCount = 0;

        model.traverse((child) => {
          if (!(child as THREE.Mesh).isMesh) return;
          totalMeshCount += 1;
          const mesh = child as THREE.Mesh;
          mesh.castShadow = true;
          mesh.receiveShadow = true;

          const geo = mesh.geometry;
          if (geo) {
            if (geo.index) {
              triangleCount += Math.floor(geo.index.count / 3);
            } else if (geo.attributes.position) {
              triangleCount += Math.floor(geo.attributes.position.count / 3);
            }
          }

          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            if (!m) return;
            uniqueMaterials.add(m);
            const std = m as THREE.MeshStandardMaterial;
            const maps = [
              std.map,
              std.normalMap,
              std.roughnessMap,
              std.metalnessMap,
              std.emissiveMap,
              std.aoMap,
            ];
            for (const tex of maps) {
              if (!tex) continue;
              uniqueTextures.add(tex);
              tex.anisotropy = maxAnisotropy;
              if (tex.name && !tex.image) {
                missingTextureSet.add(tex.name);
              }
            }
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

        const diagnostics: LoadedModelDiagnostics = {
          format: detectedFormat,
          fileName: req.displayName,
          meshCount: totalMeshCount,
          triangleCount,
          materialCount: uniqueMaterials.size,
          textureCount: uniqueTextures.size,
          missingTextures: Array.from(missingTextureSet).slice(0, 8),
          hasAnimations: (gltf.animations?.length ?? 0) > 0,
          dimensionsMeters: [
            Number(normSize.x.toFixed(2)),
            Number(normSize.y.toFixed(2)),
            Number(normSize.z.toFixed(2)),
          ],
          scaleApplied: Number(scaleFactor.toFixed(3)),
        };

        resolve({
          scene: model,
          interactiveMeshes,
          componentMeshMap,
          mappedCount: componentMeshMap.size,
          totalMeshCount,
          // Only advertise Exploded View when multiple distinct assemblies are mapped
          supportsExplodedView: componentMeshMap.size >= 4 && explodeEntries.length >= 4,
          explodeEntries,
          autoFramePosition,
          autoFrameTarget,
          diagnostics,
          dispose: () => {
            disposeGltfTree(model);
            cleanupBlobs();
          },
        });
      },
      (xhr) => {
        if (xhr.lengthComputable && xhr.total > 0) {
          onProgress?.(Math.min(98, Math.round((xhr.loaded / xhr.total) * 100)));
        }
      },
      (err) => {
        disposeLoaders();
        cleanupBlobs();
        const message = err instanceof Error ? err.message : 'Failed to parse GLB/GLTF asset';
        reject(new Error(message));
      }
    );
  });
}

function disposeGltfTree(root: THREE.Object3D) {
  const seenGeos = new Set<THREE.BufferGeometry>();
  const seenMats = new Set<THREE.Material>();
  const seenTex = new Set<THREE.Texture>();

  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (mesh.geometry && !seenGeos.has(mesh.geometry)) {
      seenGeos.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (!mat || seenMats.has(mat)) return;
      seenMats.add(mat);
      const std = mat as THREE.MeshStandardMaterial;
      const maps = [
        std.map,
        std.normalMap,
        std.roughnessMap,
        std.metalnessMap,
        std.emissiveMap,
        std.aoMap,
      ];
      maps.forEach((tex) => {
        if (tex && !seenTex.has(tex)) {
          seenTex.add(tex);
          tex.dispose();
        }
      });
      mat.dispose();
    });
  });
}
