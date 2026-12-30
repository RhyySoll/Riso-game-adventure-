import * as THREE from 'three';
import { TextureBundle } from './textures';
import { PowerAbility, TrapDef, WorldId } from './types';

export interface RisoRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  bodyMesh: THREE.Mesh;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftLid: THREE.Mesh;
  rightLid: THREE.Mesh;
  mayoTop: THREE.Group;
  chocoTop: THREE.Group;
  shieldBubble: THREE.Mesh;
  chocoAura: THREE.Group;
  inhaleVortex: THREE.Group;
  goldMat: THREE.MeshStandardMaterial;
  chocoMat: THREE.MeshStandardMaterial;
  setChocolateForm: (active: boolean) => void;
  setPowerForm: (ability: PowerAbility) => void;
  setInhaling: (active: boolean) => void;
  setShieldVisible: (visible: boolean) => void;
}

function createCuteRisoEyeTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const r = size * 0.45;

  // Soft white eye border / sclera
  ctx.fillStyle = '#fffdf8';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
  ctx.fill();

  // Outer thick warm dark-brown ring
  ctx.fillStyle = '#2d1208';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  // Inner deep-navy to bright turquoise-cyan iris gradient
  const grad = ctx.createLinearGradient(cx, cy - r * 0.85, cx, cy + r * 0.92);
  grad.addColorStop(0, '#0c1c28');
  grad.addColorStop(0.38, '#0c2f40');
  grad.addColorStop(0.68, '#0d7e94');
  grad.addColorStop(0.92, '#3ad6e8');
  grad.addColorStop(1, '#8cf2fc');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.fill();

  // Bright cyan lower crescent glow
  ctx.fillStyle = 'rgba(130, 245, 255, 0.72)';
  ctx.beginPath();
  ctx.ellipse(cx, cy + r * 0.56, r * 0.56, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Big glossy dark pupil center
  ctx.fillStyle = '#0c1014';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.05, r * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Upper-left large anime sparkle highlight
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.34, cy - r * 0.3, r * 0.24, r * 0.26, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Lower-right medium sparkle
  ctx.fillStyle = '#e6fdff';
  ctx.beginPath();
  ctx.arc(cx + r * 0.36, cy + r * 0.32, r * 0.13, 0, Math.PI * 2);
  ctx.fill();

  // Tiny upper-right twinkle
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(cx + r * 0.34, cy - r * 0.36, r * 0.07, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createScallopedRectShape(
  width: number,
  height: number,
  cornerRadius: number,
  bumpsX: number,
  bumpsY: number,
  amp: number,
): THREE.Shape {
  const hw = width * 0.5;
  const hh = height * 0.5;
  const r = Math.min(cornerRadius, hw * 0.6, hh * 0.6);
  const pts: THREE.Vector2[] = [];

  const pushEdge = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    nx: number,
    ny: number,
    bumps: number,
  ) => {
    const steps = bumps * 4;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const wave = Math.sin(t * bumps * Math.PI) * amp;
      const offset = Math.abs(wave);
      pts.push(new THREE.Vector2(x0 + (x1 - x0) * t + nx * offset, y0 + (y1 - y0) * t + ny * offset));
    }
  };

  const pushArc = (cx: number, cy: number, a0: number, a1: number, segs = 6) => {
    for (let i = 1; i < segs; i++) {
      const a = a0 + (a1 - a0) * (i / segs);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cy + Math.sin(a) * r));
    }
  };

  // Bottom -> right -> top -> left (CCW)
  pushEdge(-hw + r, -hh, hw - r, -hh, 0, -1, bumpsX);
  pushArc(hw - r, -hh + r, -Math.PI * 0.5, 0);
  pushEdge(hw, -hh + r, hw, hh - r, 1, 0, bumpsY);
  pushArc(hw - r, hh - r, 0, Math.PI * 0.5);
  pushEdge(hw - r, hh, -hw + r, hh, 0, 1, bumpsX);
  pushArc(-hw + r, hh - r, Math.PI * 0.5, Math.PI);
  pushEdge(-hw, hh - r, -hw, -hh + r, -1, 0, bumpsY);
  pushArc(-hw + r, -hh + r, Math.PI, Math.PI * 1.5);

  const shape = new THREE.Shape();
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    shape.lineTo(pts[i].x, pts[i].y);
  }
  shape.closePath();
  return shape;
}

function addOutline(
  mesh: THREE.Mesh,
  outlineMat: THREE.Material,
  scale = 1.045,
): THREE.Mesh {
  const out = new THREE.Mesh(mesh.geometry, outlineMat);
  out.scale.setScalar(scale);
  out.position.copy(mesh.position);
  out.rotation.copy(mesh.rotation);
  mesh.parent?.add(out);
  return out;
}

export function createRisoRig(tex: TextureBundle): RisoRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.92;
  root.add(bodyPivot);

  const outlineMat = new THREE.MeshBasicMaterial({
    color: 0x45180b,
    side: THREE.BackSide,
  });

  // Golden-amber crispy outer crust matching the attached mascot illustration
  const goldMat = new THREE.MeshStandardMaterial({
    map: tex.crispyGoldMap,
    bumpMap: tex.crispyGoldBump,
    bumpScale: 0.055,
    roughness: 0.72,
    metalness: 0.02,
    color: 0xffc83b,
    emissive: 0xb85a08,
    emissiveIntensity: 0.14,
  });

  const chocoMat = new THREE.MeshStandardMaterial({
    map: tex.crispyChocoMap,
    bumpMap: tex.crispyChocoBump,
    bumpScale: 0.065,
    roughness: 0.56,
    metalness: 0.08,
    emissive: 0x3b1808,
    emissiveIntensity: 0.42,
  });

  const mayoFillMat = new THREE.MeshPhysicalMaterial({
    color: 0xfffef8,
    roughness: 0.18,
    metalness: 0.0,
    clearcoat: 0.75,
    clearcoatRoughness: 0.16,
  });

  const chocoFillMat = new THREE.MeshPhysicalMaterial({
    color: 0x5c2d16,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.85,
  });

  // Scalloped crispy pillowy rectangle geometry (front & back sandwich slabs!)
  const slabShape = createScallopedRectShape(1.02, 1.24, 0.24, 8, 10, 0.032);
  const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 4,
  });
  slabGeo.center();

  // Front crispy golden slab
  const bodyMesh = new THREE.Mesh(slabGeo, goldMat);
  bodyMesh.position.z = 0.2;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  bodyPivot.add(bodyMesh);
  addOutline(bodyMesh, outlineMat, 1.045);

  // Back crispy golden slab
  const backSlab = new THREE.Mesh(slabGeo, goldMat);
  backSlab.position.z = -0.2;
  backSlab.castShadow = true;
  backSlab.receiveShadow = true;
  bodyPivot.add(backSlab);
  addOutline(backSlab, outlineMat, 1.045);

  // Creamy white mayo filling sandwiched between the two crispy slabs
  const fillShape = createScallopedRectShape(0.98, 1.18, 0.22, 4, 4, 0.008);
  const fillGeo = new THREE.ExtrudeGeometry(fillShape, {
    depth: 0.24,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.055,
    bevelSegments: 3,
  });
  fillGeo.center();
  const mayoCenterFill = new THREE.Mesh(fillGeo, mayoFillMat);
  mayoCenterFill.position.z = 0;
  mayoCenterFill.castShadow = true;
  bodyPivot.add(mayoCenterFill);

  // Cute raised crispy pale-yellow panko crumbs on front face (just like the reference art!)
  const crumbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3a8,
    roughness: 0.65,
    metalness: 0.0,
  });
  const chocoCrumbMat = new THREE.MeshStandardMaterial({
    color: 0xc27b48,
    roughness: 0.5,
  });
  const crumbGeo = new THREE.SphereGeometry(0.036, 7, 6);
  const crumbSpots: Array<[number, number, number]> = [
    [-0.32, 0.52, 1.1], [-0.18, 0.56, 0.9], [-0.04, 0.55, 1.2], [0.12, 0.57, 1.0],
    [0.28, 0.52, 1.15], [0.39, 0.44, 0.95], [-0.41, 0.4, 1.0], [-0.42, 0.26, 0.8],
    [0.42, 0.28, 0.85], [-0.4, 0.14, 0.9], [0.41, -0.06, 0.95], [-0.36, -0.26, 1.1],
    [-0.24, -0.4, 1.2], [-0.1, -0.44, 0.95], [0.06, -0.46, 1.15], [0.22, -0.42, 1.2],
    [0.36, -0.34, 1.05], [-0.41, -0.42, 1.0], [0.42, -0.2, 0.9], [-0.28, 0.44, 0.8],
    [0.18, 0.46, 0.85], [-0.14, -0.32, 0.85], [0.28, -0.24, 0.9],
  ];
  const crumbsGroup = new THREE.Group();
  const crumbMeshes: THREE.Mesh[] = [];
  for (const [cx, cy, cs] of crumbSpots) {
    const cm = new THREE.Mesh(crumbGeo, crumbMat);
    cm.position.set(cx, cy, 0.345);
    cm.scale.set(cs * 1.15, cs * 0.85, cs * 0.55);
    crumbsGroup.add(cm);
    crumbMeshes.push(cm);
  }
  bodyPivot.add(crumbsGroup);

  // Whipped creamy mayo soft-serve swirl topping on top
  const mayoTop = new THREE.Group();
  mayoTop.position.set(0, 0.69, 0.04);

  const swirlBase = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.115, 10, 22), mayoFillMat);
  swirlBase.rotation.x = Math.PI * 0.5;
  swirlBase.scale.set(1.25, 0.9, 1.0);
  swirlBase.castShadow = true;
  mayoTop.add(swirlBase);
  addOutline(swirlBase, outlineMat, 1.07);

  const swirlMid = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.095, 10, 20), mayoFillMat);
  swirlMid.rotation.set(Math.PI * 0.52, 0.12, 0);
  swirlMid.position.set(0.01, 0.12, 0.01);
  swirlMid.scale.set(1.18, 0.88, 1.0);
  mayoTop.add(swirlMid);
  addOutline(swirlMid, outlineMat, 1.07);

  const swirlPeak = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.28, 12), mayoFillMat);
  swirlPeak.position.set(-0.02, 0.28, 0);
  swirlPeak.rotation.z = -0.32;
  swirlPeak.castShadow = true;
  mayoTop.add(swirlPeak);
  addOutline(swirlPeak, outlineMat, 1.08);
  bodyPivot.add(mayoTop);

  // Chocolate swirl topping (for Chocolate Blast mode!)
  const chocoDrizzleMat = new THREE.MeshPhysicalMaterial({
    color: 0x3b1a0c,
    roughness: 0.14,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    emissive: 0x240c02,
    emissiveIntensity: 0.35,
  });
  const chocoTop = mayoTop.clone();
  chocoTop.traverse((obj) => {
    const m = obj as THREE.Mesh;
    if (m.isMesh && m.material !== outlineMat) {
      m.material = chocoDrizzleMat;
    }
  });
  chocoTop.visible = false;
  const sprinkleGeo = new THREE.BoxGeometry(0.085, 0.036, 0.036);
  const sprinkleMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sp = new THREE.Mesh(sprinkleGeo, sprinkleMat);
    sp.position.set(Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.16);
    sp.rotation.set(a, a * 0.5, 0.4);
    chocoTop.add(sp);
  }
  bodyPivot.add(chocoTop);

  // Big glossy teal/cyan anime eyes facing +Z
  const eyeTex = createCuteRisoEyeTexture();
  const eyeMat = new THREE.MeshBasicMaterial({ map: eyeTex, transparent: true });
  const darkBrownMat = new THREE.MeshStandardMaterial({ color: 0x2d1208, roughness: 0.45 });
  const cheekMat = new THREE.MeshBasicMaterial({ color: 0xf46874 });

  const makeEye = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.255, 0.11, 0.352);

    const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.38), eyeMat);
    g.add(disc);

    // Subtle cute outer eyelash flick
    const lash = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.02), darkBrownMat);
    lash.position.set(side * 0.175, 0.06, 0.005);
    lash.rotation.z = side * 0.42;
    g.add(lash);

    // Cute thick rounded eyebrow
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 8), darkBrownMat);
    brow.rotation.z = Math.PI * 0.5 + side * -0.28;
    brow.position.set(side * -0.02, 0.265, 0.01);
    g.add(brow);

    // Eyelid for blink animation
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.185, 16), goldMat);
    lid.position.set(0, 0, 0.012);
    lid.visible = false;
    g.add(lid);

    bodyPivot.add(g);
    return lid;
  };

  const leftLid = makeEye(-1);
  const rightLid = makeEye(1);

  // Cute coral-pink oval blushing cheeks
  const cheekGeo = new THREE.CircleGeometry(0.095, 14);
  cheekGeo.scale(1.38, 0.62, 1);
  const cheekL = new THREE.Mesh(cheekGeo, cheekMat);
  cheekL.position.set(-0.34, -0.105, 0.356);
  bodyPivot.add(cheekL);
  const cheekR = new THREE.Mesh(cheekGeo, cheekMat);
  cheekR.position.set(0.34, -0.105, 0.356);
  bodyPivot.add(cheekR);

  // Happy bold U-smile
  const smileGeo = new THREE.TorusGeometry(0.115, 0.026, 8, 18, Math.PI);
  const smile = new THREE.Mesh(smileGeo, darkBrownMat);
  smile.position.set(0, -0.015, 0.355);
  smile.rotation.z = Math.PI;
  bodyPivot.add(smile);

  // Kirby-style open round inhale mouth
  const inhaleMouth = new THREE.Group();
  inhaleMouth.position.set(0, -0.06, 0.36);
  const mouthOuter = new THREE.Mesh(
    new THREE.CircleGeometry(0.21, 18),
    new THREE.MeshBasicMaterial({ color: 0x3b0d0d }),
  );
  inhaleMouth.add(mouthOuter);
  const mouthInner = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 14),
    new THREE.MeshBasicMaterial({ color: 0xfb7185 }),
  );
  mouthInner.position.set(0, -0.06, 0.004);
  inhaleMouth.add(mouthInner);
  inhaleMouth.visible = false;
  bodyPivot.add(inhaleMouth);

  // Swirling inhale suction vortex cone extending forward in +X world space (attached on root so we control direction easily)
  const inhaleVortex = new THREE.Group();
  inhaleVortex.position.set(0, 0.9, 0.25);
  const coneMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const vortexCone = new THREE.Mesh(new THREE.ConeGeometry(1.45, 4.6, 18, 1, true), coneMat);
  vortexCone.rotation.z = Math.PI * 0.5;
  vortexCone.position.x = 2.65;
  inhaleVortex.add(vortexCone);
  const ringVortexMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.65,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  for (let i = 0; i < 3; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.45 + i * 0.36, 0.045, 6, 18), ringVortexMat);
    r.rotation.y = Math.PI * 0.5;
    r.position.x = 1.3 + i * 1.25;
    inhaleVortex.add(r);
  }
  inhaleVortex.visible = false;
  root.add(inhaleVortex);

  // Chubby stubby pure white arms sticking out from the mayo seam
  const whiteLimbMat = new THREE.MeshStandardMaterial({
    color: 0xfffef8,
    roughness: 0.42,
    metalness: 0.0,
  });
  const makeArm = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.56, -0.12, 0.02);
    const arm = new THREE.Mesh(new THREE.SphereGeometry(0.175, 14, 12), whiteLimbMat);
    arm.scale.set(1.22, 0.92, 0.85);
    arm.position.set(side * 0.12, -0.04, 0);
    arm.rotation.z = side * -0.45;
    arm.castShadow = true;
    g.add(arm);
    addOutline(arm, outlineMat, 1.09);
    bodyPivot.add(g);
    return g;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Chubby stubby pure white rounded feet/legs resting flush on y = 0
  const makeLeg = (side: number) => {
    const g = new THREE.Group();
    g.position.set(side * 0.245, 0.28, 0.02);
    const leg = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 12), whiteLimbMat);
    leg.scale.set(0.95, 1.05, 0.92);
    leg.position.set(side * 0.02, -0.11, 0);
    leg.rotation.z = side * 0.16;
    leg.castShadow = true;
    g.add(leg);
    addOutline(leg, outlineMat, 1.09);
    root.add(g);
    return g;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  // Mayo Shield glossy bubble
  const shieldBubble = new THREE.Mesh(
    new THREE.SphereGeometry(1.16, 22, 16),
    new THREE.MeshPhysicalMaterial({
      color: 0xfffef5,
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      emissive: 0xffeeb5,
      emissiveIntensity: 0.25,
      depthWrite: false,
    }),
  );
  shieldBubble.position.y = 0.96;
  shieldBubble.visible = false;
  root.add(shieldBubble);

  // Chocolate Blast orbiting aura
  const chocoAura = new THREE.Group();
  chocoAura.position.y = 0.96;
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xd97706,
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const auraRing = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.045, 8, 28), ringMat);
  auraRing.rotation.x = Math.PI * 0.42;
  chocoAura.add(auraRing);

  const orbGeo = new THREE.SphereGeometry(0.14, 10, 8);
  const orbMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.2,
    emissive: 0x92400e,
    emissiveIntensity: 0.65,
  });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const orb = new THREE.Mesh(orbGeo, orbMat);
    orb.position.set(Math.cos(a) * 1.04, Math.sin(a) * 0.14, Math.sin(a) * 1.04);
    chocoAura.add(orb);
  }
  chocoAura.visible = false;
  root.add(chocoAura);

  const spicyMat = new THREE.MeshStandardMaterial({
    map: tex.crispyGoldMap,
    bumpMap: tex.crispyGoldBump,
    bumpScale: 0.06,
    roughness: 0.6,
    color: 0xff7847,
    emissive: 0xb91c1c,
    emissiveIntensity: 0.32,
  });

  const sparkMat = new THREE.MeshStandardMaterial({
    map: tex.crispyGoldMap,
    bumpMap: tex.crispyGoldBump,
    bumpScale: 0.055,
    roughness: 0.45,
    color: 0xffe478,
    emissive: 0x0284c7,
    emissiveIntensity: 0.35,
  });

  const setPowerForm = (ability: PowerAbility) => {
    const bodyMat =
      ability === 'choco'
        ? chocoMat
        : ability === 'spicy' || ability === 'inferno'
          ? spicyMat
          : ability === 'spark'
            ? sparkMat
            : goldMat;
    bodyMesh.material = bodyMat;
    backSlab.material = bodyMat;
    leftLid.material = bodyMat;
    rightLid.material = bodyMat;
    mayoCenterFill.material = ability === 'choco' ? chocoFillMat : mayoFillMat;
    crumbMeshes.forEach((cm) => {
      cm.material = ability === 'choco' ? chocoCrumbMat : crumbMat;
    });
    mayoTop.visible = ability !== 'choco';
    chocoTop.visible = ability === 'choco';

    if (ability === 'none') {
      chocoAura.visible = false;
    } else {
      chocoAura.visible = true;
      const ringCol =
        ability === 'choco'
          ? 0xd97706
          : ability === 'spicy'
            ? 0xef4444
            : ability === 'inferno'
              ? 0xf97316
              : 0x38bdf8;
      ringMat.color.setHex(ringCol);
      orbMat.emissive.setHex(ringCol);
    }
  };

  const setChocolateForm = (active: boolean) => {
    setPowerForm(active ? 'choco' : 'none');
  };

  const setInhaling = (active: boolean) => {
    smile.visible = !active;
    inhaleMouth.visible = active;
    inhaleVortex.visible = active;
  };

  const setShieldVisible = (visible: boolean) => {
    shieldBubble.visible = visible;
  };

  return {
    root,
    bodyPivot,
    bodyMesh,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    leftLid,
    rightLid,
    mayoTop,
    chocoTop,
    shieldBubble,
    chocoAura,
    inhaleVortex,
    goldMat,
    chocoMat,
    setChocolateForm,
    setPowerForm,
    setInhaling,
    setShieldVisible,
  };
}

export function createEnemyMesh(
  kind: 'chili' | 'cocoa-slime' | 'ember-chili' | 'snack-bot' | 'bee' | 'butterfly',
  _tex: TextureBundle,
): THREE.Group {
  const g = new THREE.Group();
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.15 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });

  if (kind === 'chili' || kind === 'ember-chili') {
    const isEmber = kind === 'ember-chili';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isEmber ? 0x991b1b : 0xef4444,
      roughness: isEmber ? 0.28 : 0.22,
      metalness: 0.05,
      emissive: isEmber ? 0xff4500 : 0x450a0a,
      emissiveIntensity: isEmber ? 0.45 : 0.12,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 0.48, 8, 14), bodyMat);
    body.position.y = 0.72;
    body.rotation.z = 0.15;
    body.castShadow = true;
    g.add(body);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.42, 10), bodyMat);
    tip.position.set(0.14, 1.18, 0);
    tip.rotation.z = -0.35;
    g.add(tip);

    // Green stem cap
    const stemMat = new THREE.MeshStandardMaterial({ color: isEmber ? 0x3f6212 : 0x16a34a, roughness: 0.65 });
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 0.16, 8), stemMat);
    cap.position.set(0.06, 1.24, 0);
    g.add(cap);
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 6), stemMat);
    stem.position.set(0.1, 1.44, 0);
    stem.rotation.z = -0.35;
    g.add(stem);

    // Angry eyes
    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeWhite);
      ew.position.set(s * 0.16, 0.8, 0.38);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), pupil);
      ep.position.set(s * 0.16, 0.78, 0.46);
      g.add(ep);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.055, 0.06), pupil);
      brow.position.set(s * 0.16, 0.93, 0.42);
      brow.rotation.z = s * -0.45;
      g.add(brow);
    }

    // Feet
    const footMat = new THREE.MeshStandardMaterial({ color: 0x3b1d1d, roughness: 0.6 });
    for (const s of [-1, 1]) {
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.34), footMat);
      foot.position.set(s * 0.2, 0.08, 0.06);
      foot.castShadow = true;
      g.add(foot);
    }
  } else if (kind === 'cocoa-slime') {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x5c2d16,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.68), mat);
    dome.position.y = 0.24;
    dome.scale.set(1.12, 1.05, 0.96);
    dome.castShadow = true;
    g.add(dome);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.64, 0.26, 14), mat);
    skirt.position.y = 0.13;
    g.add(skirt);

    // Colorful sprinkles
    const colors = [0xfde047, 0xf472b6, 0x38bdf8, 0x4ade80];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.045, 0.045),
        new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.3 }),
      );
      sp.position.set(Math.cos(a) * 0.36, 0.68, Math.sin(a) * 0.32);
      sp.rotation.set(0.3, a, 0.4);
      g.add(sp);
    }

    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), eyeWhite);
      ew.position.set(s * 0.2, 0.48, 0.48);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), pupil);
      ep.position.set(s * 0.2, 0.47, 0.58);
      g.add(ep);
    }
  } else if (kind === 'bee') {
    // Plump buzzing honey bee with stripes, stinger, and flapping translucent wings
    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.42 });
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 12), yellowMat);
    body.scale.set(0.95, 0.92, 1.32);
    body.position.y = 0.62;
    body.castShadow = true;
    g.add(body);

    for (const zOff of [-0.22, 0.08, 0.32]) {
      const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.42 - Math.abs(zOff) * 0.22, 0.075, 8, 16), blackMat);
      stripe.position.set(0, 0.62, zOff);
      g.add(stripe);
    }

    const stinger = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 8), blackMat);
    stinger.rotation.x = -Math.PI * 0.5;
    stinger.position.set(0, 0.56, -0.7);
    g.add(stinger);

    // Cute grumpy eyes facing +Z
    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), eyeWhite);
      ew.position.set(s * 0.19, 0.68, 0.5);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), pupil);
      ep.position.set(s * 0.19, 0.66, 0.59);
      g.add(ep);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.05, 0.05), blackMat);
      brow.position.set(s * 0.19, 0.81, 0.53);
      brow.rotation.z = s * -0.38;
      g.add(brow);

      // Antennae
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), blackMat);
      ant.position.set(s * 0.16, 1.05, 0.36);
      ant.rotation.x = 0.45;
      ant.rotation.z = s * -0.25;
      g.add(ant);
    }

    const wingMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.72,
      roughness: 0.12,
      side: THREE.DoubleSide,
    });
    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.name = s < 0 ? 'leftWing' : 'rightWing';
      pivot.position.set(s * 0.22, 0.94, -0.02);
      const wing = new THREE.Mesh(new THREE.SphereGeometry(0.36, 10, 8), wingMat);
      wing.scale.set(1.25, 0.14, 0.72);
      wing.position.set(s * 0.4, 0.05, -0.04);
      wing.rotation.y = s * -0.2;
      pivot.add(wing);
      g.add(pivot);
    }
  } else if (kind === 'butterfly') {
    // Colorful fluttering butterfly with dual-lobed iridescent wings
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x3b0764, roughness: 0.4 });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.52, 6, 10), bodyMat);
    body.rotation.x = Math.PI * 0.42;
    body.position.y = 0.62;
    body.castShadow = true;
    g.add(body);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), bodyMat);
    head.position.set(0, 0.76, 0.36);
    g.add(head);

    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 8), eyeWhite);
      ew.position.set(s * 0.09, 0.79, 0.49);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), pupil);
      ep.position.set(s * 0.09, 0.79, 0.54);
      g.add(ep);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), bodyMat);
      ant.position.set(s * 0.1, 1.0, 0.44);
      ant.rotation.x = 0.55;
      ant.rotation.z = s * -0.35;
      g.add(ant);
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 6, 6),
        new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.4 }),
      );
      tip.position.set(s * 0.16, 1.14, 0.54);
      g.add(tip);
    }

    const upperWingMat = new THREE.MeshStandardMaterial({
      color: 0xec4899,
      roughness: 0.28,
      emissive: 0x9d174d,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });
    const lowerWingMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.28,
      emissive: 0x0284c7,
      emissiveIntensity: 0.2,
      side: THREE.DoubleSide,
    });
    const dotMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    for (const s of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.name = s < 0 ? 'leftWing' : 'rightWing';
      pivot.position.set(s * 0.08, 0.68, 0.02);

      const upper = new THREE.Mesh(new THREE.CircleGeometry(0.46, 14), upperWingMat);
      upper.scale.set(1.22, 0.88, 1);
      upper.position.set(s * 0.52, 0.18, 0.06);
      upper.rotation.x = -Math.PI * 0.38;
      upper.rotation.z = s * 0.3;
      pivot.add(upper);

      const lower = new THREE.Mesh(new THREE.CircleGeometry(0.32, 12), lowerWingMat);
      lower.scale.set(1.05, 0.92, 1);
      lower.position.set(s * 0.38, -0.06, -0.22);
      lower.rotation.x = -Math.PI * 0.42;
      pivot.add(lower);

      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), dotMat);
      dot.scale.set(1, 0.3, 1);
      dot.position.set(s * 0.58, 0.22, 0.08);
      pivot.add(dot);

      g.add(pivot);
    }
  } else {
    // Snack Bot (World 4)
    const boxMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.38, metalness: 0.22 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.32, metalness: 0.4 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.78, 0.72), boxMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    g.add(chassis);

    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.28, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.5 }),
    );
    visor.position.set(0, 0.62, 0.34);
    g.add(visor);

    for (const s of [-1, 1]) {
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a }),
      );
      led.position.set(s * 0.18, 0.62, 0.4);
      g.add(led);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.16, 12), trimMat);
      wheel.rotation.x = Math.PI * 0.5;
      wheel.position.set(s * 0.28, 0.17, 0);
      wheel.castShadow = true;
      g.add(wheel);
    }
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 6), trimMat);
    ant.position.y = 1.1;
    g.add(ant);
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e }),
    );
    bulb.position.y = 1.3;
    g.add(bulb);
  }

  return g;
}

export function createBossRig(worldId: WorldId, tex: TextureBundle): THREE.Group {
  const g = new THREE.Group();
  const eyeWhite = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12 });
  const pupil = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.1 });
  const goldTrim = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.26, metalness: 0.72 });

  if (worldId === 'risol-village') {
    // Penjaga Gerbang Risol
    const bodyMat = new THREE.MeshStandardMaterial({
      map: tex.crispyGoldMap,
      bumpMap: tex.crispyGoldBump,
      bumpScale: 0.12,
      roughness: 0.85,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.15, 0.9, 12, 20), bodyMat);
    body.position.y = 1.7;
    body.scale.set(1.15, 1.0, 0.9);
    body.castShadow = true;
    g.add(body);

    const armorBand = new THREE.Mesh(new THREE.TorusGeometry(1.22, 0.16, 10, 24), goldTrim);
    armorBand.rotation.x = Math.PI * 0.5;
    armorBand.position.y = 1.4;
    g.add(armorBand);

    // Crown crest
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.58, 0.55, 6), goldTrim);
    crown.position.y = 3.25;
    crown.castShadow = true;
    g.add(crown);

    // Shield spatula
    const spatula = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 1.7, 1.15),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.8 }),
    );
    spatula.position.set(1.42, 1.6, 0.3);
    spatula.rotation.z = -0.18;
    spatula.castShadow = true;
    g.add(spatula);

    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.26, 10, 10), eyeWhite);
      ew.position.set(s * 0.42, 2.1, 0.95);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), pupil);
      ep.position.set(s * 0.42, 2.08, 1.18);
      g.add(ep);
      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.14), pupil);
      brow.position.set(s * 0.42, 2.42, 1.04);
      brow.rotation.z = s * -0.35;
      g.add(brow);

      const foot = new THREE.Mesh(
        new THREE.BoxGeometry(0.6, 0.42, 0.85),
        new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55 }),
      );
      foot.position.set(s * 0.55, 0.21, 0.12);
      foot.castShadow = true;
      g.add(foot);
    }
  } else if (worldId === 'chocolate-kingdom') {
    // Chocolate Golem
    const choco = new THREE.MeshStandardMaterial({
      color: 0x4b2414,
      roughness: 0.28,
      metalness: 0.08,
    });
    const wafer = new THREE.MeshStandardMaterial({
      map: tex.waferMap,
      bumpMap: tex.waferBump,
      bumpScale: 0.08,
      roughness: 0.72,
    });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(2.3, 2.2, 1.6), choco);
    torso.position.y = 1.85;
    torso.castShadow = true;
    g.add(torso);

    const chestBand = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.55, 1.7), wafer);
    chestBand.position.y = 1.65;
    g.add(chestBand);

    const head = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.1, 1.3), choco);
    head.position.y = 3.35;
    head.castShadow = true;
    g.add(head);

    for (const s of [-1, 1]) {
      const fist = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.95, 0.9), wafer);
      fist.position.set(s * 1.68, 1.7, 0.25);
      fist.castShadow = true;
      g.add(fist);

      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.2, 0.12),
        new THREE.MeshBasicMaterial({ color: 0xfde047 }),
      );
      eye.position.set(s * 0.36, 3.35, 0.66);
      g.add(eye);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.78, 0.9), choco);
      leg.position.set(s * 0.65, 0.39, 0);
      leg.castShadow = true;
      g.add(leg);
    }
  } else if (worldId === 'chili-mountain') {
    // Raja Cabai
    const chiliMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.22,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.45,
    });
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 1.3, 12, 18), chiliMat);
    body.position.y = 1.95;
    body.castShadow = true;
    g.add(body);

    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(2.3, 2.2, 0.22),
      new THREE.MeshStandardMaterial({ color: 0x450a0a, roughness: 0.78 }),
    );
    cape.position.set(0, 1.65, -0.95);
    cape.rotation.x = 0.22;
    g.add(cape);

    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.95, 1.0, 5), goldTrim);
    crown.position.y = 3.65;
    crown.castShadow = true;
    g.add(crown);

    for (const s of [-1, 1]) {
      const ew = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      ew.position.set(s * 0.38, 2.4, 0.92);
      g.add(ew);
      const ep = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), pupil);
      ep.position.set(s * 0.38, 2.4, 1.12);
      g.add(ep);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.4, 0.8), goldTrim);
      foot.position.set(s * 0.5, 0.2, 0.1);
      g.add(foot);
    }
  } else {
    // Chef Megabox (World 4)
    const hullMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.35 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35, metalness: 0.25 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 1.7), hullMat);
    body.position.y = 1.75;
    body.castShadow = true;
    g.add(body);

    // Giant white chef toque hat
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55 });
    const hatBand = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.48, 16), hatMat);
    hatBand.position.y = 3.0;
    g.add(hatBand);
    const hatPuff = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), hatMat);
    hatPuff.scale.set(1.1, 0.65, 1.0);
    hatPuff.position.y = 3.45;
    g.add(hatPuff);

    // Visor
    const visor = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 0.56, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.12, metalness: 0.6 }),
    );
    visor.position.set(0, 2.0, 0.86);
    g.add(visor);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(
        new THREE.BoxGeometry(0.38, 0.22, 0.1),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
      );
      eye.position.set(s * 0.42, 2.0, 0.94);
      g.add(eye);
      const cannon = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 1.15, 12), trimMat);
      cannon.rotation.x = Math.PI * 0.5;
      cannon.position.set(s * 1.55, 1.7, 0.35);
      cannon.castShadow = true;
      g.add(cannon);
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.42, 14), goldTrim);
      wheel.rotation.x = Math.PI * 0.5;
      wheel.position.set(s * 0.72, 0.45, 0);
      g.add(wheel);
    }
  }

  return g;
}

export function createPickupMesh(
  kind: 'coin' | 'star' | 'shield' | 'choco' | 'mushroom' | 'chest',
  tex: TextureBundle,
): THREE.Group {
  const g = new THREE.Group();

  if (kind === 'coin') {
    // Crispy golden ring jajanan coin
    const mat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.24,
      metalness: 0.72,
      emissive: 0x92400e,
      emissiveIntensity: 0.22,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.11, 10, 20), mat);
    ring.castShadow = true;
    g.add(ring);
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.12, 12),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.2, metalness: 0.55 }),
    );
    core.rotation.x = Math.PI * 0.5;
    g.add(core);
  } else if (kind === 'star') {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xffe14d,
      roughness: 0.18,
      metalness: 0.65,
      emissive: 0xd97706,
      emissiveIntensity: 0.48,
    });
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.62;
    const innerR = 0.27;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI * 0.5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelSize: 0.05,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
    geo.center();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    g.add(mesh);
  } else if (kind === 'shield') {
    // Creamy glossy mayo shield pearl + halo
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xfffef7,
      roughness: 0.1,
      clearcoat: 1.0,
      emissive: 0xfde68a,
      emissiveIntensity: 0.28,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 12), mat);
    orb.castShadow = true;
    g.add(orb);
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.62, 0.055, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, emissive: 0x0284c7, emissiveIntensity: 0.4 }),
    );
    halo.rotation.x = Math.PI * 0.35;
    g.add(halo);
  } else if (kind === 'choco') {
    // Chocolate Blast iconic orb!
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0x451a03,
      roughness: 0.14,
      clearcoat: 1.0,
      emissive: 0xb45309,
      emissiveIntensity: 0.5,
    });
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), mat);
    orb.castShadow = true;
    g.add(orb);
    const swirl = new THREE.Mesh(
      new THREE.TorusGeometry(0.66, 0.065, 8, 22),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.22, metalness: 0.6, emissive: 0xd97706, emissiveIntensity: 0.4 }),
    );
    swirl.rotation.set(0.5, 0.2, 0.3);
    g.add(swirl);
  } else if (kind === 'mushroom') {
    // Super Mario-style glossy red & white polka-dot growth mushroom!
    const stemMat = new THREE.MeshStandardMaterial({ color: 0xfff5d6, roughness: 0.55 });
    const capMat = new THREE.MeshPhysicalMaterial({
      color: 0xe11d48,
      roughness: 0.16,
      clearcoat: 0.9,
      clearcoatRoughness: 0.12,
      emissive: 0x881337,
      emissiveIntensity: 0.24,
    });
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.3 });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x1c1917 });

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 0.48, 12), stemMat);
    stem.position.y = -0.18;
    stem.castShadow = true;
    g.add(stem);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.085, 4, 6), eyeMat);
      eye.position.set(s * 0.1, -0.14, 0.3);
      g.add(eye);
    }

    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.56, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      capMat,
    );
    cap.position.y = 0.02;
    cap.scale.set(1.08, 0.95, 1.08);
    cap.castShadow = true;
    g.add(cap);

    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.56, 0.12, 16), stemMat);
    rim.position.y = -0.02;
    g.add(rim);

    // Classic cream polka dots around cap
    const spots: [number, number, number][] = [
      [0, 0.5, 0],
      [0.38, 0.28, 0.25],
      [-0.38, 0.28, 0.25],
      [0.34, 0.28, -0.28],
      [-0.34, 0.28, -0.28],
      [0, 0.26, 0.46],
    ];
    for (const [sx, sy, sz] of spots) {
      const sp = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), spotMat);
      sp.position.set(sx, sy, sz);
      sp.scale.set(1, 0.65, 1);
      g.add(sp);
    }

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.05, 8, 22),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 }),
    );
    halo.rotation.x = Math.PI * 0.5;
    halo.position.y = -0.36;
    g.add(halo);
  } else {
    // Secret Recipe Chest
    const woodMat = new THREE.MeshStandardMaterial({ map: tex.woodMap, roughness: 0.72 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.28, metalness: 0.72 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.76, 0.92), woodMat);
    base.position.y = 0.38;
    base.castShadow = true;
    g.add(base);
    const lidPivot = new THREE.Group();
    lidPivot.name = 'chestLid';
    lidPivot.position.set(0, 0.76, -0.46);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.36, 0.96), woodMat);
    lid.position.set(0, 0.18, 0.46);
    lid.castShadow = true;
    lidPivot.add(lid);
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.12), trimMat);
    latch.position.set(0, 0.04, 0.94);
    lidPivot.add(latch);
    g.add(lidPivot);
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.12, 0.96), trimMat);
    band.position.y = 0.72;
    g.add(band);
  }

  return g;
}

export function createSpringPad(): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.86, 0.96, 0.24, 16),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.6 }),
  );
  base.position.y = 0.12;
  g.add(base);
  const coil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.74, 0.28, 16),
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.35 }),
  );
  coil.position.y = 0.36;
  coil.name = 'springCoil';
  g.add(coil);
  const cushion = new THREE.Mesh(
    new THREE.CylinderGeometry(0.82, 0.82, 0.22, 16),
    new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.35, emissive: 0xfde68a, emissiveIntensity: 0.18 }),
  );
  cushion.position.y = 0.58;
  cushion.name = 'springTop';
  cushion.castShadow = true;
  g.add(cushion);
  return g;
}

export function createCheckpointFlag(): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.1, 3.4, 8),
    new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.75 }),
  );
  pole.position.y = 1.7;
  pole.castShadow = true;
  g.add(pole);

  const pennant = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.72, 0.08),
    new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 }),
  );
  pennant.position.set(0.7, 2.95, 0);
  pennant.name = 'flagBanner';
  pennant.castShadow = true;
  g.add(pennant);

  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.7 }),
  );
  knob.position.y = 3.48;
  g.add(knob);
  return g;
}

export function createWorldScenery(
  worldId: WorldId,
  length: number,
  tex: TextureBundle,
): { group: THREE.Group; animatedClouds: THREE.Group[] } {
  const group = new THREE.Group();
  const animatedClouds: THREE.Group[] = [];

  // Clouds floating high across every world
  const cloudMat = new THREE.MeshStandardMaterial({
    color: worldId === 'chili-mountain' ? 0xfdba74 : worldId === 'jajanan-city' ? 0xfef3c7 : 0xffffff,
    roughness: 0.9,
    transparent: true,
    opacity: worldId === 'jajanan-city' ? 0.55 : 0.92,
  });
  for (let x = -12; x < length + 36; x += 15) {
    const cloud = new THREE.Group();
    const s = 0.8 + ((x * 17) % 10) * 0.07;
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), cloudMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.25, 10, 8), cloudMat);
    p2.position.set(-1.45, -0.35, 0);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), cloudMat);
    p3.position.set(1.45, -0.4, 0);
    cloud.add(p1, p2, p3);
    cloud.scale.set(s * 1.25, s * 0.72, s * 0.75);
    cloud.position.set(x, 12.5 + ((Math.abs(x) * 3) % 5), -14 - ((Math.abs(x) * 7) % 10));
    group.add(cloud);
    animatedClouds.push(cloud);
  }

  if (worldId === 'risol-village') {
    // Distant grassy/dough rolling hills
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x7cb342, roughness: 0.88 });
    const hillDark = new THREE.MeshStandardMaterial({ color: 0x558b2f, roughness: 0.92 });
    for (let x = -25; x < length + 45; x += 18) {
      const h = new THREE.Mesh(new THREE.SphereGeometry(9 + ((Math.abs(x) * 5) % 6), 14, 10), x % 36 === 0 ? hillMat : hillDark);
      h.scale.set(1.4, 0.75, 0.9);
      h.position.set(x, -4.5, -18 - ((Math.abs(x) * 3) % 8));
      group.add(h);
    }

    // Adorable food-box houses with striped awnings!
    const boxColors = [0xfff3c4, 0xffedd5, 0xe0f2fe, 0xfce7f3];
    for (let x = 2; x < length - 8; x += 14) {
      const house = new THREE.Group();
      const w = 4.6 + ((x * 3) % 2);
      const h = 4.2 + ((x * 5) % 2.4);
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, 3.6),
        new THREE.MeshStandardMaterial({ color: boxColors[Math.floor(x / 14) % boxColors.length], roughness: 0.78 }),
      );
      body.position.y = h * 0.5;
      house.add(body);

      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.65, 0.9, 4.1),
        new THREE.MeshStandardMaterial({ color: Math.floor(x / 14) % 2 === 0 ? 0xd97706 : 0xe11d48, roughness: 0.6 }),
      );
      roof.position.y = h + 0.4;
      house.add(roof);

      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(w * 0.85, 0.25, 1.3),
        new THREE.MeshStandardMaterial({
          map: Math.floor(x / 14) % 2 === 0 ? tex.awningRedWhite : tex.awningBlueCream,
          roughness: 0.65,
        }),
      );
      awning.position.set(0, 2.35, 2.1);
      awning.rotation.x = 0.4;
      house.add(awning);

      // Door & windows
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.05, 1.65, 0.14),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.65 }),
      );
      door.position.set(0, 0.82, 1.82);
      house.add(door);

      house.position.set(x, -1.2, -7.8 - ((x * 7) % 4));
      group.add(house);
    }

    // Lush puffy snack trees
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x8d5524, roughness: 0.85 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4caf50, roughness: 0.78 });
    for (let x = -8; x < length + 20; x += 9) {
      const tree = new THREE.Group();
      const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.44, 2.4, 8), trunkMat);
      tr.position.y = 1.2;
      tree.add(tr);
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 10), leafMat);
      crown.position.y = 3.1;
      tree.add(crown);
      tree.position.set(x, -1.0, -5.2 - ((Math.abs(x) * 3) % 3));
      const sc = 0.85 + ((Math.abs(x) * 11) % 5) * 0.08;
      tree.scale.setScalar(sc);
      group.add(tree);
    }
  } else if (worldId === 'chocolate-kingdom') {
    // Marshmallow mountains
    const mMat = new THREE.MeshStandardMaterial({ map: tex.marshmallowMap, color: 0xfff7f5, roughness: 0.78 });
    const capMat = new THREE.MeshStandardMaterial({ color: 0x5c2d16, roughness: 0.25, metalness: 0.08 });
    for (let x = -20; x < length + 40; x += 19) {
      const peak = new THREE.Group();
      const r = 5.5 + ((Math.abs(x) * 3) % 4);
      const h = 11 + ((Math.abs(x) * 7) % 8);
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.75, r, h, 14), mMat);
      cyl.position.y = h * 0.5 - 4;
      peak.add(cyl);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(r * 0.76, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
      cap.position.y = h - 4.1;
      cap.scale.set(1, 0.45, 1);
      peak.add(cap);
      peak.position.set(x, 0, -16 - ((Math.abs(x) * 5) % 9));
      group.add(peak);
    }
    // Giant wafer pillars
    const wMat = new THREE.MeshStandardMaterial({ map: tex.waferMap, bumpMap: tex.waferBump, bumpScale: 0.06, roughness: 0.7 });
    for (let x = 6; x < length; x += 16) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(2.2, 10, 2.2), wMat);
      p.position.set(x, 1.5, -8.5);
      p.rotation.y = (x % 3) * 0.25;
      group.add(p);
    }
  } else if (worldId === 'chili-mountain') {
    // Fiery volcanic cones & giant background chilies
    const rockMat = new THREE.MeshStandardMaterial({ map: tex.chiliRockMap, bumpMap: tex.chiliRockBump, bumpScale: 0.08, roughness: 0.9 });
    const glowMat = new THREE.MeshBasicMaterial({ color: 0xff6b1a });
    for (let x = -18; x < length + 40; x += 22) {
      const volc = new THREE.Mesh(new THREE.ConeGeometry(10 + ((Math.abs(x) * 3) % 5), 18 + ((Math.abs(x) * 7) % 8), 8), rockMat);
      volc.position.set(x, 4.5, -20 - ((Math.abs(x) * 5) % 8));
      group.add(volc);
      const lavaTop = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), glowMat);
      lavaTop.position.set(x, 13.5 + ((Math.abs(x) * 7) % 8) - 2.2, -20 - ((Math.abs(x) * 5) % 8));
      group.add(lavaTop);
    }
    // Giant spicy chili spires
    const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.25, emissive: 0x450a0a, emissiveIntensity: 0.35 });
    for (let x = 10; x < length; x += 17) {
      const spire = new THREE.Mesh(new THREE.ConeGeometry(1.1, 6.2, 10), redMat);
      spire.position.set(x, 0.2, -8.2);
      spire.rotation.z = (x % 2 === 0 ? 1 : -1) * 0.22;
      group.add(spire);
    }
  } else {
    // Jajanan City: Bento skyscrapers & glowing snack billboards
    const matA = new THREE.MeshStandardMaterial({ map: tex.cityFacadeA, roughness: 0.45, metalness: 0.15 });
    const matB = new THREE.MeshStandardMaterial({ map: tex.cityFacadeB, roughness: 0.45, metalness: 0.15 });
    const neonColors = [0xf59e0b, 0x38bdf8, 0xf43f5e, 0x4ade80];
    for (let x = -14; x < length + 32; x += 11) {
      const bH = 12 + ((Math.abs(x) * 7) % 14);
      const bW = 5.4 + ((Math.abs(x) * 3) % 3);
      const bldg = new THREE.Mesh(new THREE.BoxGeometry(bW, bH, 4.5), x % 22 === 0 ? matA : matB);
      bldg.position.set(x, bH * 0.5 - 6, -13 - ((Math.abs(x) * 5) % 10));
      group.add(bldg);

      const sign = new THREE.Mesh(
        new THREE.BoxGeometry(bW * 0.72, 1.15, 0.35),
        new THREE.MeshBasicMaterial({ color: neonColors[Math.floor(Math.abs(x) / 11) % neonColors.length] }),
      );
      sign.position.set(x, bH - 6 + 0.9, -13 - ((Math.abs(x) * 5) % 10) + 1.8);
      group.add(sign);
    }
  }

  return { group, animatedClouds };
}

export function createTrapMesh(def: TrapDef): THREE.Group {
  const g = new THREE.Group();

  if (def.kind === 'spikes') {
    const baseMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.6 });
    const spikeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.22,
      metalness: 0.82,
    });
    const tipMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      roughness: 0.25,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.25,
    });
    const base = new THREE.Mesh(new THREE.BoxGeometry(def.size, 0.2, 2.2), baseMat);
    base.position.y = 0.1;
    g.add(base);

    const spikesGrp = new THREE.Group();
    spikesGrp.name = 'spikesBody';
    const count = Math.max(3, Math.floor(def.size / 0.62));
    for (let i = 0; i < count; i++) {
      const sx = -def.size * 0.5 + ((i + 0.5) / count) * def.size;
      for (const sz of [-0.45, 0.45]) {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.82, 6), i % 2 === 0 ? spikeMat : tipMat);
        cone.position.set(sx, 0.52, sz);
        cone.castShadow = true;
        spikesGrp.add(cone);
      }
    }
    g.add(spikesGrp);
    g.position.set(def.x, def.y, 0);
  } else if (def.kind === 'saw') {
    const wheel = new THREE.Group();
    wheel.name = 'sawDisc';
    const discMat = new THREE.MeshStandardMaterial({
      color: 0xcbd5e1,
      roughness: 0.22,
      metalness: 0.85,
    });
    const hubMat = new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      roughness: 0.35,
      emissive: 0x7f1d1d,
      emissiveIntensity: 0.28,
    });
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.22, 16), discMat);
    disc.rotation.x = Math.PI * 0.5;
    disc.castShadow = true;
    wheel.add(disc);
    const toothGeo = new THREE.ConeGeometry(0.24, 0.45, 4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const tooth = new THREE.Mesh(toothGeo, hubMat);
      tooth.position.set(Math.cos(a) * 1.0, Math.sin(a) * 1.0, 0);
      tooth.rotation.z = a - Math.PI * 0.5;
      wheel.add(tooth);
    }
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.32, 12), hubMat);
    hub.rotation.x = Math.PI * 0.5;
    wheel.add(hub);
    g.add(wheel);
    g.position.set(def.x, def.y, 0);
  } else if (def.kind === 'pendulum') {
    const pivot = new THREE.Group();
    pivot.name = 'pendulumArm';
    const anchor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.6, 12),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 }),
    );
    anchor.rotation.x = Math.PI * 0.5;
    g.add(anchor);

    const rod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, def.size, 8),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.75 }),
    );
    rod.position.y = -def.size * 0.5;
    pivot.add(rod);

    const bob = new THREE.Mesh(
      new THREE.SphereGeometry(0.82, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xdc2626,
        roughness: 0.25,
        metalness: 0.35,
        emissive: 0x7f1d1d,
        emissiveIntensity: 0.3,
      }),
    );
    bob.position.y = -def.size;
    bob.castShadow = true;
    pivot.add(bob);
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.1, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.25, metalness: 0.72 }),
    );
    band.position.y = -def.size;
    pivot.add(band);

    g.add(pivot);
    g.position.set(def.x, def.y, 0);
  } else {
    // Flame / Sauce Geyser
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.92, 0.48, 12),
      new THREE.MeshStandardMaterial({ color: 0x3b1a14, roughness: 0.85 }),
    );
    nozzle.position.y = 0.24;
    g.add(nozzle);

    const jet = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.62, def.size, 12),
      new THREE.MeshBasicMaterial({
        color: 0xff6b1a,
        transparent: true,
        opacity: 0.82,
      }),
    );
    jet.position.y = def.size * 0.5;
    jet.name = 'geyserJet';
    g.add(jet);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.35, def.size * 0.92, 10),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
      }),
    );
    core.position.y = def.size * 0.46;
    core.name = 'geyserCore';
    g.add(core);
    g.position.set(def.x, def.y, 0);
  }

  return g;
}
