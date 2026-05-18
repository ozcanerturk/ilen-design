import React from 'react';
import { Image as ImageIcon, Layers, Move, Palette, Settings2, Type } from 'lucide-react';

export const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp,image/avif';
export const SIMPLE_HERO_EDITOR = true;
export const isMobileOnlyBannerValue = (value: unknown) => value === true || value === 'true';

export const MEDIA_TYPE_OPTIONS = [
  { value: 'image', label: '🖼️ Görsel', desc: 'Fotoğraf / galeri' },
  { value: 'video', label: '▶ Video', desc: 'YouTube linki' },
  { value: 'text', label: 'T Yazı Bandı', desc: 'Renk + metin' },
] as const;

export const BANNER_EDIT_TABS = [
  { key: 'media', label: 'Medya', icon: ImageIcon },
  { key: 'content', label: 'İçerik', icon: Type },
  { key: 'design', label: 'Tasarım', icon: Layers },
  { key: 'typography', label: 'Yazı', icon: Layers },
  { key: 'layout', label: 'Düzen', icon: Move },
  { key: 'button', label: 'Buton', icon: Settings2 },
  { key: 'advanced', label: 'Gelişmiş', icon: Palette },
] as const;

export const ColorRow = React.memo(({ label, value, name, onChange }: { label: string; value: string; name: string; onChange: (n: string, v: string) => void }) => (
  <div>
    {label && <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">{label}</label>}
    <div className="flex items-center gap-2">
      <input type="color" value={value || '#000000'} onChange={e => onChange(name, e.target.value)}
        className="w-9 h-9 border border-stone-200 rounded-lg cursor-pointer p-0.5 shrink-0 bg-white" />
      <input type="text" value={value || ''} onChange={e => onChange(name, e.target.value)}
        className="flex-1 min-w-0 text-xs border border-stone-300 p-2 rounded-lg outline-none focus:border-[#D4AF37] font-mono" />
    </div>
  </div>
));

export const NumberRow = React.memo(({ label, value, name, onChange, min, max, unit }: {
  label: string; value: string | number; name: string; onChange: (n: string, v: string) => void;
  min?: number; max?: number; unit?: string;
}) => (
  <div>
    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">
      {label}{unit && <span className="ml-1 font-normal text-stone-400">({unit})</span>}
    </label>
    <input type="number" value={value ?? ''} min={min} max={max} onChange={e => onChange(name, e.target.value)}
      className="w-full text-xs border border-stone-300 p-2 rounded-lg outline-none focus:border-[#D4AF37]" />
  </div>
));

export const SelectRow = React.memo(({ label, value, name, onChange, options }: {
  label: string; value: string; name: string;
  onChange: (n: string, v: string) => void;
  options: { value: string; label: string }[];
}) => (
  <div>
    <label className="block text-[10px] font-bold uppercase text-stone-500 mb-1">{label}</label>
    <select value={value || ''} onChange={e => onChange(name, e.target.value)}
      className="w-full text-xs border border-stone-300 p-2 rounded-lg outline-none focus:border-[#D4AF37] bg-white">
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
));

export const ToggleRow = React.memo(({ label, checked, name, onChange, desc }: {
  label: string; checked: boolean; name: string; onChange: (n: string, v: boolean) => void; desc?: string;
}) => (
  <label className="flex items-start gap-2 cursor-pointer">
    <div className="relative mt-0.5 shrink-0">
      <input type="checkbox" className="sr-only" checked={!!checked} onChange={e => onChange(name, e.target.checked)} />
      <div className={`w-9 h-5 rounded-full transition-colors ${checked ? 'bg-[#0a261d]' : 'bg-stone-300'}`} />
      <div className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-4' : ''}`} />
    </div>
    <div>
      <span className="text-xs font-bold text-stone-700">{label}</span>
      {desc && <p className="text-[10px] text-stone-400">{desc}</p>}
    </div>
  </label>
));

export const SectionDivider = React.memo(({ title }: { title: string }) => (
  <div className="flex items-center gap-2 pt-1">
    <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">{title}</span>
    <div className="flex-1 h-px bg-stone-200" />
  </div>
));
