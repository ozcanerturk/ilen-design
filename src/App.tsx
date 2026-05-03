import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { ShoppingBag, X, Plus, Minus, Trash2, Phone, Mail, Menu, Search, Heart, Sun, Moon, Tag } from 'lucide-react';

function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5"/>
      <circle cx="12" cy="12" r="4"/>
      <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" stroke="none"/>
    </svg>
  );
}
import { useTheme } from './contexts/ThemeContext';
import { Product, CartItem } from './types';
import { runAfterCriticalPaint, runAfterPageSettled } from './utils/runAfterCriticalPaint';
import { getCategoryPath } from './utils/seo';
import Home from './pages/Home';

// Lazy Import Pages
const Portfolio = React.lazy(() => import('./pages/Portfolio'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const ProductsPage = React.lazy(() => import('./pages/Products'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const NotFound = React.lazy(() => import('./pages/NotFound'));

type BannerAnimationMode = 'rotate' | 'marquee' | 'marqueeFast' | 'marqueeSlow' | 'marqueeReverse' | 'marqueeSingle' | 'marqueeSingleFast';
type TopBannerMessage = {
  text: string;
  position?: 'left' | 'center' | 'right';
  animationMode?: BannerAnimationMode;
  isSticky?: boolean;
};

const readCachedBannerMessages = (): TopBannerMessage[] => {
  try {
    const cached = localStorage.getItem('cachedBannerMessages');
    if (!cached) return [];
    const parsed = JSON.parse(cached);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is TopBannerMessage =>
      item &&
      typeof item === 'object' &&
      typeof item.text === 'string' &&
      item.text.trim().length > 0
    );
  } catch {
    return [];
  }
};

const areBannerMessagesEqual = (a: TopBannerMessage[], b: TopBannerMessage[]) =>
  a.length === b.length &&
  a.every((item, index) =>
    item.text === b[index]?.text &&
    item.animationMode === b[index]?.animationMode &&
    item.isSticky === b[index]?.isSticky
  );
const FavoritesPage = React.lazy(() => import('./pages/Favorites'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));
const CookieConsent = React.lazy(() => import('./components/CookieConsent'));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// â”€â”€ Navbar Link Grubu â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
function NavLinks({ categories = [], navbarTheme = 'light', isScrolled = false }: { categories?: string[], navbarTheme?: string, isScrolled?: boolean }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const location = useLocation();

  const getLinkClass = (path: string, exact = false) => {
    const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
    return `transition-colors ${isActive ? 'text-[#c09d2f]' : 'hover:text-[#c09d2f]'}`;
  };

  return (
    <div className="hidden lg:flex flex-1 items-center justify-center gap-6 xl:gap-8 text-[15px] xl:text-[16px] font-medium text-stone-600 dark:text-stone-300">
      <Link to="/" className={getLinkClass('/', true)}>Ana Sayfa</Link>
      
      <div 
        className="relative group"
        onMouseEnter={() => setIsDropdownOpen(true)}
        onMouseLeave={() => setIsDropdownOpen(false)}
      >
        <Link to="/urunler" className={`py-4 flex items-center gap-1 h-full ${getLinkClass('/urun')}`}>
          Ürünler
        </Link>
        
        {isDropdownOpen && categories.length > 0 && (
            <div
              className={`absolute top-full left-1/2 -translate-x-1/2 mt-0 w-56 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden z-50 py-3 ${
                navbarTheme === 'footer'
                  ? (isScrolled ? 'bg-[#0a261d]/95 border border-[#D4AF37]/20' : 'bg-[#0a261d] border border-[#D4AF37]/20')
                  : (isScrolled ? 'bg-white/95 dark:bg-stone-900/95 border border-stone-200/50 dark:border-stone-800/50' : 'bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50')
              }`}
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d] opacity-80" />

              <div className="px-4 pb-2 mb-2 border-b border-stone-100 dark:border-stone-800/50">
                <Link
                  to="/urunler"
                  className="text-xs font-bold text-stone-400 dark:text-stone-500 uppercase tracking-widest hover:text-[#c09d2f] dark:hover:text-[#D4AF37] transition-colors inline-block"
                >
                  TÜMÜNÜ GÖR
                </Link>
              </div>

              <div className="flex flex-col px-2">
                {categories.map((category) => (
                  <Link
                    key={category}
                    to={getCategoryPath(category)}
                    className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#0a261d] dark:hover:text-[#D4AF37] transition-all duration-200"
                  >
                    <span>{category}</span>
                    <span className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-[#D4AF37]">
                      &rarr;
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
      </div>

      <Link to="/calismalarimiz" className={getLinkClass('/calismalarimiz')}>Çalışmalarımız</Link>
      <Link to="/hakkimizda" className={getLinkClass('/hakkimizda')}>Hakkımızda</Link>
      <Link to="/iletisim" className={getLinkClass('/iletisim')}>İletişim</Link>
    </div>
  );
}

function MobileNavLinks({ onClose, categories = [] }: { onClose: () => void, categories?: string[] }) {
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const location = useLocation();

  const getLinkClass = (path: string, exact = false) => {
    const isActive = exact ? location.pathname === path : location.pathname.startsWith(path);
    return `text-left py-2 border-b border-stone-100 dark:border-stone-800 transition-colors ${isActive ? 'text-[#c09d2f] dark:text-[#D4AF37]' : 'hover:text-[#c09d2f] dark:hover:text-[#D4AF37]'}`;
  };

  return (
    <>
      <Link to="/" onClick={onClose} className={getLinkClass('/', true)}>Ana Sayfa</Link>

      <div className="flex flex-col border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center justify-between">
          <Link to="/urunler" onClick={onClose} className={`flex-1 py-2 text-left transition-colors ${location.pathname.startsWith('/urun') ? 'text-[#c09d2f] dark:text-[#D4AF37]' : 'hover:text-[#c09d2f] dark:hover:text-[#D4AF37]'}`}>
            Ürünler
          </Link>
          {categories.length > 0 && (
            <button 
              onClick={() => setIsProductsOpen(!isProductsOpen)} 
              className="p-2 text-stone-500 hover:text-[#c09d2f]"
            >
              {isProductsOpen ? <Minus className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            </button>
          )}
        </div>
        
        <div 
          className={`grid transition-[grid-template-rows] duration-300 ease-in-out ${isProductsOpen && categories.length > 0 ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
        >
          <div className="overflow-hidden">
            <div className="flex flex-col pl-4 gap-2 pb-2">
              {categories.map((category) => (
                <Link
                  key={category}
                  to={getCategoryPath(category)}
                  onClick={onClose}
                  className={`py-1 text-xs transition-colors ${location.pathname === getCategoryPath(category) ? 'text-[#c09d2f] dark:text-[#D4AF37]' : 'text-stone-500 dark:text-stone-400 hover:text-[#c09d2f] dark:hover:text-[#D4AF37]'}`}
                >
                  {category}
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>

      <Link to="/calismalarimiz" onClick={onClose} className={getLinkClass('/calismalarimiz')}>Çalışmalarımız</Link>
      <Link to="/favoriler" onClick={onClose} className={`text-left py-2 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between transition-colors ${location.pathname.startsWith('/favoriler') ? 'text-[#c09d2f] dark:text-[#D4AF37]' : 'hover:text-[#c09d2f] dark:hover:text-[#D4AF37]'}`}>Favoriler <Heart className="w-4 h-4" /></Link>
      <Link to="/hakkimizda" onClick={onClose} className={getLinkClass('/hakkimizda')}>Hakkımızda</Link>
      <Link to="/iletisim" onClick={onClose} className={`text-left py-2 transition-colors ${location.pathname.startsWith('/iletisim') ? 'text-[#c09d2f] dark:text-[#D4AF37]' : 'hover:text-[#c09d2f] dark:hover:text-[#D4AF37]'}`}>İletişim</Link>
    </>
  );
}

function ThemeToggleButton() {
  const { setTheme, isDark } = useTheme();

  return (
    <button
      onClick={() => setTheme(isDark ? 'light' : 'dark')}
      className="p-2 text-stone-700 dark:text-stone-300 hover:text-[#c09d2f] transition-colors relative"
      aria-label="Toggle theme"
    >
      {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
    </button>
  );
}

// â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export default function App() {
  const [navCategories, setNavCategories] = useState<string[]>([]);
  const [searchProducts, setSearchProducts] = useState<Product[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const headerRef = React.useRef<HTMLDivElement | null>(null);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        // F-04 FIX: Her CartItem alanÄ± doÄŸrulanÄ±yor.
        // KÃ¶tÃ¼ niyetli browser extension veya XSS senaryosunda
        // zararlÄ± obje enjeksiyonu engellenir, price NaN olmaz.
        if (Array.isArray(parsed)) {
          return parsed.filter((item): item is CartItem =>
            item !== null &&
            typeof item === 'object' &&
            typeof item.id === 'string' && item.id.length > 0 &&
            typeof item.name === 'string' &&
            typeof item.price === 'number' && item.price >= 0 &&
            typeof item.quantity === 'number' && item.quantity > 0 &&
            typeof item.imageUrl === 'string'
          );
        }
      }
    } catch (e) {
      console.error('Cart parse error', e);
    }
    return [];
  });
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchPanelRef = React.useRef<HTMLDivElement | null>(null);
  const [shouldLoadCookieConsent, setShouldLoadCookieConsent] = useState(false);
  const [shouldLoadPeripheralUi, setShouldLoadPeripheralUi] = useState(false);
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [placeholderText, setPlaceholderText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [bannerIndex, setBannerIndex] = useState(0);
  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('favorites');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(id => id && typeof id === 'string' && id.trim() !== '');
        }
      }
    } catch (e) {
      console.error('Favorites parse error', e);
    }
    return [];
  });

  useEffect(() => {
    let isMounted = true;
    const cancel = runAfterPageSettled(() => {
      import('./services/categoryQueries')
        .then(({ fetchNavCategories }) => fetchNavCategories())
        .then((categories) => {
          if (!isMounted) return;
          setNavCategories(categories);
        }).catch((err) => {
          console.error('Kategoriler cekilirken hata:', err);
        });
    });
    return () => {
      isMounted = false;
      cancel();
    };
  }, []);

  useEffect(() => {
    return runAfterPageSettled(() => setShouldLoadCookieConsent(true));
  }, []);

  useEffect(() => {
    return runAfterCriticalPaint(() => setShouldLoadPeripheralUi(true), 2600);
  }, []);

  const VALID_NAVBAR_THEMES = ['light', 'dark', 'footer'] as const;
  const [navbarTheme, setNavbarTheme] = useState<'light'|'dark'|'footer'>(() => {
    try {
      const saved = localStorage.getItem('navbarTheme');
      if (saved && (VALID_NAVBAR_THEMES as readonly string[]).includes(saved)) {
        return saved as 'light'|'dark'|'footer';
      }
    } catch {
      // ignore
    }
    return 'light';
  });

  useEffect(() => {
    let isMounted = true;
    const cancel = runAfterPageSettled(() => {
      Promise.all([
        import('firebase/firestore/lite'),
        import('./services/firebaseDbLite'),
        import('./services/firebaseAppCheck'),
      ]).then(([{ doc, getDoc }, { dbLite }, { ensureAppCheck }]) =>
        ensureAppCheck().then(() => getDoc(doc(dbLite, 'settings', 'general')))
      ).then((docSnap) => {
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          const theme = data.navbarTheme || 'light';
          
          setNavbarTheme(theme);
          
          localStorage.setItem('navbarTheme', theme);
        }
      });
    });
    return () => {
      isMounted = false;
      cancel();
    };
  }, []);

  useEffect(() => {
    const term = searchQuery.trim();
    if (!isSearchOpen || term.length === 0) {
      setSearchProducts([]);
      setIsSearchLoading(false);
      return;
    }

    let isMounted = true;
    setIsSearchLoading(true);

    const timeout = window.setTimeout(() => {
      import('./services/productQueries')
        .then(({ fetchActiveProductSearchResults }) => fetchActiveProductSearchResults(term, 6))
        .then((items) => {
          if (!isMounted) return;
          setSearchProducts(items);
        })
        .catch((err) => {
          if (!isMounted) return;
          console.error('Arama urunleri cekilirken hata:', err);
          setSearchProducts([]);
        })
        .finally(() => {
          if (isMounted) setIsSearchLoading(false);
        });
    }, 180);

    return () => {
      isMounted = false;
      window.clearTimeout(timeout);
    };
  }, [isSearchOpen, searchQuery]);

  const [bannerMessages, setBannerMessages] = useState<TopBannerMessage[]>(() => readCachedBannerMessages());
  const [bannerLoaded, setBannerLoaded] = useState(() => readCachedBannerMessages().length > 0);
  const activeBannerAnimationMode = bannerMessages[0]?.animationMode || 'rotate';
  const shouldUseSingleMarqueeBanner = ['marqueeSingle', 'marqueeSingleFast'].includes(activeBannerAnimationMode);
  const shouldUseMarqueeBanner = ['marquee', 'marqueeFast', 'marqueeSlow', 'marqueeReverse'].includes(activeBannerAnimationMode);
  const marqueeBannerDuration = React.useMemo(() => {
    if (activeBannerAnimationMode === 'marqueeFast') return 9;
    if (activeBannerAnimationMode === 'marqueeSlow') return 35;
    return 20;
  }, [activeBannerAnimationMode]);
  const marqueeBannerAnimationName = React.useMemo(
    () => activeBannerAnimationMode === 'marqueeReverse'
      ? 'announcement-marquee-left'
      : 'announcement-marquee-right',
    [activeBannerAnimationMode]
  );
  // Son bilinen duyuru varlÄ±ÄŸÄ± - flash'Ä± Ã¶nlemek iÃ§in Ã¶nceki oturumdan cache'lenir
  const [hadBannerLastSession] = useState<boolean>(() => {
    try { return localStorage.getItem('hasBanner') === 'true'; } catch { return false; }
  });

  // Firestore'dan banner mesajlarÄ±nÄ± dinle
  useEffect(() => {
    let isMounted = true;
    const cancel = runAfterPageSettled(() => {
      Promise.all([
        import('firebase/firestore/lite'),
        import('./services/firebaseDbLite'),
        import('./services/firebaseAppCheck'),
      ]).then(([{ collection, getDocs, limit, orderBy, query }, { dbLite }, { ensureAppCheck }]) =>
        ensureAppCheck().then(() => getDocs(query(collection(dbLite, 'banners'), orderBy('order', 'asc'), limit(8))))
      ).then((snapshot) => {
      if (!isMounted) return;
      if (!snapshot.empty) {
        const items = snapshot.docs
          .map(d => ({
            text: d.data().text as string,
            position: (d.data().position as 'left'|'center'|'right') || 'center',
            animationMode: (d.data().animationMode as BannerAnimationMode) || 'rotate',
            isSticky: !!d.data().isSticky,
            order: d.data().order as number ?? 0
          }))
          .sort((a, b) => a.order - b.order);
        setBannerMessages(prev => areBannerMessagesEqual(prev, items) ? prev : items);
        localStorage.setItem('hasBanner', 'true');
        localStorage.setItem('cachedBannerMessages', JSON.stringify(items));
      } else {
        setBannerMessages([]);
        localStorage.setItem('hasBanner', 'false');
        localStorage.removeItem('cachedBannerMessages');
      }
      setBannerLoaded(true);
    }).catch((err) => {
      console.error("Banner mesajlarÄ± Ã§ekilemedi:", err);
      setBannerLoaded(true);
    });
    });
    return () => {
      isMounted = false;
      cancel();
    };
  }, []);

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          setIsScrolled(window.scrollY > 50);
          ticking = false;
        });
        ticking = true;
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  React.useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const updateHeaderHeight = () => {
      document.documentElement.style.setProperty('--app-header-height', `${Math.ceil(header.offsetHeight)}px`);
    };

    updateHeaderHeight();
    const observer = new ResizeObserver(updateHeaderHeight);
    observer.observe(header);
    window.addEventListener('resize', updateHeaderHeight);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateHeaderHeight);
    };
  }, []);

  const searchPlaceholders = React.useMemo(() => {
    return navCategories.length > 0 ? navCategories : ["Saksı", "Ahşap", "Çit"];
  }, [navCategories]);

  useEffect(() => {
    if (!isSearchOpen) {
      setPlaceholderText("");
      setPlaceholderIndex(0);
      setIsDeleting(false);
      return;
    }

    const currentWord = searchPlaceholders[placeholderIndex % searchPlaceholders.length];
    
    let timeout: NodeJS.Timeout;
    
    if (isDeleting) {
      timeout = setTimeout(() => {
        setPlaceholderText(currentWord.substring(0, placeholderText.length - 1));
        if (placeholderText.length <= 1) {
          setIsDeleting(false);
          setPlaceholderIndex((prev) => prev + 1);
        }
      }, 50);
    } else {
      if (placeholderText === currentWord) {
        timeout = setTimeout(() => {
          setIsDeleting(true);
        }, 1500);
      } else {
        timeout = setTimeout(() => {
          setPlaceholderText(currentWord.substring(0, placeholderText.length + 1));
        }, 100);
      }
    }

    return () => clearTimeout(timeout);
  }, [isSearchOpen, placeholderText, isDeleting, placeholderIndex, searchPlaceholders]);

  useEffect(() => {
    if (!isSearchOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!searchPanelRef.current?.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSearchOpen]);

  useEffect(() => {
    if (bannerMessages.length === 0 || shouldUseMarqueeBanner || shouldUseSingleMarqueeBanner) return;
    setBannerIndex(0);
    const interval = setInterval(() => {
      setBannerIndex((prevIndex) => (prevIndex + 1) % bannerMessages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [bannerMessages.length, shouldUseMarqueeBanner, shouldUseSingleMarqueeBanner]);

  useEffect(() => {
    if (!shouldUseSingleMarqueeBanner) return;
    setBannerIndex(0);
    const interval = setInterval(() => {
      setBannerIndex((prevIndex) => (prevIndex + 1) % bannerMessages.length);
    }, activeBannerAnimationMode === 'marqueeSingleFast' ? 6000 : 9000);
    return () => clearInterval(interval);
  }, [activeBannerAnimationMode, bannerMessages.length, shouldUseSingleMarqueeBanner]);

  const addToCart = React.useCallback((product: Product) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
    setIsCartOpen(true);
  }, []);

  const updateQuantity = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => item.id === id ? { ...item, quantity: item.quantity + delta } : item)
        .filter((item) => item.quantity > 0)
    );
  };

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.id !== id));
  };

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('favorites', JSON.stringify(favorites));
  }, [favorites]);

  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const toggleFavorite = React.useCallback((id: string) => {
    if (!id) return;
    setFavorites(prev => {
      const isRemoving = prev.includes(id);
      if (!isRemoving) {
        setToastMessage('ÃœrÃ¼n favorilere eklendi');
        setTimeout(() => setToastMessage(null), 3000);
      }
      return isRemoving ? prev.filter(fid => fid !== id) : [...prev, id];
    });
  }, []);

  const totalItems = cart.reduce((sum: number, item: CartItem) => sum + item.quantity, 0);
  const totalPrice = cart.reduce((sum: number, item: CartItem) => sum + item.price * item.quantity, 0);
  const totalSavings = cart.reduce((sum: number, item: CartItem) => {
    if (item.oldPrice && item.oldPrice > item.price) {
      return sum + (item.oldPrice - item.price) * item.quantity;
    }
    return sum;
  }, 0);
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const hasSearchTerm = normalizedSearchQuery.length > 0;
  const filteredSearchProducts = React.useMemo(() => {
    if (!hasSearchTerm) return [];
    return searchProducts;
  }, [hasSearchTerm, searchProducts]);
  const visibleSearchProducts = filteredSearchProducts.slice(0, 5);
  const searchSuggestions = React.useMemo(() => searchPlaceholders.slice(0, 4), [searchPlaceholders]);

  const handleCheckout = () => {
    const phoneNumber = import.meta.env.VITE_WHATSAPP_NUMBER as string;
    let message = "Merhaba! ilen Design maÄŸazanÄ±zdan sipariÅŸ vermek istiyorum:\n\n";
    cart.forEach((item: CartItem) => {
      message += `- ${item.quantity}x ${item.name} (${(item.price * item.quantity).toLocaleString('tr-TR')} TL)\n`;
    });
    if (totalSavings > 0) {
      message += `\nToplam KazancÄ±m: ${totalSavings.toLocaleString('tr-TR')} TL`;
    }
    message += `\nAra Toplam: ${totalPrice.toLocaleString('tr-TR')} TL\n\nSipariÅŸim iÃ§in teslimat ve Ã¶deme detaylarÄ± hakkÄ±nda gÃ¶rÃ¼ÅŸebilir miyiz?`;

    const encodedMessage = encodeURIComponent(message);
    const waUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const activeSingleMarqueeMessage = bannerMessages.length > 0
    ? bannerMessages[bannerIndex % bannerMessages.length]
    : undefined;
  const activeSingleMarqueeDuration = activeBannerAnimationMode === 'marqueeSingleFast' ? 6 : 9;
  const marqueeLoopItems = React.useMemo(() => {
    if (bannerMessages.length === 0) return [];
    return Array.from({ length: 16 }, (_, repeat) => ({
      repeat,
      items: bannerMessages,
      isDuplicateHalf: repeat >= 8,
    }));
  }, [bannerMessages]);

  return (
    <Router>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen bg-stone-50 dark:bg-stone-900 font-sans text-stone-800 dark:text-stone-100 transition-colors duration-300">
        
        {/* Toast Notification */}
        {toastMessage && (
            <div
              className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[100] bg-stone-900 text-white px-6 py-3 rounded-full shadow-2xl font-medium text-sm flex items-center gap-2"
            >
              <Heart className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
              {toastMessage}
            </div>
          )}

        {/* Header Wrapper */}
        <div ref={headerRef} className="fixed top-0 left-0 right-0 z-50 w-full">
          {/* Top Banner - duyuru varsa yÃ¼klenene kadar yer tutar, yoksa hiÃ§ render edilmez */}
          {(hadBannerLastSession || bannerMessages.length > 0) && (
            <div
              style={{ display: (bannerLoaded && bannerMessages.length === 0) ? 'none' : 'flex' }}
              className="bg-[#0a261d] text-[#D4AF37] text-[9px] sm:text-xs font-bold py-2 px-4 tracking-[0.1em] sm:tracking-[0.2em] relative min-h-[36px] flex items-center justify-center text-center leading-tight overflow-hidden"
            >
              {shouldUseSingleMarqueeBanner ? (
                <div
                  key={`single-marquee-${bannerIndex}`}
                  className="absolute inset-y-0 left-0 flex items-center whitespace-nowrap will-change-transform"
                  style={{
                    visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden',
                    animation: `announcement-marquee-single-right ${activeSingleMarqueeDuration}s linear 1`,
                  }}
                >
                  {activeSingleMarqueeMessage?.text || '\u00A0'}
                </div>
              ) : shouldUseMarqueeBanner ? (
                <div
                  className="absolute inset-y-0 left-0 flex w-max shrink-0 items-center whitespace-nowrap will-change-transform hover:[animation-play-state:paused]"
                  style={{
                    visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden',
                    animation: `${marqueeBannerAnimationName} ${marqueeBannerDuration}s linear infinite`,
                  }}
                >
                  {marqueeLoopItems.map((loop) => (
                    <div key={loop.repeat} className="flex shrink-0 items-center gap-8 px-4" aria-hidden={loop.isDuplicateHalf}>
                      {loop.items.map((message, idx) => (
                        <span key={`${loop.repeat}-${idx}`} className="inline-flex items-center gap-8">
                          <span>{message.text}</span>
                          <span className="text-[#D4AF37]/45">•</span>
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  key={bannerIndex}
                  className="w-full"
                  style={{ visibility: (bannerLoaded && bannerMessages.length > 0) ? 'visible' : 'hidden' }}
                >
                  {bannerMessages[bannerIndex]?.text || '\u00A0'}
                </div>
              )}
            </div>
          )}

          {/* Navigation */}
          <div className={navbarTheme !== 'light' ? "dark" : ""}>
            <nav className={`transition-all duration-300 border-b ${navbarTheme === 'footer' ? 'border-[#D4AF37]/20 dark:border-[#D4AF37]/20' : 'border-stone-200 dark:border-stone-800'} ${
              navbarTheme === 'footer'
                ? (isScrolled ? 'bg-[#0a261d]/95 backdrop-blur-md shadow-sm py-2' : 'bg-[#0a261d] py-4')
                : (isScrolled ? 'bg-white/95 dark:bg-stone-900/95 backdrop-blur-md shadow-sm py-2' : 'bg-white dark:bg-stone-900 py-4')
            }`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
              
              <div className="lg:hidden w-10 flex justify-start">
                <button
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-2 -ml-2 text-stone-700 dark:text-stone-300 hover:text-[#0a261d] dark:hover:text-[#D4AF37]"
                >
                  <Menu className="w-6 h-6" />
                </button>
              </div>

              <Link to="/" className="hidden lg:flex w-32 shrink-0 flex-col items-center justify-center cursor-pointer select-none">
                <span className="font-serif text-[40px] font-medium text-[#c09d2f] italic leading-none mb-0.5">ilen</span>
                <div className="flex items-center w-full my-0.5">
                  <div className="flex-1 h-[1px] bg-[#0a261d]/20 dark:bg-[#D4AF37]/20"></div>
                  <div className="w-1.5 h-1.5 bg-[#c09d2f] rotate-45 mx-1"></div>
                  <div className="flex-1 h-[1px] bg-[#0a261d]/20 dark:bg-[#D4AF37]/20"></div>
                </div>
                <span className="font-sans text-[13px] tracking-[0.5em] font-medium text-[#c09d2f] dark:text-[#c09d2f] uppercase pt-0.5 pl-[1em]">DESIGN</span>
              </Link>

              <Link to="/" className="lg:hidden flex flex-col items-center justify-center cursor-pointer select-none">
                <span className="font-serif text-[28px] font-medium text-[#c09d2f] italic leading-none mb-0.5">ilen</span>
                <span className="font-sans text-[9px] tracking-[0.4em] font-medium text-[#c09d2f] dark:text-[#c09d2f] uppercase pt-0.5">DESIGN</span>
              </Link>

            <NavLinks 
              categories={navCategories} 
              navbarTheme={navbarTheme} 
              isScrolled={isScrolled} 
            />
            
            <div className="flex items-center justify-end flex-1 lg:w-80 lg:flex-none gap-1.5 lg:gap-2 flex-nowrap">
              <div ref={searchPanelRef} className="relative hidden lg:flex items-center">
                <button
                  onClick={() => setIsSearchOpen((open) => !open)}
                  className={`relative h-11 w-11 rounded-full transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/40 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-stone-900 ${
                    isSearchOpen
                      ? 'bg-[#0a261d] text-[#D4AF37] shadow-lg shadow-[#0a261d]/20 dark:bg-[#D4AF37] dark:text-[#0a261d]'
                      : 'text-stone-700 hover:bg-stone-100 hover:text-[#0a261d] dark:text-stone-300 dark:hover:bg-stone-800 dark:hover:text-[#D4AF37]'
                  }`}
                  aria-label="Urun ara"
                  aria-expanded={isSearchOpen}
                >
                  <Search className="mx-auto h-5 w-5" />
                </button>

                {isSearchOpen && (
                    <div
                      className="absolute right-0 top-full z-50 mt-4 w-[430px] overflow-hidden rounded-[1.75rem] border border-stone-200/80 bg-white shadow-2xl shadow-stone-900/20 ring-1 ring-white/70 transition-colors duration-300 dark:border-stone-800 dark:bg-stone-950 dark:ring-stone-700/40"
                    >
                      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0a261d] via-[#D4AF37] to-[#0a261d]" />
                      <div className="p-4">
                        <div className="flex items-center gap-3 rounded-2xl border border-stone-200 bg-stone-50 px-3 py-2.5 transition-colors focus-within:border-[#D4AF37]/70 focus-within:bg-white focus-within:ring-4 focus-within:ring-[#D4AF37]/10 dark:border-stone-800 dark:bg-stone-900 dark:focus-within:bg-stone-900">
                          <Search className="h-4 w-4 shrink-0 text-[#c09d2f]" />
                          <input
                            autoFocus
                            type="text"
                            placeholder={placeholderText}
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-8 w-full bg-transparent text-sm font-medium text-stone-900 outline-none placeholder:text-stone-400 dark:text-stone-100 dark:placeholder:text-stone-500"
                          />
                          {searchQuery && (
                            <button
                              onClick={() => setSearchQuery("")}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-stone-200 hover:text-stone-800 dark:hover:bg-stone-800 dark:hover:text-stone-100"
                              aria-label="Aramayi temizle"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>

                        {!hasSearchTerm && (
                          <div className="pt-4">
                            <div className="mb-3 flex items-center justify-between">
                              <span className="text-[11px] font-bold uppercase tracking-[0.22em] text-stone-400 dark:text-stone-500">Populer aramalar</span>
                              <Link
                                to="/urunler"
                                onClick={() => setIsSearchOpen(false)}
                                className="text-xs font-semibold text-[#0a261d] transition-colors hover:text-[#c09d2f] dark:text-[#D4AF37]"
                              >
                                Tum urunler
                              </Link>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {searchSuggestions.map((suggestion) => (
                                <button
                                  key={suggestion}
                                  onClick={() => setSearchQuery(suggestion)}
                                  className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-600 transition-all hover:border-[#D4AF37]/60 hover:bg-[#D4AF37]/10 hover:text-[#0a261d] dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300 dark:hover:text-[#D4AF37]"
                                >
                                  {suggestion}
                                </button>
                              ))}
                            </div>
                          </div>
                        )}

                        {hasSearchTerm && (
                        <div className="pt-4">
                          <div className="mb-2 flex items-center justify-between px-1">
                            <span className="text-xs font-semibold text-stone-500 dark:text-stone-400">
                              {isSearchLoading
                                ? 'Araniyor...'
                                : filteredSearchProducts.length > 0
                                  ? `${filteredSearchProducts.length} sonuc`
                                  : 'Sonuc bulunamadi'}
                            </span>
                            {!isSearchLoading && filteredSearchProducts.length > visibleSearchProducts.length && (
                              <span className="text-[11px] text-stone-400">Ilk {visibleSearchProducts.length} gosteriliyor</span>
                            )}
                          </div>
                          <div className="max-h-[360px] overflow-y-auto pr-1">
                        {visibleSearchProducts
                          .map(product => (
                            <Link 
                              key={product.id}
                              to={`/urun/${product.id}`}
                              onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }}
                              className="group flex items-center gap-3 rounded-2xl p-2 transition-colors hover:bg-stone-50 dark:hover:bg-stone-900"
                            >
                              <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-stone-100 bg-stone-100 dark:border-stone-800 dark:bg-stone-800">
                                <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" referrerPolicy="no-referrer" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <h4 className="truncate text-sm font-bold text-stone-900 dark:text-stone-100">{product.name}</h4>
                                <div className="mt-1 flex items-center justify-between gap-3">
                                  <p className="truncate text-[11px] font-semibold uppercase tracking-wider text-stone-400 dark:text-stone-500">{product.category}</p>
                                  <p className="shrink-0 text-sm font-black text-[#c09d2f]">{product.price.toLocaleString('tr-TR')} TL</p>
                                </div>
                              </div>
                            </Link>
                          ))}
                        {isSearchLoading && (
                          <div className="flex flex-col items-center justify-center py-10 text-center text-sm font-semibold text-stone-400">
                            Araniyor...
                          </div>
                        )}
                        {!isSearchLoading && filteredSearchProducts.length === 0 && (
                          <div className="flex flex-col items-center justify-center py-10 text-center">
                            SonuÃ§ bulunamadÄ±.
                          </div>
                        )}
                      </div>
                          </div>
                        )}
                      </div>
                      <div className="border-t border-stone-100 bg-stone-50/80 px-4 py-3 text-center transition-colors duration-300 dark:border-stone-800 dark:bg-stone-900/70">
                        <Link to="/urunler" onClick={() => setIsSearchOpen(false)} className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-500 transition-colors hover:text-[#0a261d] dark:text-stone-400 dark:hover:text-[#D4AF37]">
                          TÃ¼m ÃœrÃ¼nleri GÃ¶r
                        </Link>
                      </div>
                    </div>
                  )}
              </div>

              {/* Theme Toggle Button */}
              <ThemeToggleButton />

              <Link to="/favoriler" className="p-2 text-stone-700 dark:text-stone-300 hover:text-[#c09d2f] transition-colors relative">
                <Heart className={`w-5 h-5 transition-colors ${favorites.length > 0 ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                {favorites.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#D4AF37] text-[#0a261d] text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                    {favorites.length}
                  </span>
                )}
              </Link>

              <Link
                to="/urunler?kategori=indirimli"
                className="relative flex items-center gap-1 lg:gap-1.5 px-2.5 lg:px-5 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider transition-all duration-300 bg-gradient-to-r from-[#D4AF37] to-[#e6c13e] text-white shadow-[0_0_10px_rgba(212,175,55,0.8)] hover:shadow-[0_0_20px_rgba(212,175,55,1)] hover:-translate-y-0.5 hover:scale-105 group border border-[#F1D570] overflow-hidden whitespace-nowrap shrink-0"
              >
                <span className="absolute top-0 -left-[100%] w-full h-full block bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-12 animate-[sweep_3s_infinite_ease-in-out] z-0"></span>
                <Tag className="w-4 h-4 relative z-10" />
                <span className="relative z-10 drop-shadow-md">FIRSATLAR</span>
              </Link>

              <button
                onClick={() => setIsCartOpen(true)}
                className="p-2 -mr-2 md:mr-0 relative flex items-center justify-center text-stone-700 dark:text-stone-300 hover:text-[#0a261d] dark:hover:text-[#D4AF37] transition duration-200"
              >
                <ShoppingBag className="w-6 h-6" />
                {totalItems > 0 && (
                  <span className="absolute top-0 right-0 bg-[#D4AF37] text-[#0a261d] text-[10px] font-black rounded-full w-[18px] h-[18px] flex items-center justify-center transform translate-x-1 -translate-y-1 shadow-md border-2 border-white">
                    {totalItems}
                  </span>
                )}
              </button>
            </div>
          </div>
        </nav>
        </div>
      </div>

        {/* Mobile Drawer Menu */}
        {isMobileMenuOpen && (
            <>
              <div
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-stone-900/60 z-50 backdrop-blur-sm lg:hidden"
              />
              <div
                className="fixed inset-y-0 left-0 w-[280px] bg-white dark:bg-stone-900 z-50 shadow-2xl flex flex-col lg:hidden transition-colors duration-300"
              >
                <div className="p-6 border-b border-[#D4AF37]/30 flex justify-between items-center bg-[#0a261d]">
                  <div className="flex flex-col items-center flex-1">
                    <span className="font-serif text-[32px] font-medium text-[#c09d2f] italic leading-none mb-1">ilen</span>
                    <div className="flex items-center w-24 my-1">
                      <div className="flex-1 h-[1px] bg-[#c09d2f]/40"></div>
                      <div className="w-1.5 h-1.5 bg-[#c09d2f] rotate-45 mx-1"></div>
                      <div className="flex-1 h-[1px] bg-[#c09d2f]/40"></div>
                    </div>
                    <span className="font-sans text-[10px] tracking-[0.45em] font-medium text-[#c09d2f] uppercase pt-0.5 pl-[0.45em]">DESIGN</span>
                  </div>
                  <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-[#D4AF37]/70 hover:text-[#D4AF37] rounded-full hover:bg-white/10 transition-colors flex-shrink-0">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex flex-col p-6 gap-6 font-medium text-stone-700 dark:text-stone-300 text-lg">
                  <MobileNavLinks onClose={() => setIsMobileMenuOpen(false)} categories={navCategories} />
                </div>
              </div>
            </>
          )}

        {/* Dynamic Pages */}
        <div className="flex-1">
          <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div></div>}>
            <Routes>
              <Route path="/" element={<Home addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/urun/:id" element={<ProductDetail addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/urun/:id/:slug" element={<ProductDetail addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/urunler" element={<ProductsPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/urunler/:categorySlug" element={<ProductsPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/calismalarimiz" element={<Portfolio />} />
              <Route path="/hakkimizda" element={<About />} />
              <Route path="/iletisim" element={<Contact />} />
              <Route path="/favoriler" element={<FavoritesPage addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/cerez-politikasi" element={<CookiePolicy />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </React.Suspense>
        </div>

        {/* Floating WhatsApp Button */}
        {shouldLoadPeripheralUi && (
        <div 
          className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2"
        >
          <a
            href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}?text=Merhaba!%20Sitenizden%20bilgi%20almak%20istiyorum.`}
            target="_blank"
            rel="noopener noreferrer"
            className="relative group flex items-center gap-3 bg-[#25D366] text-white p-3.5 rounded-full shadow-2xl hover:bg-[#20b958] hover:scale-105 active:scale-95 transition-all duration-300"
          >
            {/* Tooltip */}
            <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 ease-in-out whitespace-nowrap font-bold text-sm">
              SipariÅŸ ve bilgi iÃ§in
            </span>
            
            {/* WhatsApp Icon (Custom SVG) */}
            <svg 
              viewBox="0 0 24 24" 
              className="w-7 h-7 fill-current"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
            </svg>

            {/* Pulse Effect Background */}
            <span className="absolute inset-0 rounded-full bg-[#25D366] -z-10 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite] opacity-25"></span>
          </a>
        </div>
        )}

        {/* Global Footer */}
        {shouldLoadPeripheralUi ? (
        <footer className="bg-[#0a261d] text-stone-400 py-16 mt-auto border-t-[8px] border-[#D4AF37]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-12 lg:gap-8 mb-16">
              
              <div className="flex flex-col items-center md:items-start text-center md:text-left">
                <div className="flex flex-col items-center md:items-start mb-4">
                  <div className="flex flex-col items-center w-full">
                    <span className="font-serif text-4xl font-medium text-[#D4AF37] italic leading-none mb-2">ilen</span>
                    <div className="flex items-center w-full my-1">
                      <div className="flex-1 h-[1px] bg-[#D4AF37]/30"></div>
                      <div className="w-1.5 h-1.5 bg-[#D4AF37] rotate-45 mx-1"></div>
                      <div className="flex-1 h-[1px] bg-[#D4AF37]/30"></div>
                    </div>
                    <span className="font-sans text-[11px] tracking-[0.4em] font-medium text-[#D4AF37] uppercase pt-1 pl-[0.4em]">DESIGN</span>
                  </div>
                </div>
                <p className="text-[#D4AF37] font-sans font-medium mb-4">"DoÄŸal DokunuÅŸ, Ã–zgÃ¼n TasarÄ±m"</p>
                <p className="text-sm leading-relaxed text-stone-300/80 max-w-xs">
                  DoÄŸallÄ±ÄŸÄ±n ve tasarÄ±mÄ±n buluÅŸtuÄŸu nokta. YaÅŸam alanlarÄ±nÄ±za estetik, dayanÄ±klÄ±lÄ±k ve doÄŸallÄ±ÄŸÄ± bir arada sunuyoruz.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-start w-full">
                 <h3 className="font-sans text-white font-bold tracking-widest text-xs mb-6">HIZLI MENÃœ</h3>
                 <div className="flex flex-col gap-3 font-medium text-sm text-center md:text-left w-full md:w-fit">
                   <Link to="/" className="hover:text-[#D4AF37] transition-colors">Ana Sayfa</Link>
                   <Link to="/calismalarimiz" className="hover:text-[#D4AF37] transition-colors">Ã–nceki Ã‡alÄ±ÅŸmalarÄ±mÄ±z</Link>
                   <Link to="/hakkimizda" className="hover:text-[#D4AF37] transition-colors">HakkÄ±mÄ±zda</Link>
                   <Link to="/iletisim" className="hover:text-[#D4AF37] transition-colors">Ä°letiÅŸim</Link>
                 </div>
              </div>

              <div className="flex flex-col items-center md:items-start w-full">
                 <h3 className="font-sans text-white font-bold tracking-widest text-xs mb-6">Ä°LETÄ°ÅžÄ°M BÄ°LGÄ°LERÄ°</h3>
                 <div className="flex flex-col gap-4 text-stone-300 w-fit mx-auto md:mx-0 mb-6">
                    <a href="tel:+905373418190" className="flex items-center justify-start gap-4 hover:text-[#D4AF37] transition-colors group">
                      <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors shrink-0">
                        <Phone className="w-4 h-4 text-[#D4AF37]" />
                      </div>
                      <span className="font-medium tracking-wide">0537 341 81 90</span>
                    </a>
                    <a href="https://www.instagram.com/ilen.designn/" target="_blank" rel="noopener noreferrer" className="flex items-center justify-start gap-4 hover:text-[#D4AF37] transition-colors group">
                       <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors shrink-0">
                        <InstagramIcon className="w-4 h-4 text-[#D4AF37]" />
                      </div>
                      <span className="font-medium">@ilen.designn</span>
                    </a>
                    <a href="mailto:ilendesignn@gmail.com" className="flex items-center justify-start gap-4 hover:text-[#D4AF37] transition-colors group">
                       <div className="w-10 h-10 rounded bg-white/5 flex items-center justify-center group-hover:bg-[#D4AF37]/10 transition-colors shrink-0">
                        <Mail className="w-4 h-4 text-[#D4AF37]" />
                      </div>
                      <span className="font-medium">ilendesignn@gmail.com</span>
                    </a>
                 </div>
              </div>

            </div>

            <div className="text-xs text-stone-500 flex flex-col md:flex-row items-center justify-between border-t border-white/10 pt-8 mt-8">
              <span className="mb-4 md:mb-0">&copy; 2026 ilen Design. TÃ¼m haklarÄ± saklÄ±dÄ±r.</span>
              <div className="flex gap-4">
                <Link to="/cerez-politikasi" className="hover:text-stone-300 transition-colors">KullanÄ±m ÅžartlarÄ±</Link>
                <Link to="/cerez-politikasi" className="hover:text-stone-300 transition-colors">Ã‡erez PolitikasÄ±</Link>
              </div>
            </div>
          </div>
        </footer>
        ) : (
          <div className="mt-auto min-h-[320px] bg-[#0a261d]" aria-hidden="true" />
        )}

        {/* Cart Sidebar */}
        {isCartOpen && (
            <>
              <div
                onClick={() => setIsCartOpen(false)}
                className="fixed inset-0 bg-stone-900/60 z-50 backdrop-blur-sm"
              />
              <div
                className="fixed inset-y-0 right-0 w-full max-w-md bg-white dark:bg-stone-900 z-50 shadow-2xl flex flex-col transition-colors duration-300"
              >
                <div className="px-6 py-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
                  <h2 className="font-sans font-bold text-xl text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    Sepetiniz <span className="text-stone-500 dark:text-stone-400 text-base font-normal">({totalItems} ÃœrÃ¼n)</span>
                  </h2>
                  <button
                    onClick={() => setIsCartOpen(false)}
                    className="p-2 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 rounded-full hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                  {cart.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-stone-400 dark:text-stone-500 text-center">
                      <ShoppingBag className="w-16 h-16 mb-4 text-stone-200 dark:text-stone-700" />
                      <p className="text-lg mb-2 text-stone-600 dark:text-stone-400 font-medium">Sepetiniz ÅŸu an boÅŸ.</p>
                      <p className="text-sm text-stone-500 dark:text-stone-500">DoÄŸal tasarÄ±mlarÄ±mÄ±zÄ± hemen keÅŸfedin.</p>
                      <button
                        onClick={() => setIsCartOpen(false)}
                        className="mt-6 text-[#0a261d] dark:text-[#D4AF37] font-medium hover:text-[#c09d2f] underline underline-offset-4 transition-colors"
                      >
                        AlÄ±ÅŸveriÅŸe Devam Et
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      {cart.map((item: CartItem) => (
                        <div key={`cart-${item.id}`} className="flex gap-4">
                          <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-stone-100 dark:border-stone-800 bg-stone-50 dark:bg-stone-800/50">
                            <img
                              src={item.imageUrl}
                              alt={item.name}
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="flex flex-col flex-1 py-0.5 justify-between">
                            <div className="flex justify-between items-start mb-1 gap-2">
                              <h4 className="font-sans font-medium text-stone-900 dark:text-stone-100 line-clamp-2 text-sm leading-tight">
                                {item.name}
                              </h4>
                              <button
                                onClick={() => removeFromCart(item.id)}
                                className="text-stone-400 hover:text-red-500 dark:hover:text-red-400 transition-colors p-1"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                            
                            <div className="flex items-center justify-between mt-2">
                              <div className="flex items-center border border-stone-200 dark:border-stone-700 rounded-lg p-0.5 bg-stone-50 dark:bg-stone-800">
                                <button
                                  onClick={() => updateQuantity(item.id, -1)}
                                  className="w-6 h-6 flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 bg-white dark:bg-stone-700 shadow-sm rounded-md transition-colors"
                                >
                                  <Minus className="w-3 h-3" />
                                </button>
                                <span className="w-8 text-center text-xs font-semibold text-stone-800 dark:text-stone-200">
                                  {item.quantity}
                                </span>
                                <button
                                  onClick={() => updateQuantity(item.id, 1)}
                                  className="w-6 h-6 flex items-center justify-center text-stone-500 dark:text-stone-400 hover:text-stone-900 dark:hover:text-stone-100 bg-white dark:bg-stone-700 shadow-sm rounded-md transition-colors"
                                >
                                  <Plus className="w-3 h-3" />
                                </button>
                              </div>
                              <div className="text-right">
                                {item.oldPrice && item.oldPrice > item.price && (
                                  <div className="text-[10px] text-stone-400 line-through mb-0.5">
                                    {(item.oldPrice * item.quantity).toLocaleString('tr-TR')} TL
                                  </div>
                                )}
                                <span className="font-bold text-stone-900 dark:text-[#D4AF37] text-sm">
                                  {(item.price * item.quantity).toLocaleString('tr-TR')} TL
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {cart.length > 0 && (
                  <div className="p-6 bg-white dark:bg-stone-900 border-t border-stone-100 dark:border-stone-800 shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.05)] dark:shadow-[0_-10px_20px_-10px_rgba(0,0,0,0.3)] transition-colors duration-300">
                    {totalSavings > 0 && (
                      <div className="flex justify-between items-center mb-2 px-3 py-2 bg-green-50/50 dark:bg-green-900/10 rounded-lg border border-green-100 dark:border-green-900/30">
                        <span className="text-green-600 dark:text-green-500 font-medium text-sm">Sepetteki KazancÄ±nÄ±z</span>
                        <span className="text-green-600 dark:text-green-500 font-bold text-sm">
                          {totalSavings.toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between items-center mb-6 mt-4">
                      <span className="text-stone-600 dark:text-stone-400">Ara Toplam</span>
                      <div className="text-right">
                        {totalSavings > 0 && (
                          <div className="text-xs text-stone-400 line-through mb-1">
                            {(totalPrice + totalSavings).toLocaleString('tr-TR')} TL
                          </div>
                        )}
                        <span className="font-sans text-xl font-bold text-stone-900 dark:text-[#D4AF37]">
                          {totalPrice.toLocaleString('tr-TR')} TL
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={handleCheckout}
                      className="w-full py-4 bg-[#25D366] hover:bg-[#20b958] text-white rounded-xl font-medium tracking-wide flex items-center justify-center gap-2 transition-all duration-200 shadow-lg shadow-green-500/20"
                    >
                      <Phone className="w-5 h-5 fill-current" />
                      WhatsApp Ä°le SipariÅŸ Ver
                    </button>
                  </div>
                )}
              </div>
            </>
          )}
        
        {/* Cookie Consent Banner */}
        {shouldLoadCookieConsent && (
          <React.Suspense fallback={null}>
            <CookieConsent />
          </React.Suspense>
        )}
      </div>
    </Router>
  );
}
