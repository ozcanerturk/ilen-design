import React from 'react';
import { Image as ImageIcon, Plus, Smartphone, X } from 'lucide-react';
import { LazyMotion, domAnimation } from 'framer-motion';
import HeroBannerItem from '../../home/HeroBannerItem';
import type { HomepageHeroLayout } from '../../../services/homepageSnapshot';
import type { HeroBanner, HeroBannerFormData } from '../AdminHeroBanners';
import { extractYoutubeId } from '../../../utils/youtube';
import {
  ColorRow,
  IMAGE_ACCEPT,
  NumberRow,
  SectionDivider,
  SelectRow,
  ToggleRow,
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
  isSplitShowcaseTemplate: boolean;
  isVideoSplitTemplate: boolean;
  set: PatchHeroBannerForm;
  setBannerGalleryFiles: React.Dispatch<React.SetStateAction<File[]>>;
  setBannerImageFile: React.Dispatch<React.SetStateAction<File | null>>;
  setSplitContentBgFile: React.Dispatch<React.SetStateAction<File | null>>;
  handleChange: ChangeHeroBannerField;
  handleMainImageSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  handleGalleryFilesSelect: (event: React.ChangeEvent<HTMLInputElement>) => void;
  applyLuxuryCardTemplate: () => void;
  applySplitShowcaseTemplate: () => void;
  applyVideoSplitTemplate: () => void;
}

export const SimpleHeroMediaFields = React.memo(function SimpleHeroMediaFields({
  bannerFormData,
  bannerGalleryFiles,
  bannerGalleryPreviewUrls,
  bannerPreviewImageUrl,
  splitContentBgUrl,
  isSplitShowcaseTemplate,
  isVideoSplitTemplate,
  set,
  setBannerGalleryFiles,
  setBannerImageFile,
  setSplitContentBgFile,
  handleChange,
  handleMainImageSelect,
  handleGalleryFilesSelect,
  applyLuxuryCardTemplate,
  applySplitShowcaseTemplate,
  applyVideoSplitTemplate,
}: SimpleHeroMediaFieldsProps) {
  const galleryImageCount = (bannerPreviewImageUrl ? 1 : 0) + (bannerFormData.gallery?.length || 0) + bannerGalleryFiles.length;
  const hasMultipleGalleryImages = galleryImageCount > 1;

  return (
    <>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-2">Taslak Seç</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <button type="button" onClick={applyLuxuryCardTemplate}
            className={`p-4 rounded-xl border-2 text-left transition-all ${bannerFormData.designTemplate === 'luxury-card' ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'}`}>
            <span className="block text-sm font-bold">Lüks Kart</span>
            <span className={`block text-xs mt-1 ${bannerFormData.designTemplate === 'luxury-card' ? 'text-white/70' : 'text-stone-400'}`}>Büyük görsel, koyu vurgu.</span>
          </button>
          <button type="button" onClick={applySplitShowcaseTemplate}
            className={`p-4 rounded-xl border-2 text-left transition-all ${bannerFormData.designTemplate === 'split-showcase' ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'}`}>
            <span className="block text-sm font-bold">Ürünlü</span>
            <span className={`block text-xs mt-1 ${bannerFormData.designTemplate === 'split-showcase' ? 'text-white/70' : 'text-stone-400'}`}>Metin paneli, ürün görseli.</span>
          </button>
          <button type="button" onClick={applyVideoSplitTemplate}
            className={`p-4 rounded-xl border-2 text-left transition-all ${bannerFormData.designTemplate === 'video-split' ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'}`}>
            <span className="block text-sm font-bold">Video + Yazı</span>
            <span className={`block text-xs mt-1 ${bannerFormData.designTemplate === 'video-split' ? 'text-white/70' : 'text-stone-400'}`}>Bir tarafta YouTube, diğer tarafta yazılar.</span>
          </button>
        </div>
      </div>

      {isVideoSplitTemplate && (
        <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
          <SectionDivider title="Video Alanı" />
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_260px]">
            <div className="space-y-3">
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
              <div className="grid grid-cols-2 gap-4">
                <ColorRow label="Video Başlık Rengi" value={bannerFormData.videoTitleColor || '#292524'} name="videoTitleColor" onChange={(name, value) => set({ [name]: value })} />
                <NumberRow label="Video Başlık Boyutu" value={bannerFormData.videoTitleSize || '16'} name="videoTitleSize" unit="px" onChange={(name, value) => set({ [name]: value })} min={10} max={48} />
              </div>
            </div>
            <div className="overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              {extractYoutubeId(bannerFormData.youtubeUrl) ? (
                <img
                  src={`https://img.youtube.com/vi/${extractYoutubeId(bannerFormData.youtubeUrl)}/hqdefault.jpg`}
                  alt="Video önizleme"
                  className="h-full min-h-[146px] w-full object-cover"
                />
              ) : (
                <div className="flex min-h-[146px] items-center justify-center px-4 text-center text-xs font-semibold text-stone-400">
                  Video URL ekleyince önizleme burada görünür.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {!isVideoSplitTemplate && <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">Ana Görsel</label>
          <div className="relative aspect-video overflow-hidden rounded-xl border-2 border-stone-200 bg-stone-100">
            {bannerPreviewImageUrl ? (
              <>
                <img src={bannerPreviewImageUrl} className="h-full w-full object-contain" alt="Banner önizleme" style={{ objectPosition: 'center' }} />
                <button type="button" onClick={() => { setBannerImageFile(null); set({ imageUrl: '', imageVariants: [] }); }}
                  className="absolute right-2 top-2 rounded-full bg-red-500 p-1.5 text-white shadow hover:bg-red-600 transition-colors">
                  <X className="w-3.5 h-3.5" />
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
        </div>

        <div className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-stone-500">
            Ek Görseller
          </label>
          <label className="flex min-h-[120px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 p-3 text-center transition-all hover:border-[#D4AF37] hover:text-[#D4AF37]">
            <Plus className="mb-2 h-5 w-5" />
            <span className="text-sm font-bold">Galeri görseli ekle</span>
            <span className="mt-1 text-xs text-stone-400">Opsiyonel geçiş görselleri.</span>
            <input type="file" accept={IMAGE_ACCEPT} multiple className="hidden" onChange={handleGalleryFilesSelect} />
          </label>
          {((bannerFormData.gallery && bannerFormData.gallery.length > 0) || bannerGalleryFiles.length > 0) && (
            <div className="flex flex-wrap gap-2">
              {bannerFormData.gallery?.map((gUrl: string, gIdx: number) => (
                <div key={`old-simple-${gIdx}`} className="relative group">
                  <img src={gUrl} alt="Galeri" className="h-14 w-14 rounded-lg border-2 border-stone-200 object-cover" />
                  <button type="button" onClick={() => { const newG = [...(bannerFormData.gallery || [])]; newG.splice(gIdx, 1); set({ gallery: newG }); }}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500 p-0.5 text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
              {bannerGalleryFiles.map((_, gIdx) => (
                <div key={`new-simple-${gIdx}`} className="relative group">
                  <img src={bannerGalleryPreviewUrls[gIdx] || ''} alt="Yeni galeri" className="h-14 w-14 rounded-lg border-2 border-green-400 object-cover" />
                  <button type="button" onClick={() => setBannerGalleryFiles(prev => prev.filter((_, i) => i !== gIdx))}
                    className="absolute -right-1.5 -top-1.5 rounded-full bg-red-500 p-0.5 text-white opacity-0 shadow transition-opacity group-hover:opacity-100">
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>}

      {!isVideoSplitTemplate && hasMultipleGalleryImages && (
        <div className="space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4">
          <SectionDivider title="Galeri Geçiş Kontrolleri" />
          <div className="grid gap-3 md:grid-cols-2">
            <ToggleRow
              label="Yön oklarını göster"
              checked={bannerFormData.galleryShowArrows !== false}
              name="galleryShowArrows"
              onChange={handleChange}
              desc="Sadece bu hero içindeki görsel geçiş oklarını yönetir."
            />
            <ToggleRow
              label="Alt noktaları göster"
              checked={bannerFormData.galleryShowDots !== false}
              name="galleryShowDots"
              onChange={handleChange}
              desc="Sadece bu hero içindeki görsel geçiş noktalarını yönetir."
            />
          </div>
        </div>
      )}

      {isSplitShowcaseTemplate && (
        <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
          <SectionDivider title="Sol Metin Alanı Arka Planı" />
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px]">
            <div className="space-y-3">
              <label className="flex min-h-[132px] cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-stone-300 bg-stone-50 p-4 text-center text-stone-500 transition-colors hover:border-[#D4AF37] hover:text-[#D4AF37]">
                <ImageIcon className="mb-2 h-5 w-5" />
                <span className="text-sm font-bold">Sol metin alanı background görseli seç</span>
                <span className="mt-1 text-xs text-stone-400">Yazıların olduğu sol panelin arka planında kullanılır.</span>
                <input
                  type="file"
                  accept={IMAGE_ACCEPT}
                  className="hidden"
                  onChange={(event) => {
                    const file = event.target.files?.[0] || null;
                    setSplitContentBgFile(file);
                    event.currentTarget.value = '';
                  }}
                />
              </label>
              {splitContentBgUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setSplitContentBgFile(null);
                    set({ splitContentBgImageUrl: '' });
                  }}
                  className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-bold text-red-600 transition-colors hover:bg-red-100"
                >
                  Background görselini kaldır
                </button>
              )}
            </div>
            <div className="h-[170px] overflow-hidden rounded-xl border border-stone-200 bg-stone-100">
              {splitContentBgUrl ? (
                <img
                  src={splitContentBgUrl}
                  alt="Sol metin alanı background"
                  className="h-full w-full object-cover"
                  style={{ objectPosition: bannerFormData.splitContentBgObjectPosition || 'center' }}
                />
              ) : (
                <div className="flex h-full items-center justify-center px-4 text-center text-xs text-stone-400">
                  Henüz background görseli seçilmedi
                </div>
              )}
            </div>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <ColorRow label="Düz Background Rengi" value={bannerFormData.splitProductBgColor || '#FFFFFF'} name="splitProductBgColor" onChange={handleChange} />
            <SelectRow label="Background Pozisyonu" value={bannerFormData.splitContentBgObjectPosition || 'center'} name="splitContentBgObjectPosition" onChange={handleChange}
              options={[
                { value: 'center', label: 'Merkez' },
                { value: 'top', label: 'Üst' },
                { value: 'bottom', label: 'Alt' },
                { value: 'left', label: 'Sol' },
                { value: 'right', label: 'Sağ' },
              ]} />
            <NumberRow label="Karartma" value={bannerFormData.splitContentBgOverlayOpacity || '30'} name="splitContentBgOverlayOpacity" unit="%" onChange={handleChange} min={0} max={90} />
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
          <input type="text" value={bannerFormData.badge || ''} onChange={(e) => set({ badge: e.target.value })}
            className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            placeholder="Yeni Koleksiyon" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Buton Yazısı</label>
          <input type="text" value={bannerFormData.buttonText || ''} onChange={(e) => set({ buttonText: e.target.value })}
            className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            placeholder="KEŞFET" />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Başlık</label>
          <textarea value={bannerFormData.title || ''} onChange={(e) => set({ title: e.target.value })}
            className="w-full resize-none rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            rows={3} placeholder={'Doğanın\nŞekli'} />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Alt Yazı</label>
          <textarea value={bannerFormData.subtitle || ''} onChange={(e) => set({ subtitle: e.target.value })}
            className="w-full resize-none rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            rows={3} placeholder="Kısa açıklama metni..." />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-stone-500">Link</label>
          <input type="text" value={bannerFormData.link || ''} onChange={(e) => set({ link: e.target.value })}
            className="w-full rounded-xl border border-stone-300 p-3 text-sm outline-none transition-all focus:border-[#D4AF37] focus:ring-2 focus:ring-[#D4AF37]/20"
            placeholder="/urunler veya /calismalarimiz" />
        </div>
      </div>
    </div>
  );
});

interface SimpleHeroDesignFieldsProps {
  bannerFormData: HeroBannerFormData;
  heroLayout: HomepageHeroLayout;
  isEditingMobileHero: boolean;
  isLuxuryCardTemplate: boolean;
  isSplitShowcaseTemplate: boolean;
  isVideoSplitTemplate: boolean;
  set: PatchHeroBannerForm;
  handleChange: ChangeHeroBannerField;
}

export const SimpleHeroDesignFields = React.memo(function SimpleHeroDesignFields({
  bannerFormData,
  heroLayout,
  isEditingMobileHero,
  isLuxuryCardTemplate,
  isSplitShowcaseTemplate,
  isVideoSplitTemplate,
  set,
  handleChange,
}: SimpleHeroDesignFieldsProps) {
  return (
    <>
      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
        <SectionDivider title="Yazı, Renk ve Buton" />
        <div className="grid gap-4 md:grid-cols-3">
          <SelectRow label="Yazı Bloğu Konumu" value={bannerFormData.textAlign || 'left'} name="textAlign" onChange={handleChange}
            options={[
              { value: 'left', label: 'Sol tarafta' },
              { value: 'center', label: 'Ortada' },
              { value: 'right', label: 'Sağ tarafta' },
            ]} />
          <SelectRow label="Dikey Yerleşim" value={bannerFormData.textPosition || 'center'} name="textPosition" onChange={handleChange}
            options={[
              { value: 'top', label: 'Üstte' },
              { value: 'center', label: 'Ortada' },
              { value: 'bottom', label: 'Altta' },
            ]} />
        </div>
        <div className="grid gap-3 md:grid-cols-3">
          {[
            { label: 'Başlık Hizası', field: 'titleAlign', value: bannerFormData.titleAlign || bannerFormData.textAlign || 'left' },
            { label: 'Alt Yazı Hizası', field: 'subtitleAlign', value: bannerFormData.subtitleAlign || bannerFormData.titleAlign || bannerFormData.textAlign || 'left' },
            { label: 'Buton Hizası', field: 'buttonAlignH', value: bannerFormData.buttonAlignH || 'left' },
          ].map((group) => (
            <div key={group.field}>
              <label className="mb-1 block text-[10px] font-bold uppercase text-stone-500">{group.label}</label>
              <div className="grid grid-cols-3 gap-1.5">
                {[
                  { value: 'left', label: 'Sol' },
                  { value: 'center', label: 'Orta' },
                  { value: 'right', label: 'Sağ' },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => set({ [group.field]: option.value })}
                    className={`rounded-lg border px-2 py-2 text-xs font-bold transition-all ${group.value === option.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-500 hover:border-stone-300'}`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <NumberRow label="Rozet Font Boyutu" value={bannerFormData.badgeSize || '12'} name="badgeSize" unit="px" onChange={handleChange} min={8} max={28} />
          <NumberRow label="Başlık Font Boyutu" value={bannerFormData.textSize || '48'} name="textSize" unit="px" onChange={handleChange} min={18} max={120} />
          <NumberRow label="Alt Yazı Font Boyutu" value={bannerFormData.subtitleSize || '20'} name="subtitleSize" unit="px" onChange={handleChange} min={10} max={56} />
          <NumberRow label="Buton Font Boyutu" value={bannerFormData.buttonFontSize || '14'} name="buttonFontSize" unit="px" onChange={handleChange} min={9} max={32} />
          <SelectRow label="Başlık Kalınlığı" value={bannerFormData.fontWeight || '500'} name="fontWeight" onChange={handleChange}
            options={[{ value: '300', label: '300 Light' }, { value: '400', label: '400 Normal' }, { value: '500', label: '500 Medium' }, { value: '600', label: '600 Semibold' }, { value: '700', label: '700 Bold' }, { value: '800', label: '800 Extra' }]} />
          <SelectRow label="Alt Yazı Kalınlığı" value={bannerFormData.subtitleFontWeight || '400'} name="subtitleFontWeight" onChange={handleChange}
            options={[{ value: '300', label: '300 Light' }, { value: '400', label: '400 Normal' }, { value: '500', label: '500 Medium' }, { value: '600', label: '600 Semibold' }, { value: '700', label: '700 Bold' }]} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <NumberRow label="Rozet Alt Boşluk" value={bannerFormData.gapBadgeTitle || '12'} name="gapBadgeTitle" unit="px" onChange={handleChange} min={0} max={120} />
          <NumberRow label="Başlık Alt Boşluk" value={bannerFormData.gapTitleSubtitle || '12'} name="gapTitleSubtitle" unit="px" onChange={handleChange} min={0} max={120} />
          <NumberRow label="Alt Yazı Alt Boşluk" value={bannerFormData.gapSubtitleButton || '20'} name="gapSubtitleButton" unit="px" onChange={handleChange} min={0} max={120} />
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          <ColorRow label="Başlık Rengi" value={bannerFormData.textColor || '#FFFFFF'} name="textColor" onChange={handleChange} />
          <ColorRow label="Alt Yazı Rengi" value={bannerFormData.subtitleColor || '#CCCCCC'} name="subtitleColor" onChange={handleChange} />
          <ColorRow label="Metin (Sol Panel) Rengi" value={bannerFormData.splitProductBgColor || bannerFormData.bgColor || '#FFFFFF'} name={(isSplitShowcaseTemplate || isVideoSplitTemplate) ? 'splitProductBgColor' : 'bgColor'} onChange={handleChange} />
          <ColorRow label="Rozet Rengi" value={bannerFormData.badgeColor || '#FFFFFF'} name="badgeColor" onChange={handleChange} />
          <ColorRow label="Rozet Arka Plan" value={bannerFormData.badgeBgColor || '#384044'} name="badgeBgColor" onChange={handleChange} />
          <ColorRow label="Rozet Kenarlık" value={bannerFormData.badgeBorderColor || '#FFFFFF'} name="badgeBorderColor" onChange={handleChange} />
          <ColorRow label="Buton Arka Plan" value={bannerFormData.buttonBgColor || '#FFFFFF'} name="buttonBgColor" onChange={handleChange} />
          <ColorRow label="Buton Yazı" value={bannerFormData.buttonTextColor || '#111111'} name="buttonTextColor" onChange={handleChange} />
          <ColorRow label="Buton Kenarlık" value={bannerFormData.buttonBorderColor || '#FFFFFF'} name="buttonBorderColor" onChange={handleChange} />
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <NumberRow label="Rozet Köşe" value={bannerFormData.badgeBorderRadius || '999'} name="badgeBorderRadius" unit="px" onChange={handleChange} min={0} max={999} />
          <NumberRow label="Rozet Yatay Dolgu" value={bannerFormData.badgePaddingX || '12'} name="badgePaddingX" unit="px" onChange={handleChange} min={0} max={80} />
          <NumberRow label="Rozet Dikey Dolgu" value={bannerFormData.badgePaddingY || '4'} name="badgePaddingY" unit="px" onChange={handleChange} min={0} max={40} />
          <NumberRow label="Buton Köşe" value={bannerFormData.buttonBorderRadius || '999'} name="buttonBorderRadius" unit="px" onChange={handleChange} min={0} max={999} />
          <NumberRow label="Buton Yatay Dolgu" value={bannerFormData.buttonPaddingX || '24'} name="buttonPaddingX" unit="px" onChange={handleChange} min={0} max={100} />
          <NumberRow label="Buton Dikey Dolgu" value={bannerFormData.buttonPaddingY || '12'} name="buttonPaddingY" unit="px" onChange={handleChange} min={0} max={60} />
          <ColorRow label="Buton Gölge Rengi" value={bannerFormData.buttonShadowColor || '#000000'} name="buttonShadowColor" onChange={handleChange} />
          <NumberRow label="Gölge Opaklık" value={bannerFormData.buttonShadowOpacity || '18'} name="buttonShadowOpacity" unit="%" onChange={handleChange} min={0} max={80} />
          <NumberRow label="Gölge Y Kayma" value={bannerFormData.buttonShadowOffsetY || '12'} name="buttonShadowOffsetY" unit="px" onChange={handleChange} min={0} max={60} />
          <NumberRow label="Gölge Blur" value={bannerFormData.buttonShadowBlur || '22'} name="buttonShadowBlur" unit="px" onChange={handleChange} min={0} max={80} />
          <SelectRow label="Buton Stili" value={bannerFormData.buttonStyle || 'filled'} name="buttonStyle" onChange={handleChange}
            options={[{ value: 'filled', label: 'Dolu' }, { value: 'outline', label: 'Çerçeveli' }, { value: 'ghost', label: 'Şeffaf' }]} />
          <SelectRow label="Buton Yazı Kalınlığı" value={bannerFormData.buttonFontWeight || '700'} name="buttonFontWeight" onChange={handleChange}
            options={[{ value: '300', label: '300 Light' }, { value: '400', label: '400 Normal' }, { value: '500', label: '500 Medium' }, { value: '600', label: '600 Semibold' }, { value: '700', label: '700 Bold' }, { value: '800', label: '800 Extra' }]} />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-stone-200 bg-white p-4">
        <SectionDivider title="Taslak Ayarları" />
        <div className="grid gap-4 md:grid-cols-2">
          <SelectRow label={isEditingMobileHero ? 'Mobil Yükseklik' : 'Yükseklik'} value={isEditingMobileHero ? (bannerFormData.mobileHeight || '520') : (bannerFormData.bannerHeight || (isLuxuryCardTemplate ? '620' : '600'))} name={isEditingMobileHero ? 'mobileHeight' : 'bannerHeight'} onChange={handleChange}
            options={[
              { value: '380', label: '380px' },
              { value: '420', label: '420px' },
              { value: '480', label: '480px' },
              { value: '520', label: '520px' },
              { value: '560', label: '560px' },
              { value: '600', label: '600px' },
              { value: '620', label: '620px' },
              { value: '700', label: '700px' },
            ]} />
          <SelectRow label="Görsel Odağı" value={bannerFormData.imageObjectPosition || 'center'} name="imageObjectPosition" onChange={handleChange}
            options={[
              { value: 'center', label: 'Merkez' },
              { value: 'top', label: 'Üst' },
              { value: 'bottom', label: 'Alt' },
              { value: 'left', label: 'Sol' },
              { value: 'right', label: 'Sağ' },
            ]} />
          {heroLayout === 'flex' && !isEditingMobileHero && (
            <SelectRow label="Flex Genişliği" value={bannerFormData.width || 'full'} name="width" onChange={handleChange}
              options={[
                { value: '1/3', label: '1/3 genişlik' },
                { value: '1/2', label: '1/2 genişlik' },
                { value: '2/3', label: '2/3 genişlik' },
                { value: 'full', label: 'Tam genişlik' },
              ]} />
          )}
          {isLuxuryCardTemplate && (
            <>
              <NumberRow label="Köşe Yuvarlama" value={bannerFormData.borderRadius || '32'} name="borderRadius" unit="px" onChange={handleChange} min={0} max={56} />
              <NumberRow label="Koyu Katman" value={bannerFormData.overlayOpacity ?? 52} name="overlayOpacity" unit="%" onChange={handleChange} min={0} max={90} />
            </>
          )}
          {(isSplitShowcaseTemplate || isVideoSplitTemplate) && (
            <>
              <SelectRow label={isVideoSplitTemplate ? 'Video Tarafı' : 'Büyük Görsel Tarafı'} value={bannerFormData.splitMediaSide || 'right'} name="splitMediaSide" onChange={handleChange}
                options={[{ value: 'right', label: 'Sağda' }, { value: 'left', label: 'Solda' }]} />
              <SelectRow label={isVideoSplitTemplate ? 'Video Genişliği' : 'Büyük Görsel Genişliği'} value={bannerFormData.splitMediaWidth || '50'} name="splitMediaWidth" onChange={handleChange}
                options={[{ value: '45', label: '%45' }, { value: '50', label: '%50' }, { value: '55', label: '%55' }, { value: '60', label: '%60' }]} />
            </>
          )}
          {isVideoSplitTemplate && (
            <>
              <NumberRow label="Video Çerçeve Kalınlığı" value={bannerFormData.videoFrameBorderWidth || '10'} name="videoFrameBorderWidth" unit="px" onChange={handleChange} min={0} max={28} />
              <NumberRow label="Video Köşe Yuvarlama" value={bannerFormData.videoFrameBorderRadius || '28'} name="videoFrameBorderRadius" unit="px" onChange={handleChange} min={0} max={48} />
              <ColorRow label="Video Çerçeve Rengi" value={bannerFormData.videoFrameBorderColor || '#FFFFFF'} name="videoFrameBorderColor" onChange={handleChange} />
              <ColorRow label="Medya (Sağ Panel) Arka Planı" value={bannerFormData.videoFrameBgColor || '#FFFFFF'} name="videoFrameBgColor" onChange={handleChange} />
            </>
          )}
        </div>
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
    </>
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
    <div className="min-w-0 xl:sticky xl:top-0 xl:self-start">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400">Canlı Önizleme</p>
        <span className="rounded-full bg-stone-100 px-2.5 py-1 text-[10px] font-bold text-stone-400">
          {isEditingMobileHero ? 'Mobil oran' : 'Gerçek hero oranına yakın'}
        </span>
      </div>
      <div className={`${simplePreviewShellClass} pointer-events-none [&>*]:!w-full`}>
        <LazyMotion features={domAnimation}>
          <HeroBannerItem
            key={`${livePreviewBanner.id}-${livePreviewBanner.imageUrl || 'no-image'}-${livePreviewBanner.imageObjectPosition || 'center'}`}
            banner={livePreviewBanner}
            isFirst
            idx={0}
            isSliderActive
            sliderAnimationKey={`admin-preview-${editingBannerId || 'new'}`}
            forceMobileLayout={isEditingMobileHero}
          />
        </LazyMotion>
      </div>
    </div>
  );
});
