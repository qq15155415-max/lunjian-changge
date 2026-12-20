import { createRoot, type Root } from 'react-dom/client';
import { SignatureSkillVfx } from './components/SignatureSkillVfx';
import type { PaintedVfxId } from './combatVfx';

let root: Root | null = null;
let host: Element | null = null;

export function unmountSkillVfx(): void {
  root?.unmount();
  root = null;
  host = null;
}

export function mountSkillVfx(scope: ParentNode = document): void {
  const next = scope.querySelector('[data-skill-vfx-host]');
  if (!next) {
    unmountSkillVfx();
    return;
  }
  if (host !== next) {
    unmountSkillVfx();
    host = next;
    root = createRoot(next);
  }
  const painted = ((next as HTMLElement).dataset.painted as PaintedVfxId) || 'sword';
  const side = (next as HTMLElement).dataset.side === 'right' ? 'right' : 'left';
  const skillName = (next as HTMLElement).dataset.skillName || '';
  root?.render(<SignatureSkillVfx painted={painted} side={side} skillName={skillName} />);
}
