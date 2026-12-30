import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { buildLevel } from './levels';
import {
  createBossRig,
  createCheckpointFlag,
  createEnemyMesh,
  createPickupMesh,
  createRisoRig,
  createSpringPad,
  createTrapMesh,
  createWorldScenery,
  RisoRig,
} from './models';
import { createSkyTexture, createTextureBundle, TextureBundle } from './textures';
import {
  GameMode,
  HudSnapshot,
  InputState,
  LevelDef,
  PlatformDef,
  PowerAbility,
  TrapDef,
  WorldId,
} from './types';

interface RuntimePlatform {
  def: PlatformDef;
  mesh: THREE.Object3D;
  curX: number;
  curY: number;
  prevX: number;
  prevY: number;
  crumbleState: 'solid' | 'shaking' | 'fallen';
  crumbleTimer: number;
  springCompress: number;
}

interface RuntimeEnemy {
  mesh: THREE.Group;
  shadow: THREE.Mesh;
  x: number;
  y: number;
  baseY: number;
  minX: number;
  maxX: number;
  speed: number;
  dir: number;
  kind: 'chili' | 'cocoa-slime' | 'ember-chili' | 'snack-bot' | 'bee' | 'butterfly';
  alive: boolean;
  bobOffset: number;
  flyAmp?: number;
  flySpeed?: number;
  leftWing?: THREE.Object3D | null;
  rightWing?: THREE.Object3D | null;
  inhaled?: boolean;
}

interface RuntimeTrap {
  def: TrapDef;
  mesh: THREE.Group;
  spikesBody?: THREE.Object3D | null;
  sawDisc?: THREE.Object3D | null;
  pendulumArm?: THREE.Object3D | null;
  geyserJet?: THREE.Object3D | null;
  geyserCore?: THREE.Object3D | null;
}

interface RuntimePickup {
  mesh: THREE.Group;
  x: number;
  y: number;
  kind: 'coin' | 'star' | 'shield' | 'choco' | 'mushroom' | 'chest';
  collected: boolean;
  phase: number;
  openProgress: number;
}

type ProjectileKind =
  | 'choco'
  | 'spicy'
  | 'inferno'
  | 'spark'
  | 'boss-disc'
  | 'boss-cocoa'
  | 'boss-fire'
  | 'boss-bento'
  | 'boss-shock';

interface Projectile {
  mesh: THREE.Mesh;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  fromBoss: boolean;
  bounces: number;
  maxBounces: number;
  gravity: number;
  kind: ProjectileKind;
}

interface Particle {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  gravity: number;
  scale0: number;
}

const GRAVITY = -32;
const MOVE_SPEED = 8.9;
const JUMP_VEL = 14.3;
const DOUBLE_JUMP_VEL = 13.5;
const DASH_SPEED = 20.5;
const DASH_DURATION = 0.19;
const DASH_COOLDOWN = 0.85;
const CHOCO_DURATION = 20;
const PLAYER_HALF_W = 0.54;
const PLAYER_H = 1.6;

// Reusable GC-free math temporaries
const _tmpColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class RisoGameEngine {
  private container: HTMLElement;
  private onHud: (snap: HudSnapshot) => void;
  private onWorldComplete: (worldId: WorldId, coins: number, stars: number, recipeFound: boolean, timeSec: number) => void;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private tex!: TextureBundle;
  private sound = new SoundEngine();
  private isSoftwareGl = false;
  private webglError: string | null = null;

  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private skyTex: THREE.CanvasTexture | null = null;

  private worldGroup = new THREE.Group();
  private fxGroup = new THREE.Group();
  private clouds: THREE.Group[] = [];
  private hazardMesh: THREE.Mesh | null = null;
  private windVisuals: THREE.Group[] = [];

  private riso!: RisoRig;
  private risoShadow!: THREE.Mesh;

  private checkpointMesh: THREE.Group | null = null;
  private checkpointReached = false;
  private extraCheckpoints: { x: number; y: number; mesh: THREE.Group; reached: boolean }[] = [];
  private respawnX = 2;
  private respawnY = 0.2;

  private bossMesh: THREE.Group | null = null;
  private bossShadow: THREE.Mesh | null = null;
  private bossX = 215;
  private bossY = 0;
  private bossVx = 0;
  private bossVy = 0;
  private bossHp = 5;
  private bossMaxHp = 5;
  private bossActive = false;
  private bossDefeated = false;
  private bossState: 'idle' | 'patrol' | 'windup' | 'slam' | 'charge' | 'shoot' | 'rain' = 'idle';
  private bossTimer = 0;
  private bossAttackStep = 0;
  private bossSubTimer = 0;
  private bossShotsLeft = 0;
  private bossJumpCount = 0;
  private bossDir = -1;
  private bossFlash = 0;

  private level!: LevelDef;
  private platforms: RuntimePlatform[] = [];
  private traps: RuntimeTrap[] = [];
  private enemies: RuntimeEnemy[] = [];
  private pickups: RuntimePickup[] = [];
  private projectiles: Projectile[] = [];
  private particles: Particle[] = [];

  // Player state
  private mode: GameMode = 'title';
  private worldId: WorldId = 'risol-village';
  private px = 2;
  private py = 0.2;
  private pvx = 0;
  private pvy = 0;
  private facing = 1;
  private grounded = false;
  private groundPlat: RuntimePlatform | null = null;
  private coyoteTimer = 0;
  private jumpBuffer = 0;
  private jumpsLeft = 2;
  private dashTimer = 0;
  private dashCooldown = 0;
  private invulnTimer = 0;
  private hp = 3;
  private maxHp = 3;
  private coins = 0;
  private stars = 0;
  private recipeFound = false;
  private hasShield = false;
  private ability: PowerAbility = 'none';
  private chocoTimer = 0;
  private chocoShootCooldown = 0;
  private giantTimer = 0;
  private giantScale = 1;
  private inhaleSoundTimer = 0;
  private score = 0;
  private elapsedSec = 0;
  private animTime = 0;
  private blinkTimer = 2.4;
  private squashY = 1;
  private flipSpin = 0;
  private hurtAnim = 0;
  private shakeMag = 0;
  private bannerText: string | null = null;
  private bannerTimer = 0;

  private camX = 5;
  private camY = 3.2;
  private camZ = 15.2;

  private input: InputState = {
    left: false,
    right: false,
    jumpHeld: false,
    jumpPressed: false,
    dashPressed: false,
    powerPressed: false,
    inhaleHeld: false,
  };

  private keyHeld = new Set<string>();
  private frameId = 0;
  private resizeObserver: ResizeObserver | null = null;
  private lastTime = 0;
  private lastHudPush = 0;
  private disposed = false;

  // Shared particle/projectile geometries for zero leak / speed
  private partGeo = new THREE.SphereGeometry(0.16, 6, 5);
  private chocoBallGeo = new THREE.SphereGeometry(0.32, 12, 10);
  private discGeo = new THREE.CylinderGeometry(0.48, 0.48, 0.18, 12);
  private boxShotGeo = new THREE.BoxGeometry(0.68, 0.56, 0.56);
  private boltGeo = new THREE.BoxGeometry(0.86, 0.24, 0.24);
  private chocoBallMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.16,
    emissive: 0xb45309,
    emissiveIntensity: 0.65,
  });
  private spicyShotMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    roughness: 0.2,
    emissive: 0xf97316,
    emissiveIntensity: 0.9,
  });
  private infernoShotMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    roughness: 0.15,
    emissive: 0xfef08a,
    emissiveIntensity: 0.95,
  });
  private sparkShotMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    emissive: 0x7dd3fc,
    emissiveIntensity: 1.0,
  });
  private bossShotMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.2,
    emissive: 0xff6b1a,
    emissiveIntensity: 0.75,
  });
  private bossDiscMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    roughness: 0.28,
    metalness: 0.35,
    emissive: 0xd97706,
    emissiveIntensity: 0.45,
  });
  private bossCocoaMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.18,
    emissive: 0x92400e,
    emissiveIntensity: 0.5,
  });
  private bossBentoMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    roughness: 0.32,
    metalness: 0.25,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.48,
  });

  constructor(
    container: HTMLElement,
    initialWorld: WorldId,
    initialMuted: boolean,
    onHud: (snap: HudSnapshot) => void,
    onWorldComplete: (worldId: WorldId, coins: number, stars: number, recipeFound: boolean, timeSec: number) => void,
  ) {
    this.container = container;
    this.worldId = initialWorld;
    this.sound.setMuted(initialMuted);
    this.onHud = onHud;
    this.onWorldComplete = onWorldComplete;

    this.initScene();
    if (!this.webglError) {
      this.loadWorld(initialWorld, 'title');
      this.bindEvents();
      this.lastTime = performance.now();
      this.tick();
    } else {
      this.pushHud(true);
    }
  }

  private initScene() {
    try {
      this.isSoftwareGl = detectSoftwareGl();
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.08;
      this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.shadowMap.enabled = !this.isSoftwareGl;
      this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      this.renderer.setSize(this.container.clientWidth || window.innerWidth, this.container.clientHeight || window.innerHeight);

      this.container.innerHTML = '';
      this.container.appendChild(this.renderer.domElement);

      this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        this.webglError = 'WebGL context lost. Reloading graphics...';
        this.pushHud(true);
      });
      this.renderer.domElement.addEventListener('webglcontextrestored', () => {
        this.webglError = null;
        this.pushHud(true);
      });
    } catch {
      this.webglError = '3D graphics are unavailable in this browser.';
      return;
    }

    this.scene = new THREE.Scene();

    // Studio environment reflections (PMREM RoomEnvironment)
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(46, Math.max(0.5, w / Math.max(1, h)), 0.5, 180);
    this.camera.position.set(this.camX, this.camY, this.camZ);

    // 3-point warm/cool outdoor studio rig
    this.hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x9c6d3e, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.85);
    this.sunLight.position.set(14, 24, 18);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 18;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 1;
    this.sunLight.shadow.camera.far = 65;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.025;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xdbeafe, 0.65);
    this.rimLight.position.set(-10, 12, -16);
    this.scene.add(this.rimLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.tex = createTextureBundle(maxAniso);

    this.scene.add(this.worldGroup);
    this.scene.add(this.fxGroup);

    this.riso = createRisoRig(this.tex);
    this.scene.add(this.riso.root);

    this.risoShadow = this.makeShadowPlane(1.45);
    this.scene.add(this.risoShadow);
  }

  private makeShadowPlane(size: number): THREE.Mesh {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({
        map: this.tex.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: 0.72,
      }),
    );
    mesh.rotation.x = -Math.PI * 0.5;
    return mesh;
  }

  private clearWorld() {
    while (this.worldGroup.children.length > 0) {
      const child = this.worldGroup.children[0];
      this.worldGroup.remove(child);
    }
    while (this.fxGroup.children.length > 0) {
      this.fxGroup.remove(this.fxGroup.children[0]);
    }
    this.platforms = [];
    this.traps = [];
    this.enemies = [];
    this.pickups = [];
    this.projectiles = [];
    this.particles = [];
    this.clouds = [];
    this.windVisuals = [];
    this.hazardMesh = null;
    this.checkpointMesh = null;
    this.extraCheckpoints = [];
    this.bossMesh = null;
    this.bossShadow = null;
    if (this.skyTex) {
      this.skyTex.dispose();
      this.skyTex = null;
    }
  }

  public loadWorld(worldId: WorldId, nextMode: GameMode) {
    if (this.webglError) return;
    this.resetInputs();
    this.worldId = worldId;
    this.clearWorld();
    this.level = buildLevel(worldId);

    const meta = this.level.meta;
    this.skyTex = createSkyTexture(meta.skyTop, meta.skyHorizon);
    this.scene.background = this.skyTex;
    this.scene.fog = new THREE.Fog(meta.fogColor, 26, 95);

    if (worldId === 'chili-mountain') {
      this.hemiLight.color.setHex(0xffb48a);
      this.hemiLight.groundColor.setHex(0x6b1d14);
      this.sunLight.color.setHex(0xffdca8);
      this.sunLight.intensity = 1.65;
    } else if (worldId === 'chocolate-kingdom') {
      this.hemiLight.color.setHex(0xf3d8ff);
      this.hemiLight.groundColor.setHex(0x5c301c);
      this.sunLight.color.setHex(0xfff0d4);
      this.sunLight.intensity = 1.75;
    } else if (worldId === 'jajanan-city') {
      this.hemiLight.color.setHex(0x8bb8e8);
      this.hemiLight.groundColor.setHex(0x3a3248);
      this.sunLight.color.setHex(0xffd2a1);
      this.sunLight.intensity = 1.55;
    } else {
      this.hemiLight.color.setHex(0xbbe6ff);
      this.hemiLight.groundColor.setHex(0x9c6d3e);
      this.sunLight.color.setHex(0xfff4d6);
      this.sunLight.intensity = 1.85;
    }

    // Scenery
    const scenery = createWorldScenery(worldId, this.level.length, this.tex);
    this.worldGroup.add(scenery.group);
    this.clouds = scenery.animatedClouds;

    // Flowing hazard river / lava
    if (this.level.hazardY !== undefined && (meta.hazardType === 'chocolate' || meta.hazardType === 'lava')) {
      const hMat = new THREE.MeshStandardMaterial({
        map: meta.hazardType === 'chocolate' ? this.tex.chocoRiverMap : this.tex.chiliLavaMap,
        roughness: meta.hazardType === 'chocolate' ? 0.16 : 0.35,
        metalness: meta.hazardType === 'chocolate' ? 0.08 : 0.0,
        emissive: meta.hazardType === 'lava' ? 0xff4500 : 0x1a0a04,
        emissiveIntensity: meta.hazardType === 'lava' ? 0.55 : 0.15,
      });
      this.hazardMesh = new THREE.Mesh(new THREE.PlaneGeometry(this.level.length + 80, 38), hMat);
      this.hazardMesh.rotation.x = -Math.PI * 0.5;
      this.hazardMesh.position.set(this.level.length * 0.5, this.level.hazardY, -4);
      this.worldGroup.add(this.hazardMesh);
    }

    // Build platforms
    const matMap: Record<PlatformDef['style'], THREE.Material> = {
      ground: new THREE.MeshStandardMaterial({
        map: this.tex.crumbGroundMap,
        bumpMap: this.tex.crumbGroundBump,
        bumpScale: 0.07,
        roughness: 0.85,
      }),
      wood: new THREE.MeshStandardMaterial({
        map: this.tex.woodMap,
        bumpMap: this.tex.woodBump,
        bumpScale: 0.06,
        roughness: 0.78,
      }),
      flour: new THREE.MeshStandardMaterial({
        map: this.tex.flourMap,
        roughness: 0.92,
      }),
      wafer: new THREE.MeshStandardMaterial({
        map: this.tex.waferMap,
        bumpMap: this.tex.waferBump,
        bumpScale: 0.08,
        roughness: 0.75,
      }),
      'biscuit-moving': new THREE.MeshStandardMaterial({
        map: this.tex.biscuitMap,
        roughness: 0.7,
      }),
      rock: new THREE.MeshStandardMaterial({
        map: this.tex.chiliRockMap,
        bumpMap: this.tex.chiliRockBump,
        bumpScale: 0.09,
        roughness: 0.88,
      }),
      crumble: new THREE.MeshStandardMaterial({
        map: this.tex.chiliRockMap,
        color: 0xfca5a5,
        roughness: 0.85,
      }),
      'city-deck': new THREE.MeshStandardMaterial({
        map: this.tex.cityDeckMap,
        roughness: 0.52,
        metalness: 0.12,
      }),
      bridge: new THREE.MeshStandardMaterial({
        map: worldId === 'chocolate-kingdom' ? this.tex.waferMap : this.tex.woodMap,
        roughness: 0.72,
      }),
      spring: new THREE.MeshStandardMaterial({ color: 0xfff7ed, roughness: 0.4 }),
    };

    const grassCapMat = new THREE.MeshStandardMaterial({ color: 0x66bb6a, roughness: 0.85 });

    for (const def of this.level.platforms) {
      let obj: THREE.Object3D;
      if (def.style === 'spring') {
        const sp = createSpringPad();
        sp.position.set(def.x + def.w * 0.5, def.y, 0);
        obj = sp;
      } else {
        const grp = new THREE.Group();
        const box = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), matMap[def.style]);
        box.castShadow = def.h < 1.5;
        box.receiveShadow = true;
        grp.add(box);

        // Soft decorative top trim on village ground for lush readability
        if (def.style === 'ground' && worldId === 'risol-village') {
          const trim = new THREE.Mesh(new THREE.BoxGeometry(def.w + 0.12, 0.28, def.d + 0.12), grassCapMat);
          trim.position.y = def.h * 0.5 - 0.12;
          trim.receiveShadow = true;
          grp.add(trim);
        }
        grp.position.set(def.x + def.w * 0.5, def.y + def.h * 0.5, 0);
        obj = grp;
      }
      this.worldGroup.add(obj);
      this.platforms.push({
        def,
        mesh: obj,
        curX: def.x,
        curY: def.y,
        prevX: def.x,
        prevY: def.y,
        crumbleState: 'solid',
        crumbleTimer: 0,
        springCompress: 0,
      });
    }

    // Wind updraft visual columns (World 3)
    const windMat = new THREE.MeshBasicMaterial({
      color: 0xffedd5,
      transparent: true,
      opacity: 0.35,
    });
    for (const wz of this.level.windZones) {
      const wg = new THREE.Group();
      wg.position.set(wz.x + wz.w * 0.5, wz.y, 0);
      for (let i = 0; i < 6; i++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 0.18), windMat);
        bar.position.set((i - 2.5) * 0.48, (i * 1.6) % wz.h, ((i % 2) - 0.5) * 1.2);
        wg.add(bar);
      }
      this.worldGroup.add(wg);
      this.windVisuals.push(wg);
    }

    // Checkpoints (main + extra checkpoints for longer stages)
    this.checkpointMesh = createCheckpointFlag();
    this.checkpointMesh.position.set(this.level.checkpointX, this.level.checkpointY, -0.8);
    this.worldGroup.add(this.checkpointMesh);
    this.checkpointReached = false;

    this.extraCheckpoints = [];
    for (const cp of this.level.extraCheckpoints ?? []) {
      const cpMesh = createCheckpointFlag();
      cpMesh.position.set(cp.x, cp.y, -0.8);
      this.worldGroup.add(cpMesh);
      this.extraCheckpoints.push({ x: cp.x, y: cp.y, mesh: cpMesh, reached: false });
    }

    // Traps (spikes, saw, pendulum, geyser)
    for (const def of this.level.traps ?? []) {
      const mesh = createTrapMesh(def);
      this.worldGroup.add(mesh);
      this.traps.push({
        def,
        mesh,
        spikesBody: mesh.getObjectByName('spikesBody'),
        sawDisc: mesh.getObjectByName('sawDisc'),
        pendulumArm: mesh.getObjectByName('pendulumArm'),
        geyserJet: mesh.getObjectByName('geyserJet'),
        geyserCore: mesh.getObjectByName('geyserCore'),
      });
    }

    // Pickups
    for (let i = 0; i < this.level.pickups.length; i++) {
      const p = this.level.pickups[i];
      const mesh = createPickupMesh(p.kind, this.tex);
      mesh.position.set(p.x, p.y, 0);
      this.worldGroup.add(mesh);
      this.pickups.push({
        mesh,
        x: p.x,
        y: p.y,
        kind: p.kind,
        collected: false,
        phase: i * 0.65,
        openProgress: 0,
      });
    }

    // Enemies
    for (let i = 0; i < this.level.enemies.length; i++) {
      const e = this.level.enemies[i];
      const mesh = createEnemyMesh(e.kind, this.tex);
      mesh.position.set(e.x, e.y, 0);
      this.worldGroup.add(mesh);
      const shadow = this.makeShadowPlane(1.1);
      shadow.position.set(e.x, e.y + 0.03, 0);
      this.worldGroup.add(shadow);
      this.enemies.push({
        mesh,
        shadow,
        x: e.x,
        y: e.y,
        baseY: e.y,
        minX: e.minX,
        maxX: e.maxX,
        speed: e.speed,
        dir: i % 2 === 0 ? -1 : 1,
        kind: e.kind,
        alive: true,
        bobOffset: i * 1.2,
        flyAmp: e.flyAmp,
        flySpeed: e.flySpeed,
        leftWing: mesh.getObjectByName('leftWing'),
        rightWing: mesh.getObjectByName('rightWing'),
      });
    }

    // Boss Arena Gate Arch
    const gateGroup = new THREE.Group();
    const archMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35, metalness: 0.35 });
    for (const zOff of [-2.4, 2.4]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 6.2, 10), archMat);
      post.position.set(this.level.bossArenaX + 0.4, 3.1, zOff);
      post.castShadow = true;
      gateGroup.add(post);
    }
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.75, 5.4), archMat);
    lintel.position.set(this.level.bossArenaX + 0.4, 6.2, 0);
    gateGroup.add(lintel);
    this.worldGroup.add(gateGroup);

    // Boss
    this.bossMesh = createBossRig(worldId, this.tex);
    this.bossX = this.level.bossArenaEndX - 6.5;
    this.bossY = this.level.bossGroundY;
    this.bossMesh.position.set(this.bossX, this.bossY, 0);
    this.bossMesh.rotation.y = -Math.PI * 0.5 + 0.35;
    this.worldGroup.add(this.bossMesh);

    this.bossShadow = this.makeShadowPlane(2.8);
    this.bossShadow.position.set(this.bossX, this.bossY + 0.04, 0);
    this.worldGroup.add(this.bossShadow);

    this.bossMaxHp = 5 + meta.index; // 6..9 hits
    this.bossHp = this.bossMaxHp;
    this.bossActive = false;
    this.bossDefeated = false;
    this.bossState = 'idle';
    this.bossTimer = 1.2;
    this.bossAttackStep = 0;
    this.bossSubTimer = 0;
    this.bossShotsLeft = 0;
    this.bossJumpCount = 0;
    this.bossVx = 0;
    this.bossVy = 0;
    this.bossDir = -1;
    this.bossFlash = 0;

    // Reset player stats & position
    this.px = this.level.spawnX;
    this.py = this.level.spawnY;
    this.respawnX = this.level.spawnX;
    this.respawnY = this.level.spawnY;
    this.pvx = 0;
    this.pvy = 0;
    this.facing = 1;
    this.grounded = false;
    this.groundPlat = null;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.jumpsLeft = 2;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.hp = this.maxHp;
    this.coins = 0;
    this.stars = 0;
    this.recipeFound = false;
    this.hasShield = false;
    this.ability = 'none';
    this.chocoTimer = 0;
    this.chocoShootCooldown = 0;
    this.giantTimer = 0;
    this.giantScale = 1;
    this.inhaleSoundTimer = 0;
    this.score = 0;
    this.elapsedSec = 0;
    this.hurtAnim = 0;
    this.squashY = 1;
    this.flipSpin = 0;
    this.riso.setPowerForm('none');
    this.riso.setInhaling(false);
    this.riso.setShieldVisible(false);
    this.riso.root.scale.setScalar(1);
    this.riso.root.position.set(this.px, this.py, 0);
    this.riso.root.rotation.y = Math.PI * 0.5 - 0.52;

    this.mode = nextMode;
    this.camX = nextMode === 'title' ? 3.6 : this.px + 3.2;
    this.camY = nextMode === 'title' ? 2.05 : this.py + 3.1;
    this.camZ = nextMode === 'title' ? 7.6 : 15.2;

    this.sound.setBossMode(false);
    if (nextMode === 'playing') {
      this.sound.unlock();
      this.sound.startBgm(worldId);
      this.showBanner(`World ${meta.index}: ${meta.name}`, 2.1);
    } else if (nextMode === 'title') {
      // Switch live background theme when user previews each stage on title screen
      this.sound.startBgm(worldId);
    } else {
      this.sound.stopBgm();
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.pushHud(true);
  }

  public startGame(worldId?: WorldId) {
    this.sound.unlock();
    this.loadWorld(worldId ?? this.worldId, 'playing');
  }

  public resetInputs() {
    this.keyHeld.clear();
    this.input.left = false;
    this.input.right = false;
    this.input.jumpHeld = false;
    this.input.jumpPressed = false;
    this.input.dashPressed = false;
    this.input.powerPressed = false;
    this.input.inhaleHeld = false;
  }

  public setPaused(paused: boolean) {
    if (this.mode !== 'playing' && this.mode !== 'paused') return;
    this.mode = paused ? 'paused' : 'playing';
    this.resetInputs();
    if (paused) this.sound.stopBgm();
    else {
      this.sound.unlock();
      this.sound.startBgm(this.worldId);
    }
    this.pushHud(true);
  }

  public toggleMute(): boolean {
    const next = !this.sound.isMuted();
    this.sound.setMuted(next);
    if (!next && this.mode === 'playing') {
      this.sound.unlock();
      this.sound.startBgm(this.worldId);
    }
    this.pushHud(true);
    return next;
  }

  public setTouchInput(
    control: 'left' | 'right' | 'jump' | 'dash' | 'power' | 'inhale',
    down: boolean,
  ) {
    if (down) this.sound.unlock();
    if (down && this.mode !== 'playing') return;
    if (control === 'left') this.input.left = down;
    if (control === 'right') this.input.right = down;
    if (control === 'jump') {
      if (down && !this.input.jumpHeld) this.input.jumpPressed = true;
      this.input.jumpHeld = down;
    }
    if (control === 'dash' && down) this.input.dashPressed = true;
    if (control === 'power' && down) this.input.powerPressed = true;
    if (control === 'inhale') this.input.inhaleHeld = down;
  }

  private showBanner(text: string, duration = 1.9) {
    this.bannerText = text;
    this.bannerTimer = duration;
  }

  private spawnBurst(x: number, y: number, z: number, colorHex: number, count: number, speed = 5.2, size = 1, gravity = -16) {
    const mat = new THREE.MeshBasicMaterial({ color: colorHex });
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(this.partGeo, mat);
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const spd = speed * (0.45 + Math.random() * 0.75);
      m.position.set(x, y, z);
      const sc = size * (0.6 + Math.random() * 0.65);
      m.scale.setScalar(sc);
      this.fxGroup.add(m);
      this.particles.push({
        mesh: m,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd * 0.8 + 2.2,
        vz: (Math.random() - 0.5) * 2.5,
        life: 0,
        maxLife: 0.4 + Math.random() * 0.28,
        gravity,
        scale0: sc,
      });
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('orientationchange', this.handleResize);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleFirstGesture, { passive: true });
    window.addEventListener('blur', this.handleWindowBlur);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);
  }

  private handleWindowBlur = () => {
    this.resetInputs();
  };

  private handleVisibilityChange = () => {
    if (document.hidden) this.resetInputs();
  };

  private handleFirstGesture = () => {
    this.sound.unlock();
    if ((this.mode === 'title' || this.mode === 'playing') && !this.sound.isMuted()) {
      this.sound.startBgm(this.worldId);
    }
  };

  private handleResize = () => {
    if (this.disposed || this.webglError) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = Math.max(0.5, w / Math.max(1, h));
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.sound.unlock();
    const isRepeat = this.keyHeld.has(code);
    this.keyHeld.add(code);

    if (code === 'Escape' || code === 'KeyP') {
      if (this.mode === 'playing') this.setPaused(true);
      else if (this.mode === 'paused') this.setPaused(false);
      return;
    }

    if (this.mode !== 'playing') return;

    if (code === 'ArrowLeft' || code === 'KeyA') this.input.left = true;
    if (code === 'ArrowRight' || code === 'KeyD') this.input.right = true;
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!isRepeat) this.input.jumpPressed = true;
      this.input.jumpHeld = true;
    }
    if ((code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyK') && !isRepeat) {
      this.input.dashPressed = true;
    }
    if ((code === 'KeyF' || code === 'KeyJ') && !isRepeat) {
      this.input.powerPressed = true;
    }
    if (code === 'KeyE' || code === 'KeyQ' || code === 'KeyL') {
      this.input.inhaleHeld = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    const code = e.code;
    this.keyHeld.delete(code);
    if (code === 'ArrowLeft' || code === 'KeyA') {
      this.input.left = this.keyHeld.has('ArrowLeft') || this.keyHeld.has('KeyA');
    }
    if (code === 'ArrowRight' || code === 'KeyD') {
      this.input.right = this.keyHeld.has('ArrowRight') || this.keyHeld.has('KeyD');
    }
    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      this.input.jumpHeld =
        this.keyHeld.has('Space') || this.keyHeld.has('ArrowUp') || this.keyHeld.has('KeyW');
    }
    if (code === 'KeyE' || code === 'KeyQ' || code === 'KeyL') {
      this.input.inhaleHeld =
        this.keyHeld.has('KeyE') || this.keyHeld.has('KeyQ') || this.keyHeld.has('KeyL');
    }
  };

  private activateGiant(duration = 16, banner = 'SUPER RISO! (16s)') {
    this.giantTimer = Math.max(this.giantTimer, duration);
    this.squashY = 1.38;
    this.shakeMag = Math.max(this.shakeMag, 0.28);
    this.sound.playGiantGrow();
    this.spawnBurst(this.px, this.py + 1.2, 0.2, 0xe11d48, 14, 6.4, 1.2);
    this.spawnBurst(this.px, this.py + 1.4, 0.2, 0xfde047, 12, 5.8, 1.1);
    this.showBanner(banner, 2.0);
  }

  private hurtPlayer() {
    if (this.invulnTimer > 0 || this.dashTimer > 0 || this.mode !== 'playing') return;
    if (this.giantTimer > 0) {
      // Classic Super Mario power buffer: shrink back down instead of losing a heart!
      this.giantTimer = 0;
      this.invulnTimer = 1.45;
      this.pvy = 8.2;
      this.pvx = -this.facing * 5.8;
      this.shakeMag = 0.28;
      this.sound.playGiantShrink();
      this.spawnBurst(this.px, this.py + 1.2, 0.2, 0xfde047, 14, 6.0, 1.2);
      this.showBanner('Shrunk to Normal!', 1.25);
      return;
    }
    if (this.hasShield) {
      this.hasShield = false;
      this.riso.setShieldVisible(false);
      this.invulnTimer = 1.25;
      this.pvy = 8.5;
      this.pvx = -this.facing * 6;
      this.shakeMag = 0.25;
      this.sound.playShieldBreak();
      this.spawnBurst(this.px, this.py + 0.9, 0.2, 0xfffef5, 14, 6.2, 1.3);
      this.showBanner('Mayo Shield Broken!', 1.2);
      return;
    }
    this.hp -= 1;
    this.hurtAnim = 0.45;
    this.invulnTimer = 1.5;
    this.pvy = 9.5;
    this.pvx = -this.facing * 6.5;
    this.shakeMag = 0.35;
    this.sound.playHurt();
    this.spawnBurst(this.px, this.py + 0.9, 0.2, 0xfbbf24, 12, 6, 1.1);
    if (this.hp <= 0) {
      this.mode = 'gameover';
      this.resetInputs();
      this.sound.stopBgm();
      this.sound.playGameOver();
      this.pushHud(true);
    }
  }

  private respawnAtCheckpoint() {
    this.hurtPlayer();
    if (this.mode !== 'playing') return;
    this.px = this.respawnX;
    this.py = this.respawnY + 1.4;
    this.pvx = 0;
    this.pvy = 0;
    this.jumpsLeft = 2;
    this.groundPlat = null;
  }

  private grantCopyAbility(next: PowerAbility, banner: string, burstColor: number) {
    this.ability = next;
    this.chocoTimer = CHOCO_DURATION;
    this.riso.setPowerForm(next);
    this.spawnBurst(this.px, this.py + 1.0, 0.2, burstColor, 16, 6.2, 1.15);
    this.showBanner(banner, 1.85);
  }

  private firePowerAttack() {
    if (this.ability === 'none' || this.chocoTimer <= 0 || this.chocoShootCooldown > 0) return;

    const ox = this.px + this.facing * 0.85;
    const oy = this.py + 1.02;

    if (this.ability === 'choco') {
      this.chocoShootCooldown = 0.28;
      const m = new THREE.Mesh(this.chocoBallGeo, this.chocoBallMat);
      m.position.set(ox, oy, 0);
      this.fxGroup.add(m);
      this.projectiles.push({
        mesh: m,
        x: ox,
        y: oy,
        vx: this.facing * 15.8,
        vy: 4.5,
        life: 2.2,
        fromBoss: false,
        bounces: 0,
        maxBounces: 3,
        gravity: -18,
        kind: 'choco',
      });
      this.sound.playChocoShoot();
      this.spawnBurst(ox, oy, 0.1, 0x7c3f26, 6, 3.2, 0.8);
    } else if (this.ability === 'spicy') {
      this.chocoShootCooldown = 0.24;
      const m = new THREE.Mesh(this.chocoBallGeo, this.spicyShotMat);
      m.scale.set(1.15, 0.92, 0.92);
      m.position.set(ox, oy, 0);
      this.fxGroup.add(m);
      this.projectiles.push({
        mesh: m,
        x: ox,
        y: oy,
        vx: this.facing * 18.5,
        vy: 0,
        life: 1.8,
        fromBoss: false,
        bounces: 0,
        maxBounces: 0,
        gravity: 0,
        kind: 'spicy',
      });
      this.sound.playSpicyShoot();
      this.spawnBurst(ox, oy, 0.1, 0xf97316, 7, 3.8, 0.85, -4);
    } else if (this.ability === 'inferno') {
      this.chocoShootCooldown = 0.34;
      for (const vy of [-2.4, 0, 2.9]) {
        const m = new THREE.Mesh(this.chocoBallGeo, this.infernoShotMat);
        m.scale.setScalar(0.95);
        m.position.set(ox, oy, 0);
        this.fxGroup.add(m);
        this.projectiles.push({
          mesh: m,
          x: ox,
          y: oy,
          vx: this.facing * 16.2,
          vy,
          life: 1.45,
          fromBoss: false,
          bounces: 0,
          maxBounces: 0,
          gravity: 0,
          kind: 'inferno',
        });
      }
      this.sound.playSpicyShoot();
      this.spawnBurst(ox, oy, 0.1, 0xfef08a, 10, 4.6, 0.9, -4);
    } else if (this.ability === 'spark') {
      this.chocoShootCooldown = 0.2;
      const m = new THREE.Mesh(this.boltGeo, this.sparkShotMat);
      m.position.set(ox, oy, 0);
      this.fxGroup.add(m);
      this.projectiles.push({
        mesh: m,
        x: ox,
        y: oy,
        vx: this.facing * 23.0,
        vy: 0,
        life: 1.5,
        fromBoss: false,
        bounces: 0,
        maxBounces: 0,
        gravity: 0,
        kind: 'spark',
      });
      this.sound.playSparkShoot();
      this.spawnBurst(ox, oy, 0.1, 0x38bdf8, 8, 4.4, 0.72, -2);
    }
  }

  private stepSimulation(dt: number) {
    this.animTime += dt;

    // Animated flowing hazard river/lava
    if (this.hazardMesh) {
      const m = this.hazardMesh.material as THREE.MeshStandardMaterial;
      if (m.map) {
        m.map.offset.x += dt * 0.16;
      }
    }

    // Drifting parallax clouds
    for (let i = 0; i < this.clouds.length; i++) {
      this.clouds[i].position.x += dt * (0.28 + (i % 3) * 0.12);
      if (this.clouds[i].position.x > this.level.length + 45) {
        this.clouds[i].position.x = -20;
      }
    }

    // Rising wind lines
    for (const wg of this.windVisuals) {
      for (const ch of wg.children) {
        ch.position.y += dt * 6.5;
        if (ch.position.y > 9.5) ch.position.y = 0;
      }
    }

    // Animate title screen diorama
    if (this.mode === 'title') {
      this.riso.root.scale.setScalar(1);
      this.riso.root.position.set(5.6, 0, 0.5);
      this.riso.root.rotation.y = -0.42 + Math.sin(this.animTime * 0.8) * 0.12;
      this.riso.bodyPivot.position.y = 0.92 + Math.sin(this.animTime * 3.1) * 0.06;
      this.riso.bodyPivot.scale.set(1, 1 + Math.sin(this.animTime * 3.1) * 0.025, 1);
      this.riso.leftArm.rotation.z = Math.sin(this.animTime * 3.1) * 0.22 + 0.12;
      this.riso.rightArm.rotation.z = -Math.sin(this.animTime * 3.1) * 0.22 - 0.12;
      this.risoShadow.position.set(5.6, 0.04, 0.5);
      this.risoShadow.scale.setScalar(1.1);
      this.updatePickups(dt);
      this.updateBlinking(dt);
      this.camX = THREE.MathUtils.damp(this.camX, 3.6 + Math.sin(this.animTime * 0.35) * 0.45, 3, dt);
      this.camY = THREE.MathUtils.damp(this.camY, 2.05, 3, dt);
      this.camZ = THREE.MathUtils.damp(this.camZ, 7.6, 3, dt);
      this.camera.position.set(this.camX, this.camY, this.camZ);
      this.camera.lookAt(3.6, 1.25, 0);
      return;
    }

    if (this.mode !== 'playing') {
      this.updateParticles(dt);
      // Victory cheerful bounce dance
      if (this.mode === 'victory') {
        const hop = Math.abs(Math.sin(this.animTime * 7.2)) * 0.55;
        this.riso.root.position.set(this.px, this.py + hop, 0);
        this.riso.root.rotation.y = Math.sin(this.animTime * 3.5) * 0.4;
        this.riso.leftArm.rotation.z = -1.2 + Math.sin(this.animTime * 9) * 0.3;
        this.riso.rightArm.rotation.z = 1.2 - Math.sin(this.animTime * 9) * 0.3;
      }
      return;
    }

    this.elapsedSec += dt;
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.bannerText = null;
    }

    // Update platforms (moving, crumbling, spring)
    for (const p of this.platforms) {
      p.prevX = p.curX;
      p.prevY = p.curY;
      if (p.def.style === 'biscuit-moving' && p.def.moveRange) {
        const spd = p.def.moveSpeed ?? 1.4;
        const ph = p.def.movePhase ?? 0;
        const offset = Math.sin(this.animTime * spd + ph) * p.def.moveRange;
        if (p.def.moveAxis === 'x') p.curX = p.def.x + offset;
        else p.curY = p.def.y + offset;
        p.mesh.position.set(p.curX + p.def.w * 0.5, p.curY + p.def.h * 0.5, 0);
      } else if (p.def.style === 'crumble') {
        if (p.crumbleState === 'shaking') {
          p.crumbleTimer -= dt;
          p.mesh.position.x = p.curX + p.def.w * 0.5 + (Math.random() - 0.5) * 0.16;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'fallen';
            p.crumbleTimer = 3.2;
            p.mesh.visible = false;
            this.spawnBurst(p.curX + p.def.w * 0.5, p.curY + 0.4, 0, 0x991b1b, 10, 4.5, 1.2);
          }
        } else if (p.crumbleState === 'fallen') {
          p.crumbleTimer -= dt;
          if (p.crumbleTimer <= 0) {
            p.crumbleState = 'solid';
            p.mesh.visible = true;
            p.mesh.position.x = p.curX + p.def.w * 0.5;
          }
        }
      } else if (p.def.style === 'spring') {
        if (p.springCompress > 0) {
          p.springCompress = Math.max(0, p.springCompress - dt * 5);
          p.mesh.scale.set(1 + p.springCompress * 0.25, 1 - p.springCompress * 0.38, 1 + p.springCompress * 0.25);
        } else {
          p.mesh.scale.set(1, 1, 1);
        }
      }
    }

    // Carry player with moving platform
    if (this.grounded && this.groundPlat) {
      this.px += this.groundPlat.curX - this.groundPlat.prevX;
      this.py += this.groundPlat.curY - this.groundPlat.prevY;
    }

    // Cooldowns
    if (this.invulnTimer > 0) this.invulnTimer -= dt;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.chocoShootCooldown > 0) this.chocoShootCooldown -= dt;
    if (this.hurtAnim > 0) this.hurtAnim -= dt;

    if (this.chocoTimer > 0) {
      this.chocoTimer = Math.max(0, this.chocoTimer - dt);
      this.riso.chocoAura.rotation.y += dt * 4.5;
      if (this.chocoTimer <= 0) {
        this.ability = 'none';
        this.riso.setPowerForm('none');
        this.showBanner('Back to Risol Mayo!', 1.2);
      }
    }

    if (this.giantTimer > 0) {
      this.giantTimer = Math.max(0, this.giantTimer - dt);
      if (this.giantTimer <= 0) {
        this.sound.playGiantShrink();
        this.showBanner('Normal Size Again!', 1.15);
      }
    }
    const targetGiantScale = this.giantTimer > 0 ? 1.85 : 1.0;
    this.giantScale = THREE.MathUtils.damp(this.giantScale, targetGiantScale, 9.5, dt);

    // Input consumption
    if (this.input.jumpPressed) {
      this.jumpBuffer = 0.14;
      this.input.jumpPressed = false;
    } else if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
    }

    if (this.input.dashPressed) {
      this.input.dashPressed = false;
      if (this.dashCooldown <= 0 && this.dashTimer <= 0) {
        this.dashTimer = DASH_DURATION;
        this.dashCooldown = DASH_COOLDOWN;
        this.pvx = this.facing * DASH_SPEED;
        this.pvy = Math.max(0, this.pvy * 0.25);
        this.squashY = 0.78;
        this.sound.playDash();
        this.spawnBurst(this.px - this.facing * 0.4, this.py + 0.6, 0, 0xfbbf24, 9, 4.2, 0.9);
      }
    }

    if (this.input.powerPressed) {
      this.input.powerPressed = false;
      if (this.ability !== 'none' && this.chocoTimer > 0) {
        this.firePowerAttack();
      }
    }

    // Kirby-style Inhale / Sedot
    const inhaling = this.input.inhaleHeld && this.dashTimer <= 0;
    this.riso.setInhaling(inhaling);
    if (inhaling) {
      this.inhaleSoundTimer -= dt;
      if (this.inhaleSoundTimer <= 0) {
        this.sound.playInhaleTick();
        this.inhaleSoundTimer = 0.22;
      }
      // Subtle puffed anticipation & vortex swirl toward Riso's mouth
      this.squashY = THREE.MathUtils.damp(this.squashY, 1.08, 10, dt);
      const vortex = this.riso.inhaleVortex;
      vortex.rotation.y = (this.facing > 0 ? 0 : Math.PI) - this.riso.root.rotation.y;
      for (let i = 1; i < vortex.children.length; i++) {
        const ring = vortex.children[i];
        ring.position.x -= dt * 5.2;
        if (ring.position.x < 1.0) ring.position.x = 4.2;
        const s = 0.5 + (ring.position.x - 1.0) / 3.2;
        ring.scale.setScalar(s);
      }
    } else {
      this.inhaleSoundTimer = 0;
    }

    // Horizontal motion
    if (this.dashTimer > 0) {
      this.dashTimer -= dt;
      if (Math.random() < 0.7) {
        this.spawnBurst(this.px - this.facing * 0.45, this.py + 0.55, 0, this.chocoTimer > 0 ? 0x7c3f26 : 0xf59e0b, 1, 1.5, 0.65, -4);
      }
    } else {
      const moveDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
      if (moveDir !== 0) {
        this.facing = moveDir;
      }
      const targetVx = moveDir * MOVE_SPEED;
      const accel = this.grounded ? 16 : 11;
      this.pvx = THREE.MathUtils.damp(this.pvx, targetVx, accel, dt);
    }

    // Coyote timer
    if (this.grounded) {
      this.coyoteTimer = 0.12;
      this.jumpsLeft = 2;
    } else if (this.coyoteTimer > 0) {
      this.coyoteTimer -= dt;
    }

    // Jump & Double Jump
    if (this.jumpBuffer > 0) {
      if (this.coyoteTimer > 0) {
        this.pvy = JUMP_VEL;
        this.grounded = false;
        this.groundPlat = null;
        this.coyoteTimer = 0;
        this.jumpsLeft = 1;
        this.jumpBuffer = 0;
        this.squashY = 1.28;
        this.sound.playJump();
        this.spawnBurst(this.px, this.py + 0.1, 0, 0xfff3d8, 6, 3.2, 0.75, -8);
      } else if (this.jumpsLeft > 0) {
        this.pvy = DOUBLE_JUMP_VEL;
        this.jumpsLeft = 0;
        this.jumpBuffer = 0;
        this.flipSpin = Math.PI * 2;
        this.squashY = 1.24;
        this.sound.playDoubleJump();
        this.spawnBurst(this.px, this.py + 0.15, 0, 0xfde68a, 10, 4.0, 0.85, -6);
      }
    }

    // Variable jump height cut
    if (!this.input.jumpHeld && this.pvy > 6.5) {
      this.pvy *= 0.92;
    }

    // Wind updrafts
    for (const wz of this.level.windZones) {
      if (
        this.px >= wz.x &&
        this.px <= wz.x + wz.w &&
        this.py >= wz.y &&
        this.py <= wz.y + wz.h
      ) {
        this.pvy += wz.strength * dt;
        if (this.pvy > 13.5) this.pvy = 13.5;
      }
    }

    // Gravity
    if (this.dashTimer <= 0) {
      this.pvy += GRAVITY * dt;
      if (this.pvy < -26) this.pvy = -26;
    }

    // Integrate X & bounds
    const prevY = this.py;
    this.px += this.pvx * dt;
    const minBoundX = this.bossActive ? this.level.bossArenaX + 1.0 : -3.5;
    const maxBoundX = this.level.length - 1.5;
    if (this.px < minBoundX) {
      this.px = minBoundX;
      this.pvx = 0;
    }
    if (this.px > maxBoundX) {
      this.px = maxBoundX;
      this.pvx = 0;
    }

    // Integrate Y & platform collision
    this.py += this.pvy * dt;
    const wasGrounded = this.grounded;
    this.grounded = false;
    this.groundPlat = null;
    let shadowGroundY = -999;

    for (const p of this.platforms) {
      if (p.crumbleState === 'fallen') continue;
      const top = p.curY + p.def.h;
      const withinX = this.px + PLAYER_HALF_W > p.curX && this.px - PLAYER_HALF_W < p.curX + p.def.w;
      if (withinX && top <= this.py + 0.15 && top > shadowGroundY) {
        shadowGroundY = top;
      }
      if (withinX && this.pvy <= 0 && prevY >= top - 0.35 && this.py <= top + 0.04) {
        if (p.def.style === 'spring') {
          this.py = top;
          this.pvy = 21.6;
          this.jumpsLeft = 1;
          p.springCompress = 1.0;
          this.squashY = 1.38;
          this.sound.playSpring();
          this.spawnBurst(this.px, top + 0.1, 0, 0xfff7ed, 10, 4.8, 0.9);
          continue;
        }
        this.py = top;
        if (!wasGrounded && this.pvy < -8) {
          this.squashY = 0.7;
          this.spawnBurst(this.px, top + 0.05, 0, 0xf3e0b8, 5, 2.8, 0.7, -8);
        }
        this.pvy = 0;
        this.grounded = true;
        this.groundPlat = p;
        if (p.def.style === 'crumble' && p.crumbleState === 'solid') {
          p.crumbleState = 'shaking';
          p.crumbleTimer = 0.62;
        }
      }
    }

    // Fall / hazard check
    if (this.py < this.level.killY || (this.level.hazardY !== undefined && this.py < this.level.hazardY + 0.25)) {
      this.respawnAtCheckpoint();
    }

    // Checkpoints trigger (main + extra checkpoints)
    if (!this.checkpointReached && Math.abs(this.px - this.level.checkpointX) < 1.9) {
      this.checkpointReached = true;
      this.respawnX = this.level.checkpointX;
      this.respawnY = this.level.checkpointY;
      this.sound.playCheckpoint();
      this.showBanner('Checkpoint 1 Reached!', 1.5);
      if (this.checkpointMesh) {
        const banner = this.checkpointMesh.getObjectByName('flagBanner') as THREE.Mesh | undefined;
        if (banner) {
          (banner.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
        }
      }
      this.spawnBurst(this.level.checkpointX, this.level.checkpointY + 2.5, 0, 0x22c55e, 14, 5.2, 1.0);
    }

    for (let i = 0; i < this.extraCheckpoints.length; i++) {
      const cp = this.extraCheckpoints[i];
      if (!cp.reached && Math.abs(this.px - cp.x) < 1.9) {
        cp.reached = true;
        this.checkpointReached = true;
        this.respawnX = cp.x;
        this.respawnY = cp.y;
        this.sound.playCheckpoint();
        this.showBanner(`Checkpoint ${i + 2} Reached!`, 1.5);
        const banner = cp.mesh.getObjectByName('flagBanner') as THREE.Mesh | undefined;
        if (banner) {
          (banner.material as THREE.MeshStandardMaterial).color.setHex(0x22c55e);
        }
        this.spawnBurst(cp.x, cp.y + 2.5, 0, 0x22c55e, 14, 5.2, 1.0);
      }
    }

    this.updateTraps(dt);
    this.updatePickups(dt);
    this.updateEnemies(dt);
    this.updateBoss(dt);
    this.updateProjectiles(dt);
    this.updateParticles(dt);
    this.updateRisoVisuals(dt, shadowGroundY);
    this.updateCamera(dt);
  }

  private updateTraps(dt: number) {
    void dt;
    for (const t of this.traps) {
      const d = t.def;
      const spd = d.speed ?? 1.8;
      const ph = d.phase ?? 0;

      if (d.kind === 'spikes') {
        let activeRatio = 1;
        if (d.timed) {
          const wave = Math.sin(this.animTime * spd + ph);
          activeRatio = wave > -0.15 ? THREE.MathUtils.clamp((wave + 0.15) * 3.0, 0, 1) : 0.08;
        }
        if (t.spikesBody) {
          t.spikesBody.scale.y = activeRatio;
          t.spikesBody.visible = activeRatio > 0.12;
        }
        if (activeRatio > 0.55) {
          if (
            Math.abs(this.px - d.x) < d.size * 0.48 + PLAYER_HALF_W * 0.55 &&
            this.py < d.y + 0.78 &&
            this.py + PLAYER_H > d.y + 0.1
          ) {
            this.hurtPlayer();
          }
        }
      } else if (d.kind === 'saw') {
        const sx = d.x + Math.sin(this.animTime * spd + ph) * d.size;
        t.mesh.position.x = sx;
        if (t.sawDisc) t.sawDisc.rotation.z -= dt * 10;
        if (Math.hypot(this.px - sx, this.py + 0.75 - d.y) < 1.18) {
          this.hurtPlayer();
        }
      } else if (d.kind === 'pendulum') {
        const angle = Math.sin(this.animTime * spd + ph) * 0.96;
        if (t.pendulumArm) t.pendulumArm.rotation.z = angle;
        const bx = d.x + Math.sin(angle) * d.size;
        const by = d.y - Math.cos(angle) * d.size;
        if (Math.hypot(this.px - bx, this.py + 0.75 - by) < 1.12) {
          this.hurtPlayer();
        }
      } else if (d.kind === 'geyser') {
        const wave = Math.sin(this.animTime * spd + ph);
        let scale = 0.04;
        if (wave > 0.25) {
          scale = THREE.MathUtils.clamp((wave - 0.25) * 3.4, 0.2, 1.0);
        } else if (wave > -0.1) {
          // Brief bubbling warning telegraph
          scale = 0.14 + Math.sin(this.animTime * 28) * 0.05;
        }
        if (t.geyserJet) {
          t.geyserJet.scale.y = scale;
          t.geyserJet.position.y = d.size * 0.5 * scale;
        }
        if (t.geyserCore) {
          t.geyserCore.scale.y = scale;
          t.geyserCore.position.y = d.size * 0.46 * scale;
        }
        if (scale > 0.35) {
          const topY = d.y + d.size * scale;
          if (
            Math.abs(this.px - d.x) < 0.78 &&
            this.py < topY &&
            this.py + PLAYER_H > d.y + 0.2
          ) {
            this.hurtPlayer();
          }
        }
      }
    }
  }

  private updatePickups(dt: number) {
    for (const p of this.pickups) {
      if (p.kind === 'chest') {
        if (p.collected && p.openProgress < 1) {
          p.openProgress = Math.min(1, p.openProgress + dt * 3.5);
          const lid = p.mesh.getObjectByName('chestLid');
          if (lid) lid.rotation.x = -p.openProgress * 1.4;
        }
        if (this.mode === 'playing' && !p.collected) {
          if (Math.hypot(this.px - p.x, this.py + 0.8 - (p.y + 0.4)) < 1.65) {
            p.collected = true;
            this.recipeFound = true;
            this.coins += 25;
            this.score += 1000;
            this.sound.playChest();
            this.spawnBurst(p.x, p.y + 1.0, 0, 0xfbbf24, 18, 6.2, 1.15);
            this.showBanner(`Secret Recipe: ${this.level.meta.recipeName}!`, 2.4);
          }
        }
        continue;
      }

      if (p.collected) continue;
      p.mesh.rotation.y += dt * (p.kind === 'star' ? 2.1 : 2.6);
      p.mesh.position.y = p.y + Math.sin(this.animTime * 3.0 + p.phase) * 0.16;

      if (this.mode !== 'playing') continue;
      const dist = Math.hypot(this.px - p.x, this.py + 0.85 - p.mesh.position.y);
      const hitRadius = p.kind === 'coin' ? 1.18 : 1.35;
      if (dist < hitRadius) {
        p.collected = true;
        p.mesh.visible = false;
        if (p.kind === 'coin') {
          this.coins += 1;
          this.score += 50;
          this.sound.playCoin();
          this.spawnBurst(p.x, p.mesh.position.y, 0, 0xfde047, 6, 3.6, 0.72, -10);
        } else if (p.kind === 'star') {
          this.stars += 1;
          this.score += 500;
          this.sound.playStar();
          this.spawnBurst(p.x, p.mesh.position.y, 0, 0xffe14d, 16, 6.0, 1.1);
          this.showBanner(`Star ${this.stars}/3 Collected!`, 1.4);
        } else if (p.kind === 'shield') {
          this.hasShield = true;
          this.riso.setShieldVisible(true);
          this.score += 200;
          this.sound.playShieldPickup();
          this.spawnBurst(p.x, p.mesh.position.y, 0, 0xfffef5, 12, 4.5, 0.95);
          this.showBanner('Mayo Shield Active!', 1.4);
        } else if (p.kind === 'choco') {
          this.grantCopyAbility('choco', 'Chocolate Blast! (20s)', 0x7c3f26);
          this.score += 250;
          this.sound.playChocoTransform();
        } else if (p.kind === 'mushroom') {
          this.score += 300;
          this.activateGiant(16, 'SUPER RISO! (16s)');
        }
      }
    }
  }

  private swallowEnemy(e: RuntimeEnemy) {
    if (!e.alive) return;
    e.alive = false;
    e.mesh.visible = false;
    e.shadow.visible = false;
    this.score += 150;
    this.coins += 2;
    this.squashY = 1.32;
    this.shakeMag = Math.max(this.shakeMag, 0.16);
    this.sound.playGulp();

    if (e.kind === 'chili') {
      this.grantCopyAbility('spicy', 'Spicy Fire! (20s)', 0xef4444);
    } else if (e.kind === 'ember-chili') {
      this.grantCopyAbility('inferno', 'Inferno Spread! (20s)', 0xf97316);
    } else if (e.kind === 'cocoa-slime') {
      this.grantCopyAbility('choco', 'Chocolate Blast! (20s)', 0x7c3f26);
    } else if (e.kind === 'snack-bot') {
      this.grantCopyAbility('spark', 'Spark Bolt! (20s)', 0x38bdf8);
    } else if (e.kind === 'bee') {
      this.grantCopyAbility('spark', 'Bee Sting Bolt! (20s)', 0xfacc15);
    } else if (e.kind === 'butterfly') {
      this.activateGiant(10, 'Butterfly Giant! (10s)');
    }
  }

  private updateEnemies(dt: number) {
    const inhaling = this.mode === 'playing' && this.input.inhaleHeld && this.dashTimer <= 0;

    for (const e of this.enemies) {
      if (!e.alive) continue;

      let beingPulled = false;
      if (inhaling) {
        const forwardDist = (e.x - this.px) * this.facing;
        const dyAbs = Math.abs(e.y - this.py);
        if (forwardDist > -0.35 && forwardDist < 6.4 && dyAbs < 2.35) {
          beingPulled = true;
          e.inhaled = true;
          const mouthX = this.px + this.facing * 0.55;
          const mouthY = this.py + 0.65;
          const pullSpeed = 12.5 + (6.4 - Math.max(0, forwardDist)) * 1.6;
          const dxM = mouthX - e.x;
          const dyM = mouthY - e.y;
          const dLen = Math.max(0.01, Math.hypot(dxM, dyM));
          e.x += (dxM / dLen) * pullSpeed * dt;
          e.y += (dyM / dLen) * pullSpeed * dt;
          const shrink = THREE.MathUtils.clamp(dLen / 2.2, 0.35, 1.0);
          e.mesh.scale.setScalar(shrink);
          e.mesh.position.set(e.x, e.y, 0);
          e.mesh.rotation.y += dt * 16;
          e.shadow.position.set(e.x, e.y + 0.03, 0);
          if (dLen < 1.1) {
            this.swallowEnemy(e);
            continue;
          }
        }
      }

      if (!beingPulled) {
        if (e.inhaled) {
          e.inhaled = false;
          e.mesh.scale.setScalar(1);
        }
        const isFlying = e.kind === 'bee' || e.kind === 'butterfly';
        e.x += e.dir * e.speed * dt;
        if (e.x <= e.minX) {
          e.x = e.minX;
          e.dir = 1;
        } else if (e.x >= e.maxX) {
          e.x = e.maxX;
          e.dir = -1;
        }

        if (isFlying) {
          const amp = e.flyAmp ?? 0.85;
          const fSpd = e.flySpeed ?? 2.8;
          e.y = e.baseY + Math.sin(this.animTime * fSpd + e.bobOffset) * amp;
          e.mesh.position.set(e.x, e.y, 0);
          e.mesh.rotation.y = e.dir > 0 ? Math.PI * 0.5 - 0.36 : -Math.PI * 0.5 + 0.36;
          e.shadow.visible = false;

          // Flap wings rapidly for bee, gracefully for butterfly
          const flap =
            e.kind === 'bee'
              ? Math.sin(this.animTime * 36 + e.bobOffset) * 0.72
              : Math.sin(this.animTime * 11 + e.bobOffset) * 0.88;
          if (e.leftWing) e.leftWing.rotation.z = flap;
          if (e.rightWing) e.rightWing.rotation.z = -flap;
        } else {
          const hop = Math.abs(Math.sin(this.animTime * 6 + e.bobOffset)) * 0.14;
          e.mesh.position.set(e.x, e.y + hop, 0);
          e.mesh.rotation.y = e.dir > 0 ? Math.PI * 0.5 - 0.42 : -Math.PI * 0.5 + 0.42;
          e.shadow.position.set(e.x, e.y + 0.03, 0);
        }

        const pHalf = PLAYER_HALF_W * this.giantScale;
        const pHeight = PLAYER_H * this.giantScale;
        const dx = Math.abs(this.px - e.x);
        const dy = this.py - e.y;
        if (dx < 0.52 + pHalf && this.py < e.y + 1.35 && this.py + pHeight > e.y) {
          if (this.giantTimer > 0) {
            // Giant Riso smashes enemies right through on contact!
            this.defeatEnemy(e, true);
            this.score += 50;
            this.shakeMag = Math.max(this.shakeMag, 0.24);
          } else if (this.dashTimer > 0) {
            this.defeatEnemy(e, true);
          } else if (this.pvy < -0.5 && dy > 0.45) {
            this.defeatEnemy(e, false);
            this.pvy = 12.2;
            this.jumpsLeft = 1;
            this.squashY = 0.72;
          } else {
            this.hurtPlayer();
          }
        }
      }
    }
  }

  private defeatEnemy(e: RuntimeEnemy, isDashOrBlast: boolean) {
    if (!e.alive) return;
    e.alive = false;
    e.mesh.visible = false;
    e.shadow.visible = false;
    this.score += 150;
    this.coins += 2;
    this.shakeMag = Math.max(this.shakeMag, 0.14);
    if (isDashOrBlast) this.sound.playEnemyPop();
    else this.sound.playStomp();
    const popCol =
      e.kind === 'cocoa-slime'
        ? 0x5c2d16
        : e.kind === 'snack-bot'
          ? 0x38bdf8
          : e.kind === 'bee'
            ? 0xfacc15
            : e.kind === 'butterfly'
              ? 0xec4899
              : 0xef4444;
    this.spawnBurst(e.x, e.y + 0.75, 0, popCol, 14, 5.8, 1.15);
  }

  private spawnBossProjectile(
    kind: ProjectileKind,
    x: number,
    y: number,
    vx: number,
    vy: number,
    gravity = -18,
    maxBounces = 1,
    life = 3.2,
    scale = 1.2,
  ) {
    let geo: THREE.BufferGeometry = this.chocoBallGeo;
    let mat: THREE.Material = this.bossShotMat;
    if (kind === 'boss-disc') {
      geo = this.discGeo;
      mat = this.bossDiscMat;
    } else if (kind === 'boss-cocoa') {
      mat = this.bossCocoaMat;
    } else if (kind === 'boss-bento') {
      geo = this.boxShotGeo;
      mat = this.bossBentoMat;
    } else if (kind === 'boss-shock') {
      geo = this.boltGeo;
      mat = this.bossDiscMat;
    }
    const shot = new THREE.Mesh(geo, mat);
    shot.scale.setScalar(scale);
    shot.position.set(x, y, 0);
    this.fxGroup.add(shot);
    this.projectiles.push({
      mesh: shot,
      x,
      y,
      vx,
      vy,
      life,
      fromBoss: true,
      bounces: 0,
      maxBounces,
      gravity,
      kind,
    });
  }

  private updateBoss(dt: number) {
    if (!this.bossMesh || this.bossDefeated) return;

    if (!this.bossActive && this.px >= this.level.bossArenaX + 2.2) {
      this.bossActive = true;
      this.bossState = 'patrol';
      this.bossTimer = 1.3;
      this.bossAttackStep = 0;
      this.sound.setBossMode(true);
      this.showBanner(`Boss: ${this.level.meta.bossName}!`, 2.2);
      this.sound.playBossSlam();
    }

    if (this.bossFlash > 0) {
      this.bossFlash -= dt;
      this.bossMesh.visible = Math.floor(this.bossFlash * 24) % 2 === 0 || this.bossFlash <= 0;
    }

    if (!this.bossActive) {
      this.bossMesh.position.y = this.bossY + Math.sin(this.animTime * 2.5) * 0.1;
      return;
    }

    this.bossTimer -= dt;
    const targetDir = this.px < this.bossX ? -1 : 1;
    const minBX = this.level.bossArenaX + 2.4;
    const maxBX = this.level.bossArenaEndX - 2.4;

    if (this.bossState === 'patrol') {
      this.bossMesh.scale.set(1, 1, 1);
      const speed = this.worldId === 'jajanan-city' ? 5.2 : this.worldId === 'chili-mountain' ? 4.4 : 3.6;
      this.bossVx = THREE.MathUtils.damp(this.bossVx, targetDir * speed, 4, dt);
      this.bossX = THREE.MathUtils.clamp(this.bossX + this.bossVx * dt, minBX, maxBX);

      if (this.bossTimer <= 0) {
        const pattern = this.bossAttackStep % 3;
        this.bossAttackStep++;
        this.bossDir = targetDir;

        if (this.worldId === 'risol-village') {
          // Penjaga Gerbang Risol: (0) Heavy Slam + Shockwave, (1) Shield Charge, (2) Golden Disc Toss
          if (pattern === 0) {
            this.bossState = 'windup';
            this.bossTimer = 0.55;
            this.bossJumpCount = 1;
          } else if (pattern === 1) {
            this.bossState = 'charge';
            this.bossTimer = 1.05;
            this.bossVx = targetDir * 13.8;
            this.sound.playDash();
          } else {
            this.bossState = 'shoot';
            this.bossShotsLeft = 2;
            this.bossSubTimer = 0.1;
            this.bossTimer = 1.0;
          }
        } else if (this.worldId === 'chocolate-kingdom') {
          // Chocolate Golem: (0) Double-Bounce Slam, (1) Bouncing Cocoa Boulders, (2) Cocoa Sky Rain
          if (pattern === 0) {
            this.bossState = 'windup';
            this.bossTimer = 0.52;
            this.bossJumpCount = 2;
          } else if (pattern === 1) {
            this.bossState = 'shoot';
            this.bossShotsLeft = 2;
            this.bossSubTimer = 0.1;
            this.bossTimer = 1.1;
          } else {
            this.bossState = 'rain';
            this.bossShotsLeft = 3;
            this.bossSubTimer = 0.15;
            this.bossTimer = 1.4;
          }
        } else if (this.worldId === 'chili-mountain') {
          // Raja Cabai: (0) Triple Fan Fireball Volley, (1) Fiery Dive Leap + Ground Embers, (2) Chili Meteor Rain
          if (pattern === 0) {
            this.bossState = 'shoot';
            this.bossShotsLeft = 1;
            this.bossSubTimer = 0.08;
            this.bossTimer = 0.85;
          } else if (pattern === 1) {
            this.bossState = 'windup';
            this.bossTimer = 0.48;
            this.bossJumpCount = 1;
          } else {
            this.bossState = 'rain';
            this.bossShotsLeft = 4;
            this.bossSubTimer = 0.12;
            this.bossTimer = 1.5;
          }
        } else {
          // Chef Megabox: (0) Twin Sauce Rapid-Fire, (1) Turbo Delivery Dash, (2) High-Arc Bento Bomb Lob
          if (pattern === 0) {
            this.bossState = 'shoot';
            this.bossShotsLeft = 4;
            this.bossSubTimer = 0.08;
            this.bossTimer = 1.3;
          } else if (pattern === 1) {
            this.bossState = 'charge';
            this.bossTimer = 0.92;
            this.bossVx = targetDir * 16.5;
            this.sound.playDash();
          } else {
            this.bossState = 'rain';
            this.bossShotsLeft = 3;
            this.bossSubTimer = 0.14;
            this.bossTimer = 1.35;
          }
        }
      }
    } else if (this.bossState === 'windup') {
      this.bossMesh.scale.set(1.16, 0.78, 1.16);
      if (this.bossTimer <= 0) {
        this.bossMesh.scale.set(0.92, 1.14, 0.92);
        this.bossState = 'slam';
        this.bossVy = this.worldId === 'chili-mountain' ? 18.0 : 15.8;
        this.bossVx = this.bossDir * (this.worldId === 'chili-mountain' ? 10.6 : 8.5);
      }
    } else if (this.bossState === 'slam') {
      this.bossVy += GRAVITY * dt;
      this.bossX = THREE.MathUtils.clamp(this.bossX + this.bossVx * dt, minBX, maxBX);
      this.bossY += this.bossVy * dt;
      if (this.bossY <= this.level.bossGroundY) {
        this.bossY = this.level.bossGroundY;
        this.bossVy = 0;
        this.bossVx = 0;
        this.bossMesh.scale.set(1.18, 0.78, 1.18);
        this.shakeMag = 0.44;
        this.sound.playBossSlam();
        this.spawnBurst(this.bossX, this.bossY + 0.3, 0, this.worldId === 'chili-mountain' ? 0xff4500 : 0xfbbf24, 16, 7.2, 1.3);

        // Stage-specific landing shockwaves / embers
        if (this.worldId === 'risol-village') {
          this.spawnBossProjectile('boss-shock', this.bossX - 1.1, this.bossY + 0.55, -10.5, 0, 0, 0, 2.2, 1.15);
          this.spawnBossProjectile('boss-shock', this.bossX + 1.1, this.bossY + 0.55, 10.5, 0, 0, 0, 2.2, 1.15);
        } else if (this.worldId === 'chili-mountain') {
          this.spawnBossProjectile('boss-fire', this.bossX - 0.8, this.bossY + 0.8, -9.2, 5.2, -16, 1, 2.6, 1.15);
          this.spawnBossProjectile('boss-fire', this.bossX + 0.8, this.bossY + 0.8, 9.2, 5.2, -16, 1, 2.6, 1.15);
        }

        this.bossJumpCount -= 1;
        if (this.bossJumpCount > 0) {
          this.bossDir = targetDir;
          this.bossState = 'windup';
          this.bossTimer = 0.36;
        } else {
          this.bossState = 'patrol';
          this.bossTimer = 1.45;
        }
      }
    } else if (this.bossState === 'charge') {
      this.bossMesh.scale.set(1.12, 0.88, 1.05);
      this.bossX += this.bossVx * dt;
      if (Math.random() < 0.55) {
        this.spawnBurst(this.bossX - Math.sign(this.bossVx) * 1.1, this.bossY + 0.5, 0, this.worldId === 'jajanan-city' ? 0x38bdf8 : 0xfbbf24, 1, 2.5, 0.85, -4);
      }
      if (this.bossX <= minBX || this.bossX >= maxBX || this.bossTimer <= 0) {
        this.bossX = THREE.MathUtils.clamp(this.bossX, minBX, maxBX);
        this.bossVx = 0;
        this.shakeMag = 0.28;
        this.sound.playBossSlam();
        this.bossState = 'patrol';
        this.bossTimer = 1.25;
      }
    } else if (this.bossState === 'shoot') {
      this.bossSubTimer -= dt;
      if (this.bossShotsLeft > 0 && this.bossSubTimer <= 0) {
        this.bossShotsLeft -= 1;
        const shotY = this.bossY + 1.7;
        if (this.worldId === 'risol-village') {
          this.spawnBossProjectile('boss-disc', this.bossX + targetDir * 1.2, shotY - (this.bossShotsLeft % 2) * 0.6, targetDir * 12.2, 0, 0, 0, 2.6, 1.25);
          this.bossSubTimer = 0.42;
          this.sound.playSpicyShoot();
        } else if (this.worldId === 'chocolate-kingdom') {
          this.spawnBossProjectile('boss-cocoa', this.bossX + targetDir * 1.2, shotY + 0.5, targetDir * (9.5 + (1 - this.bossShotsLeft) * 2.4), 6.2, -19, 3, 3.6, 1.45);
          this.bossSubTimer = 0.46;
          this.sound.playChocoShoot();
        } else if (this.worldId === 'chili-mountain') {
          for (const vy of [-2.8, 0.6, 4.4]) {
            this.spawnBossProjectile('boss-fire', this.bossX + targetDir * 1.2, shotY, targetDir * 11.4, vy, 0, 0, 2.5, 1.2);
          }
          this.sound.playSpicyShoot();
        } else {
          const altY = this.bossShotsLeft % 2 === 0 ? this.bossY + 0.95 : this.bossY + 2.35;
          this.spawnBossProjectile('boss-bento', this.bossX + targetDir * 1.3, altY, targetDir * 14.2, 0, 0, 0, 2.4, 1.05);
          this.bossSubTimer = 0.28;
          this.sound.playSparkShoot();
        }
      }
      if (this.bossShotsLeft <= 0 && this.bossTimer <= 0) {
        this.bossState = 'patrol';
        this.bossTimer = 1.35;
      }
    } else if (this.bossState === 'rain') {
      this.bossSubTimer -= dt;
      if (this.bossShotsLeft > 0 && this.bossSubTimer <= 0) {
        this.bossShotsLeft -= 1;
        if (this.worldId === 'chocolate-kingdom') {
          const rx = THREE.MathUtils.clamp(this.px + (Math.random() - 0.5) * 6.5, minBX, maxBX);
          this.spawnBossProjectile('boss-cocoa', rx, this.level.bossGroundY + 12.5, 0, -2.5, -16, 1, 3.0, 1.35);
          this.bossSubTimer = 0.36;
          this.sound.playChocoShoot();
        } else if (this.worldId === 'chili-mountain') {
          const rx = THREE.MathUtils.clamp(this.px + (Math.random() - 0.5) * 8.0, minBX, maxBX);
          this.spawnBossProjectile('boss-fire', rx, this.level.bossGroundY + 13.5, (Math.random() - 0.5) * 2.5, -6.5, -18, 0, 2.5, 1.25);
          this.bossSubTimer = 0.28;
          this.sound.playSpicyShoot();
        } else {
          // Chef Megabox high-arcing Bento Bomb lob aimed toward player
          const dxTarget = this.px - this.bossX;
          const lobVx = THREE.MathUtils.clamp(dxTarget * 1.15 + (Math.random() - 0.5) * 2.5, -13.5, 13.5);
          this.spawnBossProjectile('boss-bento', this.bossX + targetDir * 0.9, this.bossY + 2.8, lobVx, 11.8, -20, 1, 3.2, 1.15);
          this.bossSubTimer = 0.38;
          this.sound.playSparkShoot();
        }
      }
      if (this.bossShotsLeft <= 0 && this.bossTimer <= 0) {
        this.bossState = 'patrol';
        this.bossTimer = 1.45;
      }
    }

    this.bossMesh.position.set(this.bossX, this.bossY, 0);
    this.bossMesh.rotation.y = targetDir > 0 ? Math.PI * 0.5 - 0.35 : -Math.PI * 0.5 + 0.35;
    if (this.bossShadow) {
      this.bossShadow.position.set(this.bossX, this.level.bossGroundY + 0.04, 0);
    }

    // Player vs boss collision
    const dx = Math.abs(this.px - this.bossX);
    const dy = this.py - this.bossY;
    if (dx < 1.65 && this.py < this.bossY + 3.2 && this.py + PLAYER_H > this.bossY) {
      if (this.pvy < -0.5 && dy > 2.0 && this.bossFlash <= 0) {
        this.damageBoss();
        this.pvy = 14.5;
        this.jumpsLeft = 1;
      } else if (this.dashTimer > 0 && this.bossFlash <= 0) {
        this.damageBoss();
        this.pvx = -this.facing * 8.5;
        this.pvy = 7.0;
      } else {
        this.hurtPlayer();
      }
    }
  }

  private damageBoss() {
    if (this.bossDefeated) return;
    this.bossHp -= 1;
    this.bossFlash = 0.65;
    this.score += 300;
    this.shakeMag = 0.3;
    this.sound.playBossHit();
    this.spawnBurst(this.bossX, this.bossY + 2.0, 0, 0xfbbf24, 16, 6.8, 1.3);
    if (this.bossHp <= 0) {
      this.bossDefeated = true;
      this.bossActive = false;
      if (this.bossMesh) this.bossMesh.visible = false;
      if (this.bossShadow) this.bossShadow.visible = false;
      this.score += 1500;
      this.coins += 30;
      this.spawnBurst(this.bossX, this.bossY + 1.8, 0, 0xfde047, 28, 9.2, 1.6);
      this.spawnBurst(this.bossX, this.bossY + 2.1, 0, 0xf97316, 20, 7.6, 1.4);
      this.mode = 'victory';
      this.resetInputs();
      this.sound.stopBgm();
      this.sound.playVictory();
      this.onWorldComplete(this.worldId, this.coins, this.stars, this.recipeFound, this.elapsedSec);
      this.pushHud(true);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      pr.vy += pr.gravity * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      let remove = pr.life <= 0;

      // Ground bounce or dissolve when gravity-driven projectile hits the floor
      if (pr.gravity < 0 && pr.y < this.level.bossGroundY + 0.35) {
        if (pr.maxBounces > 0 && pr.bounces < pr.maxBounces) {
          pr.y = this.level.bossGroundY + 0.35;
          pr.vy = Math.abs(pr.vy) * 0.72;
          pr.bounces++;
        } else {
          remove = true;
          this.spawnBurst(pr.x, Math.max(pr.y, this.level.bossGroundY + 0.25), 0, pr.fromBoss ? 0xff6b1a : 0x5c2d16, 6, 3.6, 0.75);
        }
      }

      pr.mesh.position.set(pr.x, pr.y, 0);
      if (pr.kind === 'boss-disc') {
        pr.mesh.rotation.y += dt * 14;
      } else if (pr.kind === 'spark' || pr.kind === 'boss-shock') {
        pr.mesh.rotation.x += dt * 6;
      } else {
        pr.mesh.rotation.x += dt * 10;
        pr.mesh.rotation.z += dt * 5;
      }

      if (!pr.fromBoss && !remove) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          if (Math.hypot(pr.x - e.x, pr.y - (e.y + 0.7)) < 1.18) {
            this.defeatEnemy(e, true);
            const col = pr.kind === 'spark' ? 0x38bdf8 : pr.kind === 'spicy' || pr.kind === 'inferno' ? 0xf97316 : 0x5c2d16;
            this.spawnBurst(pr.x, pr.y, 0, col, 12, 5.5, 1.0);
            remove = true;
            break;
          }
        }
        if (!remove && this.bossActive && !this.bossDefeated && this.bossFlash <= 0) {
          if (Math.hypot(pr.x - this.bossX, pr.y - (this.bossY + 1.8)) < 1.9) {
            this.damageBoss();
            const col = pr.kind === 'spark' ? 0x38bdf8 : pr.kind === 'spicy' || pr.kind === 'inferno' ? 0xf97316 : 0x5c2d16;
            this.spawnBurst(pr.x, pr.y, 0, col, 14, 6.0, 1.1);
            remove = true;
          }
        }
      } else if (!remove) {
        if (Math.hypot(pr.x - this.px, pr.y - (this.py + 0.85)) < 1.02) {
          this.hurtPlayer();
          this.spawnBurst(pr.x, pr.y, 0, 0xff6b1a, 10, 5.0, 1.0);
          remove = true;
        }
      }

      if (remove) {
        this.fxGroup.remove(pr.mesh);
        this.projectiles.splice(i, 1);
      }
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        this.fxGroup.remove(pt.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.mesh.position.x += pt.vx * dt;
      pt.mesh.position.y += pt.vy * dt;
      pt.mesh.position.z += pt.vz * dt;
      const t = 1 - pt.life / pt.maxLife;
      pt.mesh.scale.setScalar(pt.scale0 * t);
    }
  }

  private updateBlinking(dt: number) {
    this.blinkTimer -= dt;
    const isBlink = this.blinkTimer <= 0 && this.blinkTimer > -0.14;
    this.riso.leftLid.visible = isBlink;
    this.riso.rightLid.visible = isBlink;
    if (this.blinkTimer <= -0.14) {
      this.blinkTimer = 2.2 + Math.random() * 2.5;
    }
  }

  private updateRisoVisuals(dt: number, shadowGroundY: number) {
    this.riso.root.position.set(this.px, this.py, 0);
    this.riso.root.scale.setScalar(this.giantScale);
    const targetRotY = this.facing > 0 ? Math.PI * 0.5 - 0.5 : -Math.PI * 0.5 + 0.5;
    this.riso.root.rotation.y = THREE.MathUtils.damp(this.riso.root.rotation.y, targetRotY, 14, dt);

    // Invulnerability blink flash
    this.riso.root.visible = this.invulnTimer <= 0 || Math.floor(this.invulnTimer * 18) % 2 === 0;

    // Squash & stretch recovery
    this.squashY = THREE.MathUtils.damp(this.squashY, 1, 14, dt);
    const invSqrt = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.riso.bodyPivot.scale.set(invSqrt, this.squashY, invSqrt);

    // Double jump flip spin
    if (this.flipSpin > 0) {
      this.flipSpin = Math.max(0, this.flipSpin - dt * 16);
      this.riso.bodyPivot.rotation.x = this.flipSpin * this.facing;
    } else {
      this.riso.bodyPivot.rotation.x = THREE.MathUtils.damp(this.riso.bodyPivot.rotation.x, 0, 14, dt);
    }

    // Running / Idle / Jumping pose
    const speedRatio = Math.min(1, Math.abs(this.pvx) / MOVE_SPEED);
    if (this.dashTimer > 0) {
      this.riso.bodyPivot.rotation.z = -0.35;
      this.riso.leftArm.rotation.z = -0.8;
      this.riso.rightArm.rotation.z = 0.8;
    } else if (!this.grounded) {
      this.riso.bodyPivot.rotation.z = THREE.MathUtils.damp(this.riso.bodyPivot.rotation.z, 0, 10, dt);
      this.riso.leftArm.rotation.z = -0.95;
      this.riso.rightArm.rotation.z = 0.95;
      this.riso.leftLeg.rotation.x = -0.35;
      this.riso.rightLeg.rotation.x = 0.35;
    } else if (speedRatio > 0.12) {
      const cycle = this.animTime * 15;
      this.riso.bodyPivot.position.y = 0.92 + Math.abs(Math.sin(cycle)) * 0.12;
      this.riso.bodyPivot.rotation.z = Math.sin(cycle) * 0.08 * speedRatio;
      this.riso.leftLeg.rotation.x = Math.sin(cycle) * 0.78 * speedRatio;
      this.riso.rightLeg.rotation.x = -Math.sin(cycle) * 0.78 * speedRatio;
      this.riso.leftArm.rotation.z = Math.sin(cycle) * 0.45 * speedRatio - 0.15;
      this.riso.rightArm.rotation.z = -Math.sin(cycle) * 0.45 * speedRatio + 0.15;
    } else {
      this.riso.bodyPivot.position.y = 0.92 + Math.sin(this.animTime * 3.0) * 0.05;
      this.riso.bodyPivot.rotation.z = THREE.MathUtils.damp(this.riso.bodyPivot.rotation.z, 0, 10, dt);
      this.riso.leftLeg.rotation.x = THREE.MathUtils.damp(this.riso.leftLeg.rotation.x, 0, 12, dt);
      this.riso.rightLeg.rotation.x = THREE.MathUtils.damp(this.riso.rightLeg.rotation.x, 0, 12, dt);
      this.riso.leftArm.rotation.z = -0.1 + Math.sin(this.animTime * 2.5) * 0.08;
      this.riso.rightArm.rotation.z = 0.1 - Math.sin(this.animTime * 2.5) * 0.08;
    }

    this.updateBlinking(dt);

    // Contact shadow grounding
    if (shadowGroundY > -50) {
      const height = Math.max(0, this.py - shadowGroundY);
      const scale = Math.max(0.42, 1.0 - height * 0.09) * this.giantScale;
      this.risoShadow.visible = true;
      this.risoShadow.position.set(this.px, shadowGroundY + 0.04, 0);
      this.risoShadow.scale.setScalar(scale);
      (this.risoShadow.material as THREE.MeshBasicMaterial).opacity = Math.max(0.15, 0.72 - height * 0.08);
    } else {
      this.risoShadow.visible = false;
    }

    // Track directional shadow frustum cleanly around Riso
    this.sunLight.position.set(this.px + 14, this.py + 22, 18);
    this.sunLight.target.position.set(this.px, this.py, 0);
  }

  private updateCamera(dt: number) {
    let targetX: number;
    let targetY: number;
    let targetZ: number;
    const giantZoom = Math.max(0, (this.giantScale - 1) * 2.1);

    if (this.bossActive) {
      targetX = (this.level.bossArenaX + this.level.bossArenaEndX) * 0.5;
      targetY = this.level.bossGroundY + 4.4;
      targetZ = 20.5 + giantZoom * 0.75;
    } else {
      targetX = this.px + this.facing * 2.6 + this.pvx * 0.16;
      targetY = Math.max(1.8, this.py + 2.8 + giantZoom * 0.35);
      targetZ = 15.2 + (this.dashTimer > 0 ? 1.1 : 0) + giantZoom;
    }

    this.camX = THREE.MathUtils.damp(this.camX, targetX, 5.2, dt);
    this.camY = THREE.MathUtils.damp(this.camY, targetY, 4.0, dt);
    this.camZ = THREE.MathUtils.damp(this.camZ, targetZ, 4.5, dt);

    let sx = 0;
    let sy = 0;
    if (this.shakeMag > 0.01) {
      sx = (Math.random() - 0.5) * this.shakeMag;
      sy = (Math.random() - 0.5) * this.shakeMag;
      this.shakeMag = Math.max(0, this.shakeMag - dt * 1.4);
    }

    this.camera.position.set(this.camX + sx, this.camY + sy, this.camZ);
    this.camera.lookAt(this.camX, this.camY - 1.25, 0);
  }

  private pushHud(force = false) {
    const now = performance.now();
    if (!force && now - this.lastHudPush < 75) return;
    this.lastHudPush = now;

    const progress = THREE.MathUtils.clamp(this.px / Math.max(1, this.level?.bossArenaEndX ?? 150), 0, 1);
    const meta = this.level?.meta;
    this.onHud({
      mode: this.mode,
      worldId: this.worldId,
      worldName: meta?.name ?? 'Risol Village',
      worldIndex: meta?.index ?? 1,
      hp: this.hp,
      maxHp: this.maxHp,
      coins: this.coins,
      stars: this.stars,
      totalStars: 3,
      recipeFound: this.recipeFound,
      hasShield: this.hasShield,
      ability: this.ability,
      chocoTimer: this.chocoTimer,
      chocoMax: CHOCO_DURATION,
      giantTimer: this.giantTimer,
      giantMax: 16,
      isInhaling: this.mode === 'playing' && this.input.inhaleHeld && this.dashTimer <= 0,
      dashReady: this.dashCooldown <= 0,
      dashCooldownRatio: THREE.MathUtils.clamp(this.dashCooldown / DASH_COOLDOWN, 0, 1),
      bossActive: this.bossActive,
      bossName: meta?.bossName ?? 'Boss',
      bossHp: this.bossHp,
      bossMaxHp: this.bossMaxHp,
      elapsedSec: this.elapsedSec,
      progressRatio: progress,
      bannerText: this.bannerText,
      checkpointReached: this.checkpointReached,
      score: this.score,
      muted: this.sound.isMuted(),
      webglError: this.webglError,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          this.frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          this.frameId = window.setTimeout(cb, 80);
        }
      };
      this.frameId = window.setTimeout(poll, 5);
    } else {
      this.frameId = window.setTimeout(cb, 80);
    }
  }

  private tick = () => {
    if (this.disposed || this.webglError) return;
    const now = performance.now();
    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);
    this.pushHud(false);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('orientationchange', this.handleResize);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleFirstGesture);
    window.removeEventListener('blur', this.handleWindowBlur);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    this.sound.dispose();
    this.clearWorld();
    if (this.tex) this.tex.dispose();
    this.partGeo.dispose();
    this.chocoBallGeo.dispose();
    this.discGeo.dispose();
    this.boxShotGeo.dispose();
    this.boltGeo.dispose();
    this.chocoBallMat.dispose();
    this.spicyShotMat.dispose();
    this.infernoShotMat.dispose();
    this.sparkShotMat.dispose();
    this.bossShotMat.dispose();
    this.bossDiscMat.dispose();
    this.bossCocoaMat.dispose();
    this.bossBentoMat.dispose();
    if (this.renderer) this.renderer.dispose();
    // Silence unused tmpColor lint warning while keeping GC helper ready
    _tmpColor.setHex(0xffffff);
  }
}
