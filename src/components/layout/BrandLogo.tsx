type BrandLogoProps = {
  variant?: 'desktop' | 'mobile' | 'drawer' | 'footer';
  darkSurface?: boolean;
  className?: string;
};

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}

export function BrandLogo({ variant = 'desktop', darkSurface = false, className = '' }: BrandLogoProps) {
  const sizeClasses = {
    desktop: {
      word: 'text-[40px] mb-0.5',
      divider: 'w-full my-0.5',
      label: 'text-[13px] tracking-[0.5em] pt-0.5 pl-[1em]',
    },
    mobile: {
      word: 'text-[28px] mb-0.5',
      divider: 'w-20 my-0.5',
      label: 'text-[9px] tracking-[0.4em] pt-0.5 pl-[0.4em]',
    },
    drawer: {
      word: 'text-[32px] mb-1',
      divider: 'w-24 my-1',
      label: 'text-[10px] tracking-[0.45em] pt-0.5 pl-[0.45em]',
    },
    footer: {
      word: 'text-4xl mb-2',
      divider: 'w-full my-1',
      label: 'text-[11px] tracking-[0.4em] pt-1 pl-[0.4em]',
    },
  }[variant];
  const colorClass = darkSurface ? 'text-[#D4AF37]' : 'text-[#c09d2f]';
  const diamondClass = darkSurface ? 'bg-[#D4AF37]' : 'bg-[#c09d2f]';
  const dividerClass = darkSurface ? 'bg-[#D4AF37]/30' : 'bg-[#0a261d]/20';

  return (
    <span className={`ilen-brand-logo flex flex-col items-center justify-center ${className}`} aria-label="ilen Design">
      <span className={`ilen-brand-logo__word ${sizeClasses.word} ${colorClass}`}>ilen</span>
      <span className={`flex items-center ${sizeClasses.divider}`} aria-hidden="true">
        <span className={`h-[1px] flex-1 ${dividerClass}`} />
        <span className={`mx-1 h-1.5 w-1.5 rotate-45 ${diamondClass}`} />
        <span className={`h-[1px] flex-1 ${dividerClass}`} />
      </span>
      <span className={`ilen-brand-logo__label ${sizeClasses.label} ${colorClass}`}>DESIGN</span>
    </span>
  );
}
