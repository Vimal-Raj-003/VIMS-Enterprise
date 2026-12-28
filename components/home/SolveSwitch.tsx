import React, { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import type { StageName } from './kit';

interface SolveSwitchProps {
  /** The scene this switch controls */
  name: StageName;
  on: boolean;
  onChange: (on: boolean) => void;
  problem: string;
  answer: string;
}

const SECONDS = 4;

/**
 * One big switch: off shows the problem, on shows the answer. Scrolling moves it
 * (the engine sets --live from 0 to 1). If the visitor stops at the problem, the
 * knob counts the seconds down and then turns by itself. A click turns it at once.
 */
const SolveSwitch: React.FC<SolveSwitchProps> = ({ name, on, onChange, problem, answer }) => {
  const [seen, setSeen] = useState(false);
  const [left, setLeft] = useState(SECONDS);
  const [calm] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    if (calm) return change.current(true);
    const scene = document.getElementById(`scene-${name}`);
    if (!scene) return;
    const watch = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.6 });
    watch.observe(scene);
    return () => watch.disconnect();
  }, [name, calm]);

  const counting = seen && !on && !calm;
  useEffect(() => {
    setLeft(SECONDS);
    if (!counting) return;
    let n = SECONDS;
    const id = window.setInterval(() => {
      n -= 1;
      if (n > 0) return setLeft(n);
      window.clearInterval(id);
      change.current(true);
    }, 1000);
    return () => window.clearInterval(id);
  }, [counting]);

  return (
    <button
      id={`switch-${name}`}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={answer}
      className={`vm-switch ${counting ? 'is-counting' : ''}`}
      style={{ '--seconds': `${SECONDS}s` } as React.CSSProperties}
      onClick={() => onChange(!on)}
    >
      <i aria-hidden="true">
        <b>
          <svg viewBox="0 0 40 40">
            <circle cx="20" cy="20" r="17" pathLength="1" />
          </svg>
          {on ? <RotateCcw size={18} strokeWidth={2.5} /> : <span>{left}</span>}
        </b>
      </i>
      <span aria-hidden="true">
        <em>{problem}</em>
        <em>{answer}</em>
      </span>
    </button>
  );
};

export default SolveSwitch;
