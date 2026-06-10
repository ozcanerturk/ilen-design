import React from 'react';
import { Link } from '@/src/lib/navigation';
import { ArrowRight } from '../ui/InlineIcons';
import type { AddToCart, Product } from '../../types';
import ProductCarousel from '../ProductCarousel';
import { requestProductsScrollTop } from '../../utils/productsScroll';

type ProductDetailSimilarProductsProps = {
  products: Product[];
  currentProductId: string;
  addToCart: AddToCart;
  favorites: Set<string>;
  toggleFavorite: (id: string) => void;
  isLoading?: boolean;
};

// Deterministik "rastgele" secim icin tohum: urun id'sinden hash. Bu liste
// SSG HTML'inde de basili geldigi icin Math.random KULLANILAMAZ (server ile
// client farkli secer -> hydration mismatch + her renderda zip zip degisen
// liste). Urun id'si tohum olunca: her urun sayfasinda FARKLI ve karisik bir
// dizilim cikar, ama ayni sayfada her render/ziyaret tutarli kalir.
const hashStringToSeed = (value: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
};

const seededShuffle = <T,>(items: T[], seed: number): T[] => {
  const result = [...items];
  let state = seed || 1;
  const nextRandom = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(nextRandom() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export default function ProductDetailSimilarProducts({
  products,
  currentProductId,
  addToCart,
  favorites,
  toggleFavorite,
  isLoading = false,
}: ProductDetailSimilarProductsProps) {
  const visibleProducts = React.useMemo(() => {
    // Mevcut urunu disla + id bazinda tekillestir (ayni urun iki kez gorunmesin).
    const seenIds = new Set<string>([currentProductId]);
    const candidates = products.filter((product) => {
      if (!product.id || seenIds.has(product.id)) return false;
      seenIds.add(product.id);
      return true;
    });
    const shuffled = seededShuffle(candidates, hashStringToSeed(currentProductId));

    // RENK CESITLILIGI: duz shuffle renkten habersizdi; katalogda ayni renkten
    // cok varyant (orn. antrasit farkli boylar) olunca ilk 8 oneri cogunlukla
    // 2 renge sikisiyordu. Urunleri renk grubuna ayirip ROUND-ROBIN seciyoruz:
    // 1. turda her renkten bir urun, sonra 2. tur... Boylece mevcutsa en az
    // 4 farkli renk ilk 8'e girer. Grup sirasi ve grup ici sira shuffle'dan
    // geldigi icin secim yine deterministik-rastgele kalir (SSG/hydration guvenli).
    const colorGroups = new Map<string, Product[]>();
    for (const product of shuffled) {
      const colorKey = (product.colorHex || product.colorName || 'belirsiz').toLowerCase();
      const group = colorGroups.get(colorKey);
      if (group) group.push(product);
      else colorGroups.set(colorKey, [product]);
    }
    const groupLists = Array.from(colorGroups.values());
    const picked: Product[] = [];
    for (let round = 0; picked.length < 8; round += 1) {
      let addedInRound = false;
      for (const group of groupLists) {
        const candidate = group[round];
        if (!candidate) continue;
        picked.push(candidate);
        addedInRound = true;
        if (picked.length >= 8) break;
      }
      if (!addedInRound) break;
    }
    return picked;
  }, [currentProductId, products]);

  // Yukleme suresince alani REZERVE et: onceki kod bos durumda null donuyor,
  // urunler gelince blok aniden aciliyor ve footer'i asagi itiyordu (kayma/CLS).
  // Yuklenirken baslik + carousel yuksekligi kadar yer ayirip, urunler gelince
  // ayni yuksekligi koruyarak sicrama olmadan icerigi yerlestiririz. Yukleme
  // bittiyse ve gercekten urun yoksa hicbir sey gosterme.
  if (isLoading && visibleProducts.length === 0) {
    return (
      <div className="mt-6 md:mt-8 lg:mt-10" aria-hidden="true">
        <div className="mb-6 md:mb-7">
          <div className="flex flex-row items-end justify-between gap-3">
            <h2 className="home-section-heading text-stone-950">İlginizi Çekebilecek Ürünler</h2>
          </div>
        </div>
        <div className="h-[266px] w-full md:h-[460px]" />
      </div>
    );
  }

  if (visibleProducts.length === 0) return null;

  return (
    <div className="mt-6 md:mt-8 lg:mt-10">
      <div className="mb-6 md:mb-7">
        <div className="flex flex-row items-end justify-between gap-3">
          <h2 className="home-section-heading text-stone-950">İlginizi Çekebilecek Ürünler</h2>
          <Link
            to="/urunler"
            scroll={false}
            onClick={() => requestProductsScrollTop('/urunler')}
            className="group inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap text-sm font-semibold text-[#D4AF37] transition-colors hover:text-[#b8932a] md:text-base"
          >
            Tümünü İncele
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 md:h-5 md:w-5" strokeWidth={2.2} />
          </Link>
        </div>
      </div>

      <ProductCarousel
        products={visibleProducts}
        addToCart={addToCart}
        favorites={favorites}
        toggleFavorite={toggleFavorite}
        seeAllLink="/urunler"
        seeAllLabel="Tüm Ürünleri Gör"
        keyPrefix="similar"
      />
    </div>
  );
}
