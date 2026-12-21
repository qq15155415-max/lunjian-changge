import {
  resolveFighterPoses,
  type CombatActionPose,
} from '../data/fighterPoses';

export type FighterPose = 'idle' | 'attack' | 'hit' | 'walk';

export interface LivingFighterOptions {
  src: string;
  facing: 'left' | 'right';
  pose?: FighterPose;
  alt: string;
  scale?: number;
  filter?: string;
  className?: string;
  combatPoses?: boolean;
  actionPose?: CombatActionPose;
  afterimagePose?: CombatActionPose;
}

function poseLayerHtml(
  src: string,
  pose: CombatActionPose,
  scale: number,
  active: boolean,
  alt: string,
): string {
  return `<img class="sprite-intact pose-layer ${active ? 'body is-active' : ''}" data-pose-layer="${pose}" src="${src}" alt="${active ? alt : ''}" ${active ? '' : 'aria-hidden="true"'} style="--pose-scale:${scale}" />`;
}

export function livingFighterHtml(options: LivingFighterOptions): string {
  const pose = options.pose ?? 'idle';
  const facingClass = options.facing === 'left' ? 'face-left' : 'face-right';
  const scale = options.scale ?? 1;
  const filter = options.filter && options.filter !== 'none' ? `filter:${options.filter};` : '';
  const actionPose = options.actionPose ?? (pose === 'attack' ? 'attack' : 'idle');
  const afterimagePose = options.afterimagePose ?? 'attack';

  if (options.combatPoses) {
    const poses = resolveFighterPoses(options.src);
    const afterSrc = afterimagePose === 'cast' ? poses.cast : poses.attack;
    const afterScale = afterimagePose === 'cast' ? poses.castScale : poses.attackScale;
    return `
    <div class="living-fighter ${facingClass} pose-${pose} action-${actionPose} ${options.className ?? ''}" data-living-fighter="1" data-combat-poses="1" data-action-pose="${actionPose}" style="${filter}--fighter-scale:${scale}">
      <span class="ground-shadow" aria-hidden="true"></span>
      <span class="qi-gather" aria-hidden="true"></span>
      <div class="sprite-flip">
        <img class="sprite-intact afterimage a1" src="${afterSrc}" alt="" aria-hidden="true" style="--pose-scale:${afterScale}" />
        <img class="sprite-intact afterimage a2" src="${afterSrc}" alt="" aria-hidden="true" style="--pose-scale:${afterScale}" />
        <img class="sprite-intact afterimage a3" src="${afterSrc}" alt="" aria-hidden="true" style="--pose-scale:${afterScale}" />
        <div class="pose-stack">
          ${poseLayerHtml(poses.idle, 'idle', 1, actionPose === 'idle', options.alt)}
          ${poseLayerHtml(poses.attack, 'attack', poses.attackScale, actionPose === 'attack', options.alt)}
          ${poseLayerHtml(poses.cast, 'cast', poses.castScale, actionPose === 'cast', options.alt)}
        </div>
      </div>
    </div>
  `;
  }

  const afterimages = pose === 'attack'
    ? `
      <img class="sprite-intact afterimage a1" src="${options.src}" alt="" aria-hidden="true" />
      <img class="sprite-intact afterimage a2" src="${options.src}" alt="" aria-hidden="true" />
      <img class="sprite-intact afterimage a3" src="${options.src}" alt="" aria-hidden="true" />
    `
    : '';
  return `
    <div class="living-fighter ${facingClass} pose-${pose} ${options.className ?? ''}" data-living-fighter="1" style="${filter}--fighter-scale:${scale}">
      <span class="ground-shadow" aria-hidden="true"></span>
      <span class="qi-gather" aria-hidden="true"></span>
      <div class="sprite-flip">
        ${afterimages}
        <img class="sprite-intact body" src="${options.src}" alt="${options.alt}" />
      </div>
    </div>
  `;
}

export function setLivingFighterActionPose(
  host: ParentNode,
  actionPose: CombatActionPose,
  extras: { punch?: boolean; hit?: boolean } = {},
): void {
  const living = (host instanceof HTMLElement && host.matches('[data-living-fighter]')
    ? host
    : host.querySelector<HTMLElement>('[data-living-fighter]')) ?? null;
  if (!living || living.dataset.combatPoses !== '1') return;
  living.dataset.actionPose = actionPose;
  living.classList.remove('action-idle', 'action-attack', 'action-cast', 'pose-strike-punch', 'pose-idle', 'pose-attack', 'pose-hit');
  living.classList.add(`action-${actionPose}`);
  if (extras.hit) living.classList.add('pose-hit');
  else if (actionPose === 'idle') living.classList.add('pose-idle');
  else living.classList.add('pose-attack');
  if (extras.punch) living.classList.add('pose-strike-punch');
  living.querySelectorAll<HTMLImageElement>('[data-pose-layer]').forEach((img) => {
    const active = img.dataset.poseLayer === actionPose;
    img.classList.toggle('is-active', active);
    img.classList.toggle('body', active);
    if (active) img.removeAttribute('aria-hidden');
    else img.setAttribute('aria-hidden', 'true');
  });
}
