import React from 'react';

/** The long marks at the four quarters, the short ones between them */
const MARKS = Array.from({ length: 24 }, (_, i) => i * 15);

/** A person's photo; for whoever sets the direction and has no photo yet, a compass */
const Portrait: React.FC<{ name: string; src?: string; alt?: string; className?: string; loading?: 'lazy' | 'eager' }> = ({
  src,
  alt = '',
  className = '',
  loading,
}) => {
  if (src) return <img src={src} alt={alt} loading={loading} className={className} />;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={`portrait-icon ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <defs>
        <radialGradient id="pi-ground" cx=".34" cy=".2" r="1.05">
          <stop offset="0" stopColor="#8A56D0" />
          <stop offset=".5" stopColor="#5B2F98" />
          <stop offset="1" stopColor="#2A1250" />
        </radialGradient>
        <linearGradient id="pi-rim" x1=".2" y1="0" x2=".8" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset=".45" stopColor="#B9A6DA" />
          <stop offset=".6" stopColor="#E9E1F7" />
          <stop offset="1" stopColor="#7A5DAE" />
        </linearGradient>
        <radialGradient id="pi-dial" cx=".4" cy=".28" r=".85">
          <stop offset="0" stopColor="#4B2585" />
          <stop offset="1" stopColor="#1D0B3C" />
        </radialGradient>
        <filter id="pi-lift" x="-40%" y="-40%" width="180%" height="190%">
          <feDropShadow dx="0" dy="2.4" stdDeviation="2" floodColor="#12052B" floodOpacity=".55" />
        </filter>
      </defs>
      <rect x="-20" y="-20" width="140" height="140" fill="url(#pi-ground)" />
      <g filter="url(#pi-lift)">
        <circle cx="50" cy="50" r="31" fill="url(#pi-rim)" />
        <circle cx="50" cy="50" r="27.6" fill="url(#pi-dial)" />
      </g>
      {MARKS.map((a) => (
        <line
          key={a}
          x1="50" y1="24.6" x2="50" y2={a % 90 ? 26.6 : 29.4}
          stroke="#fff" strokeOpacity={a % 90 ? 0.45 : 0.95} strokeWidth={a % 90 ? 0.7 : 1.5} strokeLinecap="round"
          transform={`rotate(${a} 50 50)`}
        />
      ))}
      <g className="portrait-needle" filter="url(#pi-lift)">
        <path d="M50 30.5 55.6 50H50Z" fill="#8FD3F8" />
        <path d="M50 30.5 44.4 50H50Z" fill="#38A5E3" />
        <path d="M50 69.5 55.6 50H50Z" fill="#CFC2E6" />
        <path d="M50 69.5 44.4 50H50Z" fill="#fff" />
        <circle cx="50" cy="50" r="3.1" fill="url(#pi-rim)" />
        <circle cx="50" cy="50" r="1.2" fill="#2A1250" />
      </g>
      <path d="M27 43a24.5 24.5 0 0 1 32-15.5C46 28 34 34 27 43Z" fill="#fff" opacity=".13" />
    </svg>
  );
};

export default Portrait;
