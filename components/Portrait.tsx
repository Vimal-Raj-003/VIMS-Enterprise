import React from 'react';

/** A person's photo, or their initials on plum when there is no photo yet */
const Portrait: React.FC<{ name: string; src?: string; alt?: string; className?: string; loading?: 'lazy' | 'eager' }> = ({
  name,
  src,
  alt = '',
  className = '',
  loading,
}) => {
  if (src) return <img src={src} alt={alt} loading={loading} className={className} />;
  const initials = name.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase();
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={`portrait-initials ${className}`} role={alt ? 'img' : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true}>
      <defs>
        <linearGradient id="portrait-plum" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7A48C0" />
          <stop offset="1" stopColor="#3A1C6B" />
        </linearGradient>
      </defs>
      <rect x="-20" y="-20" width="140" height="140" fill="url(#portrait-plum)" />
      <text x="50" y="51" textAnchor="middle" dominantBaseline="central" fill="#fff" fontSize="36" fontWeight="650" letterSpacing="-1">
        {initials}
      </text>
    </svg>
  );
};

export default Portrait;
