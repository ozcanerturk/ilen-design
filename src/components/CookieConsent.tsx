import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Info } from 'lucide-react';
import { readLocalStorage, writeLocalStorageIfChanged } from '../utils/localStorage';

const COOKIE_CONSENT_KEY = 'cookie-consent';

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = readLocalStorage(COOKIE_CONSENT_KEY);
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  const handleAccept = () => {
    writeLocalStorageIfChanged(COOKIE_CONSENT_KEY, 'accepted');
    setIsVisible(false);
  };

  const handleDecline = () => {
    writeLocalStorageIfChanged(COOKIE_CONSENT_KEY, 'declined');
    setIsVisible(false);
  };

  return (
    <>
      {isVisible && (
        <div className="fixed bottom-4 left-0 right-0 z-[100] px-3 pointer-events-none md:bottom-5">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl border border-stone-200 bg-white/95 p-4 shadow-2xl shadow-stone-950/10 backdrop-blur-md pointer-events-auto md:flex-row md:items-center md:gap-5 md:p-5">
            <div className="flex flex-1 items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#c09d2f]" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-5 text-stone-900 md:text-base">Çerez (Cookie) Kullanımı</h3>
                <p className="mt-1 text-xs leading-5 text-stone-600 md:text-sm">
                  Sitemizin düzgün çalışması ve tercihlerinizi hatırlamak için çerezler kullanıyoruz. Detaylı bilgi için{' '}
                  <Link to="/cerez-politikasi" className="font-medium text-[#c09d2f] hover:underline">
                    Çerez Politikamızı
                  </Link>
                  {' '}inceleyebilirsiniz.
                </p>
              </div>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 md:w-auto md:min-w-[260px] md:shrink-0">
              <button
                onClick={handleDecline}
                className="h-10 rounded-xl bg-stone-100 px-4 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-200 md:text-sm"
              >
                Sadece Zorunlular
              </button>
              <button
                onClick={handleAccept}
                className="h-10 rounded-xl bg-[#0a261d] px-4 text-xs font-bold text-white shadow-lg transition-colors hover:bg-[#0f382a] md:text-sm"
              >
                Tümünü Kabul Et
              </button>
            </div>

            {/* Kullanıcı seçim yapmadan banner kapanmaz; kapatma butonu bilinçli olarak yok. */}
          </div>
        </div>
      )}
    </>
  );
}
