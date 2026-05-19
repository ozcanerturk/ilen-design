import { spawn } from 'node:child_process';

const isWindows = process.platform === 'win32';
const npxCommand = isWindows ? 'npx.cmd' : 'npx';

const child = spawn(npxCommand, ['vite', 'build'], {
  stdio: 'inherit',
  env: { ...process.env, ANALYZE: 'true' },
  shell: isWindows,
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
