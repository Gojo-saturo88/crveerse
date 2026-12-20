import { CAR_COMPONENTS, COMPONENT_LIST } from '../data/components';
import type {
  ComponentId,
  ResolvedComponentInfo,
  VehicleRecord,
} from '../types/car';

/**
 * Normalizes arbitrary CAD / Blender / GLTF mesh names (e.g., "Wheel_FL_Mesh.001", "Front-Bumper")
 * into lowercase snake tokens for reliable fuzzy matching against component aliases.
 */
export function normalizeMeshName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/\.\d+$/, '')
    .replace(/mesh|obj|geo|group|node/g, '')
    .replace(/[\s\-/]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');
}

/**
 * Maps a raw 3D mesh name (or explicit userData.componentId) to a known ComponentId.
 * Returns null if the mesh cannot be confidently identified as one of the 32 automotive parts.
 */
export function mapMeshNameToComponentId(
  meshName: string,
  explicitId?: unknown
): ComponentId | null {
  if (typeof explicitId === 'string' && explicitId in CAR_COMPONENTS) {
    return explicitId as ComponentId;
  }

  const normalized = normalizeMeshName(meshName);
  if (!normalized) return null;

  // Direct key hit first
  if (normalized in CAR_COMPONENTS) {
    return normalized as ComponentId;
  }

  // Exact alias match
  for (const comp of COMPONENT_LIST) {
    for (const alias of comp.meshAliases) {
      if (normalized === alias) return comp.id;
    }
  }

  // Substring containment match (prefer longer specific aliases first)
  const candidates: Array<{ id: ComponentId; len: number }> = [];
  for (const comp of COMPONENT_LIST) {
    for (const alias of comp.meshAliases) {
      if (alias.length >= 4 && (normalized.includes(alias) || alias.includes(normalized))) {
        candidates.push({ id: comp.id, len: alias.length });
      }
    }
  }

  if (candidates.length > 0) {
    candidates.sort((a, b) => b.len - a.len);
    return candidates[0].id;
  }

  return null;
}

/**
 * Resolves the final component information record tailored to the active vehicle,
 * ensuring only specifications actually known for that vehicle are displayed.
 */
export function resolveComponentInfo(
  componentId: ComponentId,
  vehicle: VehicleRecord,
  sourceMode: 'raycast-mesh' | 'hotspot-fallback',
  matchedMeshName?: string
): ResolvedComponentInfo {
  const base = CAR_COMPONENTS[componentId];
  const override = vehicle.componentSpecOverrides[componentId];

  // Combine only known specs without fabricating unknown numbers
  const specs = override?.specs ?? base.defaultSpecs;

  return {
    id: base.id,
    name: override?.name ?? base.name,
    category: base.category,
    shortExplanation: base.shortExplanation,
    description: override?.description ?? base.description,
    function: base.function,
    material: override?.material ?? base.material,
    relatedTechnology: override?.relatedTechnology ?? base.relatedTechnology,
    image: base.image,
    anchor: base.anchor,
    focusCamera: base.focusCamera,
    requiresCutaway: base.requiresCutaway,
    specs,
    sourceMode,
    matchedMeshName,
  };
}
