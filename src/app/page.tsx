export default function NextScaffoldPage() {
  return (
    <main style={{ padding: '4rem', fontFamily: 'system-ui, sans-serif' }}>
      <h1>İlen Design — Next.js iskeleti</h1>
      <p>
        Bu sayfa Faz 1 dogrulama amacli. Vite uretimi <code>npm run dev</code> /{' '}
        <code>npm run build</code> ile devam ediyor; Next.js dev sunucusu{' '}
        <code>npm run next:dev</code> ile 3001 portunda calisir.
      </p>
      <ul>
        <li>app/layout.tsx — root layout + metadata</li>
        <li>app/page.tsx — bu sayfa</li>
        <li>next.config.mjs — Next.js config</li>
      </ul>
    </main>
  );
}
