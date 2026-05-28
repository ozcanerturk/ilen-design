type BrandLogoProps = {
  variant?: 'desktop' | 'mobile' | 'drawer' | 'footer';
  darkSurface?: boolean;
  useHoverColor?: boolean;
  align?: 'start' | 'center';
  className?: string;
};

const WORD_LETTERS = ['İ', 'L', 'E', 'N'];
const LABEL_LETTERS = ['D', 'E', 'S', 'I', 'G', 'N'];

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}

export function YoutubeIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 17a24.12 24.12 0 0 1 0-10 2 2 0 0 1 1.4-1.4 49.56 49.56 0 0 1 16.2 0A2 2 0 0 1 21.5 7a24.12 24.12 0 0 1 0 10 2 2 0 0 1-1.4 1.4 49.55 49.55 0 0 1-16.2 0A2 2 0 0 1 2.5 17"/>
      <path d="m10 15 5-3-5-3z"/>
    </svg>
  );
}

export function BrandLogo({
  variant = 'desktop',
  darkSurface = false,
  align = 'center',
  className = '',
}: BrandLogoProps) {
  const sizeClasses = {
    desktop: {
      word: 'text-[42px] gap-[0.25em]',
      rule: 'w-[8rem]',
      label: 'text-[12px] gap-[0.78em]',
    },
    mobile: {
      word: 'text-[27px] min-[380px]:text-[30px] gap-[0.2em]',
      rule: 'w-[5.5rem] min-[380px]:w-[6rem]',
      label: 'text-[8.5px] min-[380px]:text-[9px] gap-[0.62em]',
    },
    drawer: {
      word: 'text-[38px] gap-[0.24em]',
      rule: 'w-[7.2rem]',
      label: 'text-[11px] gap-[0.74em]',
    },
    footer: {
      word: 'text-[40px] gap-[0.24em]',
      rule: 'w-[7.6rem]',
      label: 'text-[11px] gap-[0.74em]',
    },
  }[variant];
  const surfaceClass = darkSurface ? 'ilen-brand-logo--dark-surface' : 'ilen-brand-logo--light-surface';
  const variantClass = `ilen-brand-logo--${variant}`;
  const alignClass = align === 'start' ? 'items-start' : 'items-center';
  const hoverScaleClass = variant === 'footer' ? '' : 'hover:scale-[1.025] group-hover/logo:scale-[1.025]';

  return (
    <span
      className={`ilen-brand-logo ${variantClass} ${surfaceClass} flex flex-col ${alignClass} justify-center gap-2 transition-transform duration-500 ease-out ${hoverScaleClass} ${className}`}
      role="img"
      aria-label="İlen Design"
    >
      <span className={`ilen-brand-logo__rule-stack ${sizeClasses.rule}`} aria-hidden="true">
        <span className="ilen-brand-logo__rule ilen-brand-logo__rule--primary" />
        <span className="ilen-brand-logo__rule ilen-brand-logo__rule--secondary" />
      </span>
      <span className="ilen-brand-logo__text-stack inline-flex flex-col items-stretch">
        <span className={`ilen-brand-logo__word flex items-center justify-center leading-none ${sizeClasses.word}`} aria-hidden="true">
          {WORD_LETTERS.map((letter, index) => (
            <span key={`${letter}-${index}`} className="ilen-brand-logo__word-letter">{letter}</span>
          ))}
        </span>
        <span className={`ilen-brand-logo__label flex items-center justify-center leading-none ${sizeClasses.label}`} aria-hidden="true">
          {LABEL_LETTERS.map((letter, index) => (
            <span key={`${letter}-${index}`}>{letter}</span>
          ))}
        </span>
      </span>
      <span className={`ilen-brand-logo__rule-stack ${sizeClasses.rule}`} aria-hidden="true">
        <span className="ilen-brand-logo__rule ilen-brand-logo__rule--secondary" />
        <span className="ilen-brand-logo__rule ilen-brand-logo__rule--primary" />
      </span>
    </span>
  );
}
