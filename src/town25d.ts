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
  facing: 'left' | 'right';
  walking: boolean;
  npc: boolean;
  phase: number;
  emote: 'none' | 'bow' | 'look';
  lookDir: number;
  nextEmote: number;
  dust: Array<{ x: number; y: number; life: number; vx: number }>;
}

const POLYGON = townLayout.walkable_plaza.polygon as Array<[number, number]>;
const SPAWNS: Array<[number, number]> = [
  [40, 45], [58, 42], [46, 58], [64, 66], [74, 78], [36, 50], [52, 72], [70, 54],
];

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
  let best = { x: SPAWNS[0][0], y: SPAWNS[0][1] };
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

export function spawnActors(
  player: { name: string; sprite: string; filter?: string; scale?: number },
  npcs: Array<{ id: string; name: string; sprite: string; filter?: string; scale?: number }>,
): TownActor[] {
  const actors: TownActor[] = [
    {
      id: 'player',
      name: player.name,
      sprite: player.sprite,
      filter: player.filter || 'sepia(0.1) saturate(0.9)',
      scale: player.scale ?? 1,
      x: SPAWNS[0][0],
      y: SPAWNS[0][1],
      tx: SPAWNS[0][0],
      ty: SPAWNS[0][1],
      facing: 'right',
      walking: false,
      npc: false,
      phase: 0.2,
      emote: 'none',
      lookDir: 0,
      nextEmote: 1.6,
      dust: [],
    },
  ];
  npcs.forEach((npc, index) => {
    const spawn = SPAWNS[(index + 1) % SPAWNS.length];
    const dest = SPAWNS[(index + 3) % SPAWNS.length];
    actors.push({
      id: npc.id,
      name: npc.name,
      sprite: npc.sprite,
      filter: npc.filter || 'sepia(0.12) saturate(0.88)',
      scale: npc.scale ?? 1,
      x: spawn[0],
      y: spawn[1],
      tx: dest[0],
      ty: dest[1],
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
      if (time > actor.nextEmote) {
        actor.emote = Math.random() > 0.5 ? 'bow' : 'look';
        actor.lookDir = Math.random() > 0.5 ? 1 : -1;
        actor.nextEmote = time + 2.8 + Math.random() * 2.4;
      } else if (time > actor.nextEmote - 2.1) {
        actor.emote = 'none';
        actor.lookDir = 0;
      }
      if (actor.npc && Math.random() < 0.012) {
        const next = SPAWNS[(index + Math.floor(Math.random() * SPAWNS.length)) % SPAWNS.length];
        const clamped = clampToPlaza(next[0] + (Math.random() * 6 - 3), next[1] + (Math.random() * 6 - 3));
        actor.tx = clamped.x;
        actor.ty = clamped.y;
      }
      return;
    }
    actor.walking = true;
    actor.emote = 'none';
    actor.facing = dx >= 0 ? 'right' : 'left';
    const speed = actor.npc ? 7 : 16;
    const step = Math.min(dist, speed * dt);
    actor.x += (dx / dist) * step;
    actor.y += (dy / dist) * step;
    if (Math.random() < 0.28) {
      actor.dust.push({
        x: 0.5 - (actor.facing === 'right' ? 0.12 : -0.12),
        y: 0.9,
        life: 1,
        vx: actor.facing === 'right' ? -0.18 : 0.18,
      });
    }
  });
}
