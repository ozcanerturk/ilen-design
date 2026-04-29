import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Check if user has already made a choice
    const consent = localStorage.getItem('cookie-consent');
    if (!consent) {
      // Small delay for better UX
      const timer = setTimeout(() => setIsVisible(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAccept = () => {
    localStorage.setItem('cookie-consent', 'accepted');
    setIsVisible(false);
    // You can initialize analytics here if needed
  };

  const handleDecline = () => {
    localStorage.setItem('cookie-consent', 'declined');
    setIsVisible(false);
    // Disable non-essential cookies/analytics here
  };

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ y: 100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 100, opacity: 0 }}
          transition={{ type: "spring", bounce: 0, duration: 0.6 }}
          className="fixed bottom-0 left-0 right-0 z-[100] p-4 pointer-events-none"
        >
          <div className="max-w-5xl mx-auto bg-white/95 dark:bg-stone-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-stone-200 dark:border-stone-700 p-6 pointer-events-auto flex flex-col md:flex-row items-center gap-6">
            
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Info className="w-5 h-5 text-[#c09d2f]" />
                <h3 className="font-bold text-stone-900 dark:text-stone-100">Çerez (Cookie) Kullanımı</h3>
              </div>
              <p className="text-sm text-stone-600 dark:text-stone-400 leading-relaxed">
                Sizlere daha iyi bir alışveriş deneyimi sunabilmek, sitemizin düzgün çalışmasını sağlamak ve tercihlerinizi (sepet, favoriler) hatırlamak için çerezler ve benzeri teknolojiler kullanıyoruz. Detaylı bilgi için{' '}
                <Link to="/cerez-politikasi" className="text-[#c09d2f] hover:underline font-medium">
                  Çerez Politikamızı
                </Link>
                {' '}inceleyebilirsiniz.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
              <button
                onClick={handleDecline}
                className="px-6 py-2.5 rounded-xl text-sm font-medium text-stone-600 dark:text-stone-300 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 transition-colors w-full sm:w-auto text-center"
              >
                Sadece Zorunlular
              </button>
              <button
                onClick={handleAccept}
                className="px-6 py-2.5 rounded-xl text-sm font-bold text-white bg-[#0A261D] hover:bg-[#0f382a] dark:bg-[#D4AF37] dark:hover:bg-[#e6c13e] dark:text-stone-900 transition-colors w-full sm:w-auto text-center shadow-lg"
              >
                Tümünü Kabul Et
              </button>
            </div>

            {/* F-10 FIX: X butonu kaldırıldı.
                KVKK/GDPR: Kullanıcı seçim yapmadan modal'ı kapatamaz.
                Kapatma butonu geçersiz rıza sayılır. */}
          </div>

        </motion.div>
      )}
    </AnimatePresence>
  );
}
