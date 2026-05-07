import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const distDir = join(process.cwd(), 'dist');
const headersPath = join(distDir, '_headers');
const inlineScriptPattern = /<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi;
const inlineStylePattern = /<style\b[^>]*>([\s\S]*?)<\/style>/gi;
const cspHeaderPattern = /(Content-Security-Policy:\s*)([^\r\n]+)/;

const collectHtmlFiles = (dir) => {
  if (!existsSync(dir)) return [];

  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && extname(entry.name).toLowerCase() === '.html')
    .map((entry) => join(entry.parentPath, entry.name));
};

const collectInlineHashes = (htmlFiles, pattern) => {
  const hashes = new Set();

  htmlFiles.forEach((filePath) => {
    const html = readFileSync(filePath, 'utf8');
    const matches = html.matchAll(pattern);

    for (const match of matches) {
      const inlineBody = match[1] || '';
      if (!inlineBody.trim()) continue;

      const hash = createHash('sha256').update(inlineBody, 'utf8').digest('base64');
      hashes.add(`'sha256-${hash}'`);
    }
  });

  return [...hashes].sort();
};

const collectInlineScriptHashes = (htmlFiles) => collectInlineHashes(htmlFiles, inlineScriptPattern);
const collectInlineStyleHashes = (htmlFiles) => collectInlineHashes(htmlFiles, inlineStylePattern);

const getDirectiveSources = (directive) =>
  directive
    .split(/\s+/)
    .slice(1)
    .filter(Boolean);

const cleanSourceList = (sources, options = {}) => {
  const { removeUnsafeInline = false, removeHashes = false } = options;

  return sources.filter((source) => {
    if (removeUnsafeInline && source === "'unsafe-inline'") return false;
    if (removeHashes && source.startsWith("'sha256-")) return false;
    return true;
  });
};

const updateScriptSrcDirective = (directive, hashes) => {
  const sources = cleanSourceList(getDirectiveSources(directive), {
    removeUnsafeInline: true,
    removeHashes: true,
  });
  const sourceSet = new Set(sources);

  sourceSet.delete("'self'");

  return ['script-src', "'self'", ...hashes, ...sourceSet].join(' ');
};

const updateStyleSrcDirective = (directive = 'style-src') => {
  const sources = cleanSourceList(getDirectiveSources(directive), {
    removeUnsafeInline: true,
    removeHashes: true,
  });
  const sourceSet = new Set(sources);

  sourceSet.delete("'self'");

  return ['style-src', "'self'", ...sourceSet].join(' ');
};

const updateStyleSrcElemDirective = (directive, hashes, fallbackDirective) => {
  const sourceDirective = directive || fallbackDirective || 'style-src-elem';
  const sources = cleanSourceList(getDirectiveSources(sourceDirective), {
    removeUnsafeInline: true,
    removeHashes: true,
  });
  const sourceSet = new Set(sources);

  sourceSet.delete("'self'");

  return ['style-src-elem', "'self'", ...hashes, ...sourceSet].join(' ');
};

const updateStyleSrcAttrDirective = () => "style-src-attr 'unsafe-inline'";

const insertDirectiveAfter = (directives, anchorPrefix, directive) => {
  const anchorIndex = directives.findIndex((item) => item.startsWith(anchorPrefix));
  const insertAt = anchorIndex === -1 ? directives.length : anchorIndex + 1;
  directives.splice(insertAt, 0, directive);
};

const updateCspHeader = (headers, scriptHashes, styleHashes) => {
  const match = headers.match(cspHeaderPattern);
  if (!match) {
    throw new Error('dist/_headers icinde Content-Security-Policy bulunamadi.');
  }

  const directives = match[2]
    .split(';')
    .map((directive) => directive.trim())
    .filter(Boolean);
  const styleSrcDirective = directives.find((directive) => directive.startsWith('style-src '));
  let hasScriptSrc = false;
  let hasScriptSrcAttr = false;
  let hasStyleSrc = false;
  let hasStyleSrcElem = false;
  let hasStyleSrcAttr = false;

  const nextDirectives = directives.map((directive) => {
    if (directive.startsWith('script-src ')) {
      hasScriptSrc = true;
      return updateScriptSrcDirective(directive, scriptHashes);
    }

    if (directive.startsWith('script-src-attr ')) {
      hasScriptSrcAttr = true;
    }

    if (directive.startsWith('style-src ')) {
      hasStyleSrc = true;
      return updateStyleSrcDirective(directive);
    }

    if (directive.startsWith('style-src-elem ')) {
      hasStyleSrcElem = true;
      return updateStyleSrcElemDirective(directive, styleHashes, styleSrcDirective);
    }

    if (directive.startsWith('style-src-attr ')) {
      hasStyleSrcAttr = true;
      return updateStyleSrcAttrDirective();
    }

    return directive;
  });

  if (!hasScriptSrc) {
    nextDirectives.unshift(['script-src', "'self'", ...scriptHashes].join(' '));
  }

  if (!hasScriptSrcAttr) {
    const scriptSrcIndex = nextDirectives.findIndex((directive) => directive.startsWith('script-src '));
    nextDirectives.splice(scriptSrcIndex + 1, 0, "script-src-attr 'none'");
  }

  if (!hasStyleSrc) {
    insertDirectiveAfter(nextDirectives, 'script-src-attr ', "style-src 'self'");
  }

  if (!hasStyleSrcElem) {
    insertDirectiveAfter(
      nextDirectives,
      'style-src ',
      updateStyleSrcElemDirective('', styleHashes, styleSrcDirective)
    );
  }

  if (!hasStyleSrcAttr) {
    insertDirectiveAfter(nextDirectives, 'style-src-elem ', updateStyleSrcAttrDirective());
  }

  return headers.replace(cspHeaderPattern, `${match[1]}${nextDirectives.join('; ')}`);
};

if (!existsSync(headersPath)) {
  console.warn('CSP hardening atlandi: dist/_headers bulunamadi.');
  process.exit(0);
}

const htmlFiles = collectHtmlFiles(distDir);
const scriptHashes = collectInlineScriptHashes(htmlFiles);
const styleHashes = collectInlineStyleHashes(htmlFiles);
const headers = readFileSync(headersPath, 'utf8');
const hardenedHeaders = updateCspHeader(headers, scriptHashes, styleHashes);

writeFileSync(headersPath, hardenedHeaders, 'utf8');
console.log(`CSP script-src hardened: ${scriptHashes.length} inline script hash eklendi.`);
console.log(`CSP style-src-elem hardened: ${styleHashes.length} inline style hash eklendi.`);
