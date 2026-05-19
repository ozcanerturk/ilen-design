import React from 'react';
import {
  Cannabis as LucideCannabis,
  Flower as LucideFlower,
  Flower2 as LucideFlower2,
  Leaf as LucideLeaf,
  Megaphone as LucideMegaphone,
  Rose as LucideRose,
  TreePalm as LucideTreePalm,
  TreePine as LucideTreePine,
} from 'lucide-react';

type AnnouncementIconId =
  | 'leaf'
  | 'cannabis'
  | 'sparkle'
  | 'sprout'
  | 'flower'
  | 'flower-2'
  | 'rose'
  | 'megaphone'
  | 'diamond'
  | 'star'
  | 'sun'
  | 'tree-pine'
  | 'tree-palm'
  | 'branch'
  | 'lotus'
  | 'rosette'
  | 'laurel'
  | 'stars'
  | 'garland'
  | 'petal'
  | 'arc'
  | 'minimal';

type AnnouncementIconOption = {
  id: AnnouncementIconId;
  label: string;
  token: string;
  title: string;
};

export const ANNOUNCEMENT_ICON_OPTIONS: AnnouncementIconOption[] = [
  { id: 'leaf', label: 'Yaprak', token: '{{leaf}}', title: 'Yaprak simgesi ekle' },
  { id: 'cannabis', label: 'Cannabis', token: '{{cannabis}}', title: 'Cannabis simgesi ekle' },
  { id: 'sparkle', label: 'Isilti', token: '{{sparkle}}', title: 'Isilti simgesi ekle' },
  { id: 'sprout', label: 'Filiz', token: '{{sprout}}', title: 'Filiz simgesi ekle' },
  { id: 'flower', label: 'Cicek', token: '{{flower}}', title: 'Cicek simgesi ekle' },
  { id: 'flower-2', label: 'Cicek 2', token: '{{flower-2}}', title: 'Cicek 2 simgesi ekle' },
  { id: 'rose', label: 'Rose', token: '{{rose}}', title: 'Rose simgesi ekle' },
  { id: 'megaphone', label: 'Megaphone', token: '{{megaphone}}', title: 'Megaphone simgesi ekle' },
  { id: 'diamond', label: 'Elmas', token: '{{diamond}}', title: 'Elmas simgesi ekle' },
  { id: 'star', label: 'Yildiz', token: '{{star}}', title: 'Yildiz simgesi ekle' },
  { id: 'sun', label: 'Gunes', token: '{{sun}}', title: 'Gunes simgesi ekle' },
  { id: 'tree-pine', label: 'Tree Pine', token: '{{tree-pine}}', title: 'Tree pine simgesi ekle' },
  { id: 'tree-palm', label: 'Tree Palm', token: '{{tree-palm}}', title: 'Tree palm simgesi ekle' },
  { id: 'branch', label: 'Dal', token: '{{branch}}', title: 'Dal simgesi ekle' },
  { id: 'lotus', label: 'Lotus', token: '{{lotus}}', title: 'Lotus simgesi ekle' },
  { id: 'rosette', label: 'Rozet', token: '{{rosette}}', title: 'Rozet simgesi ekle' },
  { id: 'laurel', label: 'Defne', token: '{{laurel}}', title: 'Defne simgesi ekle' },
  { id: 'stars', label: 'Yildizlar', token: '{{stars}}', title: 'Yildiz grubu simgesi ekle' },
  { id: 'garland', label: 'Celenk', token: '{{garland}}', title: 'Celenk simgesi ekle' },
  { id: 'petal', label: 'Petal', token: '{{petal}}', title: 'Petal simgesi ekle' },
  { id: 'arc', label: 'Kavis', token: '{{arc}}', title: 'Kavis simgesi ekle' },
  { id: 'minimal', label: 'Minimal', token: '{{minimal}}', title: 'Minimal isilti simgesi ekle' },
];

const TOKEN_PATTERN = /(\{\{(?:leaf|cannabis|sparkle|sprout|flower|flower-2|rose|megaphone|diamond|star|sun|tree-pine|tree-palm|branch|lotus|rosette|laurel|stars|garland|petal|arc|minimal)\}\})/g;
const BASE_STROKE = 1.8;

const iconStyle = (size = 1.2): React.CSSProperties => ({
  display: 'block',
  width: `${size}em`,
  height: `${size}em`,
  flex: '0 0 auto',
});

const renderLucideIcon = (Icon: React.ElementType, size = 1.2) => (
  <Icon style={iconStyle(size)} strokeWidth={2} aria-hidden="true" />
);

const LeafIcon = () => renderLucideIcon(LucideLeaf, 1.22);

const CannabisIcon = () => renderLucideIcon(LucideCannabis, 1.34);

const SparkleIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.1)} fill="none" aria-hidden="true">
    <path d="M12 3.6 13.7 10l6.7 2-6.7 2L12 20.4 10.3 14l-6.7-2 6.7-2L12 3.6Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SproutIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.25)} fill="none" aria-hidden="true">
    <path d="M12 21V11" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
    <path d="M12 12.5C9.4 12.4 7.2 10.4 6.6 7.5c3 .1 5.2 1.9 5.4 5Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 12.5c2.6-.1 4.8-2.1 5.4-5-3 .1-5.2 1.9-5.4 5Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const FlowerIcon = () => renderLucideIcon(LucideFlower, 1.22);

const Flower2Icon = () => renderLucideIcon(LucideFlower2, 1.24);

const RoseIcon = () => renderLucideIcon(LucideRose, 1.26);

const MegaphoneIcon = () => renderLucideIcon(LucideMegaphone, 1.18);

const DiamondIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.05)} fill="none" aria-hidden="true">
    <path d="M12 3 20 12l-8 9-8-9 8-9Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M4 12h16M9 3l-2 9 5 9 5-9-2-9" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const StarIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.12)} fill="none" aria-hidden="true">
    <path d="m12 3 2.5 6.8 6.5.2-5.2 4.1 1.9 6.9-5.7-4-5.7 4 1.9-6.9L3 10l6.5-.2L12 3Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SunIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.16)} fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="3.5" stroke="currentColor" strokeWidth={BASE_STROKE} />
    <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
  </svg>
);

const TreePineIcon = () => renderLucideIcon(LucideTreePine, 1.24);

const TreePalmIcon = () => renderLucideIcon(LucideTreePalm, 1.3);

const BranchIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.28)} fill="none" aria-hidden="true">
    <path d="M6 19c4.8-3.3 8.5-7.2 11-14" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
    <path d="M10.2 15.7c-2.2-.2-4-1.7-4.6-4 2.5.1 4.3 1.5 4.6 4ZM13.7 11.8c2.3.1 4.2-1.2 5-3.5-2.5-.1-4.4 1.1-5 3.5Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LotusIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.36)} fill="none" aria-hidden="true">
    <path d="M12 20c-2.8-2.4-4.2-5-4.1-7.7 2.8.7 4.3 3 4.1 7.7Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 20c2.8-2.4 4.2-5 4.1-7.7-2.8.7-4.3 3-4.1 7.7Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 16.7c-2.6-2.3-3.1-5.5 0-10.1 3.1 4.6 2.6 7.8 0 10.1Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M7.9 16.9c-2.2-.5-3.7-2-4.6-4.6 2.7-.1 4.5 1 5.5 3.2M16.1 16.9c2.2-.5 3.7-2 4.6-4.6-2.7-.1-4.5 1-5.5 3.2" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M6 20h12" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
  </svg>
);

const RosetteIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.2)} fill="none" aria-hidden="true">
    <path d="M12 4.2c1.3 2.2 2.8 3.4 5.2 4-2.1 1.3-3.3 2.8-4 5.2-1.3-2.1-2.8-3.3-5.2-4 2.1-1.3 3.3-2.8 4-5.2Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 13.4c.7 1.2 1.6 1.9 3 2.3-1.2.7-1.9 1.6-2.3 3- .7-1.2-1.6-1.9-3-2.3 1.2-.7 1.9-1.6 2.3-3Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const LaurelIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.32)} fill="none" aria-hidden="true">
    <path d="M8.4 19.2C5.7 17 4.6 13.9 5 9.7M15.6 19.2C18.3 17 19.4 13.9 19 9.7" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
    <path d="M6.1 12.7c2.2-.2 3.7.6 4.6 2.5-2.2.2-3.7-.6-4.6-2.5ZM7.2 8.9c2.1.2 3.4 1.3 4 3.2-2.1-.2-3.4-1.3-4-3.2ZM17.9 12.7c-2.2-.2-3.7.6-4.6 2.5 2.2.2 3.7-.6 4.6-2.5ZM16.8 8.9c-2.1.2-3.4 1.3-4 3.2 2.1-.2 3.4-1.3 4-3.2Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M9 20.2h6" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
  </svg>
);

const StarsIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.26)} fill="none" aria-hidden="true">
    <path d="M12 3.5 13.3 9l5.2 1.5-5.2 1.5L12 17.5 10.7 12l-5.2-1.5L10.7 9 12 3.5Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="m18.8 15.2.6 2.1 2.1.6-2.1.6-.6 2.1-.6-2.1-2.1-.6 2.1-.6.6-2.1ZM5.2 15.7l.4 1.4 1.4.4-1.4.4-.4 1.4-.4-1.4-1.4-.4 1.4-.4.4-1.4Z" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const GarlandIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.42)} fill="none" aria-hidden="true">
    <path d="M4.8 8.6c2.6 5 5 8.1 7.2 9.4 2.2-1.3 4.6-4.4 7.2-9.4" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
    <path d="M6.4 11.4c1.6-.3 2.8.2 3.7 1.5-1.6.3-2.8-.2-3.7-1.5ZM8.9 14.5c1.5-.1 2.5.5 3.1 1.8-1.5.1-2.5-.5-3.1-1.8ZM17.6 11.4c-1.6-.3-2.8.2-3.7 1.5 1.6.3 2.8-.2 3.7-1.5ZM15.1 14.5c-1.5-.1-2.5.5-3.1 1.8 1.5.1 2.5-.5 3.1-1.8Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 18v2" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
  </svg>
);

const PetalIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.22)} fill="none" aria-hidden="true">
    <path d="M12 4.2c3.6 2.7 4.4 6.1 2.3 10.2-3.8-1.6-5-4.7-2.3-10.2Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
    <path d="M12 4.2c-3.6 2.7-4.4 6.1-2.3 10.2 3.8-1.6 5-4.7 2.3-10.2ZM12 15v5" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ArcIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.3)} fill="none" aria-hidden="true">
    <path d="M4 16.5c2.7-5.3 5.3-8 8-8s5.3 2.7 8 8" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
    <path d="M7.1 15.8c1.5-.3 2.6.1 3.4 1.2-1.5.3-2.6-.1-3.4-1.2ZM13.5 17c.8-1.1 1.9-1.5 3.4-1.2-.8 1.1-1.9 1.5-3.4 1.2ZM12 8.6l.8 2.2 2.2.7-2.2.7-.8 2.2-.8-2.2-2.2-.7 2.2-.7.8-2.2Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const MinimalIcon = () => (
  <svg viewBox="0 0 24 24" style={iconStyle(1.05)} fill="none" aria-hidden="true">
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" />
    <path d="M12 7.8c.7 2.2 1.9 3.5 4.2 4.2-2.3.7-3.5 1.9-4.2 4.2-.7-2.3-1.9-3.5-4.2-4.2 2.3-.7 3.5-1.9 4.2-4.2Z" stroke="currentColor" strokeWidth={BASE_STROKE} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const ICON_BY_TOKEN: Record<string, React.ReactNode> = {
  '{{leaf}}': <LeafIcon />,
  '{{cannabis}}': <CannabisIcon />,
  '{{sparkle}}': <SparkleIcon />,
  '{{sprout}}': <SproutIcon />,
  '{{flower}}': <FlowerIcon />,
  '{{flower-2}}': <Flower2Icon />,
  '{{rose}}': <RoseIcon />,
  '{{megaphone}}': <MegaphoneIcon />,
  '{{diamond}}': <DiamondIcon />,
  '{{star}}': <StarIcon />,
  '{{sun}}': <SunIcon />,
  '{{tree-pine}}': <TreePineIcon />,
  '{{tree-palm}}': <TreePalmIcon />,
  '{{branch}}': <BranchIcon />,
  '{{lotus}}': <LotusIcon />,
  '{{rosette}}': <RosetteIcon />,
  '{{laurel}}': <LaurelIcon />,
  '{{stars}}': <StarsIcon />,
  '{{garland}}': <GarlandIcon />,
  '{{petal}}': <PetalIcon />,
  '{{arc}}': <ArcIcon />,
  '{{minimal}}': <MinimalIcon />,
};

export const renderAnnouncementRichText = (text: string) =>
  text.split(TOKEN_PATTERN).map((part, index) => {
    const icon = ICON_BY_TOKEN[part];
    if (!icon) {
      return (
        <span key={`${part}-${index}`} style={{ whiteSpace: 'break-spaces' }}>
          {part}
        </span>
      );
    }

    return (
      <span
        key={`${part}-${index}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginInline: '0.18em',
          transform: 'translateY(0.08em)',
          color: 'currentColor',
          verticalAlign: '-0.08em',
        }}
      >
        {icon}
      </span>
    );
  });
