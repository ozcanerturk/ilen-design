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
                  Sepet, favoriler, tema tercihi ve güvenlik doğrulamaları için zorunlu depolama ve teknik servisler kullanılır. Kabul ederseniz anonim trafik ölçümü yapılır; reddederseniz analitik yüklenmez. Detaylar için{' '}
                  <Link to="/cerez-politikasi" className="cursor-pointer font-medium text-[#937200] transition-colors hover:text-[#806000] hover:underline">
                    Çerez Politikamızı
                  </Link>
                  {' '}inceleyebilir veya{' '}
                  <button
                    type="button"
                    onClick={() => handleConsentChoice(COOKIE_CONSENT_REJECTED_VALUE)}
                    className="inline cursor-pointer rounded-sm border-0 bg-transparent p-0 align-baseline font-medium text-[#937200] underline-offset-2 transition-colors hover:text-[#806000] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37]/45"
                  >
                    Reddet
                  </button>
                  {' '}seçeneğini kullanabilirsiniz.
                </p>
              </div>
            </div>

            <div className="grid w-full gap-2 md:w-auto md:min-w-[190px] md:shrink-0">
              <button
                type="button"
                onClick={() => handleConsentChoice(COOKIE_CONSENT_ACCEPTED_VALUE)}
                className="h-10 cursor-pointer rounded-xl bg-[#0a261d] px-4 text-xs font-bold text-white shadow-lg transition-colors hover:bg-[#0f382a] md:text-sm"
              >
                Kabul Et
              </button>
              <button
                type="button"
                onClick={() => handleConsentChoice(COOKIE_CONSENT_REJECTED_VALUE)}
                className="min-h-8 cursor-pointer rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[10px] font-semibold leading-tight text-stone-600 transition-colors hover:border-stone-300 hover:bg-stone-50 hover:text-stone-800 md:text-[11px]"
              >
                Zorunlu Olanları Kabul Et
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
