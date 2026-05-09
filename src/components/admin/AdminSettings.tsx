import React, { useState } from 'react';
import { ShieldCheck, UserMinus, UserPlus } from 'lucide-react';
import { grantAdminClaim, revokeAdminClaim } from '../../services/adminClaims';
import { showAdminToast } from '../ui/AdminToast';

const UID_REGEX = /^[a-zA-Z0-9]{1,128}$/;

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : 'Bilinmeyen bir hata oluştu.';

export default function AdminSettings() {
  const [adminUid, setAdminUid] = useState('');
  const [adminClaimAction, setAdminClaimAction] = useState<'grant' | 'revoke' | null>(null);

  const handleAdminClaimSubmit = async (action: 'grant' | 'revoke') => {
    const uid = adminUid.trim();
    if (!UID_REGEX.test(uid)) {
      showAdminToast('Geçerli bir Firebase UID girin. UID 1-128 alfanümerik karakter olmalıdır.', 'warning');
      return;
    }

    setAdminClaimAction(action);

    try {
      const response = action === 'grant'
        ? await grantAdminClaim(uid)
        : await revokeAdminClaim(uid);

      showAdminToast(response.message || 'Admin yetkisi güncellendi.', 'success');
      setAdminUid('');
    } catch (error) {
      showAdminToast(`Admin yetkisi güncellenemedi: ${getErrorMessage(error)}`, 'error');
    } finally {
      setAdminClaimAction(null);
    }
  };

  return (
    <div className="mb-6 grid gap-4 md:grid-cols-[minmax(320px,0.9fr)_minmax(0,1.1fr)]">
      <form
        className="rounded-xl border border-stone-100 bg-white p-6 shadow-sm"
        onSubmit={(event) => {
          event.preventDefault();
          void handleAdminClaimSubmit('grant');
        }}
      >
        <div className="mb-4 flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-sm font-bold text-stone-900">Admin Yetkisi</h2>
            <p className="mt-1 text-xs leading-5 text-stone-500">
              Firebase UID ile admin yetkisi verin veya kaldırın. Kendi yetkinizi kaldırma isteği backend tarafından reddedilir.
            </p>
          </div>
        </div>

        <label htmlFor="admin-claim-uid" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-stone-500">
          Firebase UID
        </label>
        <input
          id="admin-claim-uid"
          type="text"
          value={adminUid}
          onChange={(event) => setAdminUid(event.target.value)}
          placeholder="Kullanıcı UID"
          autoComplete="off"
          spellCheck={false}
          className="block h-11 w-full rounded-lg border border-stone-200 bg-stone-50 px-3 text-sm font-medium text-stone-900 outline-none transition-colors focus:border-[#D4AF37] focus:bg-white"
        />

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <button
            type="submit"
            disabled={adminClaimAction !== null}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#0A261D] px-3 text-sm font-bold text-white transition-colors hover:bg-[#12382c] disabled:cursor-wait disabled:opacity-60"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {adminClaimAction === 'grant' ? 'Veriliyor...' : 'Yetki Ver'}
          </button>
          <button
            type="button"
            disabled={adminClaimAction !== null}
            onClick={() => {
              void handleAdminClaimSubmit('revoke');
            }}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-sm font-bold text-red-700 transition-colors hover:bg-red-100 disabled:cursor-wait disabled:opacity-60"
          >
            <UserMinus className="h-4 w-4" aria-hidden="true" />
            {adminClaimAction === 'revoke' ? 'Kaldırılıyor...' : 'Yetkiyi Kaldır'}
          </button>
        </div>
      </form>
    </div>
  );
}
