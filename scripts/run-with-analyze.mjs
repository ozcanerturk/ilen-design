import { spawn } from 'node:child_process';

// Bundle analizi. Proje Vite'tan Next/OpenNext'e tasindi; bu script artik
// `next build`'i ANALYZE=true ile calistirir. next.config.mjs ANALYZE=true
// gorunce @next/bundle-analyzer'i devreye sokar (kuruluysa) ve .next icin
// interaktif treemap acar.
const isWindows = process.platform === 'win32';
const npxCommand = isWindows ? 'npx.cmd' : 'npx';

const child = spawn(npxCommand, ['next', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, ANALYZE: 'true' },
  shell: isWindows,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
