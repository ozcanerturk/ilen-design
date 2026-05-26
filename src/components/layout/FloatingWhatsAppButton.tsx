import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { useModalAccessibility } from '../../hooks/useModalAccessibility';
import { getWhatsAppHref, showWhatsAppUnavailableMessage, trimWhatsAppMessageToHrefLimit } from '../../utils/whatsapp';

const WHATSAPP_QUICK_OPTIONS = [
  {
    label: 'Ürünleriniz hakkında bilgi almak istiyorum.',
    message: 'Merhabalar, ürünleriniz hakkında bilgi almak istiyorum.',
  },
  {
    label: 'Özel ölçü tasarım yaptırmak istiyorum.',
    message: 'Merhaba, özel ölçü tasarım yaptırmak istiyorum. Yardımcı olabilir misiniz?',
  },
  {
    label: 'Siparişim hakkında destek almak istiyorum.',
    message: 'Merhaba, siparişim hakkında destek almak istiyorum. Yardımcı olabilir misiniz?',
  },
] as const;

export function FloatingWhatsAppButton() {
  const [isOpen, setIsOpen] = useState(false);
  const [customMessage, setCustomMessage] = useState('');
  const containerRef = useRef<HTMLDivElement | null>(null);
  const panelId = useId();
  const customMessageId = useId();

  const defaultWhatsAppHref = getWhatsAppHref('Merhaba! Sitenizden bilgi almak istiyorum.');
  const customMessageText = customMessage.trim();
  const customWhatsAppHref = customMessageText ? getWhatsAppHref(customMessageText) : null;
  const quickOptions = useMemo(
    () =>
      WHATSAPP_QUICK_OPTIONS.map((option) => ({
        ...option,
        href: getWhatsAppHref(option.message),
      })),
    [],
  );
  const panelRef = useModalAccessibility<HTMLDivElement>({
    enabled: isOpen && Boolean(defaultWhatsAppHref),
    onClose: () => setIsOpen(false),
  });

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  return (
    <div ref={containerRef} className="fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6">
      {isOpen && defaultWhatsAppHref && (
        <div
          ref={panelRef}
          id={panelId}
          role="dialog"
          aria-label="WhatsApp hızlı mesaj seçenekleri"
          className="whatsapp-chat-panel mb-1.5 w-[min(calc(100vw-1rem),18.5rem)] overflow-hidden rounded-xl border-0 bg-white shadow-2xl shadow-emerald-950/20 sm:mb-2 sm:w-[21rem] sm:rounded-2xl"
        >
          <div className="whatsapp-chat-header border-b border-emerald-50 bg-emerald-950 px-3 py-2.5 text-white sm:px-4 sm:py-3">
            <p className="text-sm font-semibold">Size nasıl yardımcı olalım?</p>
            <p className="mt-1 text-xs text-emerald-100">Dilediğiniz soruyu yazabilir ya da hazır konulardan birini seçebilirsiniz.</p>
          </div>

          <div className="whatsapp-chat-body space-y-1.5 p-2.5 sm:space-y-2 sm:p-3">
            {quickOptions.map((option) => (
              <a
                key={option.label}
                href={option.href ?? undefined}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(event) => {
                  if (!option.href) {
                    event.preventDefault();
                    showWhatsAppUnavailableMessage();
                    return;
                  }

                  setIsOpen(false);
                }}
                className="whatsapp-chat-option block cursor-pointer rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-2.5 text-[13px] font-semibold leading-snug text-stone-800 transition-all hover:border-emerald-200 hover:bg-emerald-50 hover:opacity-80 focus:outline-none focus:ring-2 focus:ring-[#D4AF37]/45 focus:ring-offset-0 sm:rounded-xl sm:px-3 sm:py-3 sm:text-sm"
              >
                {option.label}
              </a>
            ))}

            <div className="whatsapp-chat-custom border-t border-stone-100 pt-2.5 sm:pt-3">
              <label htmlFor={customMessageId} className="mb-1.5 block text-xs font-semibold text-stone-600">
                Kendi mesajınız
              </label>
              <textarea
                id={customMessageId}
                value={customMessage}
                onChange={(event) => setCustomMessage(trimWhatsAppMessageToHrefLimit(event.target.value))}
                rows={3}
                maxLength={500}
                placeholder="Merhaba, bilgi almak istediğim bir konu var..."
                className="whatsapp-chat-textarea w-full resize-none rounded-lg border border-stone-200 bg-white px-2.5 py-2 text-[13px] text-stone-800 caret-stone-900 outline-none transition-colors placeholder:text-stone-400 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-100 sm:rounded-xl sm:px-3 sm:text-sm"
              />
              <a
                href={customWhatsAppHref ?? undefined}
                target={customWhatsAppHref ? '_blank' : undefined}
                rel="noopener noreferrer"
                aria-disabled={!customWhatsAppHref}
                onClick={(event) => {
                  if (!customWhatsAppHref) {
                    event.preventDefault();
                    return;
                  }

                  setIsOpen(false);
                  setCustomMessage('');
                }}
                className={`whatsapp-chat-submit mt-2 block rounded-xl px-3 py-2.5 text-center text-sm font-bold transition-all focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 ${
                  customWhatsAppHref
                    ? 'cursor-pointer bg-[#25D366] text-white hover:bg-[#20b958] hover:opacity-80'
                    : 'cursor-not-allowed bg-stone-200 text-stone-500'
                }`}
              >
                WhatsApp'tan gönder
              </a>
            </div>
          </div>
        </div>
      )}

      {!isOpen && (
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={defaultWhatsAppHref ? panelId : undefined}
          onClick={(event) => {
            event.preventDefault();
            if (!defaultWhatsAppHref) {
              showWhatsAppUnavailableMessage();
              return;
            }

            setIsOpen((current) => !current);
          }}
          className={`relative group flex h-[60px] items-center rounded-full px-[16px] text-white shadow-xl transition-all duration-300 hover:shadow-lg active:scale-95 ${
            defaultWhatsAppHref ? 'cursor-pointer bg-[#25D366] hover:scale-105 hover:bg-[#20b958]' : 'cursor-not-allowed bg-stone-400'
          }`}
        >
          <span className="max-w-0 overflow-hidden opacity-0 transition-all duration-500 ease-in-out whitespace-nowrap font-bold text-base group-hover:max-w-xs group-hover:opacity-100 group-hover:mr-3">
            Sipariş ve Bilgi İçin
          </span>

          <svg
            viewBox="0 0 24 24"
            className="w-8 h-8 fill-current"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>

          {defaultWhatsAppHref && (
            <span className="pointer-events-none absolute inset-0 -z-10 rounded-full bg-[#25D366] opacity-50 animate-[ping_2s_cubic-bezier(0,0,0.2,1)_infinite]"></span>
          )}
        </button>
      )}
    </div>
  );
}
