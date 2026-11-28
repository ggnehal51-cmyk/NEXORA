import * as THREE from 'three';
import { Model3DType } from '../types/store';

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const x = -width / 2;
  const y = -height / 2;
  shape.moveTo(x + radius, y);
  shape.lineTo(x + width - radius, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + radius);
  shape.lineTo(x + width, y + height - radius);
  shape.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  shape.lineTo(x + radius, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - radius);
  shape.lineTo(x, y + radius);
  shape.quadraticCurveTo(x, y, x + radius, y);
  return shape;
}

function createOledScreenTexture(title: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 512, 1024);
  bgGrad.addColorStop(0, '#080A12');
  bgGrad.addColorStop(0.5, '#17142B');
  bgGrad.addColorStop(1, '#091526');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 512, 1024);

  const glow1 = ctx.createRadialGradient(180, 320, 20, 180, 320, 280);
  glow1.addColorStop(0, 'rgba(124, 58, 237, 0.72)');
  glow1.addColorStop(1, 'rgba(124, 58, 237, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, 512, 1024);

  const glow2 = ctx.createRadialGradient(340, 680, 15, 340, 680, 260);
  glow2.addColorStop(0, 'rgba(0, 200, 255, 0.65)');
  glow2.addColorStop(1, 'rgba(0, 200, 255, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, 512, 1024);

  // Subtle architectural grid lines
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(0, i * 170);
    ctx.lineTo(512, i * 170);
    ctx.stroke();
  }

  // Time & minimal interface
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 92px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('10:09', 256, 240);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
  ctx.font = '500 22px Plus Jakarta Sans, sans-serif';
  ctx.fillText(title.toUpperCase(), 256, 290);

  // Concentric telemetry ring
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(256, 560, 110, 0, Math.PI * 1.65);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 560, 84, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 28px Space Mono, monospace';
  ctx.fillText('120Hz', 256, 570);

  // Bottom bar indicator
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(186, 978, 140, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createWatchDialTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070910';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  ctx.lineWidth = 4;
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2;
    const r1 = i % 5 === 0 ? 185 : 196;
    const r2 = 212;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(angle) * r1, 256 + Math.sin(angle) * r1);
    ctx.lineTo(256 + Math.cos(angle) * r2, 256 + Math.sin(angle) * r2);
    ctx.stroke();
  }

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 152, -Math.PI / 2, Math.PI * 0.95);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 84px Outfit, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('10:09', 256, 266);

  ctx.fillStyle = '#00C8FF';
  ctx.font = '600 22px Space Mono, monospace';
  ctx.fillText('64 BPM · TITANIUM', 256, 322);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function createPowerReadoutTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#05070E';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#00C8FF';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#00C8FF';
  ctx.font = '700 26px Space Mono, monospace';
  ctx.fillText('PD 3.1 EPR ACTIVE', 38, 62);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 74px Outfit, sans-serif';
  ctx.fillText('140.0 W', 38, 154);

  ctx.fillStyle = '#A78BFA';
  ctx.font = '600 24px Space Mono, monospace';
  ctx.fillText('98% · 28.4V / 4.93A · 31°C', 38, 206);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function tagExplode(obj: THREE.Object3D, x: number, y: number, z: number) {
  obj.userData.basePos = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(x, y, z);
}

export function applyExplodeAmount(group: THREE.Group, amount: number) {
  group.traverse((child) => {
    if (child.userData.basePos && child.userData.explodeOffset) {
      const base = child.userData.basePos as THREE.Vector3;
      const offset = child.userData.explodeOffset as THREE.Vector3;
      child.position.set(
        base.x + offset.x * amount,
        base.y + offset.y * amount,
        base.z + offset.z * amount
      );
    }
  });
}

export function buildProceduralProductModel(
  modelType: Model3DType,
  primaryColorHex: string,
  maxAnisotropy: number,
  isSoftwareGl: boolean
): { group: THREE.Group; primaryMaterials: THREE.MeshPhysicalMaterial[] } {
  const group = new THREE.Group();
  const primaryMaterials: THREE.MeshPhysicalMaterial[] = [];

  const frameMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(primaryColorHex || '#8E9299'),
    metalness: 0.92,
    roughness: 0.22,
    anisotropy: 0.75,
    clearcoat: 0.25,
  });
  primaryMaterials.push(frameMat);

  const darkAlloyMat = new THREE.MeshStandardMaterial({
    color: 0x161922,
    metalness: 0.78,
    roughness: 0.38,
  });

  const mattePolymerMat = new THREE.MeshStandardMaterial({
    color: 0x1e222e,
    metalness: 0.08,
    roughness: 0.76,
  });

  const copperCoilMat = new THREE.MeshStandardMaterial({
    color: 0xd97745,
    metalness: 0.95,
    roughness: 0.2,
  });

  const accentCyanMat = new THREE.MeshStandardMaterial({
    color: 0x00c8ff,
    emissive: new THREE.Color(0x00c8ff),
    emissiveIntensity: 1.5,
    roughness: 0.2,
    metalness: 0.1,
  });

  const accentVioletMat = new THREE.MeshStandardMaterial({
    color: 0x7c3aed,
    emissive: new THREE.Color(0x7c3aed),
    emissiveIntensity: 1.4,
    roughness: 0.25,
    metalness: 0.1,
  });

  const sapphireGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    metalness: 0.05,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.35 : 1,
    ior: 1.76,
    thickness: 0.18,
    clearcoat: 1,
    depthWrite: false,
  });

  if (modelType === 'smartphone') {
    // 1. Titanium mid-frame
    const chassisGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.48, 3.04, 0.22), {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 3,
    });
    chassisGeo.center();
    const chassis = new THREE.Mesh(chassisGeo, frameMat);
    chassis.castShadow = true;
    tagExplode(chassis, 0, 0, 0);
    group.add(chassis);

    // 2. Internal logic board + copper induction coil (revealed on explode)
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.55, 0.04), darkAlloyMat);
    tagExplode(pcb, 0, 0, -0.35);
    group.add(pcb);

    const qiCoil = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.032, 12, 40), copperCoilMat);
    qiCoil.position.set(0, -0.1, -0.02);
    tagExplode(qiCoil, 0, 0, -0.7);
    group.add(qiCoil);

    // 3. Front OLED screen panel
    const screenTex = createOledScreenTexture('NEXORA OS', '#00C8FF', maxAnisotropy);
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      emissiveMap: screenTex,
      emissive: new THREE.Color(0xffffff),
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.1,
    });
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.34, 2.86), screenMat);
    screen.position.z = 0.095;
    tagExplode(screen, 0, 0, 0.55);
    group.add(screen);

    // 4. Front Sapphire cover lens
    const frontGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.94), sapphireGlassMat);
    frontGlass.position.z = 0.105;
    frontGlass.renderOrder = 2;
    tagExplode(frontGlass, 0, 0, 0.95);
    group.add(frontGlass);

    // 5. Rear matte ceramic backplate
    const backGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.38, 2.92, 0.18), {
      depth: 0.02,
      bevelEnabled: false,
    });
    backGeo.center();
    const backPlate = new THREE.Mesh(backGeo, mattePolymerMat);
    backPlate.position.z = -0.085;
    tagExplode(backPlate, 0, 0, -1.05);
    group.add(backPlate);

    // 6. Camera island + 3 sapphire lenses
    const camIslandGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(0.62, 0.68, 0.12), {
      depth: 0.05,
      bevelEnabled: true,
      bevelSize: 0.015,
      bevelThickness: 0.015,
    });
    camIslandGeo.center();
    const camIsland = new THREE.Mesh(camIslandGeo, frameMat);
    camIsland.position.set(-0.32, 0.95, -0.12);
    tagExplode(camIsland, 0, 0, -1.35);
    group.add(camIsland);

    const lensOffsets = [
      [-0.45, 1.09],
      [-0.19, 0.95],
      [-0.45, 0.8],
    ];
    for (const [lx, ly] of lensOffsets) {
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 24), darkAlloyMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(lx, ly, -0.15);
      tagExplode(ring, 0, 0, -1.55);
      group.add(ring);
    }

    // 7. Machined side buttons
    const powerBtn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.05), frameMat);
    powerBtn.position.set(0.77, 0.35, 0);
    tagExplode(powerBtn, 0.4, 0, 0);
    group.add(powerBtn);
  } else if (modelType === 'smartwatch') {
    // 1. Machined Titanium Case
    const caseGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.52, 1.82, 0.34), {
      depth: 0.42,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
    });
    caseGeo.center();
    const watchCase = new THREE.Mesh(caseGeo, frameMat);
    watchCase.castShadow = true;
    tagExplode(watchCase, 0, 0, 0);
    group.add(watchCase);

    // 2. Dial OLED Display
    const dialTex = createWatchDialTexture('#00C8FF', maxAnisotropy);
    const dial = new THREE.Mesh(
      new THREE.PlaneGeometry(1.22, 1.48),
      new THREE.MeshStandardMaterial({
        map: dialTex,
        emissiveMap: dialTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.72,
        roughness: 0.14,
      })
    );
    dial.position.z = 0.255;
    tagExplode(dial, 0, 0, 0.55);
    group.add(dial);

    // 3. Sapphire Crystal Bezel Glass
    const crystal = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.56, 0.04), sapphireGlassMat);
    crystal.position.z = 0.285;
    crystal.renderOrder = 2;
    tagExplode(crystal, 0, 0, 0.95);
    group.add(crystal);

    // 4. Knurled Digital Crown & Action Button
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 24), frameMat);
    crown.rotation.z = Math.PI / 2;
    crown.position.set(0.84, 0.28, 0);
    tagExplode(crown, 0.55, 0, 0);
    group.add(crown);

    const actionBtn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.14), accentVioletMat);
    actionBtn.position.set(-0.81, -0.1, 0);
    tagExplode(actionBtn, -0.45, 0, 0);
    group.add(actionBtn);

    // 5. Top & Bottom Fluoroelastomer Strap Loops
    const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.14), mattePolymerMat);
    strapTop.position.set(0, 1.38, -0.05);
    strapTop.rotation.x = 0.25;
    tagExplode(strapTop, 0, 0.65, 0);
    group.add(strapTop);

    const strapBot = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.15, 0.14), mattePolymerMat);
    strapBot.position.set(0, -1.38, -0.05);
    strapBot.rotation.x = -0.25;
    tagExplode(strapBot, 0, -0.65, 0);
    group.add(strapBot);

    // 6. Optical Biometric Sensor Array (Back)
    const sensorBump = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.08, 28), darkAlloyMat);
    sensorBump.rotation.x = Math.PI / 2;
    sensorBump.position.z = -0.26;
    tagExplode(sensorBump, 0, 0, -0.75);
    group.add(sensorBump);
  } else if (modelType === 'earbuds') {
    // 1. Charging Case Base
    const baseGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.1, 1.7, 0.35), {
      depth: 0.55,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 3,
    });
    baseGeo.center();
    const base = new THREE.Mesh(baseGeo, darkAlloyMat);
    base.rotation.x = -Math.PI / 2;
    base.position.y = -0.25;
    base.castShadow = true;
    tagExplode(base, 0, -0.4, 0);
    group.add(base);

    // 2. Visible Copper Wireless Charging Coil
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 14, 48), copperCoilMat);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = -0.15;
    tagExplode(coil, 0, 0.15, 0);
    group.add(coil);

    // 3. Smoked Translucent Hinged Lid
    const lidGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.1, 1.7, 0.35), {
      depth: 0.18,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
    });
    lidGeo.center();
    const lid = new THREE.Mesh(lidGeo, sapphireGlassMat);
    lid.position.set(0, 0.72, -0.68);
    lid.rotation.x = -0.55;
    lid.renderOrder = 3;
    tagExplode(lid, 0, 0.95, -0.4);
    group.add(lid);

    // 4. Left & Right Earbuds (multi-part acoustic head + stem)
    for (const side of [-1, 1]) {
      const budGroup = new THREE.Group();
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 24), frameMat);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 0.22, 18), mattePolymerMat);
      tip.rotation.z = side * 0.7;
      tip.position.set(side * 0.22, -0.05, 0);
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.055, 0.65, 16), frameMat);
      stem.position.set(0, -0.35, 0.06);
      const ledDot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 12), accentCyanMat);
      ledDot.position.set(0, 0.04, 0.25);
      budGroup.add(head, tip, stem, ledDot);
      budGroup.position.set(side * 0.52, 0.38, 0.15);
      tagExplode(budGroup, side * 0.45, 0.7, 0.35);
      group.add(budGroup);
    }
  } else if (modelType === 'headphones') {
    // 1. Curved Anodized Headband Arc
    const band = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.1, 16, 48, Math.PI * 1.08), frameMat);
    band.rotation.z = -0.12;
    band.position.y = 0.35;
    band.castShadow = true;
    tagExplode(band, 0, 0.65, 0);
    group.add(band);

    // 2. Inner Headband Cushion
    const pad = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.075, 14, 40, Math.PI * 0.82), mattePolymerMat);
    pad.rotation.z = Math.PI * 0.09;
    pad.position.y = 0.35;
    tagExplode(pad, 0, 0.45, 0);
    group.add(pad);

    // 3. Left & Right Earcups, Yokes, Cushions & Planar Drivers
    for (const side of [-1, 1]) {
      const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.55, 16), frameMat);
      yoke.position.set(side * 1.15, 0.1, 0);
      tagExplode(yoke, side * 0.35, 0.2, 0);
      group.add(yoke);

      const cupShell = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.52, 0.28, 32), frameMat);
      cupShell.rotation.z = Math.PI / 2;
      cupShell.position.set(side * 1.12, -0.35, 0);
      cupShell.castShadow = true;
      tagExplode(cupShell, side * 0.75, 0, 0);
      group.add(cupShell);

      const cushion = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.15, 18, 36), mattePolymerMat);
      cushion.rotation.y = Math.PI / 2;
      cushion.position.set(side * 0.9, -0.35, 0);
      tagExplode(cushion, side * 0.25, 0, 0);
      group.add(cushion);

      const driverRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 12, 32), accentVioletMat);
      driverRing.rotation.y = Math.PI / 2;
      driverRing.position.set(side * 1.28, -0.35, 0);
      tagExplode(driverRing, side * 1.05, 0, 0);
      group.add(driverRing);
    }
  } else if (modelType === 'controller') {
    // 1. Main sculpted center bridge
    const centerGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(2.1, 1.35, 0.35), {
      depth: 0.42,
      bevelEnabled: true,
      bevelSize: 0.08,
      bevelThickness: 0.08,
      bevelSegments: 3,
    });
    centerGeo.center();
    const centerBody = new THREE.Mesh(centerGeo, mattePolymerMat);
    centerBody.rotation.x = -0.35;
    centerBody.castShadow = true;
    tagExplode(centerBody, 0, 0, 0);
    group.add(centerBody);

    // 2. Angled ergonomic grips
    for (const side of [-1, 1]) {
      const grip = new THREE.Mesh(new THREE.CapsuleGeometry(0.28, 0.82, 12, 20), frameMat);
      grip.position.set(side * 1.05, -0.45, 0.15);
      grip.rotation.z = side * 0.35;
      grip.rotation.x = -0.35;
      grip.castShadow = true;
      tagExplode(grip, side * 0.5, -0.3, 0);
      group.add(grip);
    }

    // 3. Twin Hall-Effect Aluminum Thumbsticks with Halo LED Rings
    const stickPositions: [number, number][] = [
      [-0.48, 0.12],
      [0.42, -0.2],
    ];
    for (const [sx, sy] of stickPositions) {
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.024, 12, 32), accentCyanMat);
      halo.position.set(sx, sy, 0.3);
      halo.rotation.x = -0.35;
      tagExplode(halo, 0, 0, 0.45);
      group.add(halo);

      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.24, 24), frameMat);
      stick.rotation.x = Math.PI / 2 - 0.35;
      stick.position.set(sx, sy, 0.36);
      tagExplode(stick, 0, 0, 0.8);
      group.add(stick);
    }

    // 4. Faceted D-Pad & ABXY Buttons
    const dpad = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.1, 8), darkAlloyMat);
    dpad.rotation.x = Math.PI / 2 - 0.35;
    dpad.position.set(-0.48, -0.22, 0.24);
    tagExplode(dpad, 0, 0, 0.55);
    group.add(dpad);

    const btnOffsets: [number, number][] = [
      [0.62, 0.26],
      [0.78, 0.12],
      [0.62, -0.02],
      [0.46, 0.12],
    ];
    for (const [bx, by] of btnOffsets) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.1, 18), accentVioletMat);
      btn.rotation.x = Math.PI / 2 - 0.35;
      btn.position.set(bx, by, 0.29);
      tagExplode(btn, 0, 0, 0.65);
      group.add(btn);
    }
  } else if (modelType === 'smarthome') {
    // 1. Anodized Cylindrical Body
    const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.0, 2.15, 48), frameMat);
    cylinder.castShadow = true;
    tagExplode(cylinder, 0, 0, 0);
    group.add(cylinder);

    // 2. Internal Acoustic Waveguide & Subwoofer (visible when exploded)
    const sub = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.4, 32), darkAlloyMat);
    tagExplode(sub, 0, 0.45, 0);
    group.add(sub);

    const copperDriver = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.08, 16, 40), copperCoilMat);
    copperDriver.rotation.x = Math.PI / 2;
    copperDriver.position.y = 0.2;
    tagExplode(copperDriver, 0, 0.95, 0);
    group.add(copperDriver);

    // 3. Machined Acoustic Top Grille
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.08, 48), darkAlloyMat);
    topCap.position.y = 1.1;
    tagExplode(topCap, 0, 1.35, 0);
    group.add(topCap);

    // 4. Ambient Cyan Halo Base Ring
    const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.98, 0.045, 16, 48), accentCyanMat);
    haloRing.rotation.x = Math.PI / 2;
    haloRing.position.y = -0.96;
    tagExplode(haloRing, 0, -0.45, 0);
    group.add(haloRing);

    // 5. Weighted Rubber Isolation Foot
    const baseFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.9, 0.14, 48), mattePolymerMat);
    baseFoot.position.y = -1.1;
    tagExplode(baseFoot, 0, -0.8, 0);
    group.add(baseFoot);
  } else if (modelType === 'keyboard') {
    // 1. CNC Aluminum Unibody Frame
    const deckGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(3.1, 1.35, 0.1), {
      depth: 0.22,
      bevelEnabled: true,
      bevelSize: 0.03,
      bevelThickness: 0.03,
    });
    deckGeo.center();
    const deck = new THREE.Mesh(deckGeo, frameMat);
    deck.rotation.x = -0.95;
    deck.castShadow = true;
    tagExplode(deck, 0, -0.25, 0);
    group.add(deck);

    // 2. Instanced Keycap Matrix (60 keys via InstancedMesh!)
    const keyGeo = new THREE.BoxGeometry(0.19, 0.19, 0.11);
    const keyMat = new THREE.MeshStandardMaterial({ color: 0x1e222e, roughness: 0.55, metalness: 0.15 });
    const cols = 12;
    const rows = 5;
    const keyInst = new THREE.InstancedMesh(keyGeo, keyMat, cols * rows);
    const dummy = new THREE.Object3D();
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const kx = -1.24 + c * 0.22;
        const ky = 0.44 - r * 0.22;
        dummy.position.set(kx, ky, 0.15);
        dummy.updateMatrix();
        keyInst.setMatrixAt(idx++, dummy.matrix);
      }
    }
    keyInst.instanceMatrix.needsUpdate = true;
    keyInst.computeBoundingSphere();
    keyInst.rotation.x = -0.95;
    keyInst.position.set(0, 0.06, 0.08);
    tagExplode(keyInst, 0, 0.48, 0.25);
    group.add(keyInst);

    // 3. Machined Brass/Violet Rotary Volume Encoder
    const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 28), accentVioletMat);
    knob.rotation.x = Math.PI / 2 - 0.95;
    knob.position.set(1.26, 0.44, -0.28);
    tagExplode(knob, 0.35, 0.75, 0.2);
    group.add(knob);
  } else {
    // 'powerbank' / GaN Telemetry Core
    // 1. Brushed Aluminum Enclosure
    const bodyGeo = new THREE.ExtrudeGeometry(createRoundedRectShape(1.38, 2.38, 0.16), {
      depth: 0.52,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.04,
      bevelSegments: 3,
    });
    bodyGeo.center();
    const body = new THREE.Mesh(bodyGeo, frameMat);
    body.castShadow = true;
    tagExplode(body, 0, 0, 0);
    group.add(body);

    // 2. Internal Graphene Battery Cells (revealed on explode)
    for (const offset of [-0.3, 0.3]) {
      const cell = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.9, 24), copperCoilMat);
      cell.position.set(offset, 0, 0);
      tagExplode(cell, offset * 1.4, 0, -0.65);
      group.add(cell);
    }

    // 3. OLED Wattage Telemetry Screen
    const oledTex = createPowerReadoutTexture(maxAnisotropy);
    const oled = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.55),
      new THREE.MeshStandardMaterial({
        map: oledTex,
        emissiveMap: oledTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.8,
        roughness: 0.15,
      })
    );
    oled.position.set(0, 0.45, 0.305);
    tagExplode(oled, 0, 0, 0.6);
    group.add(oled);

    // 4. Sapphire Window Cover
    const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 0.62), sapphireGlassMat);
    windowGlass.position.set(0, 0.45, 0.32);
    windowGlass.renderOrder = 2;
    tagExplode(windowGlass, 0, 0, 0.95);
    group.add(windowGlass);

    // 5. Dual USB-C PD Ports on Top Cap
    for (const px of [-0.26, 0.26]) {
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.1), accentCyanMat);
      port.position.set(px, 1.24, 0);
      tagExplode(port, 0, 0.55, 0);
      group.add(port);
    }
  }

  return { group, primaryMaterials };
}
