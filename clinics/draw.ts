import type { SceneState } from '../components/home/formations';

/**
 * Starts the 3D scenes once the page itself can be read and used. Until then,
 * and where a browser cannot draw them, everything on the page works without.
 */
export const draw = (canvas: HTMLCanvasElement, wrapper: HTMLElement, state: SceneState) => {
  let started = false;
  const start = async () => {
    if (started) return;
    started = true;
    try {
      const { startEngine } = await import('../components/home/engine');
      const calm = matchMedia('(prefers-reduced-motion: reduce)');
      let engine = startEngine(canvas, wrapper, state, calm.matches);
      calm.addEventListener('change', () => {
        engine.destroy();
        engine = startEngine(canvas, wrapper, state, calm.matches);
      });
    } catch (e) {
      console.warn('The 3D scenes could not start', e);
    }
  };
  const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 1200 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') soon();
  else addEventListener('load', soon, { once: true });
};
