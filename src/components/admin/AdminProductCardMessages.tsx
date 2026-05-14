import React, { useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs, serverTimestamp, setDoc, writeBatch } from 'firebase/firestore/lite';
import { ChevronDown, ChevronUp, MessageSquareText, Plus, Save, Trash2 } from 'lucide-react';
import type { Product, ProductCardMessage } from '../../types';
import { db } from '../../services/firebaseDb';
import { writeHomepageProductSnapshot } from '../../services/homepageSnapshotAdmin';
import { requestSeoDeploy } from '../../services/seoDeploy';
import { buildProductSearchTerms } from '../../utils/productSearch';
import {
  createProductCardMessage,
  getProductCardMessageKey,
  getProductCardMessageStyle,
  getVisibleProductCardMessages,
  MAX_PRODUCT_CARD_MESSAGES,
  normalizeProductCardMessages,
  withDefaultProductCardMessages,
} from '../../utils/productCardMessages';

interface AdminProductCardMessagesProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const getMessagesDoc = () => doc(db, 'settings', 'productCardMessages');
const PRODUCT_MESSAGE_WRITE_BATCH_LIMIT = 490;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

const getErrorMessage = (error: unknown) =>
  error instanceof Error ? error.message : typeof error === 'string' ? error : 'Bilinmeyen hata';

const serializeMessages = (value: unknown) => JSON.stringify(value ?? null);

const hasProductMessageAssignmentsChanged = (
  product: Product,
  nextMessages: ProductCardMessage[],
) => serializeMessages(normalizeProductCardMessages(product.cardMessages || [])) !== serializeMessages(nextMessages);

const commitProductMessageUpdates = async (productsToUpdate: Product[]) => {
  for (let index = 0; index < productsToUpdate.length; index += PRODUCT_MESSAGE_WRITE_BATCH_LIMIT) {
    const batch = writeBatch(db);
    productsToUpdate.slice(index, index + PRODUCT_MESSAGE_WRITE_BATCH_LIMIT).forEach((product) => {
      batch.set(doc(db, 'products', product.id), {
        cardMessages: product.cardMessages || [],
        searchTerms: buildProductSearchTerms(product),
        updatedAt: serverTimestamp(),
      }, { merge: true });
    });
    await batch.commit();
  }
};

export default function AdminProductCardMessages({
  openSections,
  toggleSection,
}: AdminProductCardMessagesProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [messages, setMessages] = useState<ProductCardMessage[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editingMessage, setEditingMessage] = useState<ProductCardMessage | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadMessages = async () => {
    const [settingsSnapshot, productsSnapshot] = await Promise.all([
      getDoc(getMessagesDoc()),
      getDocs(collection(db, 'products')),
    ]);

    const settingsData = settingsSnapshot.exists() && isRecord(settingsSnapshot.data()) ? settingsSnapshot.data() : {};
    const loadedProducts = productsSnapshot.docs.map((docSnap) => ({ id: docSnap.id, ...docSnap.data() } as Product));
    const productMessages = loadedProducts.flatMap((product) => product.cardMessages || []);
    const loadedMessages = withDefaultProductCardMessages([
      ...(Array.isArray(settingsData.messages) ? settingsData.messages : []),
      ...productMessages,
    ]);

    setProducts(loadedProducts);
    setMessages(loadedMessages);
    setEditingMessageId(null);
    setEditingMessage(null);
  };

  useEffect(() => {
    loadMessages().catch((err: unknown) => {
      console.error(err);
      setMessage(`Kart yazıları yüklenemedi: ${getErrorMessage(err)}`);
    }).finally(() => {
      setIsLoading(false);
    });
  }, []);

  const updateMessage = (messageId: string, patch: Partial<ProductCardMessage>) => {
    setEditingMessage((current) =>
      current?.id === messageId ? { ...current, ...patch } : current
    );
  };

  const addMessage = () => {
    const nextMessage = createProductCardMessage();
    setEditingMessageId(nextMessage.id);
    setEditingMessage(nextMessage);
    setMessage('');
  };

  const selectMessage = (messageToEdit: ProductCardMessage) => {
    setEditingMessageId(messageToEdit.id);
    setEditingMessage({ ...messageToEdit });
    setMessage('');
  };

  const removeMessage = async (messageId: string) => {
    const isExistingMessage = messages.some((item) => item.id === messageId);
    if (!isExistingMessage) {
      setEditingMessageId(null);
      setEditingMessage(null);
      return;
    }

    if (!window.confirm('Bu kart yazısını silmek istediğinize emin misiniz?')) return;
    const previousMessages = messages;
    const nextMessages = messages.filter((item) => item.id !== messageId);
    setMessages(nextMessages);
    setEditingMessageId((current) => current === messageId ? null : current);
    setEditingMessage((current) => current?.id === messageId ? null : current);
    const saved = await saveMessages(nextMessages);
    if (!saved) {
      setMessages(previousMessages);
      setEditingMessageId(messageId);
      setEditingMessage(previousMessages.find((item) => item.id === messageId) || null);
    }
  };

  const saveMessages = async (
    messagesToSave = messages,
    successMessage = 'Ürün kart yazıları kaydedildi ve ürünlere uygulandı.',
  ): Promise<boolean> => {
    setIsSaving(true);
    setMessage('');

    try {
      const normalizedMessages = normalizeProductCardMessages(messagesToSave);
      const messageById = new Map(normalizedMessages.map((item) => [getProductCardMessageKey(item), item]));
      const updatedProducts = products.map((product) => {
        const nextMessages = normalizeProductCardMessages(product.cardMessages || [])
          .filter((item) => messageById.has(getProductCardMessageKey(item)))
          .map((item) => ({ ...messageById.get(getProductCardMessageKey(item))! }));

        return {
          ...product,
          cardMessages: nextMessages,
        };
      });
      const changedProducts = updatedProducts.filter((product, index) => {
        const previousProduct = products[index];
        return !previousProduct ||
          hasProductMessageAssignmentsChanged(previousProduct, product.cardMessages || []);
      });

      await setDoc(getMessagesDoc(), {
        messages: normalizedMessages,
        updatedAt: serverTimestamp(),
      }, { merge: true });

      await commitProductMessageUpdates(changedProducts);
      await writeHomepageProductSnapshot(updatedProducts);
      void requestSeoDeploy({
        source: 'admin:product-card-messages',
        reason: 'Urun kart yazilari guncellendi',
        skipOnLocalhost: true,
      }).catch((err) => {
        console.warn('SEO yayini tetiklenemedi:', err);
      });

      setProducts(updatedProducts);
      setMessages(normalizedMessages);
      window.dispatchEvent(new CustomEvent('productCardMessagesUpdated'));
      setMessage(successMessage);
      return true;
    } catch (err: unknown) {
      console.error(err);
      setMessage(`Kaydedilemedi: ${getErrorMessage(err)}`);
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  const saveCurrentMessage = async () => {
    if (!editingMessage) return;

    const normalizedDraft = normalizeProductCardMessages([editingMessage])[0];
    if (!normalizedDraft) {
      setMessage('Kaydedilemedi: Mesaj metni boş olamaz.');
      return;
    }

    const existingIndex = messages.findIndex((item) => item.id === normalizedDraft.id);
    if (existingIndex === -1 && messages.length >= MAX_PRODUCT_CARD_MESSAGES) {
      setMessage(`Kaydedilemedi: En fazla ${MAX_PRODUCT_CARD_MESSAGES} yazı kullanılabilir. Yeni yazı eklemek için galeriden bir yazı silin.`);
      return;
    }

    const nextMessages = existingIndex >= 0
      ? messages.map((item, index) => index === existingIndex ? normalizedDraft : item)
      : [normalizedDraft, ...messages];

    const saved = await saveMessages(nextMessages, 'Yazı kaydedildi ve ürünlere uygulandı.');
    if (saved) {
      setEditingMessageId(normalizedDraft.id);
      setEditingMessage(normalizedDraft);
    }
  };

  const selectedMessage = editingMessage;
  const visibleMessages = getVisibleProductCardMessages(messages);

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-stone-100 bg-white shadow-sm">
      <button
        onClick={() => toggleSection('productCardMessages')}
        className="flex w-full items-center justify-between bg-stone-50 p-6 transition-colors hover:bg-stone-100"
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50">
            <MessageSquareText className="h-5 w-5 text-red-600" />
          </div>
          <div className="text-left">
            <h2 className="text-xl font-bold text-stone-900">Ürün Kart Yazıları</h2>
            <p className="text-sm font-normal text-stone-500">Fiyat üstünde görünen kısa kart yazılarını yönetin</p>
          </div>
        </div>
        <div className="ml-4 flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
            {visibleMessages.length}/{MAX_PRODUCT_CARD_MESSAGES} yazı
          </span>
          {openSections.productCardMessages ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.productCardMessages && (
        <div className="space-y-4 border-t border-stone-100 p-5">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center text-sm font-semibold text-stone-500">
              Kart yazıları yükleniyor...
            </div>
          ) : (
            <>
              {message && (
                <div className={`rounded-xl border px-4 py-3 text-sm font-medium ${
                  message.startsWith('Kaydedilemedi') || message.startsWith('Kart yazıları yüklenemedi')
                    ? 'border-red-200 bg-red-50 text-red-700'
                    : 'border-emerald-200 bg-emerald-50 text-emerald-700'
                }`}>
                  {message}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-sm font-bold text-stone-900">Yazı Düzenleme</h3>
                      <p className="mt-0.5 text-xs text-stone-500">Örnek: 🔴 İndirim süresi azalıyor</p>
                    </div>
                    <button
                      type="button"
                      onClick={addMessage}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#0A261D] px-3 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Yeni Yazı
                    </button>
                  </div>

                  {selectedMessage ? (
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Mesaj metni</label>
                        <input
                          type="text"
                          value={selectedMessage.text}
                          onChange={(event) => updateMessage(selectedMessage.id, { text: event.target.value })}
                          maxLength={80}
                          className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm focus:border-[#0A261D] focus:outline-none focus:ring-2 focus:ring-[#0A261D]/15"
                        />
                      </div>

                      <label className="block">
                        <span className="mb-1 block text-[10px] font-bold uppercase tracking-wider text-stone-500">Yazı rengi</span>
                        <input
                          type="color"
                          value={selectedMessage.textColor || createProductCardMessage().textColor}
                          onChange={(event) => updateMessage(selectedMessage.id, { textColor: event.target.value })}
                          className="h-9 w-full cursor-pointer rounded-lg border border-stone-200 bg-white p-1"
                        />
                      </label>

                      <label className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-bold text-stone-600">
                        Aktif
                        <input
                          type="checkbox"
                          checked={selectedMessage.enabled !== false}
                          onChange={(event) => updateMessage(selectedMessage.id, { enabled: event.target.checked })}
                          className="h-4 w-4 rounded accent-[#D4AF37]"
                        />
                      </label>

                      <div className="flex items-center justify-between gap-3 rounded-xl border border-stone-200 bg-white px-3 py-3">
                        <span
                          className="inline-block max-w-full text-xs font-semibold leading-none"
                          style={getProductCardMessageStyle(selectedMessage)}
                        >
                          <span className="truncate">{selectedMessage.text || 'Mesaj önizleme'}</span>
                        </span>
                        <button
                          type="button"
                          onClick={() => removeMessage(selectedMessage.id)}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-stone-400 transition-colors hover:bg-red-50 hover:text-red-500"
                          title="Yazıyı kaldır"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={saveCurrentMessage}
                          disabled={isSaving}
                          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0A261D] px-4 text-xs font-bold text-white transition-colors hover:bg-[#D4AF37] hover:text-[#0A261D] disabled:opacity-60"
                        >
                          <Save className="h-4 w-4" />
                          {isSaving ? 'Kaydediliyor' : 'Yazıyı Kaydet'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-h-[220px] items-center justify-center rounded-xl border border-dashed border-stone-300 bg-white px-4 text-center">
                      <div>
                        <p className="text-sm font-bold text-stone-700">
                          {messages.length > 0 ? 'Düzenlemek için bir yazı seçin.' : 'Henüz kart yazısı yok.'}
                        </p>
                        <p className="mt-1 text-xs text-stone-500">
                          {messages.length > 0 ? 'Diğer yazılar sağdaki galeride durur; seçim yaptığınızda bu alanda düzenlenir.' : 'Yeni Yazı butonuyla ilk mesajı oluşturabilirsiniz.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
                  <div className="border-b border-stone-200 px-3 py-2.5">
                    <h3 className="text-xs font-bold uppercase tracking-[0.08em] text-stone-800">Yazı Galerisi</h3>
                  </div>
                  <div className="flex max-h-[430px] flex-col gap-2 overflow-y-auto p-3">
                    {messages.map((item) => {
                      const isEditing = editingMessageId === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => selectMessage(item)}
                          className={`rounded-xl border px-3 py-2 text-left transition-all ${
                            isEditing
                              ? 'border-red-300 bg-red-50 shadow-sm ring-2 ring-red-100'
                              : 'border-stone-200 bg-white hover:border-red-200 hover:bg-red-50/50'
                          }`}
                        >
                          <span
                            className="inline-block max-w-full text-xs font-semibold leading-none"
                            style={getProductCardMessageStyle(item)}
                          >
                            <span className="truncate">{item.text}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
