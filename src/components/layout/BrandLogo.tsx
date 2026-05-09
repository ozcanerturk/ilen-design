type BrandLogoProps = {
  variant?: 'desktop' | 'mobile' | 'drawer' | 'footer';
  darkSurface?: boolean;
  useHoverColor?: boolean;
  align?: 'start' | 'center';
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

export function BrandLogo({
  variant = 'desktop',
  darkSurface = false,
  useHoverColor = true,
  align = 'center',
  className = '',
}: BrandLogoProps) {
  const sizeClasses = {
    desktop: {
      word: 'text-[52px]',
      divider: 'w-[9.25rem] mt-1.5 mb-2',
      diamond: 'h-2 w-2',
      label: 'text-[13px] tracking-[0.68em] pl-[0.68em] font-sans uppercase group-hover/logo:tracking-[0.72em] group-hover/logo:pl-[0.72em]',
    },
    mobile: {
      word: 'text-[34px] min-[380px]:text-[38px]',
      divider: 'w-[6.05rem] min-[380px]:w-[6.7rem] mt-1 mb-1.5',
      diamond: 'h-1.5 w-1.5',
      label: 'text-[8.5px] min-[380px]:text-[9px] tracking-[0.54em] min-[380px]:tracking-[0.58em] pl-[0.54em] min-[380px]:pl-[0.58em] font-sans uppercase group-hover/logo:tracking-[0.6em] min-[380px]:group-hover/logo:tracking-[0.64em] group-hover/logo:pl-[0.6em] min-[380px]:group-hover/logo:pl-[0.64em]',
    },
    drawer: {
      word: 'text-[47px]',
      divider: 'w-[8.6rem] mt-1.5 mb-2',
      diamond: 'h-2 w-2',
      label: 'text-[12px] tracking-[0.66em] pl-[0.66em] font-sans uppercase group-hover/logo:tracking-[0.72em] group-hover/logo:pl-[0.72em]',
    },
    footer: {
      word: 'text-[60px]',
      divider: 'w-[9.75rem] mt-1.5 mb-2',
      diamond: 'h-2 w-2',
      label: 'text-[13px] tracking-[0.68em] pl-[0.68em] font-sans uppercase group-hover/logo:tracking-[0.72em] group-hover/logo:pl-[0.72em]',
    },
  }[variant];
  const colorClass = [
    'text-[#D4AF37] transition-colors duration-500',
    useHoverColor ? 'group-hover/logo:text-[#D4AF37]' : '',
  ].filter(Boolean).join(' ');
  const diamondClass = [
    'bg-[#D4AF37] transition-all duration-500',
    useHoverColor ? 'group-hover/logo:scale-125 group-hover/logo:bg-[#D4AF37]' : '',
  ].filter(Boolean).join(' ');
  const dividerClass = [
    'bg-[#D4AF37]/60 transition-[background-color,opacity] duration-500',
    useHoverColor ? 'group-hover/logo:bg-[#D4AF37]/90' : '',
  ].filter(Boolean).join(' ');

  const alignClass = align === 'start' ? 'items-start' : 'items-center';

  return (
    <span className={`ilen-brand-logo flex flex-col ${alignClass} justify-center transition-transform duration-500 group-hover/logo:scale-105 ${className}`} aria-label="ilen Design">
      <span className={`ilen-brand-logo__word leading-none ${sizeClasses.word} ${colorClass}`}>ilen</span>
      <span className={`flex items-center ${sizeClasses.divider} transition-opacity duration-500 group-hover/logo:opacity-100`} aria-hidden="true">
        <span className={`h-[1px] flex-1 ${dividerClass}`} />
        <span className={`mx-2 ${sizeClasses.diamond} rotate-45 ${diamondClass}`} />
        <span className={`h-[1px] flex-1 ${dividerClass}`} />
      </span>
      <span className={`ilen-brand-logo__label leading-none ${sizeClasses.label} ${colorClass} transition-[letter-spacing,padding-left,color] duration-500 ease-out`}>DESIGN</span>
    </span>
  );
}
