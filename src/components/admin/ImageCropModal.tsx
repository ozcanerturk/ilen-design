import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crop, RotateCcw, X, ZoomIn } from 'lucide-react';
import { useObjectUrl } from '../../hooks/useObjectUrls';
import { cropImageToFile, type CropRect } from '../../utils/imageUpload';

type ImageCropModalProps = {
  file: File;
  /** Kilitli en/boy orani (genislik / yukseklik). Orn. 5/6, 1/1, 16/9, 4/3, 4/5. */
  aspectRatio: number;
  open: boolean;
  onCancel: () => void;
  onConfirm: (croppedFile: File) => void;
  /** Cikti uzun kenari hedefi (px). Varsayilan 1600 (en buyuk varyant). */
  targetLongEdge?: number;
  /** Cikti uzun kenari icin sert alt sinir; altinda "Kirp" engellenir. */
  minOutputLongEdge?: number;
  title?: string;
  /** Coklu kuyrukta "2 / 5" gibi ilerleme etiketi. */
  progressLabel?: string;
};

const MAX_ZOOM = 4;
const ZOOM_STEP = 0.01;

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

type NaturalSize = { width: number; height: number };

export default function ImageCropModal({
  file,
  aspectRatio,
  open,
  onCancel,
  onConfirm,
  targetLongEdge = 1600,
  minOutputLongEdge = 600,
  title = 'Görseli Kırp',
  progressLabel,
}: ImageCropModalProps) {
  const imageUrl = useObjectUrl(file);
  const frameRef = useRef<HTMLDivElement>(null);

  const [natural, setNatural] = useState<NaturalSize | null>(null);
  const [frameWidth, setFrameWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  // Pan ofseti (cerceve merkezine gore, CSS px). Pozitif X gorseli saga kaydirir.
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const pointerStateRef = useRef<{ startX: number; startY: number; startOffset: { x: number; y: number } } | null>(null);

  // Cerceve gercek CSS boyutu (responsive). Crop matematigi orana gore normalize oldugu
  // icin bu sadece pan clamp + display icin gerekli. ResizeObserver ile guncel tutulur.
  useLayoutEffect(() => {
    if (!open) return;
    const node = frameRef.current;
    if (!node) return;

    const update = () => setFrameWidth(node.clientWidth);
    update();

    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, [open]);

  // Yeni dosya/acilis: state sifirla. natural goruntu yuklenince set edilir.
  useEffect(() => {
    if (!open) return;
    setNatural(null);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
    setError(null);
    setProcessing(false);
  }, [open, file]);

  // Escape ile iptal.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onCancel]);

  const frameHeight = frameWidth > 0 ? frameWidth / aspectRatio : 0;

  // Cover olcek: natural goruntuyu cerceveye tam kaplatir (scale=1'de). zoom ile carpilir.
  const coverScale = useMemo(() => {
    if (!natural || frameWidth <= 0 || frameHeight <= 0) return 0;
    return Math.max(frameWidth / natural.width, frameHeight / natural.height);
  }, [natural, frameWidth, frameHeight]);

  // Goruntulenen (CSS px) gorsel boyutu mevcut zoom'da.
  const displayedWidth = natural ? natural.width * coverScale * zoom : 0;
  const displayedHeight = natural ? natural.height * coverScale * zoom : 0;

  // Pan sinirlari: gorsel cerceveyi her zaman kaplamali.
  const maxOffsetX = Math.max(0, (displayedWidth - frameWidth) / 2);
  const maxOffsetY = Math.max(0, (displayedHeight - frameHeight) / 2);

  const clampOffset = useCallback(
    (next: { x: number; y: number }) => ({
      x: clamp(next.x, -maxOffsetX, maxOffsetX),
      y: clamp(next.y, -maxOffsetY, maxOffsetY),
    }),
    [maxOffsetX, maxOffsetY]
  );

  // zoom degisince ofseti yeniden sinirla (kucultunce gorsel cerceveye geri toplanir).
  useEffect(() => {
    setOffset((prev) => clampOffset(prev));
  }, [clampOffset]);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!natural) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerStateRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      startOffset: offset,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = pointerStateRef.current;
    if (!state || event.buttons !== 1) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    setOffset(clampOffset({ x: state.startOffset.x + dx, y: state.startOffset.y + dy }));
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    pointerStateRef.current = null;
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  // Mevcut cerceve+transform'dan KAYNAK piksel crop dikdortgeni. Olcek-bagimsiz:
  // sourcePerDisplayPx = natural.width / displayedWidth = 1 / (coverScale * zoom).
  const computeCropRect = (): { rect: CropRect; outputWidth: number; outputHeight: number } | null => {
    if (!natural || coverScale <= 0 || frameWidth <= 0 || frameHeight <= 0) return null;

    const sourcePerDisplayPx = natural.width / displayedWidth;
    // Cerceve sol-ust kosesinin goruntu-uzayindaki konumu (gorselin sol-ustune gore).
    const displayLeft = (displayedWidth - frameWidth) / 2 - offset.x;
    const displayTop = (displayedHeight - frameHeight) / 2 - offset.y;

    const sWidth = frameWidth * sourcePerDisplayPx;
    const sHeight = frameHeight * sourcePerDisplayPx;
    const sx = clamp(displayLeft * sourcePerDisplayPx, 0, Math.max(0, natural.width - sWidth));
    const sy = clamp(displayTop * sourcePerDisplayPx, 0, Math.max(0, natural.height - sHeight));

    // Cikti boyutu: uzun kenar targetLongEdge'i hedefler ama kaynak crop pikselini
    // ASMAZ (upscale yok). Oran cerceve orani.
    const longSourceEdge = Math.max(sWidth, sHeight);
    const longTarget = Math.min(targetLongEdge, Math.round(longSourceEdge));
    const outputWidth = aspectRatio >= 1 ? longTarget : Math.round(longTarget * aspectRatio);
    const outputHeight = aspectRatio >= 1 ? Math.round(longTarget / aspectRatio) : longTarget;

    return {
      rect: { sx, sy, sWidth, sHeight },
      outputWidth: Math.max(1, outputWidth),
      outputHeight: Math.max(1, outputHeight),
    };
  };

  const cropInfo = natural ? computeCropRect() : null;
  const outputLongEdge = cropInfo ? Math.max(cropInfo.outputWidth, cropInfo.outputHeight) : 0;
  const belowHardFloor = cropInfo ? outputLongEdge < minOutputLongEdge : false;
  const belowSoftTarget = cropInfo ? outputLongEdge < targetLongEdge : false;

  const handleConfirm = async () => {
    const info = computeCropRect();
    if (!info || belowHardFloor) return;
    setProcessing(true);
    setError(null);
    try {
      const cropped = await cropImageToFile(file, info.rect, info.outputWidth, info.outputHeight);
      onConfirm(cropped);
    } catch (cropError) {
      setError(cropError instanceof Error ? cropError.message : 'Görsel kırpılamadı. Lütfen tekrar deneyin.');
      setProcessing(false);
    }
  };

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-stone-950/50 px-4 py-6 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="flex w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-stone-200 px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Crop className="h-4 w-4 text-[#0a261d]" />
            <span className="text-sm font-bold text-stone-800">{title}</span>
            {progressLabel && (
              <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold text-stone-500">
                {progressLabel}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Kapat"
            className="flex h-8 w-8 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 py-4">
          <div
            ref={frameRef}
            className="relative mx-auto w-full max-w-sm cursor-grab touch-none select-none overflow-hidden rounded-xl border-2 border-stone-200 bg-stone-100 active:cursor-grabbing"
            style={{ aspectRatio }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
          >
            {imageUrl && (
              <img
                src={imageUrl}
                alt=""
                draggable={false}
                onLoad={(event) => {
                  const img = event.currentTarget;
                  setNatural({ width: img.naturalWidth, height: img.naturalHeight });
                }}
                onError={() => setError('Görsel okunamadı. Lütfen başka bir dosya deneyin.')}
                className="pointer-events-none absolute left-1/2 top-1/2 max-w-none"
                style={
                  natural && displayedWidth > 0
                    ? {
                        width: `${displayedWidth}px`,
                        height: `${displayedHeight}px`,
                        transform: `translate(calc(-50% + ${offset.x}px), calc(-50% + ${offset.y}px))`,
                      }
                    : { width: '100%', height: '100%', transform: 'translate(-50%, -50%)' }
                }
              />
            )}
            {/* Ic kilavuz cerceve */}
            <span className="pointer-events-none absolute inset-0 border-2 border-white/75 shadow-[inset_0_0_0_1px_rgba(0,0,0,0.2)]" />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <ZoomIn className="h-4 w-4 shrink-0 text-stone-400" />
            <input
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={ZOOM_STEP}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              disabled={!natural}
              aria-label="Yakınlaştırma"
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-stone-200 accent-[#D4AF37] disabled:opacity-50"
            />
            <span className="w-10 shrink-0 text-right text-[11px] font-semibold text-stone-400">
              {zoom.toFixed(1)}×
            </span>
          </div>

          <p className="mt-3 text-[11px] font-medium leading-relaxed text-stone-400">
            Görseli sürükleyerek çerçevede görünecek alanı seç, kaydırıcı ile yakınlaştır. Çerçeve oranı
            sabittir, görsel bu orana kırpılır.
          </p>

          {belowSoftTarget && !belowHardFloor && (
            <p className="mt-2 text-[11px] font-semibold text-amber-600">
              Çok yakınlaştırıldı: çıktı çözünürlüğü ideal boyutun altında, görsel hafif yumuşak görünebilir.
            </p>
          )}
          {belowHardFloor && (
            <p className="mt-2 text-[11px] font-semibold text-red-500">
              Çıktı çözünürlüğü çok düşük. Lütfen daha az yakınlaştırın veya daha büyük bir görsel kullanın.
            </p>
          )}
          {error && <p className="mt-2 text-[11px] font-semibold text-red-500">{error}</p>}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-stone-200 px-5 py-3.5">
          <button
            type="button"
            onClick={handleReset}
            disabled={!natural || processing}
            className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Sıfırla
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onCancel}
              disabled={processing}
              className="rounded-lg px-4 py-2 text-xs font-bold text-stone-500 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"
            >
              İptal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!natural || belowHardFloor || processing}
              className="rounded-lg bg-[#0a261d] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#0a261d]/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {processing ? 'Kırpılıyor…' : 'Kırp ve Devam Et'}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
