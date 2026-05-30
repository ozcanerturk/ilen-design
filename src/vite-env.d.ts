// Vite altyapisi Faz 10'da kaldirildi; ancak src/legacy-pages ve src/services
// icindeki kod hala `import.meta.env.VITE_*` ve `import.meta.hot` kullaniyor.
// next.config.mjs DefinePlugin bunlari build-time'da degerleriyle degistiriyor,
// CSS import'larini da webpack cozuyor. Asagidaki ambient tanimlar SADECE
// tip-check icin var (vite/client paketine bagimli OLMADAN) -> Next build
// tsconfig.next.json ile bu dosyayi gorur ve import.meta.env/hot/CSS hatalarini
// vermez. Boylece next.config.mjs'de ignoreBuildErrors=true'ya gerek kalmaz.

interface ImportMetaEnv {
  readonly DEV: boolean;
  readonly PROD: boolean;
  readonly MODE: string;
  readonly SSR: boolean;
  readonly [key: `VITE_${string}`]: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
  // Vite HMR API; production'da undefined, kodda `if (import.meta.hot)` ile guard'li.
  readonly hot?: {
    dispose: (cb: (data: unknown) => void) => void;
    accept: (cb?: (mod: unknown) => void) => void;
  };
}

// Webpack'in cozdugu stil import'lari (TS bunlari modul olarak tanisin).
declare module '*.css';
