import { createRoot, type Root } from 'react-dom/client';
import { AnimatedFighterCanvas, type AnimatedFighterCanvasProps } from './AnimatedFighterCanvas';

const roots = new Map<Element, Root>();

export function unmountFighterCanvases(): void {
  roots.forEach((root) => root.unmount());
  roots.clear();
}

export function mountFighterCanvases(scope: ParentNode = document): void {
  unmountFighterCanvases();
  scope.querySelectorAll<HTMLElement>('[data-fighter-canvas]').forEach((host) => {
    const props: AnimatedFighterCanvasProps = {
      src: host.dataset.src || '',
      facing: host.dataset.facing === 'left' ? 'left' : 'right',
      auraStyle: (host.dataset.aura as AnimatedFighterCanvasProps['auraStyle']) || 'jianqi',
      hueFilter: host.dataset.hue || 'none',
      ringColor: host.dataset.ring,
      slashColor: host.dataset.slash,
      trigger: (host.dataset.trigger as AnimatedFighterCanvasProps['trigger']) || 'idle',
      highTier: host.dataset.high === '1',
      width: Number(host.dataset.w || 220),
      height: Number(host.dataset.h || 280),
    };
    const root = createRoot(host);
    root.render(<AnimatedFighterCanvas {...props} />);
    roots.set(host, root);
  });
}
