import type {
  EngineSoundProfileId,
  PaintFinish,
  ShowroomBodyStyle,
  ShowroomCategory,
  ShowroomPowertrain,
  VehicleModelConfig,
  VehicleRecord,
} from '../types/car';

export const SHARED_PAINT_FINISHES: PaintFinish[] = [
  {
    id: 'signal-orange',
    name: 'Circuit Orange',
    hex: '#e8580c',
    metalness: 0.45,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  },
  {
    id: 'racing-crimson',
    name: 'Apex Crimson',
    hex: '#c41e2e',
    metalness: 0.55,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  },
  {
    id: 'miami-cyan',
    name: 'Apex Cyan',
    hex: '#00b8d4',
    metalness: 0.42,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  },
  {
    id: 'midnight-sapphire',
    name: 'Sapphire Blue',
    hex: '#1c4fb8',
    metalness: 0.68,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  },
  {
    id: 'emerald-racing',
    name: 'Isle of Man Green',
    hex: '#0f6a49',
    metalness: 0.66,
    roughness: 0.21,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  },
  {
    id: 'pearl-white',
    name: 'Glacier White',
    hex: '#e8edf2',
    metalness: 0.2,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  },
  {
    id: 'liquid-silver',
    name: 'Liquid Titanium',
    hex: '#a8b2bf',
    metalness: 0.9,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  },
  {
    id: 'obsidian-black',
    name: 'Obsidian Black',
    hex: '#181b21',
    metalness: 0.78,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  },
];

interface QuickProductionSeed {
  id: string;
  brand: string;
  name: string;
  model: string;
  year: number;
  countryOfOrigin: string;
  marketCurrency: string;
  sourceUrl?: string;
  bodyStyle: string;
  bodyStyleTag: ShowroomBodyStyle;
  powertrainType: ShowroomPowertrain;
  categories: ShowroomCategory[];
  priceNumeric: number;
  priceFormatted: string;
  horsepower: number;
  torqueNm: number | null;
  zeroToHundredSec: number;
  topSpeedKmh: number;
  weightKg: number;
  transmissionLabel: string;
  dimensionsLabel: string;
  fuelEconomyOrRange: string;
  drivetrain: string;
  powertrain: string;
  tagline: string;
  summary: string;
  heroImage?: string;
  useStudioPoster?: boolean;
  soundProfileId: EngineSoundProfileId;
  defaultFinishId: string;
  silhouetteStyle: VehicleModelConfig['silhouetteStyle'];
  batteryCharging?: VehicleRecord['batteryCharging'];
  highlights: { title: string; description: string }[];
  extraSpecs?: { label: string; value: string }[];
}

function makeProductionVehicle(seed: QuickProductionSeed): VehicleRecord {
  const hasPhoto = Boolean(seed.heroImage) && !seed.useStudioPoster;
  const hero = seed.heroImage ?? '';
  return {
    id: seed.id,
    brand: seed.brand,
    name: seed.name,
    model: seed.model,
    year: seed.year,
    countryOfOrigin: seed.countryOfOrigin,
    verificationStatus: 'verified-production',
    marketCurrency: seed.marketCurrency,
    sourceUrl: seed.sourceUrl,
    lastVerifiedDate: '2026-12-21',
    bodyStyle: seed.bodyStyle,
    bodyStyleTag: seed.bodyStyleTag,
    powertrainType: seed.powertrainType,
    categories: seed.categories,
    priceNumeric: seed.priceNumeric,
    priceFormatted: seed.priceFormatted,
    horsepower: seed.horsepower,
    torqueNm: seed.torqueNm,
    zeroToHundredSec: seed.zeroToHundredSec,
    topSpeedKmh: seed.topSpeedKmh,
    weightKg: seed.weightKg,
    transmissionLabel: seed.transmissionLabel,
    dimensionsLabel: seed.dimensionsLabel,
    fuelEconomyOrRange: seed.fuelEconomyOrRange,
    batteryCharging: seed.batteryCharging,
    tagline: seed.tagline,
    summary: seed.summary,
    heroImage: hero,
    useStudioPoster: !hasPhoto,
    soundProfileId: seed.soundProfileId,
    galleryImages: hasPhoto
      ? [
          hero,
          '/src/assets/images/comp_carbon_brake_1797739003534.jpg',
          '/src/assets/images/comp_cockpit_interior_1797739002810.jpg',
        ]
      : [],
    drivetrain: seed.drivetrain,
    powertrain: seed.powertrain,
    keyStats: {
      power: `${seed.horsepower.toLocaleString()} PS`,
      zeroToHundred: `${seed.zeroToHundredSec.toFixed(1)} s`,
      topSpeed: `${seed.topSpeedKmh} km/h`,
      curbWeight: `${seed.weightKg.toLocaleString()} kg`,
    },
    detailedSpecs: [
      { label: 'Verification', value: 'Published Manufacturer Reference' },
      { label: 'Country', value: seed.countryOfOrigin },
      { label: 'Body Style', value: seed.bodyStyle },
      { label: 'Powertrain', value: seed.powertrain },
      { label: 'Max Output', value: `${seed.horsepower.toLocaleString()} PS` },
      {
        label: 'Peak Torque',
        value: seed.torqueNm !== null ? `${seed.torqueNm.toLocaleString()} Nm` : 'N/A',
      },
      { label: 'Transmission', value: seed.transmissionLabel },
      { label: 'Drivetrain', value: seed.drivetrain },
      { label: '0–100 km/h', value: `${seed.zeroToHundredSec.toFixed(1)} s` },
      { label: 'Top Speed', value: `${seed.topSpeedKmh} km/h` },
      { label: 'Curb / Dry Weight', value: `${seed.weightKg.toLocaleString()} kg` },
      { label: 'Dimensions (L×W×H)', value: seed.dimensionsLabel },
      { label: 'Economy / Range', value: seed.fuelEconomyOrRange },
      ...(seed.extraSpecs ?? []),
    ],
    engineeringHighlights: seed.highlights,
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: seed.defaultFinishId,
    model3d: {
      mode: 'hotspot-fallback',
      silhouetteStyle: seed.silhouetteStyle,
      supportsMeshRaycasting: false,
      supportsExplodedView: false,
      supportsCustomization: false,
    },
    componentSpecOverrides: {},
  };
}

export const VEHICLES: VehicleRecord[] = [
  // ───────────────── FLAGSHIP 3D DEMO RIG ─────────────────
  {
    id: 'gt-r8-apex',
    brand: 'CARVERSE',
    name: 'GT-R8 Apex',
    model: 'GT-R8',
    year: 2026,
    countryOfOrigin: 'Germany',
    verificationStatus: 'demo-concept',
    marketCurrency: 'Global Demo · USD',
    lastVerifiedDate: '2026-12-21',
    bodyStyle: 'Mid-Engine Coupe',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Supercar', 'Performance', 'Sports'],
    priceNumeric: 284000,
    horsepower: 720,
    torqueNm: 770,
    zeroToHundredSec: 2.8,
    topSpeedKmh: 332,
    weightKg: 1390,
    transmissionLabel: '8-Speed Dual-Clutch Transaxle',
    dimensionsLabel: '4,560 × 1,980 × 1,218 mm',
    fuelEconomyOrRange: 'Demo Concept (Unrated)',
    tagline: 'Track-bred twin-turbo precision engineered around an exposed carbon monocoque.',
    summary:
      'Our flagship demonstration vehicle built with 32 individually selectable 3D engineering assemblies. Inspect exterior aero surfaces, customize paint finish, wheel style, calipers, window tint, interior trim, spoiler, engage X-Ray mode, or run Exploded View.',
    priceFormatted: '$284,000',
    heroImage: '/src/assets/images/hero_carverse_gt_1797739003442.jpg',
    soundProfileId: 'v8',
    galleryImages: [
      '/src/assets/images/hero_carverse_gt_1797739003442.jpg',
      '/src/assets/images/comp_v8_engine_1797739004376.jpg',
      '/src/assets/images/comp_carbon_brake_1797739003534.jpg',
      '/src/assets/images/comp_cockpit_interior_1797739002810.jpg',
    ],
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '4.0L Twin-Turbo V8',
    keyStats: {
      power: '720 PS',
      zeroToHundred: '2.8 s',
      topSpeed: '332 km/h',
      curbWeight: '1,390 kg',
    },
    detailedSpecs: [
      { label: 'Vehicle Type', value: 'Fictional 3D Engineering Demo' },
      { label: 'Engine Layout', value: '90° Twin-Turbocharged V8' },
      { label: 'Displacement', value: '3,996 cc' },
      { label: 'Max Output', value: '720 PS @ 7,800 rpm' },
      { label: 'Peak Torque', value: '770 Nm @ 5,200 rpm' },
      { label: 'Transmission', value: '8-Speed Dual-Clutch Transaxle' },
      { label: 'Dry Weight', value: '1,390 kg' },
      { label: 'Length × Width × Height', value: '4,560 × 1,980 × 1,218 mm' },
      { label: 'Wheelbase', value: '2,690 mm' },
      { label: 'Front Brakes', value: '410 mm Carbon-Ceramic, 6-Piston' },
      { label: 'Rear Brakes', value: '390 mm Carbon-Ceramic, 4-Piston' },
    ],
    engineeringHighlights: [
      {
        title: 'Full 32-Mesh Raycast Model',
        description:
          'Every exterior panel, powertrain sub-assembly, brake rotor, wishbone, and interior element is addressable individually in 3D space.',
      },
      {
        title: 'Cutaway & Exploded Architecture',
        description:
          'Toggle X-Ray shell transparency or animate every assembly outward along calibrated local vectors to examine engine, brake, and cabin construction.',
      },
      {
        title: 'Full 3D Configurator',
        description:
          'Switch metallic, matte, gloss, and pearlescent finishes, swap rim styles, re-trim interior upholstery, and toggle the rear swan-neck wing live.',
      },
    ],
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: 'miami-cyan',
    model3d: {
      mode: 'procedural-multi-mesh',
      silhouetteStyle: 'apex-gt',
      supportsMeshRaycasting: true,
      supportsExplodedView: true,
      supportsCustomization: true,
    },
    componentSpecOverrides: {
      engine: {
        description:
          'Hand-assembled 4.0-litre flat-plane V8 mounted longitudinally behind the cabin bulkhead for a 42/58 front-to-rear weight distribution.',
        specs: [
          { label: 'Displacement', value: '3,996 cc' },
          { label: 'Max Output', value: '720 PS @ 7,800 rpm' },
          { label: 'Peak Torque', value: '770 Nm @ 5,200 rpm' },
          { label: 'Redline', value: '8,400 rpm' },
        ],
      },
      turbocharger: {
        specs: [
          { label: 'Layout', value: 'Twin-Scroll Parallel Pair' },
          { label: 'Max Boost', value: '1.65 bar' },
          { label: 'Turbine Material', value: 'Low-Inertia Titanium-Aluminide' },
        ],
      },
      transmission: {
        specs: [
          { label: 'Gears', value: '8-Speed Dual-Clutch' },
          { label: 'Shift Time', value: '45 ms Upshift' },
          { label: 'Differential', value: 'Active Torque-Vectoring E-Diff' },
        ],
      },
      brake_discs: {
        specs: [
          { label: 'Front Rotor', value: '410 × 38 mm Carbon-Ceramic' },
          { label: 'Rear Rotor', value: '390 × 34 mm Carbon-Ceramic' },
          { label: 'Weight Saved', value: '21 kg vs Iron Rotors' },
        ],
      },
      brake_calipers: {
        specs: [
          { label: 'Front', value: '6-Piston Forged Monobloc' },
          { label: 'Rear', value: '4-Piston Forged Monobloc' },
          { label: 'Finish', value: 'Circuit Orange High-Temp' },
        ],
      },
    },
  },

  // ───────────────── BMW M5 (G90) — SPOTLIGHT ADDITION ─────────────────
  makeProductionVehicle({
    id: 'bmw-m5-g90',
    brand: 'BMW',
    name: 'M5 Sedan (G90)',
    model: 'M5',
    year: 2025,
    countryOfOrigin: 'Germany',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.bmwusa.com/vehicles/m-series/bmw-m5-sedan/bmw-m5-sedan-overview.html',
    bodyStyle: 'High-Performance Hybrid Sedan',
    bodyStyleTag: 'Sedan',
    powertrainType: 'Plug-in Hybrid',
    categories: ['Performance', 'Luxury', 'Sports'],
    priceNumeric: 119500,
    priceFormatted: '$119,500',
    horsepower: 727,
    torqueNm: 1000,
    zeroToHundredSec: 3.5,
    topSpeedKmh: 305,
    weightKg: 2435,
    transmissionLabel: '8-Speed M Steptronic Auto',
    dimensionsLabel: '5,096 × 1,970 × 1,510 mm',
    fuelEconomyOrRange: '69 km WLTP Pure EV Range',
    drivetrain: 'M xDrive All-Wheel Drive',
    powertrain: '4.4L Twin-Turbo V8 + Electric Motor',
    tagline: 'Seventh-generation M Hybrid super sedan uniting a 4.4L twin-turbo V8 with instant electric torque.',
    summary:
      'The G90 BMW M5 pairs BMW M’s S68 twin-turbo V8 with an integrated 197 PS electric motor inside the 8-speed gearbox, delivering a massive 1,000 Nm combined torque, selectable rear-wheel drive mode, and a sculpted 3D Sedan silhouette you can repaint live.',
    heroImage: '/src/assets/images/car_bmw_m5_g90_1797861539178.jpg',
    soundProfileId: 'v8',
    defaultFinishId: 'emerald-racing',
    silhouetteStyle: 'sedan',
    batteryCharging: {
      capacity: '18.6 kWh Usable Li-Ion',
      architecture: 'M Hybrid PHEV (14.8 kWh net US / 18.6 kWh WLTP)',
      maxChargeRate: '11 kW AC (0–100% in ~2.25 h)',
      rangeEstimate: '69 km electric-only (WLTP)',
    },
    extraSpecs: [
      { label: 'Combustion Engine', value: '4.4L S68 TwinPower Turbo V8 (585 PS)' },
      { label: 'Electric Motor', value: '197 PS (145 kW) Integrated' },
      { label: 'Rear Steering', value: 'Integral Active Steering (up to 1.5°)' },
      { label: 'Top Speed Note', value: '305 km/h with M Driver’s Package' },
    ],
    highlights: [
      {
        title: 'M Hybrid 1,000 Nm Drivetrain',
        description:
          'Pre-gearing stage amplifies the electric motor’s effective torque before entering the 8-speed M Steptronic transmission for lag-free launches.',
      },
      {
        title: 'Widebody Executive Chassis',
        description:
          'Flared arches expand width by 75 mm over standard 5 Series models to house staggered 20/21-inch forged wheels and adaptive M dampers.',
      },
      {
        title: 'Dedicated 3D Sedan Silhouette',
        description:
          'Inspect in the 3D Color Studio using our tailored 4-door executive sedan shape with live Isle of Man Green, custom hex, caliper, and wheel finishes.',
      },
    ],
  }),

  // ───────────────── NEW BESPOKE STUDIO SHOWCASE ADDITIONS ─────────────────
  makeProductionVehicle({
    id: 'lamborghini-revuelto',
    brand: 'Lamborghini',
    name: 'Revuelto',
    model: 'Revuelto',
    year: 2025,
    countryOfOrigin: 'Italy',
    marketCurrency: 'US Reference · USD',
    sourceUrl: 'https://www.lamborghini.com/en-en/models/revuelto',
    bodyStyle: 'V12 Plug-in Hybrid Supercar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Plug-in Hybrid',
    categories: ['Hypercar', 'Supercar', 'Performance'],
    priceNumeric: 608358,
    priceFormatted: '$608,358',
    horsepower: 1015,
    torqueNm: 1062,
    zeroToHundredSec: 2.5,
    topSpeedKmh: 350,
    weightKg: 1772,
    transmissionLabel: '8-Speed Transverse Dual-Clutch',
    dimensionsLabel: '4,947 × 2,033 × 1,160 mm',
    fuelEconomyOrRange: '~10 km Pure EV City Mode',
    drivetrain: 'Tri-Motor Hybrid AWD',
    powertrain: '6.5L NA V12 + 3 Electric Motors',
    tagline: 'Naturally aspirated 9,500 rpm V12 flagship electrified by three axial-flux motors.',
    summary:
      'Lamborghini’s first High Performance Electrified Vehicle replaces the Aventador with a carbon monofuselage, a brand-new 825 PS V12 screaming to 9,500 rpm, and twin front electric motors providing true torque vectoring.',
    heroImage: '/src/assets/images/car_lamborghini_revuelto_1797861538367.jpg',
    soundProfileId: 'v12',
    defaultFinishId: 'signal-orange',
    silhouetteStyle: 'apex-gt',
    batteryCharging: {
      capacity: '3.8 kWh Central Tunnel Pack',
      architecture: 'Plug-in Hybrid Tri-Motor',
      maxChargeRate: '7 kW AC / Regenerative Braking',
      rangeEstimate: '~10 km silent urban mode',
    },
    highlights: [
      {
        title: 'Carbon Monofuselage',
        description:
          'Aeronautics-inspired carbon front structure cuts weight by 10% while boosting torsional stiffness by 25% over the Aventador.',
      },
      {
        title: '8-Speed Transverse DCT',
        description:
          'Mounted horizontally behind the V12, freeing the center tunnel to package the lithium-ion battery pack low inside the wheelbase.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'bugatti-chiron-ss',
    brand: 'Bugatti',
    name: 'Chiron Super Sport',
    model: 'Chiron',
    year: 2024,
    countryOfOrigin: 'France',
    marketCurrency: 'EU Reference · USD eq.',
    sourceUrl: 'https://www.bugatti.com/models/chiron-super-sport/',
    bodyStyle: 'Long-Tail Hypercar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Hypercar', 'Luxury', 'Performance'],
    priceNumeric: 3900000,
    priceFormatted: '$3,900,000',
    horsepower: 1600,
    torqueNm: 1600,
    zeroToHundredSec: 2.4,
    topSpeedKmh: 440,
    weightKg: 1995,
    transmissionLabel: '7-Speed Dual-Clutch',
    dimensionsLabel: '4,794 × 2,038 × 1,212 mm',
    fuelEconomyOrRange: '21.5 L/100 km (WLTP)',
    drivetrain: 'Permanent All-Wheel Drive',
    powertrain: '8.0L Quad-Turbo W16',
    tagline: 'Streamlined long-tail engineering sculpted to sustain 440 km/h in total composure.',
    summary:
      'Extended by 25 cm at the rear to tame aerodynamic wake above 400 km/h, the Chiron Super Sport squeezes 1,600 PS out of Bugatti’s iconic 8.0-liter quad-turbocharged W16 powerplant.',
    heroImage: '/src/assets/images/car_bugatti_chiron_ss_1797861539495.jpg',
    soundProfileId: 'w16',
    defaultFinishId: 'midnight-sapphire',
    silhouetteStyle: 'apex-gt',
    highlights: [
      {
        title: '8.0L Quad-Turbo W16',
        description:
          'Four larger turbochargers with e-assisted efficiency sustain peak 1,600 Nm torque from 2,000 all the way to 7,000 rpm.',
      },
      {
        title: 'Long-Tail Aero Tail',
        description:
          'Enlarged diffuser and stacked vertical exhaust exits minimize low-pressure drag behind the car at extreme velocity.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'mercedes-amg-g63',
    brand: 'Mercedes-AMG',
    name: 'G 63 (W465)',
    model: 'G 63',
    year: 2025,
    countryOfOrigin: 'Germany',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.mbusa.com/en/vehicles/class/g-class/suv',
    bodyStyle: 'Luxury Off-Road Performance SUV',
    bodyStyleTag: 'SUV',
    powertrainType: 'Petrol',
    categories: ['SUV', 'Luxury', 'Off-road', 'Performance'].filter(
      (c): c is ShowroomCategory => c !== 'SUV'
    ),
    priceNumeric: 186100,
    priceFormatted: '$186,100',
    horsepower: 585,
    torqueNm: 850,
    zeroToHundredSec: 4.4,
    topSpeedKmh: 220,
    weightKg: 2640,
    transmissionLabel: '9-Speed AMG SPEEDSHIFT TCT',
    dimensionsLabel: '4,873 × 1,984 × 1,966 mm',
    fuelEconomyOrRange: '14.7 L/100 km (WLTP)',
    drivetrain: 'Permanent AWD (3 Diff Locks)',
    powertrain: '4.0L Bi-Turbo V8 + 48V Mild Hybrid',
    tagline: 'Ladder-frame off-road icon armed with a handcrafted AMG V8 and three mechanical differential locks.',
    summary:
      'Updated with a 48-volt integrated starter-generator for smoother thrust and Active Ride Control hydraulic roll stabilization, the G 63 pairs unmistakable boxy geometry with relentless off-road and highway poise.',
    heroImage: '/src/assets/images/car_mercedes_amg_g63_1797861540166.jpg',
    soundProfileId: 'v8',
    defaultFinishId: 'obsidian-black',
    silhouetteStyle: 'suv',
    highlights: [
      {
        title: 'Hydraulic Active Ride Control',
        description:
          'Interconnected hydraulic dampers replace traditional anti-roll bars to flatten cornering on asphalt while maximizing wheel articulation off-road.',
      },
      {
        title: 'Dedicated 3D SUV Silhouette',
        description:
          'Preview the upright off-roader proportion directly inside the 3D Explorer with custom paint, bronze/gloss-black rims, and tint options.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'nissan-gtr-nismo',
    brand: 'Nissan',
    name: 'GT-R NISMO (R35)',
    model: 'GT-R NISMO',
    year: 2024,
    countryOfOrigin: 'Japan',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.nissanusa.com/vehicles/sports-cars/gt-r.html',
    bodyStyle: 'All-Wheel Drive Performance Coupe',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Supercar', 'Sports', 'Performance'],
    priceNumeric: 221090,
    priceFormatted: '$221,090',
    horsepower: 600,
    torqueNm: 652,
    zeroToHundredSec: 2.7,
    topSpeedKmh: 315,
    weightKg: 1754,
    transmissionLabel: '6-Speed Rear Transaxle DCT',
    dimensionsLabel: '4,710 × 1,895 × 1,370 mm',
    fuelEconomyOrRange: '13.1 L/100 km combined (est.)',
    drivetrain: 'ATTESA E-TS Pro AWD',
    powertrain: '3.8L Hand-Built VR38DETT V6',
    tagline: 'GT3-spec turbos, swan-neck carbon wing, and Takumi-assembled twin-turbo precision.',
    summary:
      'Refined over 17 years of relentless Nürburgring development, the R35 GT-R NISMO pairs a hand-built VR38DETT twin-turbo V6 with an independent rear transaxle and front mechanical limited-slip differential.',
    heroImage: '/src/assets/images/car_nissan_gtr_nismo_1797861540161.jpg',
    soundProfileId: 'inline6',
    defaultFinishId: 'liquid-silver',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: 'GT3 Race-Derived Turbochargers',
        description:
          'Fewer, sculpted turbine blades improve throttle response by 20% out of tight technical apexes.',
      },
      {
        title: 'Exposed Carbon Aero Package',
        description:
          'Carbon roof, hood, boot lid, front fenders, and swan-neck wing shave weight high off the chassis.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'audi-rs6-avant',
    brand: 'Audi',
    name: 'RS6 Avant Performance',
    model: 'RS6 Avant',
    year: 2025,
    countryOfOrigin: 'Germany',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.audiusa.com/us/web/en/models/a6/rs6-avant/2025/overview.html',
    bodyStyle: 'Widebody Performance Wagon',
    bodyStyleTag: 'Wagon',
    powertrainType: 'Petrol',
    categories: ['Performance', 'Luxury', 'Sports'],
    priceNumeric: 125800,
    priceFormatted: '$125,800',
    horsepower: 630,
    torqueNm: 850,
    zeroToHundredSec: 3.4,
    topSpeedKmh: 280,
    weightKg: 2090,
    transmissionLabel: '8-Speed Tiptronic Auto',
    dimensionsLabel: '4,995 × 1,951 × 1,460 mm',
    fuelEconomyOrRange: '12.5 L/100 km (WLTP)',
    drivetrain: 'quattro Sport Diff AWD',
    powertrain: '4.0L Twin-Turbo V8 (48V MHEV)',
    tagline: 'Daily-drivable widebody estate hiding 630 PS and supercar-rivaling all-weather grip.',
    summary:
      'Featuring lighter forged 22-inch wheels, larger turbochargers pushing 2.6 bar, and a self-locking mechanical center differential, the RS6 Avant Performance is the benchmark fast wagon.',
    heroImage: '/src/assets/images/car_audi_rs6_avant_1797861540307.jpg',
    soundProfileId: 'v8',
    defaultFinishId: 'midnight-sapphire',
    silhouetteStyle: 'wagon',
    highlights: [
      {
        title: 'Dedicated 3D Wagon Silhouette',
        description:
          'View the extended estate roofline inside our interactive 3D Color Studio and test Ascari Blue, British Emerald, or matte finishes.',
      },
      {
        title: 'Dynamic All-Wheel Steering',
        description:
          'Rear wheels steer counter-phase at city speeds for tighter turning and in-phase at highway speeds for composed lane changes.',
      },
    ],
  }),

  // ───────────────── EXISTING DEMO VEHICLES (PRESERVED INTACT) ─────────────────
  {
    id: 'strada-v12',
    brand: 'CARVERSE',
    name: 'Strada V12',
    model: 'Strada',
    year: 2026,
    countryOfOrigin: 'Italy',
    verificationStatus: 'demo-concept',
    marketCurrency: 'Global Demo · USD',
    lastVerifiedDate: '2026-12-19',
    bodyStyle: 'Grand Tourer',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Luxury', 'Sports', 'Performance'],
    priceNumeric: 318000,
    horsepower: 680,
    torqueNm: 690,
    zeroToHundredSec: 3.2,
    topSpeedKmh: 324,
    weightKg: 1680,
    transmissionLabel: '8-Speed Torque-Converter Auto',
    dimensionsLabel: '4,790 × 1,960 × 1,280 mm',
    fuelEconomyOrRange: 'Demo Concept (Unrated)',
    tagline: 'Long-wheelbase naturally aspirated refinement built for effortless continents.',
    summary:
      'Sculpted fastback grand tourer pairing a hand-built V12 with serene cabin acoustics. Demonstrated in 3D using our transparent Hotspot Fallback mode to illustrate how fused single-mesh models handle inspection honestly.',
    priceFormatted: '$318,000',
    heroImage: '/src/assets/images/car_strada_v12_1797739000100.jpg',
    soundProfileId: 'v12',
    galleryImages: [
      '/src/assets/images/car_strada_v12_1797739000100.jpg',
      '/src/assets/images/comp_cockpit_interior_1797739002810.jpg',
      '/src/assets/images/comp_carbon_brake_1797739003534.jpg',
    ],
    drivetrain: 'All-Wheel Drive',
    powertrain: '6.0L Naturally Aspirated V12',
    keyStats: {
      power: '680 PS',
      zeroToHundred: '3.2 s',
      topSpeed: '324 km/h',
      curbWeight: '1,680 kg',
    },
    detailedSpecs: [
      { label: 'Vehicle Type', value: 'Fictional 3D Fallback Demo' },
      { label: 'Engine Layout', value: '60° Naturally Aspirated V12' },
      { label: 'Displacement', value: '5,935 cc' },
      { label: 'Max Output', value: '680 PS @ 7,200 rpm' },
      { label: 'Peak Torque', value: '690 Nm @ 5,500 rpm' },
      { label: 'Transmission', value: '8-Speed Torque-Converter Auto' },
      { label: 'Curb Weight', value: '1,680 kg' },
      { label: 'Wheelbase', value: '2,815 mm' },
    ],
    engineeringHighlights: [
      {
        title: 'Hotspot Fallback Transparency',
        description:
          'When a 3D model lacks separately named sub-meshes, CARVERSE clearly marks Hotspot Fallback mode while still letting you preview studio colors.',
      },
      {
        title: 'Long-Legged V12 Acoustics',
        description:
          'Naturally aspirated twelve-cylinder architecture engineered for linear throttle response and quiet highway cruising.',
      },
    ],
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: 'liquid-silver',
    model3d: {
      mode: 'hotspot-fallback',
      silhouetteStyle: 'strada-gt',
      supportsMeshRaycasting: false,
      supportsExplodedView: false,
      supportsCustomization: false,
      fallbackHotspotIds: [
        'front_grille',
        'bonnet',
        'headlights',
        'wheels',
        'brake_calipers',
        'roof',
        'doors',
        'tail_lights',
        'rear_diffuser',
        'steering_wheel',
      ],
    },
    componentSpecOverrides: {
      front_grille: {
        description:
          'Classic wide-aperture touring grille channeling sustained airflow to the V12 cooling package.',
        specs: [{ label: 'Construction', value: 'Anodized Horizontal Strakes' }],
      },
    },
  },

  {
    id: 'volta-ers',
    brand: 'CARVERSE',
    name: 'Volta E-RS',
    model: 'Volta',
    year: 2026,
    countryOfOrigin: 'United States',
    verificationStatus: 'demo-concept',
    marketCurrency: 'Global Demo · USD',
    lastVerifiedDate: '2026-12-19',
    bodyStyle: 'Electric Hypercar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Electric',
    categories: ['Hypercar', 'Electric', 'Performance'],
    priceNumeric: 410000,
    horsepower: 1020,
    torqueNm: 1180,
    zeroToHundredSec: 2.1,
    topSpeedKmh: 348,
    weightKg: 1840,
    transmissionLabel: 'Single-Speed Direct Reduction',
    dimensionsLabel: '4,620 × 2,010 × 1,195 mm',
    fuelEconomyOrRange: '510 km WLTP (Demo Target)',
    batteryCharging: {
      capacity: '112 kWh Lithium-Ion',
      architecture: '800V Silicon-Carbide',
      maxChargeRate: '350 kW DC (10–80% in 18 min)',
      rangeEstimate: '510 km',
    },
    tagline: 'Quad-motor torque vectoring sculpted around a silent high-density floor battery.',
    summary:
      'Pure electric flagship designed for low frontal drag and instant torque delivery at every wheel. Opens directly in full 32-component interactive 3D mode with exploded view, configurator controls, and GLB/GLTF import.',
    priceFormatted: '$410,000',
    heroImage: '/src/assets/images/car_volta_ers_1797739003842.jpg',
    soundProfileId: 'electric',
    galleryImages: [
      '/src/assets/images/car_volta_ers_1797739003842.jpg',
      '/src/assets/images/comp_cockpit_interior_1797739002810.jpg',
      '/src/assets/images/comp_carbon_brake_1797739003534.jpg',
    ],
    drivetrain: 'Quad-Motor AWD',
    powertrain: '800V Tri-Cell Electric',
    keyStats: {
      power: '1,020 PS',
      zeroToHundred: '2.1 s',
      topSpeed: '348 km/h',
      curbWeight: '1,840 kg',
    },
    detailedSpecs: [
      { label: 'Vehicle Type', value: 'Fictional 3D Electric Demo' },
      { label: 'System Voltage', value: '800V Architecture' },
      { label: 'Peak Output', value: '1,020 PS Combined' },
      { label: 'Battery Capacity', value: '112 kWh Liquid-Cooled Pack' },
      { label: 'WLTP Target Range', value: '510 km' },
      { label: 'DC Fast Charge', value: '10–80% in 18 min (350 kW)' },
      { label: 'Drag Coefficient', value: 'Cd 0.21' },
    ],
    engineeringHighlights: [
      {
        title: '800V Structural Floor Battery',
        description:
          'High-density lithium modules form a rigid stressed floor structure dropping the roll centre dramatically.',
      },
      {
        title: 'Active Aerodynamic Skin',
        description:
          'Seamless front light bar and rear diffuser trim dynamically balance cooling flow against drag reduction.',
      },
    ],
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: 'midnight-sapphire',
    model3d: {
      mode: 'procedural-multi-mesh',
      silhouetteStyle: 'volta-ev',
      supportsMeshRaycasting: true,
      supportsExplodedView: true,
      supportsCustomization: true,
    },
    componentSpecOverrides: {
      battery: {
        description:
          '112 kWh liquid-cooled 800V structural battery pack integrated flush along the carbon wheelbase floor for extreme chassis rigidity.',
        specs: [
          { label: 'Usable Capacity', value: '112 kWh' },
          { label: 'Architecture', value: '800V Silicon-Carbide' },
          { label: 'Peak Charge Rate', value: '350 kW DC' },
        ],
      },
    },
  },

  // ───────────────── EXPANDED GLOBAL PRODUCTION ENCYCLOPEDIA (STUDIO SILHOUETTE CARDS) ─────────────────
  makeProductionVehicle({
    id: 'bmw-m4-comp-g82',
    brand: 'BMW',
    name: 'M4 Competition Coupé',
    model: 'M4',
    year: 2025,
    countryOfOrigin: 'Germany',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.bmwusa.com/vehicles/m-series/bmw-m4-coupe/bmw-m4-coupe-overview.html',
    bodyStyle: 'Performance Sports Coupe',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Sports', 'Performance', 'Luxury'],
    priceNumeric: 83200,
    priceFormatted: '$83,200',
    horsepower: 530,
    torqueNm: 650,
    zeroToHundredSec: 3.5,
    topSpeedKmh: 290,
    weightKg: 1775,
    transmissionLabel: '8-Speed M Steptronic',
    dimensionsLabel: '4,801 × 1,887 × 1,398 mm',
    fuelEconomyOrRange: '10.1 L/100 km (WLTP)',
    drivetrain: 'M xDrive AWD',
    powertrain: '3.0L S58 Twin-Turbo Inline-6',
    tagline: 'Track-honed twin-turbo straight-six coupe with razor-sharp M xDrive balance.',
    summary:
      'Updated LCI M4 Competition delivers 530 PS with M xDrive all-wheel traction, laser rear lighting, and forged lightweight wheels built for canyon and circuit work.',
    soundProfileId: 'inline6',
    defaultFinishId: 'signal-orange',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: 'S58 Twin-Turbo Inline-6',
        description:
          'Closed-deck forged crankcase and 3D-printed cylinder head core handle relentless high-rpm track cooling.',
      },
      {
        title: 'Carbon-Fiber Roof Standard',
        description:
          'CFRP roof panel removes upper mass to lower center of gravity across quick transitions.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'porsche-911-carrera-992',
    brand: 'Porsche',
    name: '911 Carrera (992.2)',
    model: '911 Carrera',
    year: 2025,
    countryOfOrigin: 'Germany',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.porsche.com/usa/models/911/911-models/carrera/',
    bodyStyle: 'Rear-Engine Sports Coupe',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Sports', 'Performance', 'Luxury'],
    priceNumeric: 120100,
    priceFormatted: '$120,100',
    horsepower: 394,
    torqueNm: 450,
    zeroToHundredSec: 4.1,
    topSpeedKmh: 294,
    weightKg: 1520,
    transmissionLabel: '8-Speed PDK Dual-Clutch',
    dimensionsLabel: '4,542 × 1,852 × 1,300 mm',
    fuelEconomyOrRange: '10.1–10.7 L/100 km (WLTP)',
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '3.0L Twin-Turbo Flat-6',
    tagline: 'Rear-engine flat-six benchmark with updated twin-turbo response and chassis precision.',
    summary:
      'Production reference record verified against published Porsche technical specifications. Explore painted finishes inside the 3D viewport or import a licensed .glb model.',
    soundProfileId: 'boxer6',
    defaultFinishId: 'liquid-silver',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: 'Rear-Engine Boxer Architecture',
        description:
          'Horizontally opposed six-cylinder layout keeps mass low behind the rear axle for unmistakable traction under exit throttle.',
      },
      {
        title: 'Intercooler Thermal Upgrade',
        description:
          '992.2 integrates intercoolers borrowed from Turbo-series packaging directly beneath the rear decklid grille.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'porsche-taycan-turbo-gt',
    brand: 'Porsche',
    name: 'Taycan Turbo GT',
    model: 'Taycan',
    year: 2025,
    countryOfOrigin: 'Germany',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.porsche.com/usa/models/taycan/taycan-models/taycan-turbo-gt/',
    bodyStyle: 'Electric Track Sedan',
    bodyStyleTag: 'Sedan',
    powertrainType: 'Electric',
    categories: ['Electric', 'Hypercar', 'Performance'],
    priceNumeric: 230000,
    priceFormatted: '$230,000',
    horsepower: 1034,
    torqueNm: 1240,
    zeroToHundredSec: 2.3,
    topSpeedKmh: 290,
    weightKg: 2295,
    transmissionLabel: '2-Speed Rear / Direct Front',
    dimensionsLabel: '4,968 × 1,998 × 1,378 mm',
    fuelEconomyOrRange: '555 km WLTP (approx.)',
    drivetrain: 'Dual-Motor AWD',
    powertrain: '800V Silicon-Carbide Dual EV',
    tagline: 'Most powerful series-production Porsche ever built, tuned for Nürburgring lap records.',
    summary:
      'Equipped with a 900-ampere silicon-carbide rear inverter and Porsche Active Ride suspension, the Taycan Turbo GT hits 1,034 PS in overboost with relentless repeatable launches.',
    soundProfileId: 'electric',
    defaultFinishId: 'miami-cyan',
    silhouetteStyle: 'sedan',
    batteryCharging: {
      capacity: '105 kWh Performance Battery Plus',
      architecture: '800V Silicon-Carbide Inverter',
      maxChargeRate: '320 kW DC (10–80% in 18 min)',
      rangeEstimate: '555 km WLTP',
    },
    highlights: [
      {
        title: '900A Rear Pulse Inverter',
        description:
          'Silicon-carbide switching lowers heat loss so peak Attack Mode torque repeats lap after lap.',
      },
      {
        title: 'Active Ride Hydraulic Chassis',
        description:
          'Keeps the body dead-level under 1g+ braking and cornering loads without harsh ride stiffness.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'ferrari-296-gtb',
    brand: 'Ferrari',
    name: '296 GTB',
    model: '296 GTB',
    year: 2024,
    countryOfOrigin: 'Italy',
    marketCurrency: 'EU Reference · USD eq.',
    sourceUrl: 'https://www.ferrari.com/en-EN/auto/296-gtb',
    bodyStyle: 'Mid-Engine Hybrid Berlinetta',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Plug-in Hybrid',
    categories: ['Supercar', 'Performance', 'Luxury'],
    priceNumeric: 342205,
    priceFormatted: '$342,205',
    horsepower: 830,
    torqueNm: 740,
    zeroToHundredSec: 2.9,
    topSpeedKmh: 330,
    weightKg: 1470,
    transmissionLabel: '8-Speed F1 Dual-Clutch',
    dimensionsLabel: '4,565 × 1,958 × 1,187 mm',
    fuelEconomyOrRange: '25 km eDrive Pure EV Range',
    batteryCharging: {
      capacity: '7.45 kWh High-Voltage Pack',
      architecture: 'Plug-in Hybrid Axial-Flux Motor',
      maxChargeRate: 'AC Level 2',
      rangeEstimate: '25 km electric-only',
    },
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '3.0L V6 TT + Electric Motor',
    tagline: '120° twin-turbo V6 paired with an axial-flux electric motor delivering instantaneous boost.',
    summary:
      'Compact wheelbase berlinetta nicknamed the Piccolo V12 for its high-pitched exhaust scream reaching 8,500 rpm with zero turbo lag.',
    soundProfileId: 'v12',
    defaultFinishId: 'racing-crimson',
    silhouetteStyle: 'apex-gt',
    highlights: [
      {
        title: '120° Hot-V Twin-Turbo Packaging',
        description:
          'Wider bank angle seats both turbochargers inside the engine V to shorten exhaust path and drop centre of gravity.',
      },
      {
        title: 'Plug-In Axial Flux Hybrid',
        description:
          'Compact electric motor mounted between engine and gearbox fills low-rpm torque effortlessly.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'ferrari-roma-spider',
    brand: 'Ferrari',
    name: 'Roma Spider',
    model: 'Roma Spider',
    year: 2025,
    countryOfOrigin: 'Italy',
    marketCurrency: 'US Reference · USD',
    sourceUrl: 'https://www.ferrari.com/en-EN/auto/ferrari-roma-spider',
    bodyStyle: 'Soft-Top Grand Touring Convertible',
    bodyStyleTag: 'Convertible',
    powertrainType: 'Petrol',
    categories: ['Luxury', 'Sports', 'Performance'],
    priceNumeric: 279970,
    priceFormatted: '$279,970',
    horsepower: 620,
    torqueNm: 760,
    zeroToHundredSec: 3.4,
    topSpeedKmh: 320,
    weightKg: 1556,
    transmissionLabel: '8-Speed F1 Dual-Clutch',
    dimensionsLabel: '4,656 × 1,974 × 1,306 mm',
    fuelEconomyOrRange: '11.4 L/100 km (WLTP)',
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '3.9L Twin-Turbo V8',
    tagline: 'Minimalist open-air grand tourer returning the tailored fabric roof to front-engined Ferraris.',
    summary:
      'Deploying its five-layer acoustic soft top in 13.5 seconds at up to 60 km/h, the Roma Spider pairs effortless coastal elegance with 620 PS twin-turbo V8 urge.',
    soundProfileId: 'v8',
    defaultFinishId: 'racing-crimson',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: 'Tailored Fabric Soft Top',
        description:
          'Compact Z-fold mechanism preserves luggage practicality while cutting roof-stack height cleanly.',
      },
      {
        title: 'Integrated Wind Deflector',
        description:
          'Patented rear seatback wind-stop deploys at the press of a button for hushed open-roof cruising.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'mclaren-750s',
    brand: 'McLaren',
    name: '750S',
    model: '750S',
    year: 2025,
    countryOfOrigin: 'United Kingdom',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://cars.mclaren.com/en/750s',
    bodyStyle: 'Mid-Engine Carbon Supercar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Supercar', 'Performance'],
    priceNumeric: 324000,
    priceFormatted: '$324,000',
    horsepower: 750,
    torqueNm: 800,
    zeroToHundredSec: 2.8,
    topSpeedKmh: 332,
    weightKg: 1277,
    transmissionLabel: '7-Speed SSG Dual-Clutch',
    dimensionsLabel: '4,569 × 1,930 × 1,196 mm',
    fuelEconomyOrRange: '12.2 L/100 km (WLTP)',
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '4.0L Twin-Turbo V8',
    tagline: 'Featherweight Monocage II carbon supercar obsessed with hydraulic steering feedback.',
    summary:
      'Shaving another 30 kg off the 720S, the McLaren 750S weighs just 1,277 kg dry with a shorter final drive ratio and electro-hydraulic steering unmatched in its class.',
    soundProfileId: 'v8',
    defaultFinishId: 'signal-orange',
    silhouetteStyle: 'apex-gt',
    highlights: [
      {
        title: 'Carbon Monocage II',
        description:
          'Ultra-light carbon tub allows featherweight dry mass and breathtaking visibility through slim pillars.',
      },
      {
        title: 'Proactive Chassis Control III',
        description:
          'Linked hydraulic damping cancels roll without stiff sway bars for uncanny road composure.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'koenigsegg-jesko-absolut',
    brand: 'Koenigsegg',
    name: 'Jesko Absolut',
    model: 'Jesko',
    year: 2025,
    countryOfOrigin: 'Sweden',
    marketCurrency: 'Global Reference · USD',
    sourceUrl: 'https://www.koenigsegg.com/model/jesko-absolut',
    bodyStyle: 'Low-Drag Megacar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Hypercar', 'Performance'],
    priceNumeric: 3400000,
    priceFormatted: '$3,400,000',
    horsepower: 1600,
    torqueNm: 1500,
    zeroToHundredSec: 2.5,
    topSpeedKmh: 500,
    weightKg: 1390,
    transmissionLabel: '9-Speed Light Speed Transmission',
    dimensionsLabel: '4,845 × 2,030 × 1,210 mm',
    fuelEconomyOrRange: 'E85 / Unleaded Flex-Fuel',
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '5.0L Twin-Turbo Flat-Plane V8',
    tagline: 'Cd 0.278 low-drag flagship engineered in Sweden for extreme top-speed efficiency.',
    summary:
      'Replacing the high-downforce rear wing with dual vertical stabilizers, the Jesko Absolut utilizes Koenigsegg’s zero-flywheel flat-plane V8 and nine-speed multi-clutch Light Speed Transmission.',
    soundProfileId: 'v8',
    defaultFinishId: 'pearl-white',
    silhouetteStyle: 'apex-gt',
    highlights: [
      {
        title: 'Light Speed Transmission (LST)',
        description:
          'Seven wet multi-disc clutches shift directly from any gear to any other gear without sequential delay.',
      },
      {
        title: '1,600 PS on E85 Fuel',
        description:
          'Flat-plane 5.0-litre V8 spins cleanly to 8,500 rpm with minimal rotational inertia.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'rimac-nevera',
    brand: 'Rimac',
    name: 'Nevera',
    model: 'Nevera',
    year: 2024,
    countryOfOrigin: 'Croatia',
    marketCurrency: 'EU Reference · USD eq.',
    sourceUrl: 'https://www.rimac-automobili.com/nevera/',
    bodyStyle: 'Quad-Motor Electric Hypercar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Electric',
    categories: ['Hypercar', 'Electric', 'Performance'],
    priceNumeric: 2200000,
    priceFormatted: '$2,200,000',
    horsepower: 1914,
    torqueNm: 2360,
    zeroToHundredSec: 1.8,
    topSpeedKmh: 412,
    weightKg: 2300,
    transmissionLabel: '4 Independent Single-Speed Gearboxes',
    dimensionsLabel: '4,750 × 1,986 × 1,208 mm',
    fuelEconomyOrRange: '490 km WLTP',
    drivetrain: 'Quad-Motor Torque-Vectoring AWD',
    powertrain: '120 kWh Quad Permanent-Magnet EV',
    tagline: 'Record-shattering 1,914 PS electric hypercar rewriting acceleration physics.',
    summary:
      'Designed and built in Croatia around a single-piece carbon monocoque with a structural H-shaped 120 kWh battery, Nevera allocates torque independently to every wheel 100 times per second.',
    soundProfileId: 'electric',
    defaultFinishId: 'miami-cyan',
    silhouetteStyle: 'volta-ev',
    batteryCharging: {
      capacity: '120 kWh Lithium-Manganese-Nickel',
      architecture: '730V Structural H-Pack',
      maxChargeRate: '500 kW DC Capable',
      rangeEstimate: '490 km WLTP',
    },
    highlights: [
      {
        title: 'All-Wheel Torque Vectoring 2',
        description:
          'Continuously adjusts positive or regenerative torque at each corner independently for surgical agility.',
      },
      {
        title: 'Sub-2-Second Sprint',
        description:
          'Four independent motors produce 2,360 Nm combined thrust with virtually zero traction slip.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'toyota-gr-supra-30',
    brand: 'Toyota',
    name: 'GR Supra 3.0',
    model: 'GR Supra',
    year: 2025,
    countryOfOrigin: 'Japan',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.toyota.com/grsupra/',
    bodyStyle: 'Front-Engine Rear-Drive Coupe',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Sports', 'Performance'],
    priceNumeric: 56250,
    priceFormatted: '$56,250',
    horsepower: 387,
    torqueNm: 500,
    zeroToHundredSec: 4.3,
    topSpeedKmh: 250,
    weightKg: 1540,
    transmissionLabel: '6-Speed Manual / 8-Speed Auto',
    dimensionsLabel: '4,382 × 1,854 × 1,293 mm',
    fuelEconomyOrRange: '9.4 L/100 km combined (est.)',
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '3.0L Twin-Scroll Inline-6',
    tagline: 'Short-wheelbase front-engine inline-six coupe built around pure 50:50 weight balance.',
    summary:
      'Celebrated for pairing an enthusiastic twin-scroll inline-six with a crisp optional 6-speed manual gearbox and ultra-rigid bonded aluminum/steel structure.',
    soundProfileId: 'inline6',
    defaultFinishId: 'obsidian-black',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: '50:50 Static Weight Distribution',
        description:
          'Golden ratio between short wheelbase and wide track sharpens transient yaw response.',
      },
      {
        title: 'Inline-Six Smoothness',
        description:
          'Naturally balanced firing order yields effortless midrange torque delivery from low revs.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'honda-civic-type-r-fl5',
    brand: 'Honda',
    name: 'Civic Type R (FL5)',
    model: 'Civic Type R',
    year: 2025,
    countryOfOrigin: 'Japan',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://automobiles.honda.com/civic-type-r',
    bodyStyle: 'Front-Wheel Drive Hot Hatch',
    bodyStyleTag: 'Hatchback',
    powertrainType: 'Petrol',
    categories: ['Performance', 'Sports'],
    priceNumeric: 45895,
    priceFormatted: '$45,895',
    horsepower: 329,
    torqueNm: 420,
    zeroToHundredSec: 5.4,
    topSpeedKmh: 275,
    weightKg: 1429,
    transmissionLabel: '6-Speed Rev-Match Manual',
    dimensionsLabel: '4,593 × 1,890 × 1,407 mm',
    fuelEconomyOrRange: '8.2 L/100 km (WLTP)',
    drivetrain: 'Front-Wheel Drive (Helical LSD)',
    powertrain: '2.0L VTEC Turbo Inline-4',
    tagline: 'Benchmark front-wheel-drive hot hatch celebrated for its mechanical 6-speed shift feel.',
    summary:
      'Blending everyday five-door hatchback practicality with a dual-axis strut front suspension and helical limited-slip differential, the FL5 Civic Type R virtually eliminates torque steer.',
    soundProfileId: 'inline6',
    defaultFinishId: 'pearl-white',
    silhouetteStyle: 'wagon',
    highlights: [
      {
        title: 'Dual-Axis Strut Front End',
        description:
          'Decouples steering axis from damper rotation to keep 420 Nm cleanly planted on corner exit.',
      },
      {
        title: 'Mechanical 6-Speed Manual',
        description:
          'Lightweight single-mass flywheel and rigid aluminum shift linkage deliver surgical gate precision.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'mazda-mx5-miata',
    brand: 'Mazda',
    name: 'MX-5 Miata (ND3)',
    model: 'MX-5',
    year: 2025,
    countryOfOrigin: 'Japan',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.mazdausa.com/vehicles/mx-5-miata',
    bodyStyle: 'Lightweight Two-Seat Roadster',
    bodyStyleTag: 'Roadster',
    powertrainType: 'Petrol',
    categories: ['Sports'],
    priceNumeric: 29530,
    priceFormatted: '$29,530',
    horsepower: 184,
    torqueNm: 205,
    zeroToHundredSec: 6.5,
    topSpeedKmh: 219,
    weightKg: 1068,
    transmissionLabel: '6-Speed Manual',
    dimensionsLabel: '3,915 × 1,735 × 1,235 mm',
    fuelEconomyOrRange: '6.9 L/100 km combined',
    drivetrain: 'Rear-Wheel Drive (Asymmetric LSD)',
    powertrain: '2.0L Naturally Aspirated I4',
    tagline: 'Pure Jinba Ittai simplicity tipping the scales near a single metric tonne.',
    summary:
      'Proof that driver joy comes from low mass and tactile feedback rather than brute power. The ND3 adds an asymmetric limited-slip differential and refined electric steering rack.',
    soundProfileId: 'boxer6',
    defaultFinishId: 'racing-crimson',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: '1,068 kg Featherweight Focus',
        description:
          'Gram-strategy engineering across aluminum panels keeps braking distances short and consumables friendly.',
      },
      {
        title: 'Asymmetric Limited-Slip Diff',
        description:
          'Varies locking force between acceleration and deceleration for steadier trail-braking entry.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'lexus-lc-500h',
    brand: 'Lexus',
    name: 'LC 500h',
    model: 'LC 500h',
    year: 2025,
    countryOfOrigin: 'Japan',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.lexus.com/models/LC-hybrid',
    bodyStyle: 'Multi-Stage Hybrid Grand Tourer',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Hybrid',
    categories: ['Luxury', 'Sports'],
    priceNumeric: 101850,
    priceFormatted: '$101,850',
    horsepower: 359,
    torqueNm: 500,
    zeroToHundredSec: 5.0,
    topSpeedKmh: 250,
    weightKg: 1985,
    transmissionLabel: 'Multi-Stage Hybrid (10-Step Simulated)',
    dimensionsLabel: '4,770 × 1,920 × 1,345 mm',
    fuelEconomyOrRange: '6.7 L/100 km combined (est.)',
    drivetrain: 'Rear-Wheel Drive',
    powertrain: '3.5L V6 Self-Charging Hybrid',
    tagline: 'Concept-car sculpture paired with a self-charging multi-stage hybrid V6 drivetrain.',
    summary:
      'Combining Lexus’s GA-L rear-drive luxury coupe architecture with a clever four-speed planetary gearset behind the hybrid unit for brisk low-speed responsiveness and serene efficiency.',
    soundProfileId: 'v12',
    defaultFinishId: 'liquid-silver',
    silhouetteStyle: 'strada-gt',
    highlights: [
      {
        title: 'Multi-Stage Hybrid Gearbox',
        description:
          'Adds a physical 4-speed automatic stage to the planetary hybrid drive for authentic stepped gear response.',
      },
      {
        title: 'Hand-Finished Craft Cabin',
        description:
          'Alcantara, magnesium shift paddles, and deep acoustic glazing prioritize effortless long-distance comfort.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'toyota-land-cruiser-300',
    brand: 'Toyota',
    name: 'Land Cruiser 300 GR Sport',
    model: 'Land Cruiser 300',
    year: 2025,
    countryOfOrigin: 'Japan',
    marketCurrency: 'Global Reference · USD eq.',
    sourceUrl: 'https://global.toyota/en/newsroom/toyota/35398878.html',
    bodyStyle: 'Full-Size Diesel Off-Road SUV',
    bodyStyleTag: 'SUV',
    powertrainType: 'Diesel',
    categories: ['Off-road', 'Luxury'],
    priceNumeric: 89000,
    priceFormatted: '$89,000',
    horsepower: 309,
    torqueNm: 700,
    zeroToHundredSec: 6.7,
    topSpeedKmh: 210,
    weightKg: 2560,
    transmissionLabel: '10-Speed Direct Shift Auto',
    dimensionsLabel: '4,985 × 1,990 × 1,945 mm',
    fuelEconomyOrRange: '8.9 L/100 km combined',
    drivetrain: 'Full-Time 4WD (Front & Rear Lockers)',
    powertrain: '3.3L F33A-FTV Twin-Turbo V6 Diesel',
    tagline: 'Expedition-proven ladder-frame icon delivering 700 Nm of effortless twin-turbo diesel torque.',
    summary:
      'Built on the rigid TNGA-F body-on-frame platform with electronic Kinetic Dynamic Suspension System (E-KDSS), the Land Cruiser 300 GR Sport dominates rock crawls and desert corrugations alike.',
    soundProfileId: 'v8',
    defaultFinishId: 'pearl-white',
    silhouetteStyle: 'suv',
    highlights: [
      {
        title: '700 Nm Twin-Turbo V6 Diesel',
        description:
          'Dual-stage variable turbos unlock maximum pulling torque as low as 1,600 rpm for heavy towing and steep climbs.',
      },
      {
        title: 'E-KDSS Stabilizer Disconnect',
        description:
          'Automatically locks or disconnects front and rear anti-roll bars independently based on trail articulation.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'ford-f150-raptor-r',
    brand: 'Ford',
    name: 'F-150 Raptor R',
    model: 'F-150 Raptor R',
    year: 2025,
    countryOfOrigin: 'United States',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.ford.com/trucks/f150/models/f150-raptor/',
    bodyStyle: 'High-Output Off-Road Pickup',
    bodyStyleTag: 'Pickup',
    powertrainType: 'Petrol',
    categories: ['Off-road', 'Performance'],
    priceNumeric: 111000,
    priceFormatted: '$111,000',
    horsepower: 720,
    torqueNm: 868,
    zeroToHundredSec: 3.9,
    topSpeedKmh: 180,
    weightKg: 2700,
    transmissionLabel: '10-Speed SelectShift Auto',
    dimensionsLabel: '5,908 × 2,199 × 2,047 mm',
    fuelEconomyOrRange: '19.6 L/100 km combined (est.)',
    drivetrain: '4WD with Locking Rear Diff',
    powertrain: '5.2L Supercharged V8',
    tagline: 'Desert-racing supercharged V8 pickup riding on massive 37-inch all-terrain tyres.',
    summary:
      'Borrows the Shelby Predator supercharged V8 tuned specifically for low-end dune grunt, paired with FOX Live Valve internal bypass shocks capable of absorbing high-speed desert whoops.',
    soundProfileId: 'v8',
    defaultFinishId: 'signal-orange',
    silhouetteStyle: 'suv',
    highlights: [
      {
        title: 'FOX Dual Live Valve Shocks',
        description:
          'Continuously adapts rebound and compression damping 500 times per second across jumps and washboard trails.',
      },
      {
        title: '37-Inch Standard All-Terrains',
        description:
          'Clears 33 cm of ground clearance with five-link rear coil suspension built for high-speed stability.',
      },
    ],
  }),

  makeProductionVehicle({
    id: 'tesla-model-3-perf',
    brand: 'Tesla',
    name: 'Model 3 Performance',
    model: 'Model 3',
    year: 2025,
    countryOfOrigin: 'United States',
    marketCurrency: 'US MSRP · USD',
    sourceUrl: 'https://www.tesla.com/model3',
    bodyStyle: 'Compact Electric Sedan',
    bodyStyleTag: 'Sedan',
    powertrainType: 'Electric',
    categories: ['Electric', 'Performance'],
    priceNumeric: 54990,
    priceFormatted: '$54,990',
    horsepower: 517,
    torqueNm: null,
    zeroToHundredSec: 3.1,
    topSpeedKmh: 262,
    weightKg: 1851,
    transmissionLabel: 'Single-Speed Direct Drive',
    dimensionsLabel: '4,724 × 1,933 × 1,431 mm',
    fuelEconomyOrRange: '528 km WLTP (approx.)',
    batteryCharging: {
      capacity: 'High-Density Li-Ion Floor Pack',
      architecture: '400V Dual-Motor AWD',
      maxChargeRate: '250 kW DC Supercharging',
      rangeEstimate: '528 km WLTP',
    },
    drivetrain: 'Dual-Motor AWD',
    powertrain: 'Dual Permanent-Magnet EV',
    tagline: 'Dual-motor all-wheel-drive electric sports sedan with adaptive track damping.',
    summary:
      'Production EV reference record. Torque figures not officially published by the manufacturer are intentionally marked N/A instead of estimated.',
    soundProfileId: 'electric',
    defaultFinishId: 'midnight-sapphire',
    silhouetteStyle: 'sedan',
    highlights: [
      {
        title: 'Adaptive Track Suspension',
        description:
          'Continuously adjustable dampers and Track Mode V3 manage lateral balance and regenerative braking bias.',
      },
      {
        title: 'Low-Drag Sedan Profile',
        description:
          'Flush glass, aero diffuser, and staggered forged rims help sustain high-speed highway efficiency.',
      },
    ],
  }),
];

export function getVehicleById(id: string): VehicleRecord {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}
