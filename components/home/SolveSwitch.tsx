import React, { useEffect, useRef } from 'react';

interface SolveSwitchProps {
  on: boolean;
  onChange: (on: boolean) => void;
  problem: string;
  answer: string;
  /** The scene this switch controls; it turns on by itself once it has been seen */
  sceneId: string;
}

/** One big capsule switch: off shows the problem, on shows the answer. */
const SolveSwitch: React.FC<SolveSwitchProps> = ({ on, onChange, problem, answer, sceneId }) => {
  const touched = useRef(false);
  const change = useRef(onChange);
  change.current = onChange;

  useEffect(() => {
    const scene = document.getElementById(sceneId);
    if (!scene) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      change.current(true);
      return;
    }
    let timer = 0;
    const seen = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (entry.isIntersecting && !touched.current)
          timer = window.setTimeout(() => {
            touched.current = true;
            change.current(true);
          }, 3000);
      },
      { threshold: 0.6 }
    );
    seen.observe(scene);
    return () => {
      window.clearTimeout(timer);
      seen.disconnect();
    };
  }, [sceneId]);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={answer}
      className="vm-switch"
      onClick={() => {
        touched.current = true;
        onChange(!on);
      }}
    >
      <i aria-hidden="true" />
      <span aria-hidden="true">
        <em className={on ? '' : 'is-on'}>{problem}</em>
        <em className={on ? 'is-on' : ''}>{answer}</em>
      </span>
    </button>
  );
};

export default SolveSwitch;
