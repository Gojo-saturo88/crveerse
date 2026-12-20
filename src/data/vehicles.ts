import type { PaintFinish, VehicleRecord } from '../types/car';

export const SHARED_PAINT_FINISHES: PaintFinish[] = [
  {
    id: 'satin-graphite',
    name: 'Stealth Graphite',
    hex: '#2b3038',
    metalness: 0.72,
    roughness: 0.34,
    clearcoat: 0.55,
    clearcoatRoughness: 0.28,
  },
  {
    id: 'obsidian-black',
    name: 'Obsidian Black',
    hex: '#0d0f12',
    metalness: 0.85,
    roughness: 0.18,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
  },
  {
    id: 'liquid-silver',
    name: 'Liquid Titanium',
    hex: '#9da5b0',
    metalness: 0.92,
    roughness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  },
  {
    id: 'racing-crimson',
    name: 'Apex Crimson',
    hex: '#8f1b24',
    metalness: 0.68,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  },
  {
    id: 'midnight-sapphire',
    name: 'Midnight Sapphire',
    hex: '#102447',
    metalness: 0.82,
    roughness: 0.22,
    clearcoat: 1.0,
    clearcoatRoughness: 0.09,
  },
  {
    id: 'signal-orange',
    name: 'Circuit Orange',
    hex: '#c84b0f',
    metalness: 0.58,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  },
];

export const VEHICLES: VehicleRecord[] = [
  {
    id: 'gt-r8-apex',
    brand: 'CARVERSE',
    name: 'GT-R8 Apex',
    model: 'GT-R8',
    year: 2026,
    bodyStyle: 'Mid-Engine Coupe',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Supercar', 'Performance', 'Sports'],
    priceNumeric: 284000,
    horsepower: 720,
    tagline: 'Track-bred twin-turbo precision engineered around an exposed carbon monocoque.',
    summary:
      'Our flagship demonstration vehicle built with 32 individually selectable 3D engineering assemblies. Inspect exterior aero surfaces, open the rear hood, engage X-Ray mode, or run the Exploded View animation to separate exterior, engine, brake, and interior assemblies outward.',
    priceFormatted: '$284,000',
    heroImage: '/src/assets/images/hero_carverse_gt_1797739003442.jpg',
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
      { label: 'Front Tyres', value: '255/35 ZR20' },
      { label: 'Rear Tyres', value: '315/30 ZR21' },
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
        title: 'Carbon-Ceramic Stopping Power',
        description:
          '410 mm floating cross-drilled discs paired with forged six-piston monobloc calipers maintain repeatable track deceleration.',
      },
    ],
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: 'satin-graphite',
    model3d: {
      mode: 'procedural-multi-mesh',
      silhouetteStyle: 'apex-gt',
      supportsMeshRaycasting: true,
      supportsExplodedView: true,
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
      wheels: {
        specs: [
          { label: 'Front Size', value: '9.5J × 20 in' },
          { label: 'Rear Size', value: '12.0J × 21 in' },
          { label: 'Construction', value: 'Forged Y-Spoke Alloy' },
        ],
      },
      tyres: {
        specs: [
          { label: 'Front', value: '255/35 ZR20' },
          { label: 'Rear', value: '315/30 ZR21' },
          { label: 'Compound', value: 'Semi-Slick Road Legal' },
        ],
      },
      spoiler: {
        specs: [
          { label: 'Peak Downforce', value: '420 kg @ 250 km/h' },
          { label: 'Airbrake Angle', value: 'Up to 32° Pitch' },
        ],
      },
      radiator: {
        specs: [
          { label: 'Cooling Stack', value: '3-Stage Angled Core' },
          { label: 'Capacity', value: '14.5 L High-Temp Circuit' },
        ],
      },
      exhaust: {
        specs: [
          { label: 'Tip Diameter', value: '4 × 92 mm Brushed Titanium' },
          { label: 'Weight Saved', value: '9.4 kg vs Stainless' },
        ],
      },
      seats: {
        specs: [
          { label: 'Frame Weight', value: '6.8 kg per Shell' },
          { label: 'Bolstering', value: 'High-Lateral Motorsport Cut' },
        ],
      },
      instrument_cluster: {
        specs: [
          { label: 'Display Size', value: '12.3-inch Curved TFT' },
          { label: 'Resolution', value: '1920 × 720 px' },
        ],
      },
      infotainment_screen: {
        specs: [
          { label: 'Display Size', value: '8.4-inch Portrait Glass' },
          { label: 'Connectivity', value: 'Telemetry Logger & Wireless Link' },
        ],
      },
    },
  },
  {
    id: 'strada-v12',
    brand: 'CARVERSE',
    name: 'Strada V12',
    model: 'Strada',
    year: 2026,
    bodyStyle: 'Grand Tourer',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Petrol',
    categories: ['Luxury', 'Sports', 'Performance'],
    priceNumeric: 318000,
    horsepower: 680,
    tagline: 'Long-wheelbase naturally aspirated refinement built for effortless continents.',
    summary:
      'Sculpted fastback grand tourer pairing a hand-built V12 with serene cabin acoustics. Demonstrated in 3D using our transparent Hotspot Fallback mode to illustrate how fused single-mesh models surface verified specifications honestly without faking per-mesh raycasting.',
    priceFormatted: '$318,000',
    heroImage: '/src/assets/images/car_strada_v12_1797739000100.jpg',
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
      { label: 'Engine Layout', value: '60° Naturally Aspirated V12' },
      { label: 'Displacement', value: '5,935 cc' },
      { label: 'Max Output', value: '680 PS @ 7,200 rpm' },
      { label: 'Peak Torque', value: '690 Nm @ 5,500 rpm' },
      { label: 'Transmission', value: '8-Speed Torque-Converter Auto' },
      { label: 'Curb Weight', value: '1,680 kg' },
      { label: 'Wheelbase', value: '2,815 mm' },
      { label: 'Length × Width × Height', value: '4,790 × 1,960 × 1,280 mm' },
    ],
    engineeringHighlights: [
      {
        title: 'Hotspot Fallback Transparency',
        description:
          'When a 3D model lacks separately named sub-meshes, CARVERSE clearly marks the viewer in Hotspot Fallback mode using calibrated anchor points.',
      },
      {
        title: 'Long-Legged V12 Acoustics',
        description:
          'Naturally aspirated twelve-cylinder architecture engineered for linear throttle response and quiet highway cruising.',
      },
      {
        title: 'Adaptive Touring Chassis',
        description:
          'Dual-valve dampers balance compliant long-distance damping with controlled body motion through alpine passes.',
      },
    ],
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: 'liquid-silver',
    model3d: {
      mode: 'hotspot-fallback',
      silhouetteStyle: 'strada-gt',
      supportsMeshRaycasting: false,
      supportsExplodedView: false,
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
        description: 'Classic wide-aperture touring grille channeling sustained airflow to the V12 cooling package.',
        specs: [{ label: 'Construction', value: 'Anodized Horizontal Strakes' }],
      },
      bonnet: {
        specs: [{ label: 'Material', value: 'One-Piece Clamshell Aluminium' }],
      },
      engine: {
        specs: [
          { label: 'Displacement', value: '5,935 cc' },
          { label: 'Max Output', value: '680 PS @ 7,200 rpm' },
        ],
      },
    },
  },
  {
    id: 'volta-ers',
    brand: 'CARVERSE',
    name: 'Volta E-RS',
    model: 'Volta',
    year: 2026,
    bodyStyle: 'Electric Hypercar',
    bodyStyleTag: 'Coupe',
    powertrainType: 'Electric',
    categories: ['Hypercar', 'Electric', 'Performance'],
    priceNumeric: 410000,
    horsepower: 1020,
    tagline: 'Quad-motor torque vectoring sculpted around a silent high-density floor battery.',
    summary:
      'Pure electric flagship designed for low frontal drag and instant torque delivery at every wheel. Opens directly in full 32-component interactive 3D mode with paint finishes, interior cockpit view, and live GLB/GLTF file import support.',
    priceFormatted: '$410,000',
    heroImage: '/src/assets/images/car_volta_ers_1797739003842.jpg',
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
      { label: 'System Voltage', value: '800V Architecture' },
      { label: 'Peak Output', value: '1,020 PS Combined' },
      { label: 'Battery Capacity', value: '112 kWh Liquid-Cooled Pack' },
      { label: 'WLTP Range', value: '510 km' },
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
      {
        title: 'GLB / GLTF Ready Viewer',
        description:
          'Import custom CAD or Blender .glb/.gltf models directly inside the 3D Explorer to map and inspect individual parts live.',
      },
    ],
    availableFinishes: SHARED_PAINT_FINISHES,
    defaultFinishId: 'midnight-sapphire',
    model3d: {
      mode: 'procedural-multi-mesh',
      silhouetteStyle: 'volta-ev',
      supportsMeshRaycasting: true,
      supportsExplodedView: true,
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
      engine: {
        name: 'Motor Assembly',
        description:
          'High-efficiency permanent-magnet traction drive module positioned low between the axles for rapid torque response.',
        specs: [
          { label: 'Peak Combined Power', value: '1,020 PS' },
          { label: 'Drivetrain', value: 'Quad-Motor Torque Vectoring' },
        ],
      },
      brake_discs: {
        specs: [
          { label: 'Front Rotor', value: '420 mm Carbon-Ceramic' },
          { label: 'Regen Blending', value: 'Up to 320 kW Recuperation' },
        ],
      },
      spoiler: {
        specs: [
          { label: 'Drag Mode', value: 'Low-Drag Highway Flatten' },
          { label: 'Aero Role', value: 'Active Airbrake & Corner Load' },
        ],
      },
    },
  },
];

export function getVehicleById(id: string): VehicleRecord {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[0];
}
