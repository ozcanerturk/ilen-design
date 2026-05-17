import React, { useState } from 'react';
import { Monitor, Smartphone } from 'lucide-react';

type FocusMode = 'desktop' | 'mobile';

type ImageFocusPickerProps = {
  imageUrl: string;
  value?: string;
  onChange: (value: string) => void;
  valueMobile?: string;
  onChangeMobile?: (value: string) => void;
  aspectRatio?: string;
  aspectRatioMobile?: string;
  label?: string;
  compact?: boolean;
};

const parsePosition = (value?: string) => {
  const raw = (value || '50% 50%').trim().toLowerCase();
  const keywordMap: Record<string, [number, number]> = {
    top: [50, 0],
    bottom: [50, 100],
    left: [0, 50],
    right: [100, 50],
    center: [50, 50],
    'top left': [0, 0],
    'top center': [50, 0],
    'top right': [100, 0],
    'center left': [0, 50],
    'center right': [100, 50],
    'bottom left': [0, 100],
    'bottom center': [50, 100],
    'bottom right': [100, 100],
  };

  if (keywordMap[raw]) return keywordMap[raw];

  const matches = raw.match(/(-?\d+(?:\.\d+)?)%/g);
  if (!matches || matches.length < 2) return [50, 50] as [number, number];

  return matches.slice(0, 2).map((part) => {
    const value = Number(part.replace('%', ''));
    return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 50;
  }) as [number, number];
};

const formatPosition = (x: number, y: number) => `${Math.round(x)}% ${Math.round(y)}%`;

export default function ImageFocusPicker({
  imageUrl,
  value,
  onChange,
  valueMobile,
  onChangeMobile,
  aspectRatio = '4 / 5',
  aspectRatioMobile,
  label = 'Görselde görünecek alan',
  compact = false,
}: ImageFocusPickerProps) {
  const supportsMobile = typeof onChangeMobile === 'function';
  const [mode, setMode] = useState<FocusMode>('desktop');

  const isMobile = supportsMobile && mode === 'mobile';
  const activeValue = isMobile ? (valueMobile ?? value) : value;
  const [x, y] = parsePosition(activeValue);
  const objectPosition = formatPosition(x, y);
  const activeAspectRatio = isMobile ? (aspectRatioMobile ?? aspectRatio) : aspectRatio;

  const updateFromPointer = (event: React.PointerEvent<HTMLButtonElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const nextX = Math.min(100, Math.max(0, ((event.clientX - rect.left) / rect.width) * 100));
    const nextY = Math.min(100, Math.max(0, ((event.clientY - rect.top) / rect.height) * 100));
    const next = formatPosition(nextX, nextY);
    if (isMobile && onChangeMobile) {
      onChangeMobile(next);
    } else {
      onChange(next);
    }
  };

  return (
    <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
      <div className="mb-2 flex items-center justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">{label}</span>
        <span className="text-[11px] font-semibold text-stone-400">{objectPosition}</span>
      </div>

      {supportsMobile && (
        <div className="mb-3 flex items-center gap-1.5 rounded-lg bg-white p-1 ring-1 ring-stone-200">
          <button
            type="button"
            onClick={() => setMode('desktop')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${mode === 'desktop' ? 'bg-[#0a261d] text-white' : 'text-stone-500 hover:bg-stone-100'}`}
            aria-pressed={mode === 'desktop'}
          >
            <Monitor className="h-3.5 w-3.5" />
            Masaüstü
          </button>
          <button
            type="button"
            onClick={() => setMode('mobile')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] font-bold transition-colors ${mode === 'mobile' ? 'bg-[#0a261d] text-white' : 'text-stone-500 hover:bg-stone-100'}`}
            aria-pressed={mode === 'mobile'}
          >
            <Smartphone className="h-3.5 w-3.5" />
            Mobil
          </button>
        </div>
      )}

      <button
        type="button"
        className={`group relative mx-auto block w-full overflow-hidden rounded-xl border-2 border-stone-200 bg-stone-100 focus:outline-none focus:ring-2 focus:ring-[#0a261d]/20 ${compact ? 'max-w-[140px]' : 'max-w-xs'}`}
        style={{ aspectRatio: activeAspectRatio }}
        onPointerDown={(event) => {
          event.currentTarget.setPointerCapture(event.pointerId);
          updateFromPointer(event);
        }}
        onPointerMove={(event) => {
          if (event.buttons !== 1) return;
          updateFromPointer(event);
        }}
        aria-label="Görsel odak noktasını seç"
      >
        <img
          src={imageUrl}
          alt=""
          className="h-full w-full object-cover"
          style={{ objectPosition }}
          draggable={false}
        />
        <span className="pointer-events-none absolute inset-0 border-2 border-white/75 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.25)]" />
        <span
          className="pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-[#D4AF37] shadow-lg shadow-black/25 transition-transform group-hover:scale-110"
          style={{ left: `${x}%`, top: `${y}%` }}
        />
      </button>

      <p className="mt-2 text-[11px] font-medium leading-relaxed text-stone-400">
        {isMobile
          ? 'Mobil çerçevede (dikey/dar ekran) görünmesini istediğin noktaya tıkla.'
          : 'Çerçevede görünmesini istediğin noktaya tıkla veya sürükle.'}
      </p>

    </div>
  );
}
