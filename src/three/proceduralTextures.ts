import * as THREE from 'three';

export interface ProceduralTexturePack {
  carbonAlbedo: THREE.CanvasTexture;
  carbonBump: THREE.CanvasTexture;
  grilleMap: THREE.CanvasTexture;
  brakeDiscMap: THREE.CanvasTexture;
  tyreTreadBump: THREE.CanvasTexture;
  clusterScreenMap: THREE.CanvasTexture;
  infotainmentScreenMap: THREE.CanvasTexture;
  radiatorFinMap: THREE.CanvasTexture;
  floorShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createProceduralTextures(maxAnisotropy = 4): ProceduralTexturePack {
  const textures: THREE.CanvasTexture[] = [];
  const register = (tex: THREE.CanvasTexture, isColor = true) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.max(1, maxAnisotropy);
    tex.needsUpdate = true;
    textures.push(tex);
    return tex;
  };

  // 1. Twill carbon fibre albedo + bump
  const [cCanvas, cCtx] = makeCanvas(128, 128);
  const [cbCanvas, cbCtx] = makeCanvas(128, 128);
  const cell = 8;
  for (let y = 0; y < 128; y += cell) {
    for (let x = 0; x < 128; x += cell) {
      const phase = ((x / cell) + (y / cell)) % 2 === 0;
      cCtx.fillStyle = phase ? '#1a1d22' : '#2a2e35';
      cCtx.fillRect(x, y, cell, cell);
      cCtx.fillStyle = phase ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
      cCtx.fillRect(x + 1, y + 1, cell - 2, cell / 2 - 1);

      cbCtx.fillStyle = phase ? '#b0b0b0' : '#555555';
      cbCtx.fillRect(x, y, cell, cell);
    }
  }
  const carbonAlbedo = register(new THREE.CanvasTexture(cCanvas), true);
  carbonAlbedo.wrapS = carbonAlbedo.wrapT = THREE.RepeatWrapping;
  carbonAlbedo.repeat.set(6, 6);

  const carbonBump = register(new THREE.CanvasTexture(cbCanvas), false);
  carbonBump.wrapS = carbonBump.wrapT = THREE.RepeatWrapping;
  carbonBump.repeat.set(6, 6);

  // 2. Hexagonal front grille mesh
  const [gCanvas, gCtx] = makeCanvas(256, 256);
  gCtx.fillStyle = '#08090c';
  gCtx.fillRect(0, 0, 256, 256);
  gCtx.strokeStyle = '#333842';
  gCtx.lineWidth = 3.2;
  const r = 14;
  const dx = r * 1.5;
  const dy = r * Math.sqrt(3);
  for (let row = -1; row < 256 / dy + 2; row++) {
    for (let col = -1; col < 256 / dx + 2; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 ? dy / 2 : 0);
      gCtx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = cx + r * Math.cos(a);
        const py = cy + r * Math.sin(a);
        if (k === 0) gCtx.moveTo(px, py);
        else gCtx.lineTo(px, py);
      }
      gCtx.closePath();
      gCtx.stroke();
    }
  }
  const grilleMap = register(new THREE.CanvasTexture(gCanvas), true);
  grilleMap.wrapS = grilleMap.wrapT = THREE.RepeatWrapping;
  grilleMap.repeat.set(3.5, 1.2);

  // 3. Cross-drilled carbon-ceramic brake disc
  const [bCanvas, bCtx] = makeCanvas(512, 512);
  bCtx.fillStyle = '#2d3138';
  bCtx.fillRect(0, 0, 512, 512);
  const cx = 256;
  const cy = 256;
  // Subtle ceramic grain rings
  for (let rad = 95; rad < 250; rad += 2) {
    bCtx.strokeStyle = rad % 4 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.12)';
    bCtx.lineWidth = 1;
    bCtx.beginPath();
    bCtx.arc(cx, cy, rad, 0, Math.PI * 2);
    bCtx.stroke();
  }
  // Cross-drilled cooling holes in spiral clusters
  bCtx.fillStyle = '#090a0c';
  for (let i = 0; i < 16; i++) {
    const baseAngle = (i / 16) * Math.PI * 2;
    for (let j = 0; j < 4; j++) {
      const rr = 128 + j * 28;
      const aa = baseAngle + j * 0.085;
      bCtx.beginPath();
      bCtx.arc(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, 5.5, 0, Math.PI * 2);
      bCtx.fill();
    }
  }
  // Inner aluminium hat ring
  bCtx.strokeStyle = '#6f7782';
  bCtx.lineWidth = 16;
  bCtx.beginPath();
  bCtx.arc(cx, cy, 102, 0, Math.PI * 2);
  bCtx.stroke();
  const brakeDiscMap = register(new THREE.CanvasTexture(bCanvas), true);

  // 4. Tyre tread bump
  const [tCanvas, tCtx] = makeCanvas(256, 256);
  tCtx.fillStyle = '#7c7c7c';
  tCtx.fillRect(0, 0, 256, 256);
  tCtx.fillStyle = '#181818';
  [36, 92, 164, 220].forEach((gx) => tCtx.fillRect(gx, 0, 12, 256));
  tCtx.strokeStyle = '#252525';
  tCtx.lineWidth = 6;
  for (let y = 0; y < 256; y += 32) {
    tCtx.beginPath();
    tCtx.moveTo(0, y);
    tCtx.lineTo(128, y + 18);
    tCtx.lineTo(256, y);
    tCtx.stroke();
  }
  const tyreTreadBump = register(new THREE.CanvasTexture(tCanvas), false);
  tyreTreadBump.wrapS = tyreTreadBump.wrapT = THREE.RepeatWrapping;
  tyreTreadBump.repeat.set(1, 5);

  // 5. Digital Instrument Cluster screen
  const [clCanvas, clCtx] = makeCanvas(512, 192);
  clCtx.fillStyle = '#070a0f';
  clCtx.fillRect(0, 0, 512, 192);
  // Tachometer arc
  clCtx.strokeStyle = 'rgba(255,255,255,0.14)';
  clCtx.lineWidth = 14;
  clCtx.beginPath();
  clCtx.arc(256, 112, 74, Math.PI * 0.78, Math.PI * 2.22);
  clCtx.stroke();
  // Active RPM cyan-to-orange arc
  const grad = clCtx.createLinearGradient(180, 120, 330, 80);
  grad.addColorStop(0, '#00f0ff');
  grad.addColorStop(0.7, '#00a8ff');
  grad.addColorStop(1, '#ff6b00');
  clCtx.strokeStyle = grad;
  clCtx.lineWidth = 12;
  clCtx.beginPath();
  clCtx.arc(256, 112, 74, Math.PI * 0.78, Math.PI * 1.92);
  clCtx.stroke();
  // Center gear + speed
  clCtx.fillStyle = '#ff6b00';
  clCtx.font = 'bold 58px sans-serif';
  clCtx.textAlign = 'center';
  clCtx.fillText('4', 256, 122);
  clCtx.fillStyle = '#e5e7eb';
  clCtx.font = '600 22px monospace';
  clCtx.fillText('148', 110, 108);
  clCtx.fillStyle = '#9ca3af';
  clCtx.font = '12px sans-serif';
  clCtx.fillText('KM/H', 110, 126);
  clCtx.fillStyle = '#00f0ff';
  clCtx.font = '600 18px monospace';
  clCtx.fillText('6.8K', 402, 108);
  clCtx.fillStyle = '#9ca3af';
  clCtx.font = '12px sans-serif';
  clCtx.fillText('RPM', 402, 126);
  const clusterScreenMap = register(new THREE.CanvasTexture(clCanvas), true);

  // 6. Infotainment portrait display
  const [inCanvas, inCtx] = makeCanvas(256, 340);
  inCtx.fillStyle = '#090d14';
  inCtx.fillRect(0, 0, 256, 340);
  inCtx.strokeStyle = 'rgba(0,240,255,0.22)';
  inCtx.lineWidth = 2;
  // Subtle map grid lines
  for (let i = 32; i < 240; i += 36) {
    inCtx.beginPath();
    inCtx.moveTo(20, i);
    inCtx.lineTo(236, i + 18);
    inCtx.stroke();
  }
  inCtx.strokeStyle = '#00f0ff';
  inCtx.lineWidth = 5;
  inCtx.beginPath();
  inCtx.moveTo(76, 220);
  inCtx.bezierCurveTo(100, 150, 165, 145, 178, 56);
  inCtx.stroke();
  inCtx.fillStyle = '#ff6b00';
  inCtx.beginPath();
  inCtx.arc(178, 56, 7, 0, Math.PI * 2);
  inCtx.fill();
  inCtx.fillStyle = 'rgba(255,255,255,0.08)';
  inCtx.fillRect(16, 258, 224, 62);
  inCtx.fillStyle = '#f3f4f6';
  inCtx.font = '600 18px sans-serif';
  inCtx.fillText('21.5°C  ·  SPORT+', 32, 296);
  const infotainmentScreenMap = register(new THREE.CanvasTexture(inCanvas), true);

  // 7. Radiator cooling fin grid
  const [rCanvas, rCtx] = makeCanvas(256, 128);
  rCtx.fillStyle = '#1f2329';
  rCtx.fillRect(0, 0, 256, 128);
  for (let y = 0; y < 128; y += 6) {
    rCtx.fillStyle = y % 12 === 0 ? '#77818e' : '#3a404a';
    rCtx.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 24) {
    rCtx.fillStyle = '#1b1f25';
    rCtx.fillRect(x, 0, 3, 128);
  }
  const radiatorFinMap = register(new THREE.CanvasTexture(rCanvas), true);

  // 8. Soft radial studio contact shadow beneath vehicle
  const [sCanvas, sCtx] = makeCanvas(512, 512);
  const sGrad = sCtx.createRadialGradient(256, 256, 40, 256, 256, 250);
  sGrad.addColorStop(0, 'rgba(0,0,0,0.92)');
  sGrad.addColorStop(0.55, 'rgba(0,0,0,0.58)');
  sGrad.addColorStop(0.85, 'rgba(0,0,0,0.14)');
  sGrad.addColorStop(1, 'rgba(0,0,0,0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 512, 512);
  const floorShadowMap = register(new THREE.CanvasTexture(sCanvas), true);

  return {
    carbonAlbedo,
    carbonBump,
    grilleMap,
    brakeDiscMap,
    tyreTreadBump,
    clusterScreenMap,
    infotainmentScreenMap,
    radiatorFinMap,
    floorShadowMap,
    dispose: () => {
      textures.forEach((t) => t.dispose());
    },
  };
}
