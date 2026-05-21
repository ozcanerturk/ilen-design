import fs from 'node:fs/promises';
import path from 'node:path';

const ROOT = process.cwd();
const TARGETS = [
  'index.html',
  'vite.config.ts',
  'src',
  'scripts',
  'firebase-functions',
  'public',
];

const TEXT_EXTENSIONS = new Set([
  '.css',
  '.html',
  '.js',
  '.json',
  '.md',
  '.mjs',
  '.ts',
  '.tsx',
  '.txt',
  '.xml',
]);

const SKIP_DIRS = new Set([
  '.git',
  'dist',
  'node_modules',
]);

const mojibakePattern = /[\u00C3\u00C2\u00C5\u00C4][\u0080-\uFFFF]?|\u00E2(?:\u20AC|\u201E|\u20AC\u0153|\u2026|\u20AC\u00A2|\u20AC\u201D|\u20AC\u201C|\u20AC\u2122)|\uFFFD/u;
const findings = [];

const isTextFile = (filePath) => TEXT_EXTENSIONS.has(path.extname(filePath));

const scanFile = async (filePath) => {
  const text = await fs.readFile(filePath, 'utf8');
  const lines = text.split(/\r?\n/);

  lines.forEach((line, index) => {
    if (!mojibakePattern.test(line)) return;

    findings.push({
      file: path.relative(ROOT, filePath).replace(/\\/g, '/'),
      line: index + 1,
      text: line.trim().slice(0, 180),
    });
  });
};

const walk = async (entryPath) => {
  let stat;
  try {
    stat = await fs.stat(entryPath);
  } catch {
    return;
  }

  if (stat.isDirectory()) {
    const dirname = path.basename(entryPath);
    if (SKIP_DIRS.has(dirname)) return;

    const entries = await fs.readdir(entryPath, { withFileTypes: true });
    await Promise.all(entries.map((entry) => walk(path.join(entryPath, entry.name))));
    return;
  }

  if (stat.isFile() && isTextFile(entryPath)) {
    await scanFile(entryPath);
  }
};

await Promise.all(TARGETS.map((target) => walk(path.join(ROOT, target))));

if (findings.length > 0) {
  console.error('Mojibake/encoding bozulmasi tespit edildi:');
  findings.slice(0, 50).forEach((finding) => {
    console.error(`${finding.file}:${finding.line} ${finding.text}`);
  });
  if (findings.length > 50) {
    console.error(`... ${findings.length - 50} ek bulgu daha var.`);
  }
  process.exit(1);
}

console.log('Text encoding validation passed.');
