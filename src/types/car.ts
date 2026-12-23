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
  | 'obsidian-spotlight'
  | 'neutral-engineering'
  | 'daylight-studio';

export type PaintFinishType = 'metallic' | 'matte' | 'gloss' | 'pearlescent';

export type BodyKitType = 'stock' | 'aero-carbon' | 'track-pack';

export type WheelStyleType = 'y-spoke' | 'aero-disc' | 'split-5';

export type WheelFinishType = 'gunmetal' | 'silver' | 'gloss-black' | 'bronze';

export type WindowTintType = 'clear' | 'smoked' | 'limo';

export type InteriorColorType = 'obsidian' | 'cognac' | 'slate' | 'crimson';

export type GraphicsQualityMode = 'auto' | 'low' | 'high';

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

export type AppViewRoute =
  | 'home'
  | 'detail'
  | 'compare'
  | 'explorer'
  | 'garage'
  | 'lab'
  | 'sound'
  | 'news';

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

export interface SavedCarConfiguration {
  finishId: string;
  customPaintHex?: string;
  paintFinishType: PaintFinishType;
  wheelStyle: WheelStyleType;
  wheelFinish?: WheelFinishType;
  caliperColor?: string;
  windowTint?: WindowTintType;
  interiorColor: InteriorColorType;
  spoilerVisible: boolean;
  bodyKit?: BodyKitType;
  lightingPreset: StudioLightingPreset;
  savedAt: string;
}

export interface GarageCollection {
  id: string;
  name: string;
  vehicleIds: string[];
  createdAt: string;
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
  anchor: [number, number, number];
  focusCamera?: {
    position: [number, number, number];
    target: [number, number, number];
  };
  requiresCutaway?: boolean;
  meshAliases: string[];
  defaultSpecs: ComponentSpecPair[];
}

export interface VehicleModelConfig {
  mode: 'procedural-multi-mesh' | 'hotspot-fallback';
  glbUrl?: string;
  silhouetteStyle: 'apex-gt' | 'strada-gt' | 'volta-ev' | 'sedan' | 'suv' | 'wagon';
  supportsMeshRaycasting: boolean;
  supportsExplodedView?: boolean;
  supportsCustomization?: boolean;
  fallbackHotspotIds?: ComponentId[];
}

export type EngineSoundProfileId =
  | 'inline6'
  | 'v8'
  | 'v12'
  | 'w16'
  | 'boxer6'
  | 'electric';

export interface VehicleRecord {
  id: string;
  brand: string;
  name: string;
  model: string;
  year: number;
  countryOfOrigin: string;
  verificationStatus: 'demo-concept' | 'verified-production';
  marketCurrency: string;
  sourceUrl?: string;
  lastVerifiedDate: string;
  bodyStyle: string;
  bodyStyleTag: ShowroomBodyStyle;
  powertrainType: ShowroomPowertrain;
  categories: ShowroomCategory[];
  priceNumeric: number;
  horsepower: number;
  torqueNm: number | null;
  zeroToHundredSec: number;
  topSpeedKmh: number;
  weightKg: number;
  transmissionLabel: string;
  dimensionsLabel: string;
  fuelEconomyOrRange: string;
  batteryCharging?: {
    capacity: string;
    architecture: string;
    maxChargeRate: string;
    rangeEstimate: string;
  };
  tagline: string;
  summary: string;
  priceFormatted: string;
  heroImage: string;
  useStudioPoster?: boolean;
  soundProfileId?: EngineSoundProfileId;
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
