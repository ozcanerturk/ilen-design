import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { extname, join } from 'node:path';

const distDir = join(process.cwd(), 'dist');
const headersPath = join(distDir, '_headers');
const inlineScriptPattern = /<script\b(?![^>]*\bsrc\s*=)[^>]*>([\s\S]*?)<\/script>/gi;
const cspHeaderPattern = /(Content-Security-Policy:\s*)([^\r\n]+)/;

const collectHtmlFiles = (dir) => {
  if (!existsSync(dir)) return [];

  return readdirSync(dir)
    .flatMap((entry) => {
      const entryPath = join(dir, entry);
      const stats = statSync(entryPath);

      if (stats.isDirectory()) return collectHtmlFiles(entryPath);
      return extname(entryPath).toLowerCase() === '.html' ? [entryPath] : [];
    });
};

const collectInlineScriptHashes = (htmlFiles) => {
  const hashes = new Set();

  htmlFiles.forEach((filePath) => {
    const html = readFileSync(filePath, 'utf8');
    const matches = html.matchAll(inlineScriptPattern);

    for (const match of matches) {
      const scriptBody = match[1] || '';
      if (!scriptBody.trim()) continue;

      const hash = createHash('sha256').update(scriptBody, 'utf8').digest('base64');
      hashes.add(`'sha256-${hash}'`);
    }
  });

  return [...hashes].sort();
};

const updateScriptSrcDirective = (directive, hashes) => {
  const sources = directive
    .split(/\s+/)
    .slice(1)
    .filter((source) => source && source !== "'unsafe-inline'" && !source.startsWith("'sha256-"));
  const sourceSet = new Set(sources);

  sourceSet.delete("'self'");

  return ['script-src', "'self'", ...hashes, ...sourceSet].join(' ');
};

const updateCspHeader = (headers, hashes) => {
  const match = headers.match(cspHeaderPattern);
  if (!match) {
    throw new Error('dist/_headers icinde Content-Security-Policy bulunamadi.');
  }

  const directives = match[2]
    .split(';')
    .map((directive) => directive.trim())
    .filter(Boolean);
  let hasScriptSrc = false;
  let hasScriptSrcAttr = false;

  const nextDirectives = directives.map((directive) => {
    if (directive.startsWith('script-src ')) {
      hasScriptSrc = true;
      return updateScriptSrcDirective(directive, hashes);
    }

    if (directive.startsWith('script-src-attr ')) {
      hasScriptSrcAttr = true;
    }

    return directive;
  });

  if (!hasScriptSrc) {
    nextDirectives.unshift(['script-src', "'self'", ...hashes].join(' '));
  }

  if (!hasScriptSrcAttr) {
    const scriptSrcIndex = nextDirectives.findIndex((directive) => directive.startsWith('script-src '));
    nextDirectives.splice(scriptSrcIndex + 1, 0, "script-src-attr 'none'");
  }

  return headers.replace(cspHeaderPattern, `${match[1]}${nextDirectives.join('; ')}`);
};

if (!existsSync(headersPath)) {
  console.warn('CSP hardening atlandi: dist/_headers bulunamadi.');
  process.exit(0);
}

const htmlFiles = collectHtmlFiles(distDir);
const hashes = collectInlineScriptHashes(htmlFiles);
const headers = readFileSync(headersPath, 'utf8');
const hardenedHeaders = updateCspHeader(headers, hashes);

writeFileSync(headersPath, hardenedHeaders, 'utf8');
console.log(`CSP script-src hardened: ${hashes.length} inline script hash eklendi.`);
