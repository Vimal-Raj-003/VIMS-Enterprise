import React, { useEffect, useRef } from 'react';
import { startEngine } from './engine';
import type { SceneState } from './formations';

interface CapsuleCanvasProps {
  wrapper: React.RefObject<HTMLDivElement | null>;
  scene: SceneState;
}

const CapsuleCanvas: React.FC<CapsuleCanvasProps> = ({ wrapper, scene }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<SceneState>({ ...scene });

  useEffect(() => {
    Object.assign(live.current, scene);
  }, [scene]);

  useEffect(() => {
    if (!canvas.current || !wrapper.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let engine = startEngine(canvas.current, wrapper.current, live.current, calm.matches);
    const restart = () => {
      engine.destroy();
      if (canvas.current && wrapper.current)
        engine = startEngine(canvas.current, wrapper.current, live.current, calm.matches);
    };
    calm.addEventListener('change', restart);
    return () => {
      calm.removeEventListener('change', restart);
      engine.destroy();
    };
  }, [wrapper]);

  return <canvas ref={canvas} className="vm-canvas" aria-hidden="true" />;
};

export default CapsuleCanvas;
