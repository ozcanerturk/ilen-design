import React from 'react';
import { ChevronDown, ChevronUp, Image as ImageIcon, Pencil, Plus, Smartphone, Trash2 } from 'lucide-react';
import type { HeroBanner } from '../AdminHeroBanners';
import type { HomepageHeroLayout, HomepageHeroSliderSettings } from '../../../services/homepageSnapshot';
import { extractYoutubeId } from '../../../utils/youtube';
import { SelectRow, ToggleRow, isMobileOnlyBannerValue } from './formControls';

type HeroDeviceTab = 'desktop' | 'mobile';

type AdminHeroBannerListPanelProps = {
  heroDeviceTab: HeroDeviceTab;
  desktopHeroCount: number;
  mobileHeroCount: number;
  heroLayout: HomepageHeroLayout;
  heroSliderSettings: HomepageHeroSliderSettings;
  visibleBanners: HeroBanner[];
  draggedHeroIdx: number | null;
  deletingBannerId: string | null;
  onDeviceTabChange: (tab: HeroDeviceTab) => void;
  onNewBanner: (device: HeroDeviceTab) => void;
  onHeroLayoutChange: (layout: HomepageHeroLayout) => void;
  onHeroSliderSettingChange: (name: keyof HomepageHeroSliderSettings, value: string | boolean) => void;
  onDragStart: (event: React.DragEvent, index: number) => void;
  onDragOver: (event: React.DragEvent) => void;
  onDropItem: (event: React.DragEvent, index: number) => void;
  onReorder: (index: number, direction: 'up' | 'down') => void;
  onEditBanner: (banner: HeroBanner) => void;
  onRequestDeleteBanner: (id: string) => void;
  onCancelDeleteBanner: () => void;
  onConfirmDeleteBanner: () => void;
};

const TEMPLATE_BADGES: Record<string, { label: string; className: string }> = {
  'video-split': { label: 'Video', className: 'bg-red-100 text-red-700' },
  'brand-story-card': { label: 'Marka', className: 'bg-[#0a261d] text-white' },
  'nature-card': { label: 'Doğa', className: 'bg-emerald-100 text-emerald-800' },
  'nature-split': { label: 'Doğa', className: 'bg-emerald-100 text-emerald-800' },
  'elegant-craftsmanship': { label: 'Zarif', className: 'bg-[#0a261d] text-white' },
  'craftsmanship-grid': { label: 'Izgara', className: 'bg-[#0a261d] text-white' },
};

function AdminHeroBannerListPanelComponent({
  heroDeviceTab,
  desktopHeroCount,
  mobileHeroCount,
  heroLayout,
  heroSliderSettings,
  visibleBanners,
  draggedHeroIdx,
  deletingBannerId,
  onDeviceTabChange,
  onNewBanner,
  onHeroLayoutChange,
  onHeroSliderSettingChange,
  onDragStart,
  onDragOver,
  onDropItem,
  onReorder,
  onEditBanner,
  onRequestDeleteBanner,
  onCancelDeleteBanner,
  onConfirmDeleteBanner,
}: AdminHeroBannerListPanelProps) {
  return (
    <>
      <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-stone-400 mb-2">Hero Cihaz Alanı</p>
          <div className="inline-grid grid-cols-2 gap-1 rounded-xl border border-stone-200 bg-stone-100 p-1">
            {([
              { value: 'desktop', label: 'Tablet ve Masaüstü', count: desktopHeroCount },
              { value: 'mobile', label: 'Mobil Hero', count: mobileHeroCount },
            ] as const).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onDeviceTabChange(option.value)}
                className={`rounded-lg px-4 py-2 text-sm font-bold transition-all ${heroDeviceTab === option.value ? 'bg-white text-[#0a261d] shadow-sm' : 'text-stone-500 hover:text-stone-700'}`}
              >
                {option.label}
                <span className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] ${heroDeviceTab === option.value ? 'bg-[#0a261d]/10 text-[#0a261d]' : 'bg-white text-stone-400'}`}>{option.count}</span>
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNewBanner(heroDeviceTab)}
          className="flex items-center gap-2 bg-[#0a261d] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4" /> {heroDeviceTab === 'mobile' ? 'Yeni Mobil Hero Ekle' : 'Yeni Hero Ekle'}
        </button>
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex items-center rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
          <p className="text-sm text-stone-500">
            {heroDeviceTab === 'mobile'
              ? 'Mobil hero kayıtları sadece telefon görünümünde yayınlanır. Aynı taslaklar mobil ölçülere göre düzenlenir.'
              : 'Bu listedeki hero kayıtları tablet ve masaüstü görünümünde yayınlanır.'}
          </p>
        </div>
        <div className="rounded-xl border border-stone-200 bg-stone-50 p-3">
          <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-stone-400">Hero Görünümü</p>
          <div className="grid grid-cols-2 gap-2">
            {([
              { value: 'flex', label: 'Flex', desc: 'Yan yana düzen' },
              { value: 'slider', label: 'Slider', desc: 'Ok ve nokta geçişi' },
            ] as const).map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => onHeroLayoutChange(option.value)}
                className={`rounded-lg border px-3 py-2 text-left transition-all ${heroLayout === option.value ? 'border-[#0a261d] bg-[#0a261d] text-white' : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'}`}
              >
                <span className="block text-sm font-bold">{option.label}</span>
                <span className={`block text-[10px] ${heroLayout === option.value ? 'text-white/70' : 'text-stone-400'}`}>{option.desc}</span>
              </button>
            ))}
          </div>
          {heroLayout === 'slider' && (
            <div className="mt-3 space-y-3 rounded-xl border border-stone-200 bg-white p-3">
              <SelectRow
                label="Otomatik Geçiş Süresi"
                value={String(heroSliderSettings.autoplayMs)}
                name="autoplayMs"
                onChange={(name, value) => onHeroSliderSettingChange(name as keyof HomepageHeroSliderSettings, value)}
                options={[
                  { value: '3000', label: '3 saniye' },
                  { value: '5000', label: '5 saniye' },
                  { value: '7000', label: '7 saniye' },
                  { value: '10000', label: '10 saniye' },
                  { value: '15000', label: '15 saniye' },
                ]}
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
                <ToggleRow
                  label="Otomatik geçişi aktif et"
                  checked={heroSliderSettings.autoplayEnabled ?? true}
                  name="autoplayEnabled"
                  onChange={(name, value) => onHeroSliderSettingChange(name as keyof HomepageHeroSliderSettings, value)}
                  desc="Slider'ın belirli saniyelerde otomatik olarak ilerlemesini sağlar."
                />
                <ToggleRow
                  label="Yön oklarını göster"
                  checked={heroSliderSettings.showArrows}
                  name="showArrows"
                  onChange={(name, value) => onHeroSliderSettingChange(name as keyof HomepageHeroSliderSettings, value)}
                  desc="Birden fazla hero kaydı arasındaki ana slider oklarını yönetir."
                />
                <ToggleRow
                  label="Alt noktaları göster"
                  checked={heroSliderSettings.showDots}
                  name="showDots"
                  onChange={(name, value) => onHeroSliderSettingChange(name as keyof HomepageHeroSliderSettings, value)}
                  desc="Birden fazla hero kaydı arasındaki ana slider noktalarını yönetir."
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {visibleBanners.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 border-2 border-dashed border-stone-200 rounded-xl bg-stone-50">
          <ImageIcon className="w-12 h-12 text-stone-300 mb-3" />
          <p className="text-stone-500 font-medium mb-1">
            {heroDeviceTab === 'mobile' ? 'Henüz mobil hero eklenmemiş' : 'Henüz tablet/masaüstü hero eklenmemiş'}
          </p>
          <p className="text-stone-400 text-sm mb-5">
            {heroDeviceTab === 'mobile' ? 'Telefon görünümü için ayrı bir hero tasarlayın.' : 'Tablet ve masaüstü için ilk hero alanınızı ekleyin.'}
          </p>
          <button
            type="button"
            onClick={() => onNewBanner(heroDeviceTab)}
            className="flex items-center gap-2 bg-[#0a261d] text-white px-5 py-2.5 rounded-xl font-bold hover:bg-[#D4AF37] hover:text-[#0a261d] transition-colors"
          >
            <Plus className="w-4 h-4" /> {heroDeviceTab === 'mobile' ? "İlk Mobil Hero'yu Ekle" : "İlk Hero'yu Ekle"}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {visibleBanners.map((banner, idx) => {
            const templateBadge = TEMPLATE_BADGES[banner.designTemplate || ''] || TEMPLATE_BADGES['brand-story-card'];
            return (
            <div
              key={banner.id}
              draggable
              onDragStart={(event) => onDragStart(event, idx)}
              onDragOver={onDragOver}
              onDrop={(event) => onDropItem(event, idx)}
              className={`group overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-stone-300 hover:shadow-md ${draggedHeroIdx === idx ? 'opacity-60' : ''}`}
            >
              <div className="flex h-full flex-col">
                <div className="relative h-40 w-full shrink-0 overflow-hidden bg-stone-100">
                  <div className={`absolute left-1 top-1 z-10 rounded-full px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wider shadow-sm ${templateBadge.className}`}>
                    {templateBadge.label}
                  </div>
                  {isMobileOnlyBannerValue(banner.showOnlyOnMobile) && (
                    <div className="absolute bottom-1 right-1 z-10 flex items-center gap-1 rounded-full bg-white/90 px-1.5 py-0.5 text-[9px] font-bold text-[#0a261d] shadow-sm">
                      <Smartphone className="w-3 h-3" />
                    </div>
                  )}
                  {banner.type === 'video' || banner.youtubeUrl ? (
                    <>
                      <img
                        src={`https://img.youtube.com/vi/${extractYoutubeId(banner.youtubeUrl)}/maxresdefault.jpg`}
                        alt="Video Thumbnail"
                        className="w-full h-full object-cover opacity-70"
                        onError={(event) => {
                          if (banner.youtubeUrl) {
                            event.currentTarget.src = `https://img.youtube.com/vi/${extractYoutubeId(banner.youtubeUrl)}/hqdefault.jpg`;
                          }
                        }}
                      />
                      <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <div className="w-9 h-9 bg-red-600/90 rounded-full flex items-center justify-center shadow-lg">
                          <div className="w-0 h-0 border-t-[6px] border-t-transparent border-l-[10px] border-l-white border-b-[6px] border-b-transparent ml-0.5" />
                        </div>
                      </div>
                    </>
                  ) : banner.type === 'text' ? (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center p-4"
                      style={{ backgroundColor: banner.bgTransparent ? 'transparent' : (banner.bgColor || '#0a261d') }}
                    >
                      <span
                        className="font-bold text-center break-words line-clamp-2"
                        style={{ color: banner.textColor || '#fff', fontSize: '0.9rem', fontFamily: banner.fontFamily || 'sans-serif' }}
                      >
                        {banner.title || 'Yazı Bandı'}
                      </span>
                    </div>
                  ) : (
                    <img
                      src={banner.imageUrl || ''}
                      alt={banner.title}
                      className="absolute inset-0 w-full h-full object-cover"
                      style={{ objectPosition: banner.imageObjectPosition || 'center' }}
                    />
                  )}
                </div>
                <div className="flex min-w-0 flex-1 flex-col p-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      {banner.badge && <span className="mb-0.5 block truncate text-[10px] font-bold uppercase tracking-widest text-red-600">{banner.badge}</span>}
                      <h3 className="truncate text-sm font-bold leading-tight text-stone-900">
                        {banner.title || <span className="text-stone-400 italic font-normal">Başlık yok</span>}
                      </h3>
                      {banner.subtitle && <p className="mt-0.5 truncate text-xs text-stone-500">{banner.subtitle}</p>}
                    </div>
                    <span className="shrink-0 rounded-full bg-stone-100 px-2 py-1 text-[10px] font-bold text-stone-500">#{idx + 1}</span>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-1">
                    {banner.link && (
                      <span className="text-[10px] text-green-700 bg-green-50 px-1.5 py-0.5 rounded-full truncate max-w-[80px]" title={banner.link}>
                        Link: {banner.link}
                      </span>
                    )}
                    {banner.buttonText && (
                      <span className="text-[10px] text-purple-700 bg-purple-50 px-1.5 py-0.5 rounded-full">Btn: {banner.buttonText}</span>
                    )}
                    {banner.designTemplate === 'video-split' && (
                      <span className="text-[10px] text-red-700 bg-red-50 px-1.5 py-0.5 rounded-full">Video + Yazı</span>
                    )}
                    {isMobileOnlyBannerValue(banner.showOnlyOnMobile) && (
                      <span className="inline-flex items-center gap-1 text-[10px] text-[#0a261d] bg-[#0a261d]/10 px-1.5 py-0.5 rounded-full">
                        <Smartphone className="w-3 h-3" /> Sadece mobil
                      </span>
                    )}
                    {banner.gallery && banner.gallery.length > 0 && (
                      <span className="text-[10px] text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded-full">+{banner.gallery.length} görsel</span>
                    )}
                  </div>
                  <div className="mt-auto flex items-center gap-1.5 pt-3">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onReorder(idx, 'up')}
                      className="rounded-lg border border-stone-200 p-1.5 text-stone-500 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label="Yukarı taşı"
                    >
                      <ChevronUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === visibleBanners.length - 1}
                      onClick={() => onReorder(idx, 'down')}
                      className="rounded-lg border border-stone-200 p-1.5 text-stone-500 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-30"
                      aria-label="Aşağı taşı"
                    >
                      <ChevronDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      onClick={() => onEditBanner(banner)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2.5 py-1.5 text-xs font-bold text-stone-700 transition-colors hover:bg-[#0a261d] hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Düzenle
                    </button>
                    <button
                      onClick={() => onRequestDeleteBanner(banner.id)}
                      className="rounded-lg bg-red-50 p-1.5 text-red-600 transition-colors hover:bg-red-100"
                      aria-label="Sil"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {deletingBannerId && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-6 shadow-2xl">
            <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
              <Trash2 className="w-6 h-6 text-red-600" />
            </div>
            <h3 className="text-lg font-bold text-stone-900 text-center mb-2">Banner'ı Sil</h3>
            <p className="text-stone-500 text-sm text-center mb-6">Bu banner kalıcı olarak silinecek. Bu işlem geri alınamaz.</p>
            <div className="flex gap-3">
              <button
                onClick={onCancelDeleteBanner}
                className="flex-1 py-2.5 border border-stone-200 rounded-xl font-bold text-stone-600 hover:bg-stone-50 transition-colors"
              >
                İptal
              </button>
              <button
                onClick={onConfirmDeleteBanner}
                className="flex-1 py-2.5 bg-red-600 text-white rounded-xl font-bold hover:bg-red-700 transition-colors"
              >
                Evet, Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default React.memo(AdminHeroBannerListPanelComponent);
