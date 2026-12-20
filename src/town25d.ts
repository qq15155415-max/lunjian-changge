import townLayout from './data/town-layout.json';

export interface TownActor {
  id: string;
  name: string;
  sprite: string;
  filter: string;
  scale: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  vx: number;
  vy: number;
  facing: 'left' | 'right';
  walking: boolean;
  npc: boolean;
  phase: number;
  emote: 'none' | 'bow' | 'look' | 'flourish';
  lookDir: number;
  nextEmote: number;
  dust: Array<{ x: number; y: number; life: number; vx: number }>;
}

const POLYGON = townLayout.walkable_plaza.polygon as Array<[number, number]>;
export const TOWN_WAYPOINTS: Array<[number, number]> = [
  [38, 42], [52, 40], [64, 44],
  [34, 54], [48, 56], [62, 58],
  [28, 62], [42, 68], [56, 70], [72, 68],
  [38, 80], [54, 86], [68, 82],
  [76, 50], [46, 48], [60, 76],
];

const LANDMARK_KEEPOUT = [
  { x: 22, y: 30, r: 8 },
  { x: 50, y: 22, r: 7 },
  { x: 78, y: 30, r: 8 },
  { x: 79.5, y: 56, r: 7 },
  { x: 50.5, y: 75, r: 6 },
  { x: 70, y: 80, r: 6 },
  { x: 32, y: 70, r: 6 },
  { x: 82, y: 64, r: 6 },
];

export const MIN_SEPARATION = 13.5;

export const TOWN_LANDMARKS = [
  { id: 'tavern', label: '醉仙客棧', x: 22, y: 30 },
  { id: 'huashan', label: '華山石碑', x: 50, y: 22 },
  { id: 'library', label: '藏經武館', x: 78, y: 30 },
  { id: 'arena', label: '演武擂台', x: townLayout.landmarks['演武擂台'].entrance[0], y: townLayout.landmarks['演武擂台'].entrance[1] },
  { id: 'bounty', label: '每日懸賞', x: townLayout.landmarks['每日懸賞告示牌'].entrance[0], y: townLayout.landmarks['每日懸賞告示牌'].entrance[1] },
  { id: 'shop', label: '珍寶商城', x: 70, y: 80 },
  { id: 'sect', label: '門派山門', x: 32, y: 70 },
  { id: 'pack', label: '行囊背包', x: 82, y: 64 },
] as const;

export function depthScale(y: number): number {
  const t = Math.max(0, Math.min(1, (y - 36) / 54));
  return 0.76 + t * 0.3;
}

export function pointInPlaza(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = POLYGON.length - 1; i < POLYGON.length; j = i, i += 1) {
    const [xi, yi] = POLYGON[i];
    const [xj, yj] = POLYGON[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 0.0001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function clampToPlaza(x: number, y: number): { x: number; y: number } {
  if (pointInPlaza(x, y)) return { x, y };
  let best = { x: TOWN_WAYPOINTS[0][0], y: TOWN_WAYPOINTS[0][1] };
  let bestDist = Infinity;
  for (let py = 34; py <= 96; py += 2) {
    for (let px = 24; px <= 88; px += 2) {
      if (!pointInPlaza(px, py)) continue;
      const dist = (px - x) ** 2 + (py - y) ** 2;
      if (dist < bestDist) {
        bestDist = dist;
        best = { x: px, y: py };
      }
    }
  }
  return best;
}

function nearLandmark(x: number, y: number): boolean {
  return LANDMARK_KEEPOUT.some((mark) => Math.hypot(mark.x - x, mark.y - y) < mark.r);
}

export function pickSeparatedPoint(
  actors: Array<{ id: string; x: number; y: number }>,
  selfId: string,
  prefer?: { x: number; y: number },
): { x: number; y: number } {
  const others = actors.filter((actor) => actor.id !== selfId);
  const candidates = [
    ...(prefer ? [prefer] : []),
    ...TOWN_WAYPOINTS.map(([x, y]) => ({ x, y })),
  ];
  let best = clampToPlaza(prefer?.x ?? TOWN_WAYPOINTS[0][0], prefer?.y ?? TOWN_WAYPOINTS[0][1]);
  let bestScore = -Infinity;
  candidates.forEach((point) => {
    const clamped = clampToPlaza(point.x, point.y);
    if (nearLandmark(clamped.x, clamped.y)) return;
    const nearest = others.reduce((min, actor) => Math.min(min, Math.hypot(actor.x - clamped.x, actor.y - clamped.y)), 99);
    const score = nearest - (prefer ? Math.hypot(prefer.x - clamped.x, prefer.y - clamped.y) * 0.08 : 0);
    if (nearest >= MIN_SEPARATION && score > bestScore) {
      bestScore = score;
      best = clamped;
    } else if (bestScore === -Infinity && nearest > bestScore) {
      bestScore = nearest;
      best = clamped;
    }
  });
  return best;
}

export function spawnActors(
  player: { name: string; sprite: string; filter?: string; scale?: number },
  npcs: Array<{ id: string; name: string; sprite: string; filter?: string; scale?: number }>,
): TownActor[] {
  const actors: TownActor[] = [];
  const playerSpawn = pickSeparatedPoint([], 'player', { x: TOWN_WAYPOINTS[0][0], y: TOWN_WAYPOINTS[0][1] });
  actors.push({
    id: 'player',
    name: player.name,
    sprite: player.sprite,
    filter: player.filter || 'sepia(0.1) saturate(0.9)',
    scale: player.scale ?? 1,
    x: playerSpawn.x,
    y: playerSpawn.y,
    tx: playerSpawn.x,
    ty: playerSpawn.y,
    vx: 0,
    vy: 0,
    facing: 'right',
    walking: false,
    npc: false,
    phase: 0.2,
    emote: 'none',
    lookDir: 0,
    nextEmote: 1.6,
    dust: [],
  });
  npcs.forEach((npc, index) => {
    const spawn = pickSeparatedPoint(actors, npc.id, { x: TOWN_WAYPOINTS[(index + 2) % TOWN_WAYPOINTS.length][0], y: TOWN_WAYPOINTS[(index + 2) % TOWN_WAYPOINTS.length][1] });
    const dest = pickSeparatedPoint(actors, npc.id, { x: TOWN_WAYPOINTS[(index + 6) % TOWN_WAYPOINTS.length][0], y: TOWN_WAYPOINTS[(index + 6) % TOWN_WAYPOINTS.length][1] });
    actors.push({
      id: npc.id,
      name: npc.name,
      sprite: npc.sprite,
      filter: npc.filter || 'sepia(0.12) saturate(0.88)',
      scale: npc.scale ?? 1,
      x: spawn.x,
      y: spawn.y,
      tx: dest.x,
      ty: dest.y,
      vx: 0,
      vy: 0,
      facing: index % 2 === 0 ? 'left' : 'right',
      walking: true,
      npc: true,
      phase: index * 0.7,
      emote: 'none',
      lookDir: 0,
      nextEmote: 2 + index * 0.4,
      dust: [],
    });
  });
  return actors;
}

function separateActors(actors: TownActor[]): void {
  for (let i = 0; i < actors.length; i += 1) {
    for (let j = i + 1; j < actors.length; j += 1) {
      const a = actors[i];
      const b = actors[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.001;
      if (dist >= MIN_SEPARATION) continue;
      const push = (MIN_SEPARATION - dist) * 0.5;
      const nx = dx / dist;
      const ny = dy / dist;
      const aNext = clampToPlaza(a.x - nx * push, a.y - ny * push);
      const bNext = clampToPlaza(b.x + nx * push, b.y + ny * push);
      a.x = aNext.x;
      a.y = aNext.y;
      b.x = bNext.x;
      b.y = bNext.y;
    }
  }
}

export function stepActors(actors: TownActor[], dt: number, time: number): void {
  actors.forEach((actor, index) => {
    actor.dust = actor.dust
      .map((puff) => ({ ...puff, life: puff.life - dt * 1.6, x: puff.x + puff.vx * dt, y: puff.y - dt * 0.08 }))
      .filter((puff) => puff.life > 0);
    const dx = actor.tx - actor.x;
    const dy = actor.ty - actor.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.35) {
      actor.walking = false;
      actor.vx = 0;
      actor.vy = 0;
      if (time > actor.nextEmote) {
        const roll = Math.random();
        actor.emote = roll > 0.66 ? 'flourish' : roll > 0.33 ? 'bow' : 'look';
        actor.lookDir = Math.random() > 0.5 ? 1 : -1;
        actor.nextEmote = time + 2.4 + Math.random() * 2.2;
      } else if (time > actor.nextEmote - 1.8) {
        actor.emote = 'none';
        actor.lookDir = 0;
      }
      if (actor.npc && Math.random() < 0.014) {
        const next = pickSeparatedPoint(actors, actor.id, {
          x: TOWN_WAYPOINTS[(index + Math.floor(Math.random() * TOWN_WAYPOINTS.length)) % TOWN_WAYPOINTS.length][0],
          y: TOWN_WAYPOINTS[(index + Math.floor(Math.random() * TOWN_WAYPOINTS.length)) % TOWN_WAYPOINTS.length][1],
        });
        actor.tx = next.x;
        actor.ty = next.y;
      }
      return;
    }
    actor.walking = true;
    actor.emote = 'none';
    actor.facing = dx >= 0 ? 'right' : 'left';
    const speed = actor.npc ? 6.2 : 14;
    const step = Math.min(dist, speed * dt);
    actor.vx = (dx / dist) * speed;
    actor.vy = (dy / dist) * speed;
    actor.x += (dx / dist) * step;
    actor.y += (dy / dist) * step;
    if (Math.random() < 0.34) {
      actor.dust.push({
        x: 0.5 - (actor.facing === 'right' ? 0.12 : -0.12),
        y: 0.92,
        life: 1,
        vx: actor.facing === 'right' ? -0.18 : 0.18,
      });
    }
  });
  separateActors(actors);
}
