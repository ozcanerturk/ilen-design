import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronUp, Download, Loader2, ShieldAlert, Trash2, X } from 'lucide-react';
import {
  FACTORY_RESET_CONFIRM_TEXT,
  downloadFirestoreBackup,
  reauthenticateAdmin,
  runFactoryReset,
} from '../../services/factoryReset';

type Stage = 'idle' | 'understand' | 'confirm-text' | 'reauth' | 'running' | 'success' | 'error';

type StepStatus = 'pending' | 'active' | 'done' | 'error';

interface RunStep {
  key: string;
  label: string;
  status: StepStatus;
  detail?: string;
}

const INITIAL_STEPS: RunStep[] = [
  { key: 'backup', label: 'Yedek aliniyor (JSON indir)', status: 'pending' },
  { key: 'firestore', label: 'Firestore koleksiyonlari siliniyor', status: 'pending' },
  { key: 'r2', label: 'Cloudflare R2 gorselleri siliniyor', status: 'pending' },
  { key: 'audit', label: 'Audit log yaziliyor', status: 'pending' },
];

const StepRow = ({ step }: { step: RunStep }) => {
  const iconClass =
    step.status === 'done'
      ? 'text-emerald-600'
      : step.status === 'active'
        ? 'text-amber-600 animate-spin'
        : step.status === 'error'
          ? 'text-red-600'
          : 'text-stone-300';

  const Icon =
    step.status === 'done' ? CheckCircle2
      : step.status === 'active' ? Loader2
        : step.status === 'error' ? AlertTriangle
          : CheckCircle2;

  return (
    <li className="flex items-start gap-3 rounded-lg border border-stone-100 bg-white px-4 py-3">
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconClass}`} aria-hidden="true" />
      <div className="flex-1">
        <p className={`text-sm font-semibold ${step.status === 'pending' ? 'text-stone-500' : 'text-stone-900'}`}>
          {step.label}
        </p>
        {step.detail && <p className="mt-1 text-xs text-stone-500">{step.detail}</p>}
      </div>
    </li>
  );
};

type AdminDangerZoneProps = {
  onCollapse?: () => void;
};

const AdminDangerZone = ({ onCollapse }: AdminDangerZoneProps) => {
  const [stage, setStage] = useState<Stage>('idle');
  const [understood, setUnderstood] = useState(false);
  const [typedConfirm, setTypedConfirm] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [steps, setSteps] = useState<RunStep[]>(INITIAL_STEPS);
  const [resultSummary, setResultSummary] = useState<string[]>([]);

  const updateStep = (key: string, patch: Partial<RunStep>) => {
    setSteps((prev) => prev.map((step) => (step.key === key ? { ...step, ...patch } : step)));
  };

  const isConfirmTextValid = typedConfirm === FACTORY_RESET_CONFIRM_TEXT;

  const resetState = () => {
    setStage('idle');
    setUnderstood(false);
    setTypedConfirm('');
    setErrorMessage('');
    setSteps(INITIAL_STEPS);
    setResultSummary([]);
  };

  const closeModal = () => {
    if (stage === 'running') return;
    resetState();
  };

  const proceedToConfirmText = () => {
    if (!understood) return;
    setStage('confirm-text');
  };

  const proceedToReauth = () => {
    if (!isConfirmTextValid) return;
    setStage('reauth');
    setErrorMessage('');
  };

  const handleReauth = async () => {
    setErrorMessage('');
    try {
      await reauthenticateAdmin();
      void executeReset();
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Yeniden kimlik dogrulamasi basarisiz.');
    }
  };

  const executeReset = async () => {
    setStage('running');
    setSteps(INITIAL_STEPS);

    updateStep('backup', { status: 'active' });
    try {
      const totals = await downloadFirestoreBackup();
      const totalDocs = Object.values(totals).reduce((sum, count) => sum + count, 0);
      updateStep('backup', { status: 'done', detail: `${totalDocs} dokuman indirildi.` });
    } catch (err) {
      updateStep('backup', {
        status: 'error',
        detail: err instanceof Error ? err.message : 'Yedekleme basarisiz.',
      });
      setErrorMessage('Yedek alinamadi, islem iptal edildi.');
      setStage('error');
      return;
    }

    updateStep('firestore', { status: 'active' });
    updateStep('r2', { status: 'active' });
    updateStep('audit', { status: 'active' });

    try {
      const { summary } = await runFactoryReset(FACTORY_RESET_CONFIRM_TEXT);

      const collectionLines = Object.entries(summary.collections).map(([key, value]) =>
        `• ${key}: ${typeof value === 'number' ? `${value} doc silindi` : value}`,
      );
      updateStep('firestore', {
        status: summary.settingsDocsError ? 'error' : 'done',
        detail: collectionLines.join(' | '),
      });

      updateStep('r2', {
        status: summary.r2Error ? 'error' : 'done',
        detail: summary.r2Error || `${summary.r2Deleted} dosya silindi`,
      });

      updateStep('audit', { status: 'done', detail: `Tamamlandi: ${summary.completedAt || '-'}` });

      setResultSummary([
        ...collectionLines,
        `• Settings: ${summary.settingsDocsDeleted} dokuman silindi`,
        `• R2: ${summary.r2Deleted} dosya silindi`,
      ]);
      setStage('success');
    } catch (err) {
      updateStep('firestore', { status: 'error' });
      updateStep('r2', { status: 'error' });
      updateStep('audit', { status: 'error' });
      setErrorMessage(err instanceof Error ? err.message : 'Factory reset basarisiz.');
      setStage('error');
    }
  };

  const isModalOpen = stage !== 'idle';

  return (
    <div className="mb-6 overflow-hidden rounded-xl border-2 border-red-200 bg-white shadow-sm">
      <div className="border-b border-red-100 bg-red-50 px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-red-900">Tehlikeli Bolge</h2>
              <p className="text-sm font-normal text-red-700">Bu bolumdeki islemler geri alinamaz.</p>
            </div>
          </div>
          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-white text-red-700 transition-colors hover:bg-red-100"
              aria-label="Tehlikeli Bolge sekmesini kapat"
            >
              <ChevronUp className="h-5 w-5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="px-6 py-5">
        <div className="rounded-lg border border-red-100 bg-red-50/40 p-4">
          <h3 className="text-base font-bold text-red-900">Fabrika Ayarlarina Don</h3>
          <p className="mt-1 text-sm leading-6 text-stone-700">
            Tum icerik koleksiyonlarini (urunler, kategoriler, bannerlar, posterler, hikayeler, SSS, yorumlar, portfolyo) ve
            Cloudflare R2'deki tum yuklenmis gorselleri kalici olarak siler. Settings (tema, duyuru bandi, badge tasarimlari)
            ve admin audit log korunur.
          </p>
          <button
            type="button"
            onClick={() => setStage('understand')}
            className="mt-4 inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Fabrika Ayarlarina Don
          </button>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-stone-950/55 px-4 py-6 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-xl bg-white shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100 text-red-700">
                  <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="text-lg font-bold text-stone-900">Fabrika Ayarlarina Don</h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                disabled={stage === 'running'}
                className="rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Kapat"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="px-6 py-5">
              {stage === 'understand' && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                    <p className="font-bold">Bu islem geri alinamaz.</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-red-800">
                      <li>Tum urunler, kategoriler, bannerlar, posterler silinir</li>
                      <li>Hikayeler, SSS, yorumlar, portfolyo icerigi silinir</li>
                      <li>Cloudflare R2'deki tum yuklenmis gorseller silinir</li>
                      <li>Yedek olarak JSON dosyasi tarayiciya indirilecektir</li>
                    </ul>
                  </div>
                  <label className="flex items-start gap-3 rounded-lg border border-stone-200 bg-white px-4 py-3 hover:bg-stone-50">
                    <input
                      type="checkbox"
                      checked={understood}
                      onChange={(e) => setUnderstood(e.target.checked)}
                      className="mt-0.5 h-4 w-4 cursor-pointer"
                    />
                    <span className="text-sm font-semibold text-stone-800">
                      Bu islemin geri alinamaz oldugunu ve tum icerik verilerinin kalici olarak silinecegini anladim.
                    </span>
                  </label>
                </div>
              )}

              {stage === 'confirm-text' && (
                <div className="space-y-4">
                  <p className="text-sm text-stone-700">
                    Devam etmek icin asagidaki kutuya <strong>{FACTORY_RESET_CONFIRM_TEXT}</strong> yazin (Turkce karakterler dahil).
                  </p>
                  <input
                    type="text"
                    value={typedConfirm}
                    onChange={(e) => setTypedConfirm(e.target.value)}
                    placeholder={FACTORY_RESET_CONFIRM_TEXT}
                    className="w-full rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-mono text-stone-900 placeholder:text-stone-400 focus:border-red-500 focus:outline-none focus:ring-2 focus:ring-red-500/20"
                    autoFocus
                  />
                  {typedConfirm.length > 0 && !isConfirmTextValid && (
                    <p className="text-xs text-red-600">Metin tam olarak eslemiyor.</p>
                  )}
                </div>
              )}

              {stage === 'reauth' && (
                <div className="space-y-4">
                  <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    Son guvenlik adimi olarak Google hesabiniza yeniden giris yapmaniz gerekiyor. Reauth basarili olduktan
                    sonra silme islemi otomatik baslar.
                  </div>
                  {errorMessage && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</div>
                  )}
                </div>
              )}

              {(stage === 'running' || stage === 'success' || stage === 'error') && (
                <div className="space-y-3">
                  <ul className="space-y-2">
                    {steps.map((step) => <StepRow key={step.key} step={step} />)}
                  </ul>

                  {stage === 'success' && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                      <p className="text-sm font-bold text-emerald-900">Sistem Sifirlandi</p>
                      {resultSummary.length > 0 && (
                        <ul className="mt-2 space-y-0.5 text-xs text-emerald-800">
                          {resultSummary.map((line) => <li key={line}>{line}</li>)}
                        </ul>
                      )}
                    </div>
                  )}

                  {stage === 'error' && errorMessage && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{errorMessage}</div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-col-reverse gap-3 border-t border-stone-100 bg-stone-50 px-6 py-4 sm:flex-row sm:justify-between">
              {stage === 'understand' && (
                <>
                  <button type="button" onClick={closeModal} className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-700 hover:bg-stone-50">
                    Vazgec
                  </button>
                  <button
                    type="button"
                    onClick={proceedToConfirmText}
                    disabled={!understood}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Devam Et
                  </button>
                </>
              )}

              {stage === 'confirm-text' && (
                <>
                  <button type="button" onClick={closeModal} className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-700 hover:bg-stone-50">
                    Vazgec
                  </button>
                  <button
                    type="button"
                    onClick={proceedToReauth}
                    disabled={!isConfirmTextValid}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Reauth Adimina Gec
                  </button>
                </>
              )}

              {stage === 'reauth' && (
                <>
                  <button type="button" onClick={closeModal} className="rounded-lg border border-stone-200 bg-white px-4 py-2 text-sm font-bold text-stone-700 hover:bg-stone-50">
                    Vazgec
                  </button>
                  <button
                    type="button"
                    onClick={handleReauth}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
                  >
                    Google ile Yeniden Giris Yap & Sil
                  </button>
                </>
              )}

              {stage === 'running' && (
                <div className="flex w-full items-center justify-center gap-2 text-sm font-semibold text-amber-700">
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Islem suruyor, lutfen kapatmayin...
                </div>
              )}

              {(stage === 'success' || stage === 'error') && (
                <button
                  type="button"
                  onClick={closeModal}
                  className="ml-auto inline-flex items-center justify-center gap-2 rounded-lg bg-stone-900 px-4 py-2 text-sm font-bold text-white hover:bg-stone-700"
                >
                  Kapat
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDangerZone;

export const AdminDangerZoneStandaloneBackupButton = () => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [message, setMessage] = useState('');

  const handleDownload = async () => {
    setIsDownloading(true);
    setMessage('');
    try {
      const totals = await downloadFirestoreBackup();
      const total = Object.values(totals).reduce((sum, count) => sum + count, 0);
      setMessage(`Yedek indirildi. (${total} dokuman)`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Yedek alinamadi.');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={handleDownload}
        disabled={isDownloading}
        className="inline-flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-50 disabled:opacity-60"
      >
        {isDownloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
        Sadece Yedek Al
      </button>
      {message && <span className="text-xs text-stone-600">{message}</span>}
    </div>
  );
};
