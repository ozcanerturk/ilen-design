'use client';

import { useState, type ReactNode } from 'react';
import PersistentProductsClient from './PersistentProductsClient';

// Statik SSR ilk-ekran kartlari (server'da render edilip `staticFirstRow` ile
// gecirilir) ile interaktif legacy liste arasindaki takasi yonetir.
//
// AKIS:
//  1. Ilk paint: interaktif liste chunk'i (ssr:false) henuz inmemis -> sadece
//     server-render `staticFirstRow` gorunur. Kullanici gercek urunleri JS
//     beklemeden gorur (cold cache'te 437KB snapshot agdan inene kadar beklenmez).
//  2. Chunk inip PersistentProductsClient mount olunca onInteractiveReady tetiklenir;
//     statik blok display:none olur (DOM'da kalir -> tarayici layout ziplatmaz),
//     interaktif liste devralir.
//
// Statik blok `hidden` ile gizlenir ama unmount EDILMEZ: interaktif liste kendi
// gridini ayni konumda cizdigi icin gorsel surekliligi korunur (CLS yok).
export default function ProductsHydrationBoundary({
  staticFirstRow,
}: {
  staticFirstRow: ReactNode;
}) {
  const [isInteractiveReady, setIsInteractiveReady] = useState(false);

  return (
    <>
      {!isInteractiveReady && staticFirstRow}
      <PersistentProductsClient onInteractiveReady={() => setIsInteractiveReady(true)} />
    </>
  );
}
