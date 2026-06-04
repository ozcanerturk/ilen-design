import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Crop, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';
import { useObjectUrl } from '../../hooks/useObjectUrls';
import { cropImageToFile, type CropDestination, type CropRect } from '../../utils/imageUpload';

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
// zoom=1 -> gorsel cerceveyi tam kaplar (cover). Bunun altinda gorsel kucultulur
// ve cerceveye sigmadigi taraflarda letterbox (bar) olusur. MIN_ZOOM gorselin
// epeyce kucultulebilmesine izin verir; bos alan LETTERBOX_BACKGROUND ile dolar.
const MIN_ZOOM = 0.3;
const ZOOM_STEP = 0.01;
// Letterbox bar rengi: urun kartlari beyaz zeminde durdugu icin standart beyaz.
const LETTERBOX_BACKGROUND = '#ffffff';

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

  // Pan sinirlari. Cover modunda (gorsel cerceveden buyuk) gorsel cerceveyi her
  // zaman kaplar; letterbox modunda (gorsel cerceveden kucuk) gorselin bir kenari
  // cerceve kenarini gecemez. Iki durum da |displayed - frame|/2 ile ifade edilir.
  const maxOffsetX = Math.abs(displayedWidth - frameWidth) / 2;
  const maxOffsetY = Math.abs(displayedHeight - frameHeight) / 2;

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

  // Gorsel her iki eksende de cerceveyi kapliyor mu? Kapliyorsa eski cover crop'u
  // (sadece gorunen kaynak sub-rect'i ornekle, bar yok). Aksi halde letterbox.
  const coversFrame = displayedWidth >= frameWidth - 0.5 && displayedHeight >= frameHeight - 0.5;

  // Mevcut cerceve+transform'dan KAYNAK piksel crop dikdortgeni + (letterbox modunda)
  // hedef dikdortgen ve arka plan. Olcek-bagimsiz:
  // sourcePerDisplayPx = natural.width / displayedWidth = 1 / (coverScale * zoom).
  const computeCropRect = (): {
    rect: CropRect;
    outputWidth: number;
    outputHeight: number;
    destination?: CropDestination;
  } | null => {
    if (!natural || coverScale <= 0 || frameWidth <= 0 || frameHeight <= 0) return null;

    const sourcePerDisplayPx = natural.width / displayedWidth;

    if (coversFrame) {
      // Cover: gorunen kaynak sub-rect'i ornekle, bar yok.
      // Cikti boyutu: cerceve oranli, uzun kenar targetLongEdge'i hedefler ama gorseli
      // ASLA upscale etmez (crop edilen kaynak alaninin cozunurlugunu asmaz).
      const frameLongEdgeInSource = Math.max(frameWidth, frameHeight) * sourcePerDisplayPx;
      const longTarget = Math.min(targetLongEdge, Math.round(frameLongEdgeInSource));
      const outputWidth = aspectRatio >= 1 ? longTarget : Math.round(longTarget * aspectRatio);
      const outputHeight = aspectRatio >= 1 ? Math.round(longTarget / aspectRatio) : longTarget;

      // Cerceve sol-ust kosesinin goruntu-uzayindaki konumu (gorselin sol-ustune gore).
      const displayLeft = (displayedWidth - frameWidth) / 2 - offset.x;
      const displayTop = (displayedHeight - frameHeight) / 2 - offset.y;

      const sWidth = frameWidth * sourcePerDisplayPx;
      const sHeight = frameHeight * sourcePerDisplayPx;
      const sx = clamp(displayLeft * sourcePerDisplayPx, 0, Math.max(0, natural.width - sWidth));
      const sy = clamp(displayTop * sourcePerDisplayPx, 0, Math.max(0, natural.height - sHeight));

      return {
        rect: { sx, sy, sWidth, sHeight },
        outputWidth: Math.max(1, outputWidth),
        outputHeight: Math.max(1, outputHeight),
      };
    }

    // Letterbox modu: tum gorseli ciktiya yerlestir, bos alan beyaz bar olur.
    // Cikti<->cerceve px olcegi (outputScale) gorseli 1:1 kaynak cozunurlukte
    // cizecek sekilde secilir (upscale yok). Boylece bar pikselleri haric gorsel
    // net kalir. Uzun kenar yine targetLongEdge ile sinirlidir.
    const oneToOneOutputScale = 1 / (coverScale * zoom); // natural.width / displayedWidth
    const frameLongEdge = Math.max(frameWidth, frameHeight);
    const cappedOutputScale = Math.min(oneToOneOutputScale, targetLongEdge / frameLongEdge);
    const outputScale = Math.max(cappedOutputScale, 1e-6);

    const safeOutputWidth = Math.max(1, Math.round(frameWidth * outputScale));
    const safeOutputHeight = Math.max(1, Math.round(frameHeight * outputScale));
    // Gorselin cerceve koordinatindaki sol-ust kosesi (merkez + offset - yari boyut).
    const imageLeftInFrame = (frameWidth - displayedWidth) / 2 + offset.x;
    const imageTopInFrame = (frameHeight - displayedHeight) / 2 + offset.y;

    return {
      rect: { sx: 0, sy: 0, sWidth: natural.width, sHeight: natural.height },
      outputWidth: safeOutputWidth,
      outputHeight: safeOutputHeight,
      destination: {
        dx: imageLeftInFrame * outputScale,
        dy: imageTopInFrame * outputScale,
        dWidth: displayedWidth * outputScale,
        dHeight: displayedHeight * outputScale,
        background: LETTERBOX_BACKGROUND,
      },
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
      const cropped = await cropImageToFile(file, info.rect, info.outputWidth, info.outputHeight, info.destination);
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
            // Arka plan beyaz: uzaklastirildiginda olusan letterbox barlari ciktiyla
            // (LETTERBOX_BACKGROUND) ayni gorunsun.
            className="relative mx-auto w-full max-w-sm cursor-grab touch-none select-none overflow-hidden rounded-xl border-2 border-stone-200 bg-white active:cursor-grabbing"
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
            {/* Ic kilavuz cerceve. Beyaz zeminde de gorunur olsun diye koyu hat. */}
            <span className="pointer-events-none absolute inset-0 border border-stone-900/15 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.6)]" />
          </div>

          <div className="mt-4 flex items-center gap-3">
            <ZoomOut className="h-4 w-4 shrink-0 text-stone-400" />
            <input
              type="range"
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={ZOOM_STEP}
              value={zoom}
              onChange={(event) => setZoom(Number(event.target.value))}
              disabled={!natural}
              aria-label="Yakınlaştırma"
              className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-stone-200 accent-[#D4AF37] disabled:opacity-50"
            />
            <ZoomIn className="h-4 w-4 shrink-0 text-stone-400" />
            <span className="w-10 shrink-0 text-right text-[11px] font-semibold text-stone-400">
              {zoom.toFixed(1)}×
            </span>
          </div>

          <p className="mt-3 text-[11px] font-medium leading-relaxed text-stone-400">
            Görseli sürükleyerek çerçevede görünecek alanı seç, kaydırıcı ile yakınlaştır veya uzaklaştır.
            Uzaklaştırınca görsel çerçeveye sığar; boşta kalan kenarlar beyaz dolgu (letterbox) olur. Çerçeve
            oranı sabittir, görsel bu orana kırpılır.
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
