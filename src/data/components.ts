import type { CarComponentRecord, ComponentId } from '../types/car';

export const IMG_ENGINE = '/src/assets/images/comp_v8_engine_1797739004376.jpg';
export const IMG_BRAKE = '/src/assets/images/comp_carbon_brake_1797739003534.jpg';
export const IMG_INTERIOR = '/src/assets/images/comp_cockpit_interior_1797739002810.jpg';
export const IMG_EXTERIOR_HERO = '/src/assets/images/hero_carverse_gt_1797739003442.jpg';

export const CAR_COMPONENTS: Record<ComponentId, CarComponentRecord> = {
  // ───────────────────────────── EXTERIOR (15) ─────────────────────────────
  front_bumper: {
    id: 'front_bumper',
    name: 'Front Bumper',
    category: 'Exterior',
    shortExplanation: 'Sculpted aerodynamic nose cone with integrated carbon splitter and intake ducts.',
    description:
      'Low-drag front fascia integrating the horizontal splitter, corner aero curtains, and high-flow cooling ducts directing air to the front radiators and brake channels.',
    function:
      'Generates front-axle downforce, channels cooling air into heat exchangers, and reduces wheel-arch turbulence.',
    material: 'Pre-preg twill carbon fibre & reinforced composite',
    relatedTechnology: 'Active Front Aero Curtain Ducting',
    image: IMG_EXTERIOR_HERO,
    anchor: [0, 0.34, 2.28],
    focusCamera: { position: [2.2, 0.9, 3.8], target: [0, 0.35, 2.0] },
    meshAliases: ['front_bumper', 'bumper_front', 'bumper_f', 'front_fascia', 'splitter', 'front_splitter'],
    defaultSpecs: [
      { label: 'Approach Clearance', value: '112 mm' },
      { label: 'Aero Role', value: 'Splitter & Cooling Ducts' },
    ],
  },
  rear_bumper: {
    id: 'rear_bumper',
    name: 'Rear Bumper',
    category: 'Exterior',
    shortExplanation: 'Vented rear fascia housing thermal extractors and diffuser mounting structure.',
    description:
      'Wide rear bumper assembly shaped to manage low-pressure wake separation behind the rear tyres while exhausting hot air from the engine bay and intercoolers.',
    function:
      'Minimizes aerodynamic drag, vents trapped engine heat, and frames the exhaust and rear diffuser assemblies.',
    material: 'Painted composite outer shell with carbon trim',
    relatedTechnology: 'Rear Wake Extraction Channels',
    anchor: [0, 0.56, -2.26],
    focusCamera: { position: [-2.4, 1.1, -3.9], target: [0, 0.55, -2.0] },
    meshAliases: ['rear_bumper', 'bumper_rear', 'bumper_r', 'rear_fascia'],
    defaultSpecs: [
      { label: 'Heat Extraction', value: 'Dual Mesh Vents' },
      { label: 'Protection', value: 'Composite Crash Beam' },
    ],
  },
  bonnet: {
    id: 'bonnet',
    name: 'Bonnet / Hood',
    category: 'Exterior',
    shortExplanation: 'Lightweight contoured hood shell with central aero extraction crease.',
    description:
      'Sculpted aluminium-and-carbon hood panel precision-stamped with low-drag air-deflection ridges that feed laminar airflow cleanly toward the windscreen base.',
    function:
      'Protects forward bay assemblies, reduces front mass, and guides airflow across the upper body profile.',
    material: 'Superformed aluminium / dry carbon composite',
    relatedTechnology: 'Acoustic Thermal Under-Blanket',
    anchor: [0, 0.78, 1.38],
    focusCamera: { position: [2.0, 1.8, 2.8], target: [0, 0.75, 1.1] },
    meshAliases: ['bonnet', 'hood', 'front_hood', 'engine_cover_front', 'frunk'],
    defaultSpecs: [
      { label: 'Hinge Mechanism', value: 'Dual Gas Strut Lift' },
      { label: 'Opening Angle', value: '38° Inspection Tilt' },
    ],
  },
  roof: {
    id: 'roof',
    name: 'Roof',
    category: 'Exterior',
    shortExplanation: 'Double-bubble structural roof panel lowering vehicle centre of gravity.',
    description:
      'Stiff monocoque roof canopy contoured with twin subtle aerodynamic channels that improve cabin headroom while accelerating laminar flow toward the rear deck.',
    function:
      'Increases torsional chassis rigidity, reduces upper-body weight, and optimizes rear spoiler airflow.',
    material: 'Autoclaved carbon fibre / aluminium rail structure',
    relatedTechnology: 'Low-CG Monocoque Integration',
    anchor: [0, 1.24, -0.05],
    focusCamera: { position: [2.6, 2.4, 1.6], target: [0, 1.1, 0] },
    meshAliases: ['roof', 'roof_panel', 'canopy', 'top_panel'],
    defaultSpecs: [
      { label: 'Roof Height', value: '1,218 mm' },
      { label: 'Surface Finish', value: 'UV Clearcoat' },
    ],
  },
  doors: {
    id: 'doors',
    name: 'Doors',
    category: 'Exterior',
    shortExplanation: 'Sculpted side doors with recessed aero handles and deep intake strakes.',
    description:
      'Flush-mounted twin coupe doors sculpted with deep lateral channels that draw boundary-layer air directly into the side quarter intakes.',
    function:
      'Provide cabin entry, house side-impact protection beams, and shape lateral airflow along the vehicle flanks.',
    material: 'Pressed aluminium skin over extruded steel impact beam',
    relatedTechnology: 'Flush Electronic Latch System',
    anchor: [0.96, 0.66, 0.1],
    focusCamera: { position: [3.4, 1.15, 0.7], target: [0.6, 0.65, 0.1] },
    meshAliases: ['door', 'doors', 'door_l', 'door_r', 'door_left', 'door_right', 'side_door'],
    defaultSpecs: [
      { label: 'Impact Safety', value: 'Dual Side-Intrusion Beams' },
      { label: 'Latch', value: 'Flush Pop-Out Handle' },
    ],
  },
  front_grille: {
    id: 'front_grille',
    name: 'Front Grille',
    category: 'Exterior',
    shortExplanation: 'High-flow hexagonal mesh intake feeding the forward cooling stack.',
    description:
      'Wide horizontal air intake aperture with precision honeycomb mesh and active internal shutter vanes that modulate airflow between cooling demand and drag reduction.',
    function:
      'Supplies ram-air mass flow to the radiator core and intercoolers while shielding heat exchangers from road debris.',
    material: 'Anodized matte aluminium mesh & matte black surround',
    relatedTechnology: 'Active Aero Shutter Louvers',
    anchor: [0, 0.34, 2.34],
    focusCamera: { position: [0.4, 0.65, 3.6], target: [0, 0.35, 2.2] },
    meshAliases: ['grille', 'front_grille', 'grill', 'intake_front', 'radiator_grille'],
    defaultSpecs: [
      { label: 'Shutter Mode', value: 'Speed-Adaptive Active' },
      { label: 'Pattern', value: 'High-Flow Hexagonal' },
    ],
  },
  headlights: {
    id: 'headlights',
    name: 'Headlights',
    category: 'Exterior',
    shortExplanation: 'Ultra-slim matrix LED projector blades with crisp daytime running signatures.',
    description:
      'Recessed adaptive matrix LED headlamps combining dual projector lenses with a sculpted light-guide blade that shapes beam distribution dynamically around oncoming traffic.',
    function:
      'Delivers high-precision night illumination with cornering anticipation and glare-free adaptive high beam control.',
    material: 'Hard-coated optical polycarbonate lens & machined heatsink',
    relatedTechnology: 'Adaptive Matrix LED Optics',
    anchor: [0.72, 0.64, 2.02],
    focusCamera: { position: [1.9, 0.9, 3.3], target: [0.68, 0.62, 1.95] },
    meshAliases: ['headlight', 'headlights', 'headlamp', 'light_front', 'drl', 'lamp_front'],
    defaultSpecs: [
      { label: 'Technology', value: 'Dual Matrix LED' },
      { label: 'Housing', value: 'Blackened Optical Chamber' },
    ],
  },
  tail_lights: {
    id: 'tail_lights',
    name: 'Tail Lights',
    category: 'Exterior',
    shortExplanation: 'Full-width sculptural LED rear light bar with dynamic braking signature.',
    description:
      'Continuous horizontal LED blade spanning the rear fascia edge, providing instant-on luminance for improved following-vehicle reaction distance.',
    function:
      'Provides rear visibility, turn signalling, and high-intensity adaptive deceleration brake warning.',
    material: 'Smoked optical acrylic light guide & dark internal housing',
    relatedTechnology: 'Sequential Dynamic LED Strip',
    anchor: [0, 0.78, -2.23],
    focusCamera: { position: [-1.4, 1.05, -3.9], target: [0, 0.78, -2.2] },
    meshAliases: ['taillight', 'tail_light', 'tail_lights', 'rear_light', 'brake_light', 'lamp_rear'],
    defaultSpecs: [
      { label: 'Light Type', value: 'Edge-Lit LED Bar' },
      { label: 'Response Time', value: '< 1 ms Ignition' },
    ],
  },
  side_mirrors: {
    id: 'side_mirrors',
    name: 'Side Mirrors',
    category: 'Exterior',
    shortExplanation: 'Aerodynamically stalked mirror housings shaped to cut wind noise.',
    description:
      'Door-mounted aerodynamic wing mirrors designed to detach side airflow cleanly away from the side windows while integrating blind-spot radar warnings and LED repeaters.',
    function:
      'Provide wide rear-quarter visibility with minimal frontal drag penalty and acoustic buffeting.',
    material: 'Carbon-capped composite shell with electrochromic glass',
    relatedTechnology: 'Auto-Dimming Blind-Spot Assist',
    anchor: [1.05, 0.88, 0.72],
    focusCamera: { position: [2.1, 1.12, 1.85], target: [0.98, 0.86, 0.7] },
    meshAliases: ['mirror', 'side_mirror', 'side_mirrors', 'wing_mirror', 'mirror_l', 'mirror_r'],
    defaultSpecs: [
      { label: 'Glass', value: 'Heated Electrochromic' },
      { label: 'Mount', value: 'Door-Shoulder Aero Stalk' },
    ],
  },
  windows: {
    id: 'windows',
    name: 'Windows',
    category: 'Exterior',
    shortExplanation: 'Wrap-around acoustic laminated windscreen and tinted side glazing.',
    description:
      'Low-rake laminated safety glass canopy reducing solar heat load and exterior wind noise while maintaining panoramic sightlines from the cockpit.',
    function:
      'Protects occupants, delivers structural windscreen bonding stiffness, and reduces interior thermal gain.',
    material: 'Acoustic laminated tinted safety glass',
    relatedTechnology: 'Infrared-Reflecting Glazing',
    anchor: [0, 1.05, 0.56],
    focusCamera: { position: [2.2, 1.5, 2.1], target: [0, 0.98, 0.35] },
    meshAliases: ['window', 'windows', 'windshield', 'windscreen', 'glass', 'side_glass', 'rear_glass'],
    defaultSpecs: [
      { label: 'Construction', value: 'Acoustic Laminated' },
      { label: 'Tint Grade', value: 'Solar-Control Smoke' },
    ],
  },
  wheels: {
    id: 'wheels',
    name: 'Wheels',
    category: 'Exterior',
    shortExplanation: 'Forged Y-spoke alloy wheels engineered for low unsprung rotational mass.',
    description:
      'Staggered forged lightweight aluminium wheels machined to maximize brake-cooling airflow while minimizing rotational inertia during acceleration and braking.',
    function:
      'Transfers powertrain torque and braking forces to the tyres while venting heat away from brake rotors.',
    material: 'Forged 6061-T6 aerospace aluminium',
    relatedTechnology: 'Flow-Formed Rim Barrel & Centre-Lock Design',
    image: IMG_BRAKE,
    anchor: [0.95, 0.35, 1.38],
    focusCamera: { position: [2.5, 0.58, 1.85], target: [0.88, 0.35, 1.38] },
    meshAliases: ['wheel', 'wheels', 'rim', 'rims', 'alloy', 'wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'],
    defaultSpecs: [
      { label: 'Construction', value: 'Forged Monoblock Alloy' },
      { label: 'Spoke Geometry', value: 'Split 10-Spoke Y Design' },
    ],
  },
  tyres: {
    id: 'tyres',
    name: 'Tyres',
    category: 'Exterior',
    shortExplanation: 'Ultra-high-performance staggered tyres with asymmetric grip compound.',
    description:
      'Low-profile radial performance tyres featuring stiff reinforced sidewalls for crisp turn-in feedback and multi-compound tread shoulders for dry lateral traction.',
    function:
      'Provides the sole mechanical contact patch connecting acceleration, braking, and cornering forces to the road.',
    material: 'Silica-enriched dual-compound performance rubber',
    relatedTechnology: 'Direct TPMS Thermal Monitoring',
    anchor: [0.95, 0.14, -1.36],
    focusCamera: { position: [2.6, 0.42, -2.0], target: [0.88, 0.35, -1.36] },
    meshAliases: ['tyre', 'tyres', 'tire', 'tires', 'tyre_fl', 'tyre_fr', 'tyre_rl', 'tyre_rr', 'tire_fl'],
    defaultSpecs: [
      { label: 'Sidewall', value: 'Extra-Load Reinforced' },
      { label: 'Monitoring', value: 'Live Pressure & Temp Sensors' },
    ],
  },
  spoiler: {
    id: 'spoiler',
    name: 'Spoiler',
    category: 'Exterior',
    shortExplanation: 'Active swan-neck rear wing delivering adjustable high-speed downforce.',
    description:
      'Elevated carbon airfoil mounted on sculpted swan-neck uprights so the critical lower pressure surface remains unobstructed for maximum aerodynamic efficiency.',
    function:
      'Generates rear downforce under cornering and pitches forward as an airbrake during hard deceleration.',
    material: 'Exposed weave pre-preg carbon fibre',
    relatedTechnology: 'Hydraulic Airbrake Deployment',
    anchor: [0, 1.01, -2.14],
    focusCamera: { position: [2.1, 1.45, -3.5], target: [0, 0.95, -2.05] },
    meshAliases: ['spoiler', 'wing', 'rear_wing', 'rear_spoiler', 'aero_wing'],
    defaultSpecs: [
      { label: 'Mount Style', value: 'Top-Suspended Swan-Neck' },
      { label: 'Operation', value: 'Active Pitch & Airbrake' },
    ],
  },
  exhaust: {
    id: 'exhaust',
    name: 'Exhaust',
    category: 'Exterior',
    shortExplanation: 'Quad brushed titanium tailpipe outlets integrated with the rear valance.',
    description:
      'Lightweight thin-wall titanium exhaust tips positioned symmetrically above the diffuser exits to stay clear of turbulent underbody flow.',
    function:
      'Safely discharges cooled combustion gases while delivering tuned acoustic resonance outside the cabin.',
    material: 'Thin-wall brushed Grade 5 titanium',
    relatedTechnology: 'Electronically Valved Acoustic Flaps',
    anchor: [0.42, 0.32, -2.29],
    focusCamera: { position: [1.3, 0.55, -3.5], target: [0.2, 0.32, -2.25] },
    meshAliases: ['exhaust', 'exhaust_tip', 'tailpipe', 'muffler_tip', 'exhaust_tips'],
    defaultSpecs: [
      { label: 'Layout', value: 'Quad Symmetric Outlets' },
      { label: 'Valve Control', value: 'Drive-Mode Acoustic Bypass' },
    ],
  },
  rear_diffuser: {
    id: 'rear_diffuser',
    name: 'Rear Diffuser',
    category: 'Exterior',
    shortExplanation: 'Multi-strake underbody diffuser accelerating air exit for ground effect.',
    description:
      'Upward-swept carbon rear diffuser equipped with deep vertical strakes that expand fast-moving underbody air back to ambient pressure, generating suction downforce.',
    function:
      'Reduces lift and drag by smoothing the transition between high-speed underfloor air and the rear wake.',
    material: 'Raw structural twill carbon fibre',
    relatedTechnology: 'Venturi Underfloor Ground Effect',
    anchor: [0, 0.2, -2.22],
    focusCamera: { position: [-1.4, 0.42, -3.7], target: [0, 0.22, -2.1] },
    meshAliases: ['diffuser', 'rear_diffuser', 'underbody_diffuser', 'aero_diffuser'],
    defaultSpecs: [
      { label: 'Vertical Strakes', value: '6 Sculpted Channels' },
      { label: 'Construction', value: 'One-Piece Autoclave Carbon' },
    ],
  },

  // ────────────────────── ENGINE & PERFORMANCE (6) ──────────────────────
  engine: {
    id: 'engine',
    name: 'Engine',
    category: 'Engine & Performance',
    shortExplanation: 'Dry-sump twin-turbocharged V8 core positioned low inside the chassis.',
    description:
      'High-revving compact V8 power unit mounted low for optimal polar moment of inertia, featuring CNC-machined aluminium cylinder heads and carbon fiber intake plenums.',
    function:
      'Converts fuel combustion into rotational mechanical energy delivered cleanly to the dual-clutch transmission.',
    material: 'Die-cast aluminium block, forged titanium rods',
    relatedTechnology: 'Dry-Sump Lubrication & Direct Injection',
    image: IMG_ENGINE,
    anchor: [0, 0.65, -0.82],
    focusCamera: { position: [1.8, 1.55, -1.9], target: [0, 0.58, -0.82] },
    requiresCutaway: true,
    meshAliases: ['engine', 'motor', 'engine_block', 'powertrain', 'v8', 'v12'],
    defaultSpecs: [
      { label: 'Lubrication', value: 'Multi-Stage Dry Sump' },
      { label: 'Valvetrain', value: 'DOHC 4-Valve per Cylinder' },
    ],
  },
  turbocharger: {
    id: 'turbocharger',
    name: 'Turbocharger',
    category: 'Engine & Performance',
    shortExplanation: 'Twin-scroll forced-induction turbines delivering rapid low-end boost.',
    description:
      'Paired compact twin-scroll turbochargers nestled neatly alongside the cylinder banks to shorten exhaust runner paths and eliminate noticeable throttle lag.',
    function:
      'Compresses incoming air using exhaust-gas energy to significantly raise power density and thermal efficiency.',
    material: 'Inconel turbine wheel & cast compressor housing',
    relatedTechnology: 'Electronic Wastegate & Anti-Lag Logic',
    image: IMG_ENGINE,
    anchor: [0.38, 0.58, -0.88],
    focusCamera: { position: [1.65, 1.15, -1.45], target: [0.35, 0.58, -0.85] },
    requiresCutaway: true,
    meshAliases: ['turbo', 'turbocharger', 'turbos', 'intercooler_turbo', 'supercharger'],
    defaultSpecs: [
      { label: 'Configuration', value: 'Twin-Scroll Parallel' },
      { label: 'Wastegate', value: 'Electronic Actuator' },
    ],
  },
  radiator: {
    id: 'radiator',
    name: 'Radiator',
    category: 'Engine & Performance',
    shortExplanation: 'High-efficiency angled aluminium heat exchanger behind the front grille.',
    description:
      'Cantilevered multi-row brazed aluminium radiator core paired with twin brushless shroud fans to maintain stable coolant temperatures under prolonged track loads.',
    function:
      'Dissipates excess engine and inverter thermal energy into the incoming airflow stream.',
    material: 'Vacuum-brazed multi-core aluminium fins',
    relatedTechnology: 'Variable-Speed Brushless Cooling Fans',
    anchor: [0, 0.44, 1.92],
    focusCamera: { position: [1.5, 1.25, 3.1], target: [0, 0.44, 1.85] },
    requiresCutaway: true,
    meshAliases: ['radiator', 'cooler', 'heat_exchanger', 'intercooler', 'cooling_core'],
    defaultSpecs: [
      { label: 'Core Material', value: 'Brazed Aluminium' },
      { label: 'Fan Control', value: 'PWM Dual Electric Fans' },
    ],
  },
  battery: {
    id: 'battery',
    name: 'Battery',
    category: 'Engine & Performance',
    shortExplanation: 'Low-mounted sealed lithium energy module stabilizing chassis balance.',
    description:
      'Compact lithium-ion energy storage pack housed inside a ribbed structural aluminium enclosure low within the vehicle chassis floor for minimal centre-of-gravity penalty.',
    function:
      'Supplies high-voltage / starter electrical load, stabilizes auxiliary electronics, and enables regenerative power delivery.',
    material: 'Anodized aluminium containment & liquid cooling plate',
    relatedTechnology: 'Smart Battery Management System (BMS)',
    anchor: [0, 0.3, 0.2],
    focusCamera: { position: [2.2, 1.35, 1.1], target: [0, 0.3, 0.15] },
    requiresCutaway: true,
    meshAliases: ['battery', 'battery_pack', 'hv_battery', 'ev_battery', 'cell_pack'],
    defaultSpecs: [
      { label: 'Chemistry', value: 'Lightweight Lithium-Ion' },
      { label: 'Thermal', value: 'Integrated Liquid Cooling' },
    ],
  },
  transmission: {
    id: 'transmission',
    name: 'Transmission',
    category: 'Engine & Performance',
    shortExplanation: 'Transaxle dual-clutch gearbox engineered for millisecond gear changes.',
    description:
      'Rear-mounted electronic dual-clutch transaxle coupling directly to the engine output shaft, integrating a torque-vectoring limited-slip differential.',
    function:
      'Multiplies and distributes engine torque smoothly across the driven axle with uninterrupted acceleration.',
    material: 'Die-cast magnesium-aluminium housing',
    relatedTechnology: 'Pre-Selectable Dual-Clutch & E-Diff',
    anchor: [0, 0.42, -1.42],
    focusCamera: { position: [-1.8, 1.15, -2.5], target: [0, 0.42, -1.35] },
    requiresCutaway: true,
    meshAliases: ['transmission', 'gearbox', 'transaxle', 'clutch', 'differential'],
    defaultSpecs: [
      { label: 'Architecture', value: 'Dual-Clutch Transaxle' },
      { label: 'Differential', value: 'Electronic Limited-Slip' },
    ],
  },
  exhaust_system: {
    id: 'exhaust_system',
    name: 'Exhaust System',
    category: 'Engine & Performance',
    shortExplanation: 'Equal-length manifolds, high-flow catalysts, and titanium piping.',
    description:
      'Complete mandrel-bent tubular exhaust routing from the twin turbochargers through heat-shielded catalytic units straight into the rear valved muffler chamber.',
    function:
      'Evacuates spent exhaust gases efficiently to minimize backpressure while managing emissions and sound output.',
    material: 'Heat-shielded Inconel & Grade 5 titanium',
    relatedTechnology: 'Equal-Length Acoustic Scavenging',
    anchor: [0, 0.34, -1.78],
    focusCamera: { position: [2.1, 0.85, -2.7], target: [0, 0.36, -1.7] },
    requiresCutaway: true,
    meshAliases: ['exhaust_system', 'exhaust_pipe', 'headers', 'manifold', 'catalytic', 'muffler'],
    defaultSpecs: [
      { label: 'Heat Shielding', value: 'Gold-Foil Thermal Wrap' },
      { label: 'Routing', value: 'Twin Equal-Length Runs' },
    ],
  },

  // ────────────────────── BRAKING & SUSPENSION (4) ──────────────────────
  brake_discs: {
    id: 'brake_discs',
    name: 'Brake Discs',
    category: 'Braking & Suspension',
    shortExplanation: 'Cross-drilled ventilated carbon-ceramic rotors resistant to thermal fade.',
    description:
      'Oversized floating two-piece ventilated brake discs featuring directional internal cooling vanes and cross-drilled faces that maintain consistent friction under extreme temperatures.',
    function:
      'Converts kinetic vehicle momentum into dissipated thermal energy with minimal weight and zero fade.',
    material: 'Carbon-silicon carbide composite matrix',
    relatedTechnology: 'Floating Aluminium Hat Expansion Mounts',
    image: IMG_BRAKE,
    anchor: [0.76, 0.35, 1.38],
    focusCamera: { position: [2.05, 0.56, 1.75], target: [0.76, 0.35, 1.38] },
    meshAliases: ['brake_disc', 'brake_discs', 'rotor', 'rotors', 'disc', 'brake_rotor'],
    defaultSpecs: [
      { label: 'Ventilation', value: 'Cross-Drilled Directional' },
      { label: 'Hub Hat', value: 'Floating Forged Aluminium' },
    ],
  },
  brake_calipers: {
    id: 'brake_calipers',
    name: 'Brake Calipers',
    category: 'Braking & Suspension',
    shortExplanation: 'Six-piston forged monobloc calipers finished in anodized signal orange.',
    description:
      'Ultra-rigid one-piece forged aluminium calipers engineered to resist thermal flex and deliver razor-linear hydraulic pedal modulation.',
    function:
      'Applies symmetrical clamping pressure across the brake pads onto the rotating carbon-ceramic discs.',
    material: 'Forged monobloc aluminium alloy',
    relatedTechnology: 'Titanium Ventilated Piston Inserts',
    image: IMG_BRAKE,
    anchor: [0.76, 0.42, 1.24],
    focusCamera: { position: [1.95, 0.58, 1.55], target: [0.76, 0.38, 1.25] },
    meshAliases: ['caliper', 'calipers', 'brake_caliper', 'brake_calipers'],
    defaultSpecs: [
      { label: 'Design', value: 'One-Piece Monobloc' },
      { label: 'Finish', value: 'High-Temp Anodized Orange' },
    ],
  },
  suspension: {
    id: 'suspension',
    name: 'Suspension',
    category: 'Braking & Suspension',
    shortExplanation: 'Double-wishbone forged aluminium control arms for precise camber control.',
    description:
      'Motorsport-inspired independent double-wishbone geometry at all four corners keeping the tyre contact patch planted square during rapid weight transfer.',
    function:
      'Controls vertical wheel travel, maintains optimal camber geometry, and isolates high-frequency road impacts.',
    material: 'Forged 7075 billet aluminium wishbones',
    relatedTechnology: 'Spherical Bearing Geometry Joints',
    anchor: [0.64, 0.34, 1.38],
    focusCamera: { position: [1.85, 0.85, 2.05], target: [0.58, 0.34, 1.38] },
    requiresCutaway: true,
    meshAliases: ['suspension', 'wishbone', 'control_arm', 'arm_upper', 'arm_lower', 'chassis_arm'],
    defaultSpecs: [
      { label: 'Geometry', value: 'Double Wishbone (F/R)' },
      { label: 'Construction', value: 'Forged Hollow Billet' },
    ],
  },
  shock_absorbers: {
    id: 'shock_absorbers',
    name: 'Shock Absorbers',
    category: 'Braking & Suspension',
    shortExplanation: 'Adaptive magnetorheological coilover dampers adjusting in milliseconds.',
    description:
      'Concentric helical coilover springs surrounding electronically adjustable twin-tube dampers that instantaneously tailor rebound and compression stiffness to driving conditions.',
    function:
      'Absorbs spring oscillation, stabilizes pitch and roll transients, and maximizes tyre traction over uneven asphalt.',
    material: 'Anodized aluminium body & titanium-alloy spring',
    relatedTechnology: 'Magnetorheological Adaptive Damping',
    anchor: [0.62, 0.5, 1.36],
    focusCamera: { position: [1.75, 0.95, 2.0], target: [0.58, 0.46, 1.36] },
    requiresCutaway: true,
    meshAliases: ['shock', 'shocks', 'shock_absorber', 'shock_absorbers', 'damper', 'coilover', 'spring'],
    defaultSpecs: [
      { label: 'Damping', value: 'Adaptive Magnetorheological' },
      { label: 'Adjustment', value: 'Continuously Variable Valve' },
    ],
  },

  // ──────────────────────────── INTERIOR (7) ────────────────────────────
  steering_wheel: {
    id: 'steering_wheel',
    name: 'Steering Wheel',
    category: 'Interior',
    shortExplanation: 'Flat-bottom carbon and Alcantara helm with integrated shift paddles.',
    description:
      'Driver-centric contoured steering wheel wrapped in high-grip Alcantara with carbon-fibre rim sections, anodized rotary drive-mode selector, and tactile metal shift paddles.',
    function:
      'Provides precision directional steering input along with direct thumb access to chassis and powertrain controls.',
    material: 'Alcantara suede & satin carbon fibre core',
    relatedTechnology: 'Integrated LED Shift Strip & Mode Dial',
    image: IMG_INTERIOR,
    anchor: [-0.36, 0.86, 0.36],
    focusCamera: { position: [-0.36, 0.96, -0.25], target: [-0.36, 0.84, 0.52] },
    requiresCutaway: false,
    meshAliases: ['steering_wheel', 'steering', 'wheel_steering', 'helm'],
    defaultSpecs: [
      { label: 'Rim Shape', value: 'Flat-Bottom Contoured' },
      { label: 'Shift Paddles', value: 'Column-Mounted Aluminium' },
    ],
  },
  dashboard: {
    id: 'dashboard',
    name: 'Dashboard',
    category: 'Interior',
    shortExplanation: 'Low-cowl architectural wing dashboard maximizing forward road sightlines.',
    description:
      'Sculpted matte-finished instrument panel draped in Alcantara and contrast-stitched leather to eliminate windscreen glare during spirited daylight driving.',
    function:
      'Houses primary driver displays, hidden climate vents, passenger airbag module, and structural cross-car beam.',
    material: 'Alcantara, soft-touch leather & carbon fascia',
    relatedTechnology: 'Concealed Laminar Airflow Vents',
    image: IMG_INTERIOR,
    anchor: [0, 0.88, 0.58],
    focusCamera: { position: [0.22, 1.0, -0.38], target: [0, 0.84, 0.62] },
    meshAliases: ['dashboard', 'dash', 'instrument_panel', 'cowl'],
    defaultSpecs: [
      { label: 'Surface', value: 'Anti-Glare Matte Alcantara' },
      { label: 'Architecture', value: 'Driver-Focused Wrap Wing' },
    ],
  },
  instrument_cluster: {
    id: 'instrument_cluster',
    name: 'Instrument Cluster',
    category: 'Interior',
    shortExplanation: 'High-contrast curved digital gauge display aligned to the driver sightline.',
    description:
      'Razor-sharp TFT telemetry screen presenting tachometer, gear indicator, oil pressure, tyre temperatures, and adaptive navigation directly behind the steering rim.',
    function:
      'Communicates real-time vehicle speed, powertrain telemetry, and active system status with minimal eye movement.',
    material: 'Anti-reflective optically bonded glass panel',
    relatedTechnology: 'Configurable Track & Touring Layouts',
    image: IMG_INTERIOR,
    anchor: [-0.36, 0.9, 0.56],
    focusCamera: { position: [-0.36, 0.96, 0.05], target: [-0.36, 0.89, 0.62] },
    meshAliases: ['instrument_cluster', 'cluster', 'gauge', 'gauges', 'speedometer', 'tachometer'],
    defaultSpecs: [
      { label: 'Optical Finish', value: 'Anti-Glare Bonded Glass' },
      { label: 'Refresh Rate', value: '60 Hz Telemetry Feed' },
    ],
  },
  infotainment_screen: {
    id: 'infotainment_screen',
    name: 'Infotainment Screen',
    category: 'Interior',
    shortExplanation: 'Angled portrait glass display for navigation, media, and telemetry.',
    description:
      'Ergonomically tilted central touchscreen display seamlessly recessed into the dash waterfall, blending capacitive touch inputs with crisp tactile climate toggles below.',
    function:
      'Controls navigation routing, vehicle settings, audio playback, and live performance data logs.',
    material: 'Chemically strengthened matte-coated glass',
    relatedTechnology: 'Haptic Feedback Touch Architecture',
    image: IMG_INTERIOR,
    anchor: [0, 0.8, 0.5],
    focusCamera: { position: [0.05, 0.96, -0.18], target: [0, 0.78, 0.55] },
    meshAliases: ['infotainment', 'infotainment_screen', 'screen', 'display', 'center_screen', 'touchscreen'],
    defaultSpecs: [
      { label: 'Mounting', value: 'Driver-Angled Floating Frame' },
      { label: 'Coating', value: 'Oleophobic Anti-Smudge' },
    ],
  },
  seats: {
    id: 'seats',
    name: 'Seats',
    category: 'Interior',
    shortExplanation: 'Carbon-shell sculpted bucket seats delivering lateral cornering support.',
    description:
      'Deeply bolstered lightweight sports bucket seats molded around a rigid carbon-fibre shell, upholstered in perforated Alcantara with precision orange contrast stitching.',
    function:
      'Firmly locates occupants during high lateral G-forces while preserving long-distance touring ergonomics.',
    material: 'Carbon shell, perforated Alcantara & memory foam',
    relatedTechnology: 'Integrated Harness Pass-Throughs',
    image: IMG_INTERIOR,
    anchor: [-0.38, 0.64, -0.12],
    focusCamera: { position: [0.55, 1.08, 0.65], target: [-0.35, 0.62, -0.15] },
    meshAliases: ['seat', 'seats', 'seat_l', 'seat_r', 'bucket_seat', 'driver_seat'],
    defaultSpecs: [
      { label: 'Shell Structure', value: 'Monocoque Carbon Fibre' },
      { label: 'Upholstery', value: 'Alcantara with Contrast Stitch' },
    ],
  },
  gear_selector: {
    id: 'gear_selector',
    name: 'Gear Selector',
    category: 'Interior',
    shortExplanation: 'Billet-machined shift toggle sculpted for positive tactile engagement.',
    description:
      'Precision CNC-milled anodized aluminium drive selector mounted high along the central carbon bridge for effortless hand transitions from the steering rim.',
    function:
      'Selects Drive, Neutral, Reverse, and Manual sequential transmission modes.',
    material: 'CNC-milled billet aluminium & leather gaiter',
    relatedTechnology: 'Shift-by-Wire Tactile Detents',
    image: IMG_INTERIOR,
    anchor: [0, 0.62, 0.24],
    focusCamera: { position: [0.42, 0.96, -0.18], target: [0, 0.6, 0.24] },
    meshAliases: ['gear_selector', 'shifter', 'gear_stick', 'selector', 'shift_knob'],
    defaultSpecs: [
      { label: 'Linkage', value: 'Electronic Shift-by-Wire' },
      { label: 'Material', value: 'Anodized Billet Aluminium' },
    ],
  },
  centre_console: {
    id: 'centre_console',
    name: 'Centre Console',
    category: 'Interior',
    shortExplanation: 'Structural carbon tunnel bridge housing drive controls and switchgear.',
    description:
      'Raised longitudinal centre spine connecting the instrument stack between the seats, finished in satin carbon weave with flush anodized driving-mode toggles.',
    function:
      'Houses shift controls, electronic parking brake, hazard switch, and conceals cabin wiring and shift linkages.',
    material: 'Satin twill carbon fibre & brushed metal trim',
    relatedTechnology: 'Ergonomic Tactile Switch Bank',
    image: IMG_INTERIOR,
    anchor: [0, 0.56, 0.08],
    focusCamera: { position: [0.58, 1.05, -0.45], target: [0, 0.55, 0.14] },
    meshAliases: ['centre_console', 'center_console', 'console', 'tunnel', 'center_tunnel'],
    defaultSpecs: [
      { label: 'Trim', value: 'Satin Twill Carbon Fibre' },
      { label: 'Layout', value: 'Cockpit-Divider Spine' },
    ],
  },
};

export const COMPONENT_LIST: CarComponentRecord[] = Object.values(CAR_COMPONENTS);

export const COMPONENT_CATEGORIES = [
  'Exterior',
  'Engine & Performance',
  'Braking & Suspension',
  'Interior',
] as const;
