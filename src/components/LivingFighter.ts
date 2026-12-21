import {
  resolveFighterPoses,
  type CombatActionPose,
} from '../data/fighterPoses';
import { spriteSheetUrlFromIdleSrc } from '../data/fighterSprites';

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

function spriteCanvasHtml(extraClass: string, sheet: string, hidden = false): string {
  return `<canvas class="sprite-intact sprite-sheet-canvas ${extraClass}" data-painted-sprite="1" data-sprite-sheet="${sheet}" width="320" height="426" ${hidden ? 'aria-hidden="true"' : ''}></canvas>`;
}

export function livingFighterHtml(options: LivingFighterOptions): string {
  const pose = options.pose ?? 'idle';
  const facingClass = options.facing === 'left' ? 'face-left' : 'face-right';
  const scale = options.scale ?? 1;
  const filter = options.filter && options.filter !== 'none' ? `filter:${options.filter};` : '';
  const actionPose = options.actionPose ?? (pose === 'attack' ? 'attack' : 'idle');

  if (options.combatPoses) {
    const poses = resolveFighterPoses(options.src);
    const sheet = spriteSheetUrlFromIdleSrc(options.src);
    return `
    <div class="living-fighter ${facingClass} pose-${pose} action-${actionPose} sheet-fallback ${options.className ?? ''}" data-living-fighter="1" data-combat-poses="1" data-sprite-combat="1" data-action-pose="${actionPose}" data-sprite-sheet="${sheet}" data-sprite-frame="0" data-idle-src="${poses.idle}" style="${filter}--fighter-scale:${scale}">
      <span class="ground-shadow" aria-hidden="true"></span>
      <span class="qi-gather" aria-hidden="true"></span>
      <div class="sprite-flip">
        ${spriteCanvasHtml('afterimage a1', sheet, true)}
        ${spriteCanvasHtml('afterimage a2', sheet, true)}
        ${spriteCanvasHtml('afterimage a3', sheet, true)}
        <div class="sprite-sheet-viewport">
          <img class="sprite-intact sprite-fallback body" src="${poses.idle}" alt="${options.alt}" />
          ${spriteCanvasHtml('body', sheet)}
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
