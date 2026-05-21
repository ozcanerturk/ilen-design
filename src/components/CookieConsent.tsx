import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Info } from './ui/InlineIcons';
import { COOKIE_CONSENT_KEY, COOKIE_CONSENT_ACCEPTED_VALUE, COOKIE_CONSENT_REJECTED_VALUE } from '../constants/storage';
import { readLocalStorage, writeLocalStorageIfChanged } from '../utils/localStorage';
import { initAnalytics } from '../services/analytics';

export default function CookieConsent() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = readLocalStorage(COOKIE_CONSENT_KEY);
    if (!consent) {
      setIsVisible(true);
    }
  }, []);

  const handleConsentChoice = (value: string) => {
    writeLocalStorageIfChanged(COOKIE_CONSENT_KEY, value);
    setIsVisible(false);
    if (value === COOKIE_CONSENT_ACCEPTED_VALUE) {
      void initAnalytics();
    }
  };

  return (
    <>
      {isVisible && (
        <div className="fixed bottom-4 left-0 right-0 z-[100] px-3 pointer-events-none md:bottom-5">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 rounded-2xl border border-stone-200 bg-white/95 p-4 shadow-2xl shadow-stone-950/10 backdrop-blur-md pointer-events-auto md:flex-row md:items-center md:gap-5 md:p-5">
            <div className="flex flex-1 items-start gap-3">
              <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#c09d2f]" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold leading-5 text-stone-900 md:text-base">Çerez ve Depolama Tercihi</h3>
                <p className="mt-1 text-xs leading-5 text-stone-600 md:text-sm">
                  Sepet, favoriler ve tema tercihi gibi site işlevleri için yerel depolama; iletişim formu güvenliği ve Firebase App Check doğrulamaları için teknik üçüncü taraf servisler kullanılır. Kabul ederseniz site kullanımını anlamak için Google Analytics ile anonim trafik ölçümü de yapılır; reddederseniz analitik yüklenmez. Detaylı bilgi için{' '}
                  <Link to="/cerez-politikasi" className="font-medium text-[#c09d2f] hover:underline">
                    Çerez Politikamızı
                  </Link>
                  {' '}inceleyebilirsiniz.
                </p>
              </div>
            </div>

            <div className="grid w-full gap-2 md:w-auto md:min-w-[190px] md:shrink-0">
              <button
                type="button"
                onClick={() => handleConsentChoice(COOKIE_CONSENT_ACCEPTED_VALUE)}
                className="h-10 rounded-xl bg-[#0a261d] px-4 text-xs font-bold text-white shadow-lg transition-colors hover:bg-[#0f382a] md:text-sm"
              >
                Kabul Et
              </button>
              <button
                type="button"
                onClick={() => handleConsentChoice(COOKIE_CONSENT_REJECTED_VALUE)}
                className="h-10 rounded-xl border border-stone-300 bg-white px-4 text-xs font-bold text-stone-700 transition-colors hover:bg-stone-50 md:text-sm"
              >
                Reddet
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
