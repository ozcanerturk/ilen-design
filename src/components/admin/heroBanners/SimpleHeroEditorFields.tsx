import React from 'react';
import { Image as ImageIcon, Plus, Smartphone, X } from 'lucide-react';
import { LazyMotion, domAnimation } from 'framer-motion';
import HeroBannerItem from '../../home/HeroBannerItem';
import { HERO_BANNER_TEMPLATES } from '../../home/heroBannerThemes';
import type { HomepageHeroLayout } from '../../../services/homepageSnapshot';
import type { HeroBanner, HeroBannerFormData } from '../AdminHeroBanners';
import { extractYoutubeId } from '../../../utils/youtube';
import {
  IMAGE_ACCEPT,
  SectionDivider,
} from './formControls';

type PatchHeroBannerForm = (patch: Partial<HeroBannerFormData>) => void;
type HeroBannerFieldValue = HeroBannerFormData[keyof HeroBannerFormData] | File | File[] | null;
type ChangeHeroBannerField = (name: string, value: HeroBannerFieldValue) => void;

interface SimpleHeroMediaFieldsProps {
  bannerFormData: HeroBannerFormData;
  bannerGalleryFiles: File[];
  bannerGalleryPreviewUrls: string[];
  bannerPreviewImageUrl: string;
  splitContentBgUrl: string;
  isVideoSplitTemplate: boolean;
  set: PatchHeroBannerForm;
  setBannerGalleryFiles: React.Dispatch<React.SetStateAction<File[]>>;
  setBannerImageFile: React.Dispatch<React.SetStateAction<File | null>>;
  setSplitContentBgFile: React.Dispatch<React.SetStateAction<File | null>>;
  handleChange: ChangeHeroBannerField;
  handleMainImageSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleGalleryFilesSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  applyVideoSplitTemplate: () => void;
  applyBrandStoryCardTemplate: () => void;
  applyNatureCardTemplate: () => void;
  applyNatureSplitTemplate: () => void;
  applyElegantCraftsmanshipTemplate: () => void;
  applyCraftsmanshipGridTemplate: () => void;
}

const APPLY_FNS_BY_TEMPLATE: Array<{
  value: string;
  fnKey: keyof Pick<
    SimpleHeroMediaFieldsProps,
    | 'applyVideoSplitTemplate'
    | 'applyBrandStoryCardTemplate'
    | 'applyNatureCardTemplate'
    | 'applyNatureSplitTemplate'
    | 'applyElegantCraftsmanshipTemplate'
    | 'applyCraftsmanshipGridTemplate'
  >;
}> = [
  { value: 'video-split', fnKey: 'applyVideoSplitTemplate' },
  { value: 'brand-story-card', fnKey: 'applyBrandStoryCardTemplate' },
  { value: 'nature-card', fnKey: 'applyNatureCardTemplate' },
  { value: 'nature-split', fnKey: 'applyNatureSplitTemplate' },
  { value: 'elegant-craftsmanship', fnKey: 'applyElegantCraftsmanshipTemplate' },
  { value: 'craftsmanship-grid', fnKey: 'applyCraftsmanshipGridTemplate' },
];

export const SimpleHeroMediaFields = React.memo(function SimpleHeroMediaFields(props: SimpleHeroMediaFieldsProps) {
  const {
    bannerFormData,
    bannerGalleryFiles,
    bannerGalleryPreviewUrls,
    bannerPreviewImageUrl,
    set,
    setBannerGalleryFiles,
    setBannerImageFile,
    handleMainImageSelect,
    handleGalleryFilesSelect,
  } = props;
  const isVideoTemplate = bannerFormData.designTemplate === 'video-split';
  const isBrandStoryTemplate = bannerFormData.designTemplate === 'brand-story-card';
  const isNatureSplitTemplate = bannerFormData.designTemplate === 'nature-split';
  const isCraftsmanshipGridTemplate = bannerFormData.designTemplate === 'craftsmanship-grid';
  const videoId = extractYoutubeId(bannerFormData.youtubeUrl);
  const showOptionalVideoFields = isVideoTemplate || isBrandStoryTemplate || isNatureSplitTemplate;

  return (
    <>
      <div>
        <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">Taslak Seç</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {HERO_BANNER_TEMPLATES.map((tpl) => {
            const isActive = bannerFormData.designTemplate === tpl.value;
            const mapping = APPLY_FNS_BY_TEMPLATE.find((m) => m.value === tpl.value);
            const onClick = mapping ? (props[mapping.fnKey] as () => void) : undefined;
            return (
              <button
                key={tpl.value}
                type="button"
                onClick={onClick}
                className={`rounded-xl border-2 p-4 text-left transition-all ${
                  isActive
                    ? 'border-[#0a261d] bg-[#0a261d] text-white'
                    : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                }`}
              >
                <span className="block text-sm font-bold">{tpl.label}</span>
                <span className={`mt-1 block text-xs ${isActive ? 'text-white/70' : 'text-stone-400'}`}>
                  {tpl.description}
                </span>
              </button>
            );
          })}
        </div>
      </div>


      {showOptionalVideoFields && (
        <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-4">
          <SectionDivider title={isVideoTemplate ? 'Video Alanı' : 'Video Alanı (Opsiyonel)'} />
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">YouTube Video URL</label>
            <input
              type="text"
              value={bannerFormData.youtubeUrl || ''}
              onChange={(event) => set({ youtubeUrl: event.target.value })}
              className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
              placeholder="https://www.youtube.com/watch?v=..."
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Video Üst Başlığı</label>
            <input
              type="text"
              value={bannerFormData.videoTitle || ''}
              onChange={(event) => set({ videoTitle: event.target.value })}
              className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
              placeholder="Atölyeden Bir Kesit"
            />
          </div>
          {videoId && (
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-50">
              <div className="relative aspect-video bg-stone-900">
                <img
                  src={bannerPreviewImageUrl || `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`}
                  className="h-full w-full object-cover opacity-85"
                  alt="Video thumbnail"
                  onError={(event) => {
                    (event.target as HTMLImageElement).src = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
                  }}
                />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-xl">
                    <div className="ml-1 h-0 w-0 border-y-[8px] border-l-[13px] border-y-transparent border-l-[#0a261d]" />
                  </div>
                </div>
              </div>
              <p className="px-3 py-2 text-xs font-medium text-stone-500">
                {bannerPreviewImageUrl ? 'Eklenen görsel video kapağı olarak kullanılacak.' : 'Görsel eklenmezse YouTube kapak görseli kullanılır.'}
              </p>
            </div>
          )}
        </div>
      )}

      {(!isVideoTemplate || isBrandStoryTemplate) && (
        <div className="grid gap-5 md:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
              {isBrandStoryTemplate || isNatureSplitTemplate ? 'Ana Görsel / Video Kapak' : 'Ana Görsel'}
            </label>
            <div className="relative aspect-video overflow-hidden rounded-xl border-2 border-stone-200 bg-stone-100">
              {bannerPreviewImageUrl ? (
                <>
                  <img
                    src={bannerPreviewImageUrl}
                    className="h-full w-full object-contain"
                    alt="Banner önizleme"
                    style={{ objectPosition: 'center' }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setBannerImageFile(null);
                      set({ imageUrl: '', imageVariants: [] });
                    }}
                    className="absolute right-2 top-2 rounded-full bg-red-500 p-1.5 text-white shadow transition-colors hover:bg-red-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <label className="absolute inset-0 flex cursor-pointer flex-col items-center justify-center transition-colors hover:bg-stone-200/50">
                  <ImageIcon className="mb-2 h-10 w-10 text-stone-300" />
                  <span className="text-sm font-bold text-stone-500">Görsel seç</span>
                  <span className="mt-1 text-xs text-stone-400">JPEG, PNG, WebP</span>
                  <input type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleMainImageSelect} />
                </label>
              )}
            </div>
            {bannerPreviewImageUrl && (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 p-2.5 text-sm font-bold text-stone-500 transition-all hover:border-[#D4AF37] hover:text-[#D4AF37]">
                <ImageIcon className="h-4 w-4" />
                Görseli değiştir
                <input type="file" accept={IMAGE_ACCEPT} className="hidden" onChange={handleMainImageSelect} />
              </label>
            )}
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
              <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Önerilen ölçüler</div>
              <ul className="list-disc pl-4 space-y-0.5">
                <li><span className="font-semibold">Oran:</span> 16:9 (yatay) — hero çerçevesi bu oranı kullanır.</li>
                <li><span className="font-semibold">Çözünürlük:</span> 1920 × 1080 px (min.), ideal 2560 × 1440 px.</li>
                <li><span className="font-semibold">Format:</span> JPG / WebP, maks. 400 KB.</li>
                <li><span className="font-semibold">İpucu:</span> kompozisyonu ortalayın; mobilde kenarlardan kırpılır.</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
              {isCraftsmanshipGridTemplate ? 'Izgara Detay Görselleri' : 'Ek Görseller'}
            </label>
            <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 p-3 text-center transition-all hover:border-[#D4AF37] hover:text-[#D4AF37]">
              <Plus className="mb-2 h-5 w-5" />
              <span className="text-sm font-bold">{isCraftsmanshipGridTemplate ? 'Detay paneli görseli ekle' : 'Galeri görseli ekle'}</span>
              <span className="mt-1 text-xs text-stone-400">
                {isCraftsmanshipGridTemplate
                  ? 'İlk üç görsel Doku, Usta Detayı ve Atölye Notu alanlarında görünür.'
                  : 'Birden fazla görsel eklenirse otomatik geçiş yapar.'}
              </span>
              <input type="file" accept={IMAGE_ACCEPT} multiple className="hidden" onChange={handleGalleryFilesSelect} />
            </label>
            <div className="rounded-lg border border-amber-200 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-stone-600">
              <div className="mb-1 font-bold uppercase tracking-wider text-stone-700">Önerilen ölçüler</div>
              <ul className="list-disc pl-4 space-y-0.5">
                <li><span className="font-semibold">Oran:</span> 16:9 — ana görselle aynı oranı kullanın.</li>
                <li><span className="font-semibold">Çözünürlük:</span> en az 1600 × 900 px.</li>
                <li><span className="font-semibold">Format:</span> JPG / WebP, dosya başı maks. 400 KB.</li>
                <li><span className="font-semibold">İpucu:</span> {isCraftsmanshipGridTemplate ? 'ilk üç görselin sırası önemlidir; doku, usta detayı ve atölye notu sırasıyla yüklenir.' : 'tüm görseller aynı tarz ve renk tonunda olsun ki geçişler tutarlı görünsün.'}</li>
              </ul>
            </div>
            {((bannerFormData.gallery && bannerFormData.gallery.length > 0) || bannerGalleryFiles.length > 0) && (
              <div className="flex flex-wrap gap-2">
                {bannerFormData.gallery?.map((gUrl: string, gIdx: number) => (
                  <div key={`old-simple-${gIdx}`} className="group relative">
                    <img src={gUrl} alt="Galeri" className="h-14 w-14 rounded-lg border-2 border-stone-200 object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        const newG = [...(bannerFormData.gallery || [])];
                        newG.splice(gIdx, 1);
                        set({ gallery: newG });
                      }}
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500 p-0.5 text-white opacity-0 shadow transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {bannerGalleryFiles.map((_, gIdx) => (
                  <div key={`new-simple-${gIdx}`} className="group relative">
                    <img src={bannerGalleryPreviewUrls[gIdx] || ''} alt="Yeni galeri" className="h-14 w-14 rounded-lg border-2 border-green-400 object-cover" />
                    <button
                      type="button"
                      onClick={() => setBannerGalleryFiles((prev) => prev.filter((_, i) => i !== gIdx))}
                      className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500 p-0.5 text-white opacity-0 shadow transition-opacity group-hover:opacity-100"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
});

export const SimpleHeroContentFields = React.memo(function SimpleHeroContentFields({
  bannerFormData,
  set,
}: {
  bannerFormData: HeroBannerFormData;
  set: PatchHeroBannerForm;
}) {
  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-stone-50 p-4">
      <SectionDivider title="İçerik" />
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Rozet</label>
          <input
            type="text"
            value={bannerFormData.badge || ''}
            onChange={(e) => set({ badge: e.target.value })}
            className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            placeholder="Yeni Koleksiyon"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Buton Yazısı</label>
          <input
            type="text"
            value={bannerFormData.buttonText || ''}
            onChange={(e) => set({ buttonText: e.target.value })}
            className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            placeholder="KEŞFET"
          />
        </div>
        <div className="md:col-span-2 rounded-xl border border-stone-200 bg-white p-3">
          <label className="flex cursor-pointer items-start gap-3">
            <input
              type="checkbox"
              checked={bannerFormData.showSecondButton === true}
              onChange={(e) => {
                if (e.target.checked) {
                  set({
                    showSecondButton: true,
                    secondButtonText: bannerFormData.secondButtonText || 'Çalışmalarımız →',
                    secondButtonLink: bannerFormData.secondButtonLink || '/calismalarimiz',
                  });
                } else {
                  set({ showSecondButton: false });
                }
              }}
              className="mt-1 h-4 w-4 rounded border-stone-300 text-[#0a261d] focus:ring-[#D4AF37]"
            />
            <span>
              <span className="block text-xs font-bold uppercase tracking-wider text-stone-500">İkinci Buton</span>
              <span className="mt-0.5 block text-xs text-stone-400">Taslaklarda çalışmalar sayfasına giden ek çağrı butonu.</span>
            </span>
          </label>
          {bannerFormData.showSecondButton === true && (
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">İkinci Buton Yazısı</label>
                <input
                  type="text"
                  value={bannerFormData.secondButtonText || ''}
                  onChange={(e) => set({ secondButtonText: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
                  placeholder="Çalışmalarımız →"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">İkinci Buton Linki</label>
                <input
                  type="text"
                  value={bannerFormData.secondButtonLink || ''}
                  onChange={(e) => set({ secondButtonLink: e.target.value })}
                  className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
                  placeholder="/calismalarimiz"
                />
              </div>
            </div>
          )}
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Başlık</label>
          <textarea
            value={bannerFormData.title || ''}
            onChange={(e) => set({ title: e.target.value })}
            className="w-full resize-none rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            rows={3}
            placeholder={'Doğanın\nŞekli'}
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Alt Yazı</label>
          <textarea
            value={bannerFormData.subtitle || ''}
            onChange={(e) => set({ subtitle: e.target.value })}
            className="w-full resize-none rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            rows={3}
            placeholder="Kısa açıklama metni..."
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Link</label>
          <input
            type="text"
            value={bannerFormData.link || ''}
            onChange={(e) => set({ link: e.target.value })}
            className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            placeholder="/urunler veya /calismalarimiz"
          />
        </div>
      </div>
    </div>
  );
});

interface SimpleHeroDesignFieldsProps {
  bannerFormData: HeroBannerFormData;
  heroLayout: HomepageHeroLayout;
  isEditingMobileHero: boolean;
  isVideoSplitTemplate: boolean;
  set: PatchHeroBannerForm;
  handleChange: ChangeHeroBannerField;
}

const ALIGN_OPTIONS: Array<{ value: 'left' | 'center' | 'right'; label: string }> = [
  { value: 'left', label: 'Sol' },
  { value: 'center', label: 'Orta' },
  { value: 'right', label: 'Sağ' },
];

const VERTICAL_OPTIONS: Array<{ value: 'top' | 'center' | 'bottom'; label: string }> = [
  { value: 'top', label: 'Üstte' },
  { value: 'center', label: 'Ortada' },
  { value: 'bottom', label: 'Altta' },
];

const SPLIT_SIDE_OPTIONS: Array<{ value: 'left' | 'right'; label: string }> = [
  { value: 'left', label: 'Solda' },
  { value: 'right', label: 'Sağda' },
];

export const SimpleHeroDesignFields = React.memo(function SimpleHeroDesignFields({
  bannerFormData,
  heroLayout,
  isEditingMobileHero,
  isVideoSplitTemplate,
  set,
}: SimpleHeroDesignFieldsProps) {
  const splitLikeTemplate = isVideoSplitTemplate || bannerFormData.designTemplate === 'brand-story-card' || bannerFormData.designTemplate === 'nature-split';
  const showWidthOption = heroLayout === 'flex' && !isEditingMobileHero;

  return (
    <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
      <SectionDivider title="Yerleşim" />

      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-500">Yazı Hizası</p>
          <div className="grid grid-cols-3 gap-1.5">
            {ALIGN_OPTIONS.map((opt) => {
              const current = bannerFormData.textAlign || 'left';
              const isActive = current === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set({ textAlign: opt.value, titleAlign: opt.value, subtitleAlign: opt.value, buttonAlignH: opt.value })}
                  className={`rounded-lg border px-2 py-2 text-xs font-bold transition-all ${
                    isActive ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-500">Dikey Yerleşim</p>
          <div className="grid grid-cols-3 gap-1.5">
            {VERTICAL_OPTIONS.map((opt) => {
              const current = bannerFormData.textPosition || 'center';
              const isActive = current === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set({ textPosition: opt.value })}
                  className={`rounded-lg border px-2 py-2 text-xs font-bold transition-all ${
                    isActive ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {splitLikeTemplate && (
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-500">
            {isVideoSplitTemplate ? 'Video Tarafı' : 'Medya Tarafı'}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {SPLIT_SIDE_OPTIONS.map((opt) => {
              const current = bannerFormData.splitMediaSide || 'right';
              const isActive = current === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set({ splitMediaSide: opt.value })}
                  className={`rounded-lg border px-2 py-2 text-xs font-bold transition-all ${
                    isActive ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {showWidthOption && (
        <div>
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-500">Flex Genişliği</p>
          <div className="grid grid-cols-4 gap-1.5">
            {[
              { value: '1/3', label: '1/3' },
              { value: '1/2', label: '1/2' },
              { value: '2/3', label: '2/3' },
              { value: 'full', label: 'Tam' },
            ].map((opt) => {
              const current = bannerFormData.width || 'full';
              const isActive = current === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => set({ width: opt.value })}
                  className={`rounded-lg border px-2 py-2 text-xs font-bold transition-all ${
                    isActive ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
        <div className="flex items-start gap-2">
          <Smartphone className="mt-0.5 h-4 w-4 text-[#0a261d]" />
          <div>
            <p className="text-xs font-bold text-stone-700">
              {isEditingMobileHero ? 'Mobil hero alanı' : 'Tablet ve masaüstü hero alanı'}
            </p>
            <p className="mt-0.5 text-[10px] text-stone-400">
              {isEditingMobileHero
                ? 'Bu tasarım sadece telefon görünümünde yayınlanır.'
                : 'Bu tasarım tablet ve masaüstü görünümünde yayınlanır; mobil için ayrı hero ekleyin.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
});

export const SimpleHeroPreviewPanel = React.memo(function SimpleHeroPreviewPanel({
  editingBannerId,
  isEditingMobileHero,
  livePreviewBanner,
  simplePreviewShellClass,
}: {
  editingBannerId: string | null;
  isEditingMobileHero: boolean;
  livePreviewBanner: HeroBanner;
  simplePreviewShellClass: string;
}) {
  return (
    <div className="w-full min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Canlı Önizleme</p>
        <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-400">
          {isEditingMobileHero ? 'Mobil oran' : 'Gerçek hero oranına yakın'}
        </span>
      </div>
      <div className={`${simplePreviewShellClass} pointer-events-none [&>*]:!w-full`}>
        <LazyMotion features={domAnimation}>
          <HeroBannerItem
            key={`${livePreviewBanner.id}-${livePreviewBanner.imageUrl || 'no-image'}-${livePreviewBanner.designTemplate || 'tpl'}`}
            banner={livePreviewBanner}
            isFirst
            idx={0}
            isSliderActive
            sliderAnimationKey={`admin-preview-${editingBannerId || 'new'}`}
          />
        </LazyMotion>
      </div>
    </div>
  );
});
