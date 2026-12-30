import { EnemyDef, LevelDef, PickupDef, PlatformDef, TrapDef, WorldId, WORLDS } from './types';

function coinArc(startX: number, endX: number, baseY: number, archH: number, count: number): PickupDef[] {
  const arr: PickupDef[] = [];
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    arr.push({
      x: startX + (endX - startX) * t,
      y: baseY + Math.sin(t * Math.PI) * archH,
      kind: 'coin',
    });
  }
  return arr;
}

function coinRow(startX: number, y: number, count: number, spacing = 1.45): PickupDef[] {
  const arr: PickupDef[] = [];
  for (let i = 0; i < count; i++) {
    arr.push({ x: startX + i * spacing, y, kind: 'coin' });
  }
  return arr;
}

export function buildLevel(worldId: WorldId): LevelDef {
  const meta = WORLDS.find((w) => w.id === worldId) ?? WORLDS[0];

  if (worldId === 'risol-village') {
    const platforms: PlatformDef[] = [
      { id: 'g1', x: -6, y: -2, w: 30, h: 2, d: 5.5, style: 'ground' },
      { id: 'w1', x: 10, y: 2.3, w: 6, h: 0.7, d: 3.6, style: 'wood' },
      { id: 'f1', x: 18, y: 4.1, w: 5.5, h: 0.75, d: 3.6, style: 'flour' },
      { id: 'g2', x: 27.5, y: -2, w: 22, h: 2, d: 5.5, style: 'ground' },
      { id: 'sp1', x: 43, y: 0, w: 1.9, h: 0.7, d: 1.9, style: 'spring' },
      { id: 'w2', x: 46.5, y: 4.3, w: 7, h: 0.7, d: 3.6, style: 'wood' },
      { id: 'b1', x: 52.5, y: -0.5, w: 13, h: 0.8, d: 4.2, style: 'bridge' },
      { id: 'g3', x: 69, y: -2, w: 24, h: 2, d: 5.5, style: 'ground' },
      { id: 'f2', x: 76, y: 2.6, w: 6, h: 0.75, d: 3.6, style: 'flour' },
      // Mid-stage expanded gauntlet with traps!
      { id: 'm1', x: 96.5, y: 1.0, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'x', moveRange: 3.6, moveSpeed: 1.35 },
      { id: 'g4', x: 108, y: -2, w: 24, h: 2, d: 5.5, style: 'ground' },
      { id: 'w3', x: 114, y: 2.7, w: 6, h: 0.7, d: 3.6, style: 'wood' },
      { id: 'sp2', x: 127, y: 0, w: 1.9, h: 0.7, d: 1.9, style: 'spring' },
      { id: 'f3', x: 131.5, y: 4.2, w: 8, h: 0.75, d: 3.6, style: 'flour' },
      { id: 'b2', x: 135, y: -0.6, w: 13, h: 0.8, d: 4.2, style: 'bridge' },
      { id: 'g5', x: 151.5, y: -2, w: 24, h: 2, d: 5.5, style: 'ground' },
      { id: 'm2', x: 179.5, y: 1.4, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'y', moveRange: 2.2, moveSpeed: 1.45 },
      { id: 'g6', x: 189, y: -2, w: 22, h: 2, d: 5.5, style: 'ground' },
      { id: 'w4', x: 196, y: 2.8, w: 5.5, h: 0.7, d: 3.6, style: 'wood' },
      // Secret high bonus shelf for Recipe Chest
      { id: 'sec1', x: 202.5, y: 5.5, w: 6.5, h: 0.75, d: 3.8, style: 'flour' },
      { id: 'sp3', x: 199, y: 3.5, w: 1.8, h: 0.7, d: 1.8, style: 'spring' },
      // Boss Arena
      { id: 'boss', x: 215, y: -2, w: 30, h: 2, d: 6.8, style: 'ground' },
      { id: 'bw1', x: 220.5, y: 2.7, w: 4.8, h: 0.65, d: 3.4, style: 'wood' },
      { id: 'bw2', x: 234.5, y: 2.7, w: 4.8, h: 0.65, d: 3.4, style: 'wood' },
    ];

    const traps: TrapDef[] = [
      { id: 'rt1', kind: 'spikes', x: 35.5, y: 0, size: 2.4, timed: false },
      { id: 'rt2', kind: 'pendulum', x: 59, y: 6.6, size: 4.4, speed: 2.0, phase: 0 },
      { id: 'rt3', kind: 'saw', x: 81.5, y: 0.55, size: 4.6, speed: 2.2 },
      { id: 'rt4', kind: 'spikes', x: 118, y: 0, size: 2.8, timed: true, speed: 2.2, phase: 0.4 },
      { id: 'rt5', kind: 'pendulum', x: 141.5, y: 6.6, size: 4.6, speed: 2.3, phase: 1.2 },
      { id: 'rt6', kind: 'saw', x: 164, y: 0.55, size: 5.2, speed: 2.5 },
      { id: 'rt7', kind: 'spikes', x: 194, y: 0, size: 2.4, timed: true, speed: 2.5 },
    ];

    const enemies: EnemyDef[] = [
      { x: 14, y: 0, minX: 9, maxX: 22, kind: 'chili', speed: 2.4 },
      { x: 31, y: 0, minX: 28, maxX: 34, kind: 'chili', speed: 2.6 },
      { x: 40, y: 0, minX: 38.5, maxX: 46, kind: 'cocoa-slime', speed: 2.1 },
      { x: 55, y: 0.3, minX: 53, maxX: 64, kind: 'chili', speed: 2.6 },
      { x: 75, y: 0, minX: 70, maxX: 79, kind: 'chili', speed: 2.9 },
      { x: 88, y: 0, minX: 84, maxX: 92, kind: 'cocoa-slime', speed: 2.3 },
      { x: 113, y: 0, minX: 109, maxX: 116.5, kind: 'chili', speed: 2.8 },
      { x: 124, y: 0, minX: 121.5, maxX: 126.5, kind: 'ember-chili', speed: 2.5 },
      { x: 136, y: 5.0, minX: 132, maxX: 139, kind: 'cocoa-slime', speed: 2.0 },
      { x: 158, y: 0, minX: 152.5, maxX: 161.5, kind: 'chili', speed: 3.1 },
      { x: 171, y: 0, minX: 168, maxX: 174.5, kind: 'snack-bot', speed: 2.6 },
      { x: 193, y: 0, minX: 190, maxX: 193.5, kind: 'chili', speed: 2.4 },
      { x: 204, y: 0, minX: 199, maxX: 209.5, kind: 'cocoa-slime', speed: 2.4 },
      // Flying bees & butterflies
      { x: 16, y: 3.1, minX: 11, maxX: 23, kind: 'butterfly', speed: 2.1, flyAmp: 0.9, flySpeed: 2.4 },
      { x: 47, y: 3.2, minX: 41, maxX: 52, kind: 'bee', speed: 3.2, flyAmp: 0.65, flySpeed: 3.6 },
      { x: 96, y: 3.4, minX: 89, maxX: 103, kind: 'butterfly', speed: 2.2, flyAmp: 1.0, flySpeed: 2.2 },
      { x: 130, y: 3.5, minX: 124, maxX: 138, kind: 'bee', speed: 3.4, flyAmp: 0.7, flySpeed: 3.8 },
      { x: 176, y: 3.4, minX: 169, maxX: 184, kind: 'bee', speed: 3.5, flyAmp: 0.75, flySpeed: 3.6 },
      { x: 201, y: 4.1, minX: 195, maxX: 208, kind: 'butterfly', speed: 2.3, flyAmp: 0.85, flySpeed: 2.5 },
    ];

    const pickups: PickupDef[] = [
      ...coinRow(5.5, 1.35, 4),
      { x: 11.8, y: 1.45, kind: 'mushroom' },
      ...coinArc(10, 17, 3.7, 1.8, 4),
      { x: 20.6, y: 6.1, kind: 'star' },
      ...coinRow(29.5, 1.35, 4),
      { x: 40, y: 1.5, kind: 'shield' },
      ...coinArc(43.5, 49, 5.2, 2.2, 4),
      ...coinRow(54, 1.8, 5),
      { x: 79, y: 4.7, kind: 'star' },
      { x: 86, y: 1.6, kind: 'choco' },
      ...coinArc(95, 105, 3.2, 2.2, 5),
      ...coinRow(110, 1.5, 4),
      { x: 121.5, y: 1.55, kind: 'mushroom' },
      { x: 135.5, y: 6.4, kind: 'star' },
      ...coinRow(154, 1.6, 5),
      { x: 169, y: 1.8, kind: 'shield' },
      ...coinArc(177, 187, 3.6, 2.4, 5),
      { x: 205.5, y: 6.4, kind: 'chest' },
      { x: 211.0, y: 1.55, kind: 'mushroom' },
      { x: 213.2, y: 1.7, kind: 'choco' },
    ];

    return {
      meta,
      length: 245,
      spawnX: 2,
      spawnY: 0.2,
      checkpointX: 72,
      checkpointY: 0,
      extraCheckpoints: [{ x: 153, y: 0 }],
      bossArenaX: 215,
      bossArenaEndX: 244,
      bossGroundY: 0,
      killY: -10,
      platforms,
      windZones: [],
      traps,
      enemies,
      pickups,
    };
  }

  if (worldId === 'chocolate-kingdom') {
    const platforms: PlatformDef[] = [
      { id: 'cg1', x: -6, y: -2, w: 22, h: 2, d: 5.5, style: 'wafer' },
      { id: 'cb1', x: 19.5, y: -0.6, w: 11, h: 0.8, d: 4.2, style: 'bridge' },
      { id: 'cm1', x: 34, y: 0.6, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'y', moveRange: 2.6, moveSpeed: 1.4 },
      { id: 'cg2', x: 43, y: -1, w: 20, h: 2, d: 5.2, style: 'wafer' },
      { id: 'csp1', x: 56, y: 1, w: 1.9, h: 0.7, d: 1.9, style: 'spring' },
      { id: 'ch1', x: 60, y: 5.1, w: 7, h: 0.8, d: 3.6, style: 'wafer' },
      { id: 'cm2', x: 70, y: 1.4, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'x', moveRange: 4.2, moveSpeed: 1.55 },
      { id: 'cg3', x: 82, y: -1.5, w: 22, h: 2, d: 5.5, style: 'wafer' },
      // Extended Chocolate Valley
      { id: 'cb2', x: 107.5, y: 0.4, w: 12, h: 0.8, d: 4.0, style: 'bridge' },
      { id: 'cr1', x: 123, y: 1.2, w: 5.2, h: 0.8, d: 3.8, style: 'crumble' },
      { id: 'cg4', x: 132, y: -1.2, w: 22, h: 2, d: 5.4, style: 'wafer' },
      { id: 'cm3', x: 158, y: 1.0, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'x', moveRange: 4.4, moveSpeed: 1.6 },
      { id: 'cb3', x: 170.5, y: 0.2, w: 12, h: 0.8, d: 4.0, style: 'bridge' },
      { id: 'cm4', x: 186, y: 1.2, w: 5.2, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'y', moveRange: 2.8, moveSpeed: 1.6 },
      { id: 'csec', x: 194, y: 5.3, w: 6.5, h: 0.8, d: 3.8, style: 'wafer' },
      { id: 'cg5', x: 194, y: -1.5, w: 16, h: 2, d: 5.2, style: 'wafer' },
      // Boss Arena
      { id: 'boss', x: 215, y: -2, w: 30, h: 2, d: 6.8, style: 'wafer' },
      { id: 'bw1', x: 221, y: 2.5, w: 4.8, h: 0.7, d: 3.5, style: 'biscuit-moving', moveAxis: 'y', moveRange: 1.3, moveSpeed: 1.2 },
      { id: 'bw2', x: 234, y: 2.5, w: 4.8, h: 0.7, d: 3.5, style: 'biscuit-moving', moveAxis: 'y', moveRange: 1.3, moveSpeed: 1.2, movePhase: Math.PI },
    ];

    const traps: TrapDef[] = [
      { id: 'ct1', kind: 'pendulum', x: 25, y: 6.8, size: 4.7, speed: 2.1, phase: 0 },
      { id: 'ct2', kind: 'spikes', x: 50, y: 1.0, size: 2.6, timed: true, speed: 2.1 },
      { id: 'ct3', kind: 'saw', x: 93, y: 1.05, size: 5.2, speed: 2.5 },
      { id: 'ct4', kind: 'pendulum', x: 113.5, y: 7.4, size: 4.5, speed: 2.4, phase: 0.8 },
      { id: 'ct5', kind: 'geyser', x: 141, y: 0.8, size: 5.4, speed: 1.8, phase: 0.2 },
      { id: 'ct6', kind: 'saw', x: 176.5, y: 1.55, size: 4.4, speed: 2.6 },
      { id: 'ct7', kind: 'spikes', x: 202, y: 0.5, size: 2.8, timed: true, speed: 2.4 },
    ];

    const enemies: EnemyDef[] = [
      { x: 9, y: 0, minX: 4, maxX: 13.5, kind: 'cocoa-slime', speed: 2.4 },
      { x: 25, y: 0.2, minX: 20.5, maxX: 29.5, kind: 'cocoa-slime', speed: 2.3 },
      { x: 47, y: 1, minX: 44, maxX: 54, kind: 'chili', speed: 2.9 },
      { x: 87, y: 0.5, minX: 83, maxX: 100, kind: 'cocoa-slime', speed: 2.8 },
      { x: 114, y: 1.2, minX: 108.5, maxX: 118.5, kind: 'cocoa-slime', speed: 2.5 },
      { x: 138, y: 0.8, minX: 133, maxX: 149, kind: 'ember-chili', speed: 2.9 },
      { x: 148, y: 0.8, minX: 142, maxX: 152, kind: 'cocoa-slime', speed: 2.5 },
      { x: 176, y: 1.0, minX: 171.5, maxX: 181.5, kind: 'chili', speed: 3.1 },
      { x: 198, y: 0.5, minX: 195, maxX: 208, kind: 'cocoa-slime', speed: 2.6 },
      // Flying bees & butterflies
      { x: 24, y: 2.6, minX: 18, maxX: 31, kind: 'butterfly', speed: 2.2, flyAmp: 0.9, flySpeed: 2.5 },
      { x: 63, y: 3.6, minX: 56, maxX: 69, kind: 'bee', speed: 3.5, flyAmp: 0.7, flySpeed: 3.8 },
      { x: 112, y: 3.3, minX: 105, maxX: 119, kind: 'butterfly', speed: 2.3, flyAmp: 1.0, flySpeed: 2.3 },
      { x: 154, y: 3.5, minX: 147, maxX: 162, kind: 'bee', speed: 3.6, flyAmp: 0.8, flySpeed: 3.9 },
      { x: 189, y: 3.6, minX: 183, maxX: 196, kind: 'butterfly', speed: 2.4, flyAmp: 0.95, flySpeed: 2.5 },
    ];

    const pickups: PickupDef[] = [
      ...coinRow(4.5, 1.4, 4),
      { x: 11.2, y: 1.5, kind: 'mushroom' },
      ...coinArc(18, 32, 2.0, 2.2, 5),
      { x: 36.5, y: 4.5, kind: 'star' },
      { x: 45.5, y: 2.5, kind: 'shield' },
      ...coinRow(61, 6.8, 3),
      { x: 64.5, y: 7.1, kind: 'star' },
      { x: 85, y: 2.1, kind: 'choco' },
      ...coinRow(89, 2.0, 5),
      ...coinArc(106, 121, 2.6, 2.4, 5),
      { x: 119, y: 2.4, kind: 'mushroom' },
      ...coinRow(134, 2.3, 4),
      { x: 151, y: 2.4, kind: 'shield' },
      ...coinArc(158, 169, 3.0, 2.2, 5),
      { x: 197, y: 6.2, kind: 'chest' },
      { x: 198.5, y: 8.4, kind: 'star' },
      { x: 210.5, y: 1.6, kind: 'mushroom' },
      { x: 213, y: 1.8, kind: 'choco' },
    ];

    return {
      meta,
      length: 245,
      spawnX: 2,
      spawnY: 0.2,
      checkpointX: 84,
      checkpointY: 0.5,
      extraCheckpoints: [{ x: 135, y: 0.8 }],
      bossArenaX: 215,
      bossArenaEndX: 244,
      bossGroundY: 0,
      killY: -8,
      hazardY: -4.2,
      platforms,
      windZones: [],
      traps,
      enemies,
      pickups,
    };
  }

  if (worldId === 'chili-mountain') {
    const platforms: PlatformDef[] = [
      { id: 'mg1', x: -6, y: -2, w: 20, h: 2, d: 5.5, style: 'rock' },
      { id: 'mc1', x: 17.5, y: -0.4, w: 4.8, h: 0.85, d: 3.8, style: 'crumble' },
      { id: 'mc2', x: 25.5, y: 0.6, w: 4.8, h: 0.85, d: 3.8, style: 'crumble' },
      { id: 'mg2', x: 33.5, y: -1, w: 18, h: 2, d: 5.4, style: 'rock' },
      { id: 'mr1', x: 55, y: 1.6, w: 6.2, h: 0.85, d: 3.8, style: 'rock' },
      { id: 'mc3', x: 64.5, y: 2.3, w: 4.8, h: 0.85, d: 3.8, style: 'crumble' },
      { id: 'mg3', x: 73, y: -1.5, w: 22, h: 2, d: 5.5, style: 'rock' },
      // Extended Caldera Gauntlet
      { id: 'mc4', x: 99, y: 0.8, w: 5.0, h: 0.85, d: 3.8, style: 'crumble' },
      { id: 'mr2', x: 108, y: 2.6, w: 7, h: 0.85, d: 3.8, style: 'rock' },
      { id: 'mg4', x: 119, y: -1.2, w: 22, h: 2, d: 5.4, style: 'rock' },
      { id: 'm1', x: 145, y: 0.8, w: 5.4, h: 0.85, d: 3.8, style: 'biscuit-moving', moveAxis: 'x', moveRange: 4.2, moveSpeed: 1.75 },
      { id: 'mg5', x: 156, y: -1, w: 20, h: 2, d: 5.4, style: 'rock' },
      { id: 'mc5', x: 179.5, y: 1.0, w: 5.0, h: 0.85, d: 3.8, style: 'crumble' },
      { id: 'mr3', x: 188, y: 2.9, w: 6.5, h: 0.85, d: 3.8, style: 'rock' },
      { id: 'mhigh', x: 196.5, y: 5.9, w: 6.5, h: 0.85, d: 3.8, style: 'rock' },
      { id: 'mg6', x: 197, y: -1.2, w: 14, h: 2, d: 5.2, style: 'rock' },
      // Boss Arena
      { id: 'boss', x: 215, y: -2, w: 30, h: 2, d: 6.8, style: 'rock' },
      { id: 'bw1', x: 220.5, y: 2.6, w: 4.6, h: 0.75, d: 3.5, style: 'rock' },
      { id: 'bw2', x: 234.5, y: 2.6, w: 4.6, h: 0.75, d: 3.5, style: 'rock' },
    ];

    const windZones = [
      { x: 51, y: -2, w: 3.8, h: 9.5, strength: 42 },
      { x: 103.5, y: -2, w: 4.0, h: 10.2, strength: 45 },
      { x: 183.5, y: -2, w: 4.2, h: 10.5, strength: 46 },
    ];

    const traps: TrapDef[] = [
      { id: 'mt1', kind: 'geyser', x: 40, y: 1.0, size: 5.6, speed: 1.9, phase: 0 },
      { id: 'mt2', kind: 'geyser', x: 46.5, y: 1.0, size: 5.6, speed: 1.9, phase: 1.5 },
      { id: 'mt3', kind: 'saw', x: 84, y: 1.05, size: 5.6, speed: 2.7 },
      { id: 'mt4', kind: 'pendulum', x: 111.5, y: 9.4, size: 4.8, speed: 2.5, phase: 0.4 },
      { id: 'mt5', kind: 'spikes', x: 127, y: 0.8, size: 3.0, timed: true, speed: 2.6 },
      { id: 'mt6', kind: 'geyser', x: 135, y: 0.8, size: 5.8, speed: 2.2, phase: 0.6 },
      { id: 'mt7', kind: 'saw', x: 165, y: 1.55, size: 5.4, speed: 2.8 },
      { id: 'mt8', kind: 'spikes', x: 204, y: 0.8, size: 2.8, timed: true, speed: 2.6 },
    ];

    const enemies: EnemyDef[] = [
      { x: 7.5, y: 0, minX: 4, maxX: 12, kind: 'ember-chili', speed: 2.8 },
      { x: 43, y: 1, minX: 35, maxX: 49, kind: 'ember-chili', speed: 3.2 },
      { x: 79, y: 0.5, minX: 74, maxX: 92, kind: 'ember-chili', speed: 3.3 },
      { x: 111, y: 3.5, minX: 108.5, maxX: 114, kind: 'chili', speed: 2.5 },
      { x: 124, y: 0.8, minX: 120, maxX: 138, kind: 'ember-chili', speed: 3.4 },
      { x: 162, y: 1, minX: 157, maxX: 173, kind: 'ember-chili', speed: 3.5 },
      { x: 171, y: 1, minX: 159, maxX: 174, kind: 'cocoa-slime', speed: 2.5 },
      { x: 201, y: 0.8, minX: 198, maxX: 209, kind: 'ember-chili', speed: 3.5 },
      // Flying bees & butterflies
      { x: 22, y: 2.8, minX: 16, maxX: 29, kind: 'bee', speed: 3.4, flyAmp: 0.8, flySpeed: 3.7 },
      { x: 61, y: 4.0, minX: 55, maxX: 69, kind: 'butterfly', speed: 2.3, flyAmp: 1.0, flySpeed: 2.5 },
      { x: 96, y: 3.3, minX: 89, maxX: 103, kind: 'bee', speed: 3.7, flyAmp: 0.75, flySpeed: 4.0 },
      { x: 147, y: 3.6, minX: 140, maxX: 155, kind: 'butterfly', speed: 2.4, flyAmp: 0.9, flySpeed: 2.4 },
      { x: 184, y: 3.9, minX: 177, maxX: 192, kind: 'bee', speed: 3.8, flyAmp: 0.8, flySpeed: 4.1 },
    ];

    const pickups: PickupDef[] = [
      { x: 10.5, y: 1.5, kind: 'mushroom' },
      ...coinArc(14, 30, 1.5, 2.8, 6),
      { x: 27.8, y: 4.1, kind: 'star' },
      { x: 37.5, y: 2.5, kind: 'shield' },
      ...coinRow(55.5, 3.7, 4),
      { x: 67, y: 5.5, kind: 'star' },
      { x: 80, y: 2.1, kind: 'choco' },
      ...coinRow(82, 1.8, 4),
      { x: 112.5, y: 4.9, kind: 'mushroom' },
      ...coinRow(121, 2.5, 5),
      { x: 138, y: 2.5, kind: 'shield' },
      ...coinArc(144, 155, 2.9, 2.4, 5),
      { x: 199.5, y: 6.8, kind: 'chest' },
      { x: 201.5, y: 8.8, kind: 'star' },
      { x: 210.5, y: 1.8, kind: 'mushroom' },
      { x: 213, y: 1.8, kind: 'choco' },
    ];

    return {
      meta,
      length: 245,
      spawnX: 2,
      spawnY: 0.2,
      checkpointX: 75,
      checkpointY: 0.5,
      extraCheckpoints: [{ x: 121, y: 0.8 }],
      bossArenaX: 215,
      bossArenaEndX: 244,
      bossGroundY: 0,
      killY: -8,
      hazardY: -4.1,
      platforms,
      windZones,
      traps,
      enemies,
      pickups,
    };
  }

  // World 4: Jajanan City (Extended Neon Food Metropolis)
  const platforms: PlatformDef[] = [
    { id: 'jg1', x: -6, y: -2, w: 22, h: 2, d: 5.5, style: 'city-deck' },
    { id: 'jm1', x: 19, y: 1.2, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'x', moveRange: 3.8, moveSpeed: 1.75 },
    { id: 'jc1', x: 28, y: 2.4, w: 15, h: 1.1, d: 4.8, style: 'city-deck' },
    { id: 'jsp1', x: 40, y: 3.5, w: 1.9, h: 0.7, d: 1.9, style: 'spring' },
    { id: 'jc2', x: 45, y: 6.2, w: 9, h: 0.9, d: 3.8, style: 'city-deck' },
    { id: 'jb1', x: 49, y: 0.4, w: 14, h: 0.8, d: 4.2, style: 'bridge' },
    { id: 'jm2', x: 66.5, y: 1.6, w: 5.2, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'y', moveRange: 3.0, moveSpeed: 1.7 },
    { id: 'jg2', x: 75.5, y: -1, w: 24, h: 2, d: 5.5, style: 'city-deck' },
    // Extended Rooftop Skybridges
    { id: 'jcr1', x: 103, y: 1.4, w: 5.0, h: 0.8, d: 3.8, style: 'crumble' },
    { id: 'jc3', x: 112, y: 2.5, w: 14, h: 1, d: 4.6, style: 'city-deck' },
    { id: 'jb2', x: 130, y: 0.8, w: 14, h: 0.8, d: 4.2, style: 'bridge' },
    { id: 'jm3', x: 147.5, y: 1.6, w: 5.5, h: 0.8, d: 3.8, style: 'biscuit-moving', moveAxis: 'x', moveRange: 4.4, moveSpeed: 1.8 },
    { id: 'jg3', x: 159, y: -1, w: 22, h: 2, d: 5.5, style: 'city-deck' },
    { id: 'jcr2', x: 184.5, y: 1.4, w: 5.0, h: 0.8, d: 3.8, style: 'crumble' },
    { id: 'jc4', x: 193, y: 2.5, w: 10, h: 1, d: 4.4, style: 'city-deck' },
    { id: 'jsp2', x: 199.5, y: 3.5, w: 1.9, h: 0.7, d: 1.9, style: 'spring' },
    { id: 'jsec', x: 203.5, y: 6.6, w: 6.8, h: 0.9, d: 3.8, style: 'city-deck' },
    { id: 'jg4', x: 199, y: -1, w: 12, h: 2, d: 5.2, style: 'city-deck' },
    // Boss Arena
    { id: 'boss', x: 215, y: -2, w: 30, h: 2, d: 6.8, style: 'city-deck' },
    { id: 'bw1', x: 220.5, y: 2.6, w: 4.8, h: 0.75, d: 3.6, style: 'city-deck' },
    { id: 'bw2', x: 234.5, y: 2.6, w: 4.8, h: 0.75, d: 3.6, style: 'city-deck' },
  ];

  const traps: TrapDef[] = [
    { id: 'jt1', kind: 'saw', x: 35, y: 4.05, size: 4.2, speed: 2.8 },
    { id: 'jt2', kind: 'pendulum', x: 56, y: 7.4, size: 4.8, speed: 2.4, phase: 0.2 },
    { id: 'jt3', kind: 'spikes', x: 87, y: 1.0, size: 3.0, timed: true, speed: 2.6 },
    { id: 'jt4', kind: 'saw', x: 119, y: 4.05, size: 4.6, speed: 3.0 },
    { id: 'jt5', kind: 'pendulum', x: 137, y: 7.8, size: 4.8, speed: 2.6, phase: 1.1 },
    { id: 'jt6', kind: 'geyser', x: 169, y: 1.0, size: 5.6, speed: 2.3, phase: 0.4 },
    { id: 'jt7', kind: 'spikes', x: 205, y: 1.0, size: 2.8, timed: true, speed: 2.8 },
  ];

  const enemies: EnemyDef[] = [
    { x: 9, y: 0, minX: 4.5, maxX: 14, kind: 'snack-bot', speed: 3.1 },
    { x: 33, y: 3.5, minX: 29, maxX: 39, kind: 'snack-bot', speed: 3.3 },
    { x: 54, y: 1.2, minX: 50, maxX: 61, kind: 'ember-chili', speed: 3.0 },
    { x: 82, y: 1, minX: 77, maxX: 96, kind: 'snack-bot', speed: 3.5 },
    { x: 117, y: 3.5, minX: 113, maxX: 124, kind: 'snack-bot', speed: 3.4 },
    { x: 136, y: 1.6, minX: 131, maxX: 142, kind: 'ember-chili', speed: 3.2 },
    { x: 164, y: 1, minX: 160, maxX: 179, kind: 'snack-bot', speed: 3.7 },
    { x: 174, y: 1, minX: 162, maxX: 178, kind: 'cocoa-slime', speed: 2.7 },
    { x: 196, y: 3.5, minX: 193.5, maxX: 198.5, kind: 'snack-bot', speed: 2.8 },
    // Flying bees & butterflies
    { x: 23, y: 3.4, minX: 16, maxX: 29, kind: 'butterfly', speed: 2.4, flyAmp: 0.95, flySpeed: 2.6 },
    { x: 58, y: 3.8, minX: 51, maxX: 65, kind: 'bee', speed: 3.8, flyAmp: 0.75, flySpeed: 4.1 },
    { x: 105, y: 3.8, minX: 98, maxX: 112, kind: 'bee', speed: 3.9, flyAmp: 0.8, flySpeed: 4.0 },
    { x: 147, y: 3.8, minX: 140, maxX: 155, kind: 'butterfly', speed: 2.5, flyAmp: 1.0, flySpeed: 2.5 },
    { x: 185, y: 4.1, minX: 179, maxX: 192, kind: 'bee', speed: 4.0, flyAmp: 0.8, flySpeed: 4.2 },
  ];

  const pickups: PickupDef[] = [
    ...coinRow(4, 1.4, 4),
    { x: 12.2, y: 1.5, kind: 'mushroom' },
    ...coinArc(18, 27, 3.0, 2.2, 5),
    { x: 49.5, y: 8.6, kind: 'star' },
    ...coinRow(50.5, 2.4, 4),
    { x: 78.5, y: 2.5, kind: 'shield' },
    { x: 92, y: 2.5, kind: 'choco' },
    ...coinRow(81, 1.6, 5),
    { x: 105.5, y: 4.8, kind: 'star' },
    ...coinRow(114, 4.6, 5),
    { x: 136.5, y: 3.2, kind: 'mushroom' },
    { x: 161, y: 2.5, kind: 'shield' },
    ...coinArc(146, 157, 3.4, 2.2, 5),
    { x: 206.8, y: 7.5, kind: 'chest' },
    { x: 208.5, y: 9.1, kind: 'star' },
    { x: 210.5, y: 2.0, kind: 'mushroom' },
    { x: 213, y: 2.0, kind: 'choco' },
  ];

  return {
    meta,
    length: 245,
    spawnX: 2,
    spawnY: 0.2,
    checkpointX: 78,
    checkpointY: 1,
    extraCheckpoints: [{ x: 161, y: 1 }],
    bossArenaX: 215,
    bossArenaEndX: 244,
    bossGroundY: 0,
    killY: -9,
    platforms,
    windZones: [],
    traps,
    enemies,
    pickups,
  };
}
