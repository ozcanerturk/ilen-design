// Faz 2 placeholder anasayfa. Faz 6'da tam SSG'li ana sayfa buraya gelecek.
export default function HomePagePlaceholder() {
  return (
    <div style={{ padding: '4rem', maxWidth: 800, margin: '0 auto', fontFamily: 'system-ui, sans-serif' }}>
      <h1>İlen Design — Next.js shell (Faz 2)</h1>
      <p>
        Header, footer, cart sidebar ve cookie consent baglandi. Bu sayfa placeholder;
        gercek ana sayfa Faz 6'da tasinacak. Bu arada Faz 3-5 ile statik sayfalar ve
        urunler tasinacak.
      </p>
      <ul>
        <li>Cart icon basildiginda CartSidebar acilmali</li>
        <li>Header tema toggle calismali</li>
        <li>Mobil menu drawer acilmali</li>
        <li>Cookie consent alt banner gozukmeli (kabul edilmemisse)</li>
      </ul>
    </div>
  );
}
