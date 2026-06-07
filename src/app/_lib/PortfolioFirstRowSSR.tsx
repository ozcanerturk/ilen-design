import type { SnapshotPortfolioItem } from './productSnapshot';
import {
  buildImageSrcSet,
  getResponsiveImageSourceProps,
  getSmallestImageVariantUrl,
} from '@/src/utils/imageVariants';
import { PublicPageHero } from '@/src/components/layout/PublicPageHero';
import { buildPortfolioImageAlt } from '@/src/utils/portfolioAlt';
import { fetchPriorityAttr } from '@/src/utils/fetchPriorityAttr';

// Server-render edilen STATIK portfolyo ilk-ekran blogu. PortfolioClient'in
// interaktif legacy listesi (legacy-pages/Portfolio.tsx) JS inip mount olana
// kadar gosterilir: kullanici BOS SPINNER yerine ilk 4 projeyi (gorsel + ad +
// lokasyon/yil) gorur. Mount tamamlaninca StaticPortfolioGate bu blogu gizler.
//
// KRITIK: build-time bundle'a gomulu portfolyo verisinden uretilir (props ile) ->
// cold cache'te snapshot/Firestore agdan inene kadar beklenmez; ilk paint'te hazir.
//
// CLS: blok, interaktif Portfolio.tsx'in TAM iskeletini taklit eder (hero, section
// padding'leri, AYNI grid sutunlari/gap, kart min-h/aspect/alt-panel). Boylece
// interaktif liste devralinca dikey/yatay ZIPLAMA (CLS) olmaz. Hero AYNI bilesen
// (PublicPageHero) -> devralinca hero da degismez.
//
// urunler/ProductsFirstRowSSR.tsx ile ayni desen; kart duzeni portfolyoya ozel.

// Portfolio.tsx PORTFOLIO_INITIAL_IMAGE_COUNT ile ayni: ilk 4 kart eager.
const FIRST_ROW_COUNT = 4;

// Portfolio.tsx getPortfolioCardImageSizes(index<4) ile birebir.
const PORTFOLIO_CARD_IMAGE_SIZES =
  '(max-width: 639px) 100vw, (max-width: 1023px) 50vw, (max-width: 1279px) 33vw, (max-width: 1535px) 25vw, 320px';

function FirstRowPortfolioCard({
  item,
  index,
}: {
  item: SnapshotPortfolioItem;
  index: number;
}) {
  const variants = item.imageVariants;
  const fallbackSrc = getSmallestImageVariantUrl(variants) || item.imageUrl || '';
  const webpSrcSet = buildImageSrcSet(variants, 'webp');
  const avifSource = getResponsiveImageSourceProps(variants, PORTFOLIO_CARD_IMAGE_SIZES, 'avif');
  const webpSource = getResponsiveImageSourceProps(variants, PORTFOLIO_CARD_IMAGE_SIZES, 'webp');
  const alt = buildPortfolioImageAlt(item, index);
  const categoryLabel = item.category || item.caption;
  const galleryCount = 1 + (item.gallery?.length ?? 0);

  return (
    // Portfolio.tsx PortfolioCard dis sarmali ile ayni: min-h-[420px], rounded,
    // border, beyaz arka plan. (hover sinifleri statik blokta gereksiz, atlanir.)
    <div className="group relative flex h-full min-h-[420px] flex-col overflow-hidden rounded-[1.35rem] border border-stone-200/50 bg-white shadow-sm shadow-stone-900/5">
      <div className="relative aspect-[4/5] flex-none overflow-hidden bg-stone-100">
        {categoryLabel && (
          <div className="absolute left-3 top-3 z-20 rounded-full border border-[#D4AF37]/25 bg-black/65 px-3 py-1 text-[10px] font-normal uppercase tracking-[0.14em] text-[#D4AF37] shadow-sm backdrop-blur-md">
            {categoryLabel}
          </div>
        )}

        {fallbackSrc ? (
          <picture className="contents">
            {avifSource && <source {...avifSource} />}
            {webpSource && <source {...webpSource} />}
            <img
              src={fallbackSrc}
              {...(webpSrcSet ? { srcSet: webpSrcSet, sizes: PORTFOLIO_CARD_IMAGE_SIZES } : {})}
              alt={alt}
              width={400}
              height={500}
              className="absolute inset-0 h-full w-full object-cover"
              loading="eager"
              {...fetchPriorityAttr('high')}
              decoding="async"
              referrerPolicy="no-referrer"
            />
          </picture>
        ) : (
          <div className="absolute inset-0 bg-stone-100" aria-hidden="true" />
        )}

        {galleryCount > 1 && (
          <div className="absolute right-3 top-3 z-20 flex items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-[10px] font-medium tracking-wider text-white shadow-sm backdrop-blur-md">
            <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="2" />
              <circle cx="9" cy="9" r="2" />
              <path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" />
            </svg>
            {galleryCount}
          </div>
        )}
      </div>

      {/* Alt panel: Portfolio.tsx ile ayni min-h-[88px]. */}
      <div className="relative z-10 -mt-px flex min-h-[88px] flex-col justify-center bg-white p-4">
        {item.projectName && (
          <div>
            <h3 className="mb-1 line-clamp-1 font-sans text-sm font-normal text-stone-900">
              {item.projectName}
            </h3>
          </div>
        )}

        {(item.location || item.year) && (
          <div className={`${item.projectName ? 'mt-3 border-t border-stone-200/50 pt-2.5' : ''} flex items-center gap-1.5 text-[9px] font-normal uppercase tracking-wider text-[#D4AF37]`}>
            {item.location && <span className="truncate">{item.location}</span>}
            {item.location && item.year && <span className="h-1 w-1 shrink-0 rounded-full bg-[#D4AF37]"></span>}
            {item.year && <span className="shrink-0">{item.year}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

interface PortfolioFirstRowSSRProps {
  // calismalarimiz sayfasinin portfolyo ogeleri (snapshot'tan, order'a gore sirali).
  items: SnapshotPortfolioItem[];
}

// Interaktif liste (legacy-pages/Portfolio.tsx) mount olana kadar gosterilen
// statik ilk-ekran. Portfolio.tsx kok iskeletiyle (hero, section padding,
// max-w-7xl, grid sutun/gap) AYNI -> devralinca CLS olmaz.
export default function PortfolioFirstRowSSR({ items }: PortfolioFirstRowSSRProps) {
  const firstRow = items.filter((item) => Boolean(item.imageUrl)).slice(0, FIRST_ROW_COUNT);

  return (
    <div
      className="min-h-screen public-page-surface bg-stone-50 text-stone-900"
      aria-label="Portfolyo yükleniyor"
    >
      {/* Interaktif Portfolio.tsx ile AYNI hero bileseni -> devralinca degismez. */}
      <PublicPageHero eyebrow="PORTFOLYO" title="Öne Çıkan Projeler" imageBase="/header-bg-1" />

      <section className="relative overflow-hidden pt-3 pb-3 sm:pt-5 sm:pb-5 lg:pt-6 lg:pb-6">
        <div className="max-w-7xl mx-auto px-3 sm:px-5 lg:px-8 xl:px-0">
          {/* Portfolio.tsx ile AYNI grid sutun/gap siniflari. */}
          <div className="grid auto-rows-fr grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3 lg:gap-6 xl:grid-cols-4">
            {firstRow.map((item, idx) => (
              <FirstRowPortfolioCard key={item.id} item={item} index={idx} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
