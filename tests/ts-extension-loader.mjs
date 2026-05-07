const EXTENSION_CANDIDATES = ['.ts', '.tsx', '.js', '.mjs', '/index.ts', '/index.tsx', '/index.js'];

const isRelativeSpecifier = (specifier) =>
  specifier.startsWith('./') || specifier.startsWith('../') || specifier.startsWith('/');

const hasKnownExtension = (specifier) => /\.[cm]?[jt]sx?$/.test(specifier);

export async function resolve(specifier, context, defaultResolve) {
  if (!isRelativeSpecifier(specifier) || hasKnownExtension(specifier)) {
    return defaultResolve(specifier, context, defaultResolve);
  }

  try {
    return await defaultResolve(specifier, context, defaultResolve);
  } catch (initialError) {
    for (const extension of EXTENSION_CANDIDATES) {
      try {
        const resolvedUrl = new URL(specifier + extension, context.parentURL);
        return await defaultResolve(resolvedUrl.href, context, defaultResolve);
      } catch {
        // Keep trying the next extension.
      }
    }

    throw initialError;
  }
}
