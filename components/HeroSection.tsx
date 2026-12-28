import React, { useMemo, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import CapsuleCanvas from './home/CapsuleCanvas';
import Scene, { SITES } from './home/Scene';
import SolveSwitch from './home/SolveSwitch';
import type { SceneState, SiteLayout, StageName } from './home/formations';
import '../pages/home.css';

export type Ground = 'plum' | 'night' | 'sky' | 'mist' | 'paper';
interface Turn {
  problem: string;
  answer: string;
}
export interface Chapter {
  scene: StageName;
  ground: Ground;
  title: string;
  text: string;
  turn?: Turn;
}

interface HeroSectionProps {
  headline: string;
  subtext: string;
  primaryCta?: { text: string; onClick: () => void };
  secondaryCta?: { text: string; onClick: () => void; externalUrl?: string };
  scene: StageName;
  ground: Ground;
  /** Problem and answer, shown by the switch */
  turn?: Turn;
  /** The rest of the story, told while scrolling */
  chapters?: Chapter[];
}

const GROUND: Record<Ground, string> = {
  plum: 'vm-on-plum',
  night: 'vm-night',
  sky: 'vm-sky',
  mist: 'vm-mist',
  paper: 'vm-paper',
};

/** Opening of every page: a headline and a story acted out by the capsules. */
const HeroSection: React.FC<HeroSectionProps> = ({
  headline,
  subtext,
  primaryCta,
  secondaryCta,
  scene,
  ground,
  turn,
  chapters = [],
}) => {
  const root = useRef<HTMLDivElement>(null);
  const { theme } = useTheme();
  const [layout, setLayout] = useState<SiteLayout>(0);
  const [solved, setSolved] = useState<Partial<Record<StageName, boolean>>>(() =>
    Object.fromEntries([{ scene, turn }, ...chapters].filter((c) => c.turn).map((c) => [c.scene, false]))
  );
  const state = useMemo<SceneState>(
    () => ({ dark: theme === 'dark' || ground === 'plum', turn: 1, voiceSeed: 0, layout, solved, onSolved: (name) => setSolved((all) => ({ ...all, [name]: true })) }),
    [theme, ground, layout, solved]
  );
  const flip = (name: StageName, t?: Turn) =>
    t ? (
      <SolveSwitch
        name={name}
        on={!!solved[name]}
        onChange={(on) => setSolved((all) => ({ ...all, [name]: on }))}
        problem={t.problem}
        answer={t.answer}
      />
    ) : null;

  return (
    <div ref={root} className="vm">
      <CapsuleCanvas wrapper={root} scene={state} />
      <section className={`vm-sec vm-open ${GROUND[ground]}`}>
        <div className="vm-in">
          <div className="vm-text">
            <h1>{headline}</h1>
            <p className="vm-lead">{subtext}</p>
            {flip(scene, turn)}
            {scene === 'web' ? (
              <div className="vm-tabs" role="group" aria-label="Kind of website">
                {SITES.map((s, i) => (
                  <button key={s} type="button" aria-pressed={i === layout} onClick={() => setLayout(i as SiteLayout)}>
                    {s}
                  </button>
                ))}
              </div>
            ) : null}
            <div className="vm-actions">
              {primaryCta ? (
                <button type="button" className="vm-btn vm-btn-main" onClick={primaryCta.onClick}>
                  {primaryCta.text}
                </button>
              ) : null}
              {secondaryCta?.externalUrl ? (
                <a className="vm-btn vm-btn-line" href={secondaryCta.externalUrl} target="_blank" rel="noopener noreferrer">
                  {secondaryCta.text}
                  <ArrowUpRight size={18} aria-hidden="true" />
                </a>
              ) : secondaryCta ? (
                <button type="button" className="vm-btn vm-btn-line" onClick={secondaryCta.onClick}>
                  {secondaryCta.text}
                </button>
              ) : null}
            </div>
          </div>
          <Scene name={scene} solved={solved[scene]} layout={layout} />
        </div>
      </section>
      {chapters.map((c, i) => (
        <section key={c.scene} className={`vm-sec ${GROUND[c.ground]}`}>
          <div className={`vm-in ${i % 2 ? '' : 'vm-flip'}`}>
            <div className="vm-text">
              <h2>{c.title}</h2>
              {flip(c.scene, c.turn)}
              <p>{c.text}</p>
            </div>
            <Scene name={c.scene} solved={solved[c.scene]} />
          </div>
        </section>
      ))}
    </div>
  );
};

export default HeroSection;
