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
import { AnimatePresence, motion } from 'motion/react';
import { useTheme } from './contexts/ThemeContext';
import { Product, CartItem } from './types';
import { db } from './services/firebase';
import { collection, onSnapshot, doc, query, where } from 'firebase/firestore';

// Lazy Import Pages
const Home = React.lazy(() => import('./pages/Home'));
const Portfolio = React.lazy(() => import('./pages/Portfolio'));
const About = React.lazy(() => import('./pages/About'));
const Contact = React.lazy(() => import('./pages/Contact'));
const ProductsPage = React.lazy(() => import('./pages/Products'));
const ProductDetail = React.lazy(() => import('./pages/ProductDetail'));
const AdminPanel = React.lazy(() => import('./pages/AdminPanel'));
const FavoritesPage = React.lazy(() => import('./pages/Favorites'));
const CookiePolicy = React.lazy(() => import('./pages/CookiePolicy'));

import CookieConsent from './components/CookieConsent';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

// ── Navbar Link Grubu ────────────────────────────────────────────
function NavLinks({ categories = [], navbarTheme = 'light', isScrolled = false }: { categories?: string[], navbarTheme?: string, isScrolled?: boolean }) {
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  return (
    <div className="hidden md:flex items-center gap-8 text-[16px] font-medium text-stone-600 dark:text-stone-300">
      <Link to="/" className="hover:text-[#c09d2f] transition-colors">Ana Sayfa</Link>
      
      <div 
        className="relative group"
        onMouseEnter={() => setIsDropdownOpen(true)}
        onMouseLeave={() => setIsDropdownOpen(false)}
      >
        <Link to="/urunler" className="hover:text-[#c09d2f] transition-colors py-4 flex items-center gap-1 h-full">
          Ürünler
        </Link>
        
        <AnimatePresence>
          {isDropdownOpen && categories.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              transition={{ type: "spring", bounce: 0, duration: 0.3 }}
              className={`absolute top-full left-1/2 -translate-x-1/2 mt-0 w-56 backdrop-blur-xl rounded-2xl shadow-2xl overflow-hidden z-50 py-3 ${
                navbarTheme === 'footer'
                  ? (isScrolled ? 'bg-[#0A261D]/95 border border-[#D4AF37]/20' : 'bg-[#0A261D] border border-[#D4AF37]/20')
                  : (isScrolled ? 'bg-white/95 dark:bg-stone-900/95 border border-stone-200/50 dark:border-stone-800/50' : 'bg-white dark:bg-stone-900 border border-stone-200/50 dark:border-stone-800/50')
              }`}
            >
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#0A261D] via-[#D4AF37] to-[#0A261D] opacity-80" />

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
                    to={`/urunler?kategori=${encodeURIComponent(category)}`}
                    className="group flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium text-stone-600 dark:text-stone-300 hover:bg-stone-50 dark:hover:bg-stone-800 hover:text-[#0A261D] dark:hover:text-[#D4AF37] transition-all duration-200"
                  >
                    <span>{category}</span>
                    <span className="opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all duration-200 text-[#D4AF37]">
                      &rarr;
                    </span>
                  </Link>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Link to="/calismalarimiz" className="hover:text-[#c09d2f] transition-colors">Çalışmalarımız</Link>
      <Link to="/hakkimizda" className="hover:text-[#c09d2f] transition-colors">Hakkımızda</Link>
      <Link to="/iletisim" className="hover:text-[#c09d2f] transition-colors">İletişim</Link>
    </div>
  );
}

function MobileNavLinks({ onClose, categories = [] }: { onClose: () => void, categories?: string[] }) {
  const [isProductsOpen, setIsProductsOpen] = useState(false);

  return (
    <>
      <Link to="/" onClick={onClose} className="text-left py-2 border-b border-stone-100 dark:border-stone-800 hover:text-[#c09d2f] dark:hover:text-[#D4AF37] transition-colors">Ana Sayfa</Link>
      <Link to="/urunler?kategori=indirimli" onClick={onClose} className="relative text-left py-3 border-b border-stone-100 dark:border-stone-800 text-white font-extrabold tracking-wide flex items-center gap-2 transition-all duration-300 group bg-gradient-to-r from-[#D4AF37] to-[#e6c13e] px-3 rounded-lg my-1 shadow-[0_0_10px_rgba(212,175,55,0.6)] overflow-hidden">
        <span className="absolute top-0 -left-[100%] w-full h-full block bg-gradient-to-r from-transparent via-white/50 to-transparent skew-x-12 animate-[sweep_3s_infinite_ease-in-out] z-0"></span>
        <Tag className="w-5 h-5 relative z-10" />
        <span className="relative z-10">Fırsatlar</span>
      </Link>
      
      <div className="flex flex-col border-b border-stone-100 dark:border-stone-800">
        <div className="flex items-center justify-between">
          <Link to="/urunler" onClick={onClose} className="flex-1 py-2 text-left hover:text-[#c09d2f] dark:hover:text-[#D4AF37] transition-colors">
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
        
        <AnimatePresence>
          {isProductsOpen && categories.length > 0 && (
            <motion.div 
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden flex flex-col pl-4 gap-2 pb-2"
            >
              {categories.map((category) => (
                <Link
                  key={category}
                  to={`/urunler?kategori=${encodeURIComponent(category)}`}
                  onClick={onClose}
                  className="text-sm text-stone-600 dark:text-stone-400 hover:text-[#c09d2f] dark:hover:text-[#D4AF37] py-1 transition-colors"
                >
                  {category}
                </Link>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Link to="/calismalarimiz" onClick={onClose} className="text-left py-2 border-b border-stone-100 dark:border-stone-800 hover:text-[#c09d2f] dark:hover:text-[#D4AF37] transition-colors">Çalışmalarımız</Link>
      <Link to="/favoriler" onClick={onClose} className="text-left py-2 border-b border-stone-100 dark:border-stone-800 hover:text-[#c09d2f] dark:hover:text-[#D4AF37] flex items-center justify-between transition-colors">Favoriler <Heart className="w-4 h-4" /></Link>
      <Link to="/hakkimizda" onClick={onClose} className="text-left py-2 border-b border-stone-100 dark:border-stone-800 hover:text-[#c09d2f] dark:hover:text-[#D4AF37] transition-colors">Hakkımızda</Link>
      <Link to="/iletisim" onClick={onClose} className="text-left py-2 hover:text-[#c09d2f] dark:hover:text-[#D4AF37] transition-colors">İletişim</Link>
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

// ─────────────────────────────────────────────────────────────────────────────

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('cart');
      if (saved) {
        const parsed = JSON.parse(saved);
        // F-04 FIX: Her CartItem alanı doğrulanıyor.
        // Kötü niyetli browser extension veya XSS senaryosunda
        // zararlı obje enjeksiyonu engellenir, price NaN olmaz.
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
    // Server-side filtre: isActive === false olan ürünler hiç client'a gönderilmez.
    // Bu sayede gizli ürünler tarayıcı ağ trafiğinde görünmez.
    const activeProductsQuery = query(
      collection(db, 'products'),
      where('isActive', '!=', false)
    );
    const unsub = onSnapshot(activeProductsQuery, (snapshot) => {
      const prods: Product[] = snapshot.docs.map(d => ({ ...d.data() as Product, id: d.id }));
      // client-side sıralama (Firestore bileşik index gerekmemesi için)
      prods.sort((a, b) => (typeof a.order === 'number' ? a.order : 9999) - (typeof b.order === 'number' ? b.order : 9999));
      setProducts(prods);
    }, (err) => {
      console.error("Ürünler çekilirken hata:", err);
    });
    return () => unsub();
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
    const unsub = onSnapshot(doc(db, 'settings', 'general'), (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        const theme = data.navbarTheme || 'light';
        
        setNavbarTheme(theme);
        
        localStorage.setItem('navbarTheme', theme);
      }
    });
    return () => unsub();
  }, []);

  const [bannerMessages, setBannerMessages] = useState<{text: string, position?: 'left'|'center'|'right', isSticky?: boolean}[]>([]);

  // Firestore'dan banner mesajlarını dinle
  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'banners'), (snapshot) => {
      if (!snapshot.empty) {
        const items = snapshot.docs
          .map(d => ({ 
            text: d.data().text as string, 
            position: (d.data().position as 'left'|'center'|'right') || 'center',
            isSticky: !!d.data().isSticky,
            order: d.data().order as number ?? 0 
          }))
          .sort((a, b) => a.order - b.order);
        setBannerMessages(items);
      } else {
        setBannerMessages([]);
      }
    }, (err) => {
      console.error("Banner mesajları çekilemedi:", err);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const searchPlaceholders = React.useMemo(() => {
    const cats = Array.from(new Set(products.map(p => p.category))).filter(Boolean) as string[];
    return cats.length > 0 ? cats : ["Saksı", "Ahşap", "Çit"];
  }, [products]);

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
    if (bannerMessages.length === 0) return;
    setBannerIndex(0);
    const interval = setInterval(() => {
      setBannerIndex((prevIndex) => (prevIndex + 1) % bannerMessages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [bannerMessages.length]);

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
        setToastMessage('Ürün favorilere eklendi');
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

  const handleCheckout = () => {
    const phoneNumber = import.meta.env.VITE_WHATSAPP_NUMBER as string;
    let message = "Merhaba! ilen Design mağazanızdan sipariş vermek istiyorum:\n\n";
    cart.forEach((item: CartItem) => {
      message += `- ${item.quantity}x ${item.name} (${(item.price * item.quantity).toLocaleString('tr-TR')} TL)\n`;
    });
    if (totalSavings > 0) {
      message += `\nToplam Kazancım: ${totalSavings.toLocaleString('tr-TR')} TL`;
    }
    message += `\nAra Toplam: ${totalPrice.toLocaleString('tr-TR')} TL\n\nSiparişim için teslimat ve ödeme detayları hakkında görüşebilir miyiz?`;

    const encodedMessage = encodeURIComponent(message);
    const waUrl = `https://wa.me/${phoneNumber}?text=${encodedMessage}`;

    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  return (
    <Router>
      <ScrollToTop />
      <div className="flex flex-col min-h-screen bg-stone-50 dark:bg-stone-900 font-sans text-stone-800 dark:text-stone-100 transition-colors duration-300">
        
        {/* Toast Notification */}
        <AnimatePresence>
          {toastMessage && (
            <motion.div
              initial={{ opacity: 0, y: 50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: 20, x: '-50%' }}
              className="fixed bottom-24 left-1/2 z-[100] bg-stone-900 text-white px-6 py-3 rounded-full shadow-2xl font-medium text-sm flex items-center gap-2"
            >
              <Heart className="w-4 h-4 fill-[#D4AF37] text-[#D4AF37]" />
              {toastMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Header Wrapper */}
        <div className="fixed top-0 left-0 right-0 z-50 w-full">
          {/* Top Banner */}
          {bannerMessages.length > 0 && (
            <div className={`bg-[#0A261D] text-[#D4AF37] text-[9px] sm:text-xs font-bold py-2 px-4 tracking-[0.1em] sm:tracking-[0.2em] relative min-h-[36px] flex items-center leading-tight ${
              bannerMessages[bannerIndex]?.position === 'left' ? 'justify-start text-left' :
              bannerMessages[bannerIndex]?.position === 'right' ? 'justify-end text-right' :
              'justify-center text-center'
            }`}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={bannerIndex}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  transition={{ duration: 0.3 }}
                  className="w-full"
                >
                  {bannerMessages[bannerIndex]?.text}
                </motion.div>
              </AnimatePresence>
            </div>
          )}

          {/* Navigation */}
          <div className={navbarTheme !== 'light' ? "dark" : ""}>
            <nav className={`transition-all duration-300 border-b ${navbarTheme === 'footer' ? 'border-[#D4AF37]/20 dark:border-[#D4AF37]/20' : 'border-stone-200 dark:border-stone-800'} ${
              navbarTheme === 'footer'
                ? (isScrolled ? 'bg-[#0A261D]/95 backdrop-blur-md shadow-sm py-2' : 'bg-[#0A261D] py-4')
                : (isScrolled ? 'bg-white/95 dark:bg-stone-900/95 backdrop-blur-md shadow-sm py-2' : 'bg-white dark:bg-stone-900 py-4')
            }`}>
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between">
              
              <div className="md:hidden w-12 flex justify-start">
                <button 
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="p-2 -ml-2 text-stone-700 dark:text-stone-300 hover:text-[#0A261D] dark:hover:text-[#D4AF37]"
                >
                  <Menu className="w-6 h-6" />
                </button>
              </div>

              <Link to="/" className="flex flex-col items-center justify-center cursor-pointer select-none">
                <span className="font-serif text-[40px] font-medium text-[#c09d2f] italic leading-none mb-0.5">ilen</span>
                <div className="flex items-center w-full my-0.5">
                  <div className="flex-1 h-[1px] bg-[#0A261D]/20 dark:bg-[#D4AF37]/20"></div>
                  <div className="w-1.5 h-1.5 bg-[#c09d2f] rotate-45 mx-1"></div>
                  <div className="flex-1 h-[1px] bg-[#0A261D]/20 dark:bg-[#D4AF37]/20"></div>
                </div>
                <span className="font-sans text-[13px] tracking-[0.5em] font-medium text-[#c09d2f] dark:text-[#c09d2f] uppercase pt-0.5 pl-[1em]">DESIGN</span>
              </Link>

            <NavLinks 
              categories={Array.from(new Set(products.map((p: Product) => p.category))).filter(Boolean).sort() as string[]} 
              navbarTheme={navbarTheme} 
              isScrolled={isScrolled} 
            />
            
            <div className="flex items-center justify-end flex-1 md:flex-none gap-2">
              <div className="relative flex items-center">
                <AnimatePresence>
                  {isSearchOpen && (
                    <motion.div
                      initial={{ width: 0, opacity: 0 }}
                      animate={{ width: isMobileMenuOpen ? 140 : 200, opacity: 1 }}
                      exit={{ width: 0, opacity: 0 }}
                      className="overflow-hidden mr-2 relative flex items-center"
                    >
                      <input
                        autoFocus
                        type="text"
                        placeholder={placeholderText}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-stone-100 border border-[#D4AF37] rounded-full py-2 pl-4 pr-10 text-sm focus:outline-none transition-all"
                      />
                      {searchQuery && (
                        <button 
                          onClick={() => setSearchQuery("")}
                          className="absolute right-3 p-1 text-stone-400 hover:text-stone-900"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
                
                <button 
                  onClick={() => setIsSearchOpen(!isSearchOpen)}
                  className={`p-2 rounded-full transition-colors ${isSearchOpen ? 'bg-[#0A261D] text-white' : 'text-stone-700 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-stone-800'}`}
                >
                  <Search className="w-5 h-5" />
                </button>

                {/* Inline Search Results Dropdown */}
                <AnimatePresence>
                  {isSearchOpen && searchQuery.trim() !== "" && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute top-full right-0 mt-2 w-[300px] md:w-[400px] bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-100 dark:border-stone-800 overflow-hidden z-50 transition-colors duration-300"
                    >
                      <div className="p-2 max-h-[400px] overflow-y-auto">
                        {products
                          .filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.category?.toLowerCase().includes(searchQuery.toLowerCase()))
                          .slice(0, 5)
                          .map(product => (
                            <Link 
                              key={product.id}
                              to={`/urun/${product.id}`}
                              onClick={() => { setIsSearchOpen(false); setSearchQuery(""); }}
                              className="flex items-center gap-3 p-2 rounded-xl hover:bg-stone-50 dark:hover:bg-stone-800 transition-colors group"
                            >
                              <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0">
                                <img src={product.imageUrl} alt={product.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              </div>
                              <div className="flex-1 min-w-0">
                                <h4 className="font-bold text-stone-900 dark:text-stone-100 text-sm truncate">{product.name}</h4>
                                <div className="flex justify-between items-center">
                                  <p className="text-[10px] text-stone-500 dark:text-stone-400 uppercase tracking-wider">{product.category}</p>
                                  <p className="text-xs font-bold text-[#D4AF37]">{product.price.toLocaleString('tr-TR')} TL</p>
                                </div>
                              </div>
                            </Link>
                          ))}
                        {products.filter(p => p.name?.toLowerCase().includes(searchQuery.toLowerCase()) || p.category?.toLowerCase().includes(searchQuery.toLowerCase())).length === 0 && (
                          <div className="py-8 text-center text-stone-400 dark:text-stone-500 text-sm">
                            Sonuç bulunamadı.
                          </div>
                        )}
                      </div>
                      <div className="bg-stone-50 dark:bg-stone-800/50 p-2 border-t border-stone-100 dark:border-stone-800 text-center transition-colors duration-300">
                        <Link to="/urunler" onClick={() => setIsSearchOpen(false)} className="text-[10px] font-bold text-stone-500 dark:text-stone-400 hover:text-[#0A261D] dark:hover:text-[#D4AF37] uppercase tracking-widest transition-colors">
                          Tüm Ürünleri Gör
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Theme Toggle Button */}
              <ThemeToggleButton />

              <Link to="/favoriler" className="p-2 text-stone-700 dark:text-stone-300 hover:text-[#c09d2f] transition-colors relative">
                <Heart className={`w-5 h-5 transition-colors ${favorites.length > 0 ? 'fill-[#D4AF37] text-[#D4AF37]' : ''}`} />
                {favorites.length > 0 && (
                  <span className="absolute -top-1 -right-1 bg-[#D4AF37] text-[#0A261D] text-[9px] font-black rounded-full w-4 h-4 flex items-center justify-center border-2 border-white">
                    {favorites.length}
                  </span>
                )}
              </Link>

              <Link
                to="/urunler?kategori=indirimli"
                className="relative hidden lg:flex items-center gap-1.5 px-5 py-2 rounded-full font-extrabold text-xs uppercase tracking-wider transition-all duration-300 bg-gradient-to-r from-[#D4AF37] to-[#e6c13e] text-white shadow-[0_0_10px_rgba(212,175,55,0.8)] hover:shadow-[0_0_20px_rgba(212,175,55,1)] hover:-translate-y-0.5 hover:scale-105 group border border-[#F1D570] overflow-hidden"
              >
                <span className="absolute top-0 -left-[100%] w-full h-full block bg-gradient-to-r from-transparent via-white/60 to-transparent skew-x-12 animate-[sweep_3s_infinite_ease-in-out] z-0"></span>
                <Tag className="w-4 h-4 relative z-10" />
                <span className="relative z-10 drop-shadow-md">FIRSATLAR</span>
              </Link>

              <button
                onClick={() => setIsCartOpen(true)}
                className="p-2 -mr-2 md:mr-0 relative flex items-center justify-center text-stone-700 dark:text-stone-300 hover:text-[#0A261D] dark:hover:text-[#D4AF37] transition duration-200"
              >
                <ShoppingBag className="w-6 h-6" />
                {totalItems > 0 && (
                  <span className="absolute top-0 right-0 bg-[#D4AF37] text-[#0A261D] text-[10px] font-black rounded-full w-[18px] h-[18px] flex items-center justify-center transform translate-x-1 -translate-y-1 shadow-md border-2 border-white">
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
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-stone-900/60 z-50 backdrop-blur-sm md:hidden"
              />
              <motion.div
                initial={{ x: "-100%" }}
                animate={{ x: 0 }}
                exit={{ x: "-100%" }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className="fixed inset-y-0 left-0 w-[280px] bg-white dark:bg-stone-900 z-50 shadow-2xl flex flex-col md:hidden transition-colors duration-300"
              >
                <div className="p-6 border-b border-stone-100 dark:border-stone-800 flex justify-between items-center bg-stone-50 dark:bg-stone-900/50">
                  <div className="flex flex-col items-center w-full">
                    <span className="font-serif text-[24px] font-medium text-[#c09d2f] italic leading-none mb-1">ilen</span>
                    <div className="flex items-center w-full my-0.5">
                      <div className="flex-1 h-[1px] bg-[#0A261D]/20 dark:bg-[#D4AF37]/20"></div>
                      <div className="w-1 h-1 bg-[#c09d2f] rotate-45 mx-0.5"></div>
                      <div className="flex-1 h-[1px] bg-[#0A261D]/20 dark:bg-[#D4AF37]/20"></div>
                    </div>
                    <span className="font-sans text-[8px] tracking-[0.4em] font-medium text-[#0A261D] dark:text-[#D4AF37] uppercase pt-0.5 pl-[0.4em]">DESIGN</span>
                  </div>
                  <button onClick={() => setIsMobileMenuOpen(false)} className="p-2 text-stone-400 hover:text-stone-800 dark:hover:text-stone-200 rounded-full hover:bg-stone-200 dark:hover:bg-stone-800 transition-colors">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                <div className="flex flex-col p-6 gap-6 font-medium text-stone-700 dark:text-stone-300 text-lg">
                  <MobileNavLinks onClose={() => setIsMobileMenuOpen(false)} categories={Array.from(new Set(products.map((p: Product) => p.category))).filter(Boolean).sort() as string[]} />
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Dynamic Pages */}
        <div className="flex-1">
          <React.Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-[#D4AF37] border-t-transparent rounded-full animate-spin"></div></div>}>
            <Routes>
              <Route path="/" element={<Home products={products} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/urun/:id" element={<ProductDetail products={products} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/urunler" element={<ProductsPage products={products} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/calismalarimiz" element={<Portfolio />} />
              <Route path="/hakkimizda" element={<About />} />
              <Route path="/iletisim" element={<Contact />} />
              <Route path="/favoriler" element={<FavoritesPage products={products} addToCart={addToCart} favorites={favorites} toggleFavorite={toggleFavorite} />} />
              <Route path="/admin" element={<AdminPanel />} />
              <Route path="/cerez-politikasi" element={<CookiePolicy />} />
            </Routes>
          </React.Suspense>
        </div>

        {/* Floating WhatsApp Button */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-2"
        >
          <motion.a
            href={`https://wa.me/${import.meta.env.VITE_WHATSAPP_NUMBER}?text=Merhaba!%20Sitenizden%20bilgi%20almak%20istiyorum.`}
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            className="relative group flex items-center gap-3 bg-[#25D366] text-white p-3.5 rounded-full shadow-2xl hover:bg-[#20b958] transition-all duration-300"
          >
            {/* Tooltip */}
            <span className="max-w-0 overflow-hidden group-hover:max-w-xs transition-all duration-500 ease-in-out whitespace-nowrap font-bold text-sm">
              Sipariş ve bilgi için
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
            <span className="absolute inset-0 rounded-full bg-[#25D366] -z-10 animate-ping opacity-25"></span>
          </motion.a>
        </motion.div>

        {/* Global Footer */}
        <footer className="bg-[#0A261D] text-stone-400 py-16 mt-auto border-t-[8px] border-[#D4AF37]">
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
                <p className="text-[#D4AF37] font-serif italic mb-4">"Doğal Dokunuş, Özgün Tasarım"</p>
                <p className="text-sm leading-relaxed text-stone-300/80 max-w-xs">
                  Doğallığın ve tasarımın buluştuğu nokta. Yaşam alanlarınıza estetik, dayanıklılık ve doğallığı bir arada sunuyoruz.
                </p>
              </div>

              <div className="flex flex-col items-center md:items-start w-full">
                 <h3 className="font-sans text-white font-bold tracking-widest text-xs mb-6">HIZLI MENÜ</h3>
                 <div className="flex flex-col gap-3 font-medium text-sm text-center md:text-left w-full md:w-fit">
                   <Link to="/" className="hover:text-[#D4AF37] transition-colors">Ana Sayfa</Link>
                   <Link to="/calismalarimiz" className="hover:text-[#D4AF37] transition-colors">Önceki Çalışmalarımız</Link>
                   <Link to="/hakkimizda" className="hover:text-[#D4AF37] transition-colors">Hakkımızda</Link>
                   <Link to="/iletisim" className="hover:text-[#D4AF37] transition-colors">İletişim</Link>
                 </div>
              </div>

              <div className="flex flex-col items-center md:items-start w-full">
                 <h3 className="font-sans text-white font-bold tracking-widest text-xs mb-6">İLETİŞİM BİLGİLERİ</h3>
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
              <span className="mb-4 md:mb-0">&copy; 2026 ilen Design. Tüm hakları saklıdır.</span>
              <div className="flex gap-4">
                <Link to="/cerez-politikasi" className="hover:text-stone-300 transition-colors">Kullanım Şartları</Link>
                <Link to="/cerez-politikasi" className="hover:text-stone-300 transition-colors">Çerez Politikası</Link>
              </div>
            </div>
          </div>
        </footer>

        {/* Cart Sidebar */}
        <AnimatePresence>
          {isCartOpen && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCartOpen(false)}
                className="fixed inset-0 bg-stone-900/60 z-50 backdrop-blur-sm"
              />
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", bounce: 0, duration: 0.4 }}
                className="fixed inset-y-0 right-0 w-full max-w-md bg-white dark:bg-stone-900 z-50 shadow-2xl flex flex-col transition-colors duration-300"
              >
                <div className="px-6 py-5 border-b border-stone-100 dark:border-stone-800 flex items-center justify-between">
                  <h2 className="font-sans font-bold text-xl text-stone-900 dark:text-stone-100 flex items-center gap-2">
                    Sepetiniz <span className="text-stone-500 dark:text-stone-400 text-base font-normal">({totalItems} Ürün)</span>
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
                      <p className="text-lg mb-2 text-stone-600 dark:text-stone-400 font-medium">Sepetiniz şu an boş.</p>
                      <p className="text-sm text-stone-500 dark:text-stone-500">Doğal tasarımlarımızı hemen keşfedin.</p>
                      <button
                        onClick={() => setIsCartOpen(false)}
                        className="mt-6 text-[#0A261D] dark:text-[#D4AF37] font-medium hover:text-[#c09d2f] underline underline-offset-4 transition-colors"
                      >
                        Alışverişe Devam Et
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
                        <span className="text-green-600 dark:text-green-500 font-medium text-sm">Sepetteki Kazancınız</span>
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
                      WhatsApp İle Sipariş Ver
                    </button>
                  </div>
                )}
              </motion.div>
            </>
          )}
        </AnimatePresence>
        
        {/* Cookie Consent Banner */}
        <CookieConsent />
      </div>
    </Router>
  );
}
