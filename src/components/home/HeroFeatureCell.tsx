import React from 'react';

export type FeatureIcon = 'leaf' | 'shield' | 'award';

const FEATURE_ICON_PATHS: Record<FeatureIcon, React.ReactNode> = {
  leaf: (
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 1.5 8.3A11 11 0 0 1 11 20zM2 22s2-7 9-10" />
  ),
  shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
  award: (
    <>
      <circle cx="12" cy="8" r="6" />
      <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
    </>
  ),
};

export const FeatureCell: React.FC<{
  icon: FeatureIcon;
  label: string;
  value: React.ReactNode;
  accentClass: string;
}> = ({ icon, label, value, accentClass }) => (
  <div className="flex flex-col items-center gap-0.5 sm:gap-1.5 md:gap-2 text-center">
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-3.5 w-3.5 sm:h-5 sm:w-5 md:h-6 md:w-6 ${accentClass}`}
      aria-hidden
    >
      {FEATURE_ICON_PATHS[icon]}
    </svg>
    <span className="text-[7px] sm:text-[8px] md:text-[9px] font-bold uppercase tracking-[0.12em] sm:tracking-[0.16em] md:tracking-[0.18em] opacity-60 leading-tight line-clamp-2">
      {label}
    </span>
    <span className="text-[9px] sm:text-[11px] md:text-xs font-bold leading-tight line-clamp-2">{value}</span>
  </div>
);
