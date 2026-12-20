export type ComponentCategory =
  | 'Exterior'
  | 'Engine & Performance'
  | 'Braking & Suspension'
  | 'Interior';

export type ComponentId =
  // Exterior (15)
  | 'front_bumper'
  | 'rear_bumper'
  | 'bonnet'
  | 'roof'
  | 'doors'
  | 'front_grille'
  | 'headlights'
  | 'tail_lights'
  | 'side_mirrors'
  | 'windows'
  | 'wheels'
  | 'tyres'
  | 'spoiler'
  | 'exhaust'
  | 'rear_diffuser'
  // Engine & Performance (6)
  | 'engine'
  | 'turbocharger'
  | 'radiator'
  | 'battery'
  | 'transmission'
  | 'exhaust_system'
  // Braking & Suspension (4)
  | 'brake_discs'
  | 'brake_calipers'
  | 'suspension'
  | 'shock_absorbers'
  // Interior (7)
  | 'steering_wheel'
  | 'dashboard'
  | 'instrument_cluster'
  | 'infotainment_screen'
  | 'seats'
  | 'gear_selector'
  | 'centre_console';

export type CameraViewPreset =
  | 'studio'
  | 'front'
  | 'rear'
  | 'side'
  | 'top'
  | 'interior'
  | 'engine';

export type StudioLightingPreset =
  | 'dark-cinematic'
  | 'neutral-engineering'
  | 'daylight-studio';

export type ShowroomBodyStyle =
  | 'Coupe'
  | 'Sedan'
  | 'SUV'
  | 'Hatchback'
  | 'Convertible'
  | 'Roadster'
  | 'Pickup'
  | 'Wagon';

export type ShowroomPowertrain =
  | 'Petrol'
  | 'Diesel'
  | 'Electric'
  | 'Hybrid'
  | 'Plug-in Hybrid';

export type ShowroomCategory =
  | 'Sports'
  | 'Supercar'
  | 'Hypercar'
  | 'Luxury'
  | 'Performance'
  | 'Electric'
  | 'Off-road';

export type ShowroomSortOption =
  | 'alphabetical'
  | 'newest'
  | 'highest-hp'
  | 'lowest-price'
  | 'highest-price';

export interface PartVisibilityState {
  exterior: boolean;
  engine: boolean;
  braking: boolean;
  interior: boolean;
}

export interface PaintFinish {
  id: string;
  name: string;
  hex: string;
  metalness: number;
  roughness: number;
  clearcoat: number;
  clearcoatRoughness: number;
  swatchClass?: string;
}

export interface ComponentSpecPair {
  label: string;
  value: string;
}

export interface CarComponentRecord {
  id: ComponentId;
  name: string;
  category: ComponentCategory;
  shortExplanation: string;
  description: string;
  function: string;
  material?: string;
  relatedTechnology?: string;
  image?: string;
  /** Default 3D anchor position relative to the car model (used for labels & hotspot fallback) */
  anchor: [number, number, number];
  /** Ideal camera position & target when inspecting this component directly */
  focusCamera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
  /** Whether X-Ray / cutaway makes this component much clearer to inspect */
  requiresCutaway?: boolean;
  /** Mesh name aliases for automatic GLB/GLTF mapping */
  meshAliases: string[];
  /** Known default specifications */
  defaultSpecs: ComponentSpecPair[];
}

export interface VehicleModelConfig {
  /** 'procedural-multi-mesh' = full 32-part raycastable demo vehicle; 'hotspot-fallback' = fused shell demonstrating honest hotspot mode */
  mode: 'procedural-multi-mesh' | 'hotspot-fallback';
  /** Optional default GLB/GLTF URL */
  glbUrl?: string;
  /** Base silhouette tint variant for the procedural model */
  silhouetteStyle: 'apex-gt' | 'strada-gt' | 'volta-ev';
  /** Whether individual meshes are genuinely raycastable in this vehicle's default 3D view */
  supportsMeshRaycasting: boolean;
  /** Whether individual sub-assemblies support true exploded separation */
  supportsExplodedView?: boolean;
  /** If hotspot-fallback, list of predefined hotspots shown clearly */
  fallbackHotspotIds?: ComponentId[];
}

export interface VehicleRecord {
  id: string;
  brand: string;
  name: string;
  model: string;
  year: number;
  bodyStyle: string;
  bodyStyleTag: ShowroomBodyStyle;
  powertrainType: ShowroomPowertrain;
  categories: ShowroomCategory[];
  priceNumeric: number;
  horsepower: number;
  tagline: string;
  summary: string;
  priceFormatted: string;
  heroImage: string;
  galleryImages: string[];
  drivetrain: string;
  powertrain: string;
  keyStats: {
    power: string;
    zeroToHundred: string;
    topSpeed: string;
    curbWeight: string;
  };
  detailedSpecs: ComponentSpecPair[];
  engineeringHighlights: {
    title: string;
    description: string;
  }[];
  availableFinishes: PaintFinish[];
  defaultFinishId: string;
  model3d: VehicleModelConfig;
  /** Only specifications known for THIS specific vehicle */
  componentSpecOverrides: Partial<
    Record<
      ComponentId,
      {
        name?: string;
        material?: string;
        description?: string;
        relatedTechnology?: string;
        specs?: ComponentSpecPair[];
      }
    >
  >;
}

export interface ResolvedComponentInfo {
  id: ComponentId;
  name: string;
  category: ComponentCategory;
  shortExplanation: string;
  description: string;
  function: string;
  material?: string;
  relatedTechnology?: string;
  image?: string;
  anchor: [number, number, number];
  focusCamera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
  requiresCutaway?: boolean;
  specs: ComponentSpecPair[];
  sourceMode: 'raycast-mesh' | 'hotspot-fallback';
  matchedMeshName?: string;
}
