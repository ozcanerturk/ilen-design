import type { ReactNode } from 'react';
import { Link } from '@/src/lib/navigation';
import { Tag } from '../ui/InlineIcons';
import { requestProductsScrollTop } from '../../utils/productsScroll';

interface DealButtonProps {
  to: string;
  label: string;
  mobileLabel?: string;
  icon?: ReactNode;
  className?: string;
}

export function DealButton({ to, label, mobileLabel, icon, className = '' }: DealButtonProps) {
  // FIRSATLAR /urunler/indirimli'ye gider. Kalici urun listesi (urunler/layout.tsx)
  // zaten bir /urunler sayfasindayken REMOUNT OLMAZ; mount'taki scroll-to-top
  // tetiklenmez ve kullanici asagida kalir. Hedef bir urunler sayfasiysa en uste alir.
  const handleClick = () => {
    if (to.startsWith('/urunler')) requestProductsScrollTop(to);
  };

  return (
    <Link
      to={to}
      // scroll={false}: hedef /urunler* ise Next App Router'in kendi scroll geri
      // yuklemesini kapat; scroll'u tek basina requestProductsScrollTop yonetsin.
      // Aksi halde Next'in restorasyonu manuel scroll'umuzla yarisip "footer -> en
      // ust -> footer" ziplamasi yaratiyordu. /urunler disi hedeflerde Next normal
      // davranir (en uste kaydirir).
      scroll={to.startsWith('/urunler') ? false : undefined}
      onClick={handleClick}
      className={`relative group items-center justify-center px-1 transition-transform hover:scale-[1.045] ${className || 'inline-flex'}`}
      aria-label={label}
    >
      <span className="absolute inset-x-2 -inset-y-1 rounded-full bg-[#D4AF37]/10 blur-md transition-all duration-500 group-hover:bg-[#D4AF37]/16" />

      <span className="deal-button-ring relative inline-flex overflow-hidden rounded-full p-[1.5px] shadow-[0_7px_18px_rgba(212,175,55,0.14)]">
        <span
          aria-hidden="true"
          className="deal-button-conic pointer-events-none absolute -inset-[90%] bg-[conic-gradient(from_0deg,transparent_0deg,transparent_60deg,rgba(255,255,255,0.95)_88deg,#F4D35E_112deg,#D4AF37_136deg,transparent_176deg,transparent_245deg,rgba(255,255,255,0.82)_282deg,#D4AF37_306deg,transparent_342deg)] opacity-95"
          style={{ animation: 'deal-button-conic-spin 3s linear infinite' }}
        />

        <span className="deal-button-pill relative inline-flex h-10 min-w-[90px] items-center justify-center overflow-hidden rounded-full border border-[#E6C75C]/70 bg-white px-2 shadow-[0_6px_16px_rgba(212,175,55,0.14),0_1px_4px_rgba(212,175,55,0.10),inset_0_1px_0_rgba(255,255,255,0.95)] transition-all duration-300 group-hover:border-[#D4AF37]/80 group-hover:shadow-[0_8px_18px_rgba(212,175,55,0.18),0_1px_5px_rgba(212,175,55,0.12),inset_0_1px_0_rgba(255,255,255,0.98)] md:h-9 md:min-w-[138px] md:px-3">
          <span className="deal-button-pill-underline pointer-events-none absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent via-[#D4AF37]/65 to-transparent" />
          <span className="deal-button-pill-fill pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white via-white to-[#fffaf0]" />
          <span className="deal-button-shine pointer-events-none absolute inset-y-0 left-0 z-20 w-12 opacity-0" />

          <span className="relative z-10 flex items-center gap-1.5 md:gap-2">
            <span
              className="deal-button-icon inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center text-[#D4AF37] drop-shadow-[0_0_3px_rgba(212,175,55,0.42)] md:h-4 md:w-4"
              style={{ animation: 'deal-button-icon-pulse 2s ease-in-out infinite' }}
            >
              {icon ? icon : <Tag className="h-3 w-3 md:h-3.5 md:w-3.5" strokeWidth={2.2} />}
            </span>

            <span className="bg-gradient-to-r from-[#D4AF37] via-[#e2c14c] to-[#D4AF37] bg-clip-text text-[11px] font-bold uppercase tracking-[0.14em] text-transparent md:text-[12.5px] md:tracking-[0.2em]">
              {mobileLabel ? (
                <>
                  <span className="sm:hidden">{mobileLabel}</span>
                  <span className="hidden sm:inline">{label}</span>
                </>
              ) : (
                label
              )}
            </span>
          </span>
        </span>
      </span>
    </Link>
  );
}
