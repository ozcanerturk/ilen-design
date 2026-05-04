import { existsSync, readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { pathToFileURL } from 'node:url';

const localAssetExtensions = new Set([
  '.avif',
  '.gif',
  '.jpg',
  '.jpeg',
  '.png',
  '.svg',
  '.webp',
]);

const isRecord = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);

export const collectLocalAssetUrls = (value, urls = new Set()) => {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    const [pathname] = trimmed.split(/[?#]/);
    if (
      pathname.startsWith('/') &&
      !pathname.startsWith('//') &&
      localAssetExtensions.has(extname(pathname).toLowerCase())
    ) {
      urls.add(pathname);
    }
    return urls;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectLocalAssetUrls(item, urls));
    return urls;
  }

  if (isRecord(value)) {
    Object.values(value).forEach((item) => collectLocalAssetUrls(item, urls));
  }

  return urls;
};

export const validateHomepageSnapshotAssets = ({
  rootDir = process.cwd(),
  snapshotRelativePath = 'public/homepage-snapshot.json',
} = {}) => {
  const publicDir = join(rootDir, 'public');
  const snapshotPath = join(rootDir, snapshotRelativePath);

  if (!existsSync(snapshotPath)) {
    return {
      skipped: true,
      missingAssets: [],
    };
  }

  let snapshot;
  try {
    snapshot = JSON.parse(readFileSync(snapshotPath, 'utf8'));
  } catch (err) {
    throw new Error(`Homepage snapshot okunamadi: ${err.message}`, { cause: err });
  }

  const normalizedPublicDir = normalize(publicDir);
  const missingAssets = Array.from(collectLocalAssetUrls(snapshot))
    .filter((url) => {
      const relativePath = url.replace(/^\/+/, '');
      const assetPath = normalize(join(publicDir, relativePath));
      return !assetPath.startsWith(normalizedPublicDir) || !existsSync(assetPath);
    });

  return {
    skipped: false,
    missingAssets,
  };
};

const runCli = () => {
  let result;
  try {
    result = validateHomepageSnapshotAssets();
  } catch (err) {
    console.error(err.message);
    process.exit(1);
  }

  if (result.skipped) {
    console.log('Homepage snapshot bulunamadi; asset dogrulamasi atlandi.');
    return;
  }

  if (result.missingAssets.length > 0) {
    console.error('Homepage snapshot eksik lokal asset referanslari iceriyor:');
    result.missingAssets.forEach((url) => console.error(`- ${url}`));
    process.exit(1);
  }

  console.log('Homepage snapshot asset referanslari dogrulandi.');
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli();
}
