import { ChevronDown, ChevronUp, MessageSquareText } from 'lucide-react';
import type { ProductCardMessage } from '../../types';
import {
  getDefaultProductCardMessages,
  getProductCardMessageIcon,
  getProductCardMessageStyle,
} from '../../utils/productCardMessages';

interface AdminProductCardMessagesProps {
  openSections: { [key: string]: boolean };
  toggleSection: (section: string) => void;
}

const renderCardMessage = (message: ProductCardMessage) => {
  const Icon = getProductCardMessageIcon(message.icon);
  return (
    <span
      className="product-card-message inline-flex max-w-full items-center gap-[3px] text-[11px] font-semibold leading-[1.3] tracking-[0.01em]"
      style={getProductCardMessageStyle(message)}
    >
      {Icon && (
        <span
          className="product-card-message__icon inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
          aria-hidden
        >
          <Icon className="h-[10px] w-[10px]" strokeWidth={2.75} />
        </span>
      )}
      <span className="truncate">{message.text}</span>
    </span>
  );
};

export default function AdminProductCardMessages({
  openSections,
  toggleSection,
}: AdminProductCardMessagesProps) {
  const messages = getDefaultProductCardMessages();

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
            <p className="text-sm font-normal text-stone-500">Ürün kartlarında gösterilen hazır aciliyet mesajları</p>
          </div>
        </div>
        <div className="ml-4 flex shrink-0 items-center gap-3">
          <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-600">
            {messages.length} hazır mesaj
          </span>
          {openSections.productCardMessages ? <ChevronUp className="h-5 w-5 text-stone-500" /> : <ChevronDown className="h-5 w-5 text-stone-500" />}
        </div>
      </button>

      {openSections.productCardMessages && (
        <div className="space-y-4 border-t border-stone-100 p-5">
          <div className="rounded-xl border border-stone-200 bg-stone-50/70 px-4 py-3 text-xs text-stone-600">
            <p className="font-semibold text-stone-700">Bu mesajlar tasarımla birlikte sabittir.</p>
            <p className="mt-1 leading-relaxed">
              Bir mesajı ürün kartına eklemek veya çıkarmak için <span className="font-bold">Ürün Yönetimi → Ürün düzenleme</span> ekranındaki “Kart Yazıları” alanını kullanın.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {messages.map((item) => (
              <div
                key={item.id}
                className="flex items-center rounded-xl border border-stone-200 bg-white px-3 py-2.5"
              >
                {renderCardMessage(item)}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
