import React from 'react';
import { Page } from '../types';

// x, y, width, height, colour: small capsule drawings of each service
type Pill = [number, number, number, number, string];
const B = '#38A5E3';
const S = '#E9E6EF';
const L = '#B592DE';

const DRAWINGS: Partial<Record<Page, Pill[]>> = {
  [Page.VoiceAgents]: [[6, 17, 4, 10, B], [13, 11, 4, 22, B], [20, 6, 4, 32, S], [27, 13, 4, 18, B], [34, 18, 4, 8, B]],
  [Page.WebsiteCreation]: [[6, 8, 32, 6, S], [6, 18, 15, 18, B], [24, 18, 14, 5, L], [24, 26, 14, 5, L], [24, 34, 8, 3, S]],
  [Page.AIAutomation]: [[5, 7, 12, 6, L], [5, 19, 12, 6, L], [5, 31, 12, 6, L], [20, 9, 7, 26, B], [30, 19, 10, 6, S]],
  [Page.HospitalManagement]: [[17, 6, 10, 32, S], [6, 17, 32, 10, B]],
  [Page.MatlabAcademy]: [[5, 10, 12, 5, B], [13, 10, 5, 24, B], [13, 29, 14, 5, B], [23, 10, 5, 24, B], [23, 10, 16, 5, B]],
};

const ServiceGlyph: React.FC<{ page: Page }> = ({ page }) => (
  <svg viewBox="0 0 44 44" className="w-11 h-11 shrink-0" aria-hidden="true">
    <rect width="44" height="44" rx="14" fill="#5B2F98" />
    {(DRAWINGS[page] ?? []).map(([x, y, w, h, c], i) => (
      <rect key={i} x={x} y={y} width={w} height={h} rx={Math.min(w, h) / 2} fill={c} />
    ))}
  </svg>
);

export default ServiceGlyph;
