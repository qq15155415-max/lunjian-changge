export type FighterPose = 'idle' | 'attack' | 'hit' | 'walk';

export interface LivingFighterOptions {
  src: string;
  facing: 'left' | 'right';
  pose?: FighterPose;
  alt: string;
  scale?: number;
  filter?: string;
  className?: string;
}

export function livingFighterHtml(options: LivingFighterOptions): string {
  const pose = options.pose ?? 'idle';
  const facingClass = options.facing === 'left' ? 'face-left' : 'face-right';
  const scale = options.scale ?? 1;
  const filter = options.filter && options.filter !== 'none' ? `filter:${options.filter};` : '';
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
