import React from 'react';

const HEADING_PATTERN = /^(#{1,4})\s+(.+)$/;
const ORDERED_LIST_PATTERN = /^\s*\d+[.)]\s+(.*)$/;
const UNORDERED_LIST_PATTERN = /^\s*([-•*–])\s+(.*)$/;
const IMAGE_PATTERN = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]+)")?\)$/;
const BLOCKQUOTE_PATTERN = /^>\s?(.*)$/;
const HORIZONTAL_RULE_PATTERN = /^(?:---|\*\*\*|___)\s*$/;

const renderInline = (text: string, key: string): React.ReactNode => {
  const nodes: React.ReactNode[] = [];
  const remaining = text;

  const inlinePattern = /(\*\*[^*]+\*\*)|(\*[^*]+\*)|(`[^`]+`)|(\[[^\]]+\]\([^)\s]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let index = 0;
  while ((match = inlinePattern.exec(remaining)) !== null) {
    const matchStart = match.index;
    if (matchStart > lastIndex) {
      nodes.push(remaining.slice(lastIndex, matchStart));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={`${key}-b-${index}`} className="font-bold text-stone-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={`${key}-c-${index}`}
          className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[0.85em] text-[#0a261d]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[') && token.includes('](')) {
      const labelEnd = token.indexOf(']');
      const label = token.slice(1, labelEnd);
      const href = token.slice(labelEnd + 2, -1);
      const isExternal = /^https?:\/\//i.test(href);
      nodes.push(
        <a
          key={`${key}-a-${index}`}
          href={href}
          {...(isExternal ? { target: '_blank', rel: 'noopener noreferrer nofollow' } : {})}
          className="font-medium text-[#0a261d] underline decoration-[#D4AF37] underline-offset-2 hover:text-[#D4AF37]"
        >
          {label}
        </a>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(
        <em key={`${key}-i-${index}`} className="italic text-stone-700">
          {token.slice(1, -1)}
        </em>
      );
    } else {
      nodes.push(token);
    }
    lastIndex = matchStart + token.length;
    index += 1;
  }
  if (lastIndex < remaining.length) {
    nodes.push(remaining.slice(lastIndex));
  }
  return nodes;
};

export function renderBlogContent(content: string): React.ReactNode {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let paragraphBuffer: string[] = [];
  let listBuffer: { ordered: boolean; items: string[] } | null = null;
  let blockquoteBuffer: string[] = [];

  const flushParagraph = () => {
    if (paragraphBuffer.length === 0) return;
    blocks.push(
      <p
        key={`p-${blocks.length}`}
        className="text-[16px] leading-[1.75] text-stone-700 sm:text-[17px]"
      >
        {renderInline(paragraphBuffer.join(' '), `p-${blocks.length}`)}
      </p>
    );
    paragraphBuffer = [];
  };

  const flushList = () => {
    if (!listBuffer || listBuffer.items.length === 0) {
      listBuffer = null;
      return;
    }
    const ordered = listBuffer.ordered;
    const items = listBuffer.items;
    const ListTag = ordered ? 'ol' : 'ul';
    blocks.push(
      <ListTag
        key={`list-${blocks.length}`}
        className={`space-y-1.5 ${ordered ? 'list-decimal' : 'list-disc'} pl-5 marker:text-[#D4AF37]`}
      >
        {items.map((item, idx) => (
          <li
            key={idx}
            className="text-[16px] leading-[1.7] text-stone-700 sm:text-[17px]"
          >
            {renderInline(item, `li-${blocks.length}-${idx}`)}
          </li>
        ))}
      </ListTag>
    );
    listBuffer = null;
  };

  const flushBlockquote = () => {
    if (blockquoteBuffer.length === 0) return;
    const text = blockquoteBuffer.join(' ').trim();
    blocks.push(
      <blockquote
        key={`bq-${blocks.length}`}
        className="my-3 rounded-r-lg border-l-[3px] border-[#D4AF37] bg-stone-50 py-3.5 pl-5 pr-4"
      >
        <p className="font-serif text-[17px] italic leading-relaxed text-stone-800 sm:text-[18px]">
          {renderInline(text, `bq-${blocks.length}`)}
        </p>
      </blockquote>
    );
    blockquoteBuffer = [];
  };

  const flushAll = () => {
    flushParagraph();
    flushList();
    flushBlockquote();
  };

  for (const rawLine of lines) {
    const line = rawLine.trimEnd();
    if (line.trim() === '') {
      flushAll();
      continue;
    }

    if (HORIZONTAL_RULE_PATTERN.test(line.trim())) {
      flushAll();
      blocks.push(
        <hr
          key={`hr-${blocks.length}`}
          className="my-6 border-0 border-t border-stone-200"
          aria-hidden="true"
        />
      );
      continue;
    }

    const blockquoteMatch = BLOCKQUOTE_PATTERN.exec(line);
    if (blockquoteMatch) {
      flushParagraph();
      flushList();
      blockquoteBuffer.push(blockquoteMatch[1].trim());
      continue;
    }

    const imageMatch = IMAGE_PATTERN.exec(line.trim());
    if (imageMatch) {
      flushAll();
      const [, alt, src, caption] = imageMatch;
      blocks.push(
        <figure key={`fig-${blocks.length}`} className="my-5">
          <img
            src={src}
            alt={alt || ''}
            loading="lazy"
            decoding="async"
            className="w-full rounded-xl border border-stone-200 object-cover shadow-sm"
          />
          {caption && (
            <figcaption className="mt-2 text-center text-[12.5px] italic text-stone-500">
              {caption}
            </figcaption>
          )}
        </figure>
      );
      continue;
    }

    const headingMatch = HEADING_PATTERN.exec(line);
    if (headingMatch) {
      flushAll();
      const level = headingMatch[1].length;
      const text = headingMatch[2].trim();
      // Baslik hiyerarsisi: ust bosluklar paragraf ritminden belirgin sekilde
      // buyuk (okuyucu bolum gecisini hisseder); h2 oncesi en genis nefes.
      const className =
        level === 1
          ? 'mt-9 font-serif text-2xl leading-tight tracking-[-0.01em] text-stone-900 sm:text-[27px]'
          : level === 2
            ? 'mt-8 font-serif text-xl leading-tight tracking-[-0.01em] text-stone-900 sm:text-[23px]'
            : level === 3
              ? 'mt-6 font-serif text-lg font-semibold text-stone-900 sm:text-[19px]'
              : 'mt-5 font-sans text-[13px] font-bold uppercase tracking-[0.08em] text-stone-700';
      const HeadingTag = (`h${Math.min(4, Math.max(2, level))}`) as 'h2' | 'h3' | 'h4';
      blocks.push(
        <HeadingTag key={`h-${blocks.length}`} className={className}>
          {renderInline(text, `h-${blocks.length}`)}
        </HeadingTag>
      );
      continue;
    }

    const orderedMatch = ORDERED_LIST_PATTERN.exec(line);
    const unorderedMatch = UNORDERED_LIST_PATTERN.exec(line);
    if (orderedMatch || unorderedMatch) {
      flushParagraph();
      flushBlockquote();
      const ordered = Boolean(orderedMatch);
      const itemText = (orderedMatch?.[1] || unorderedMatch?.[2] || '').trim();
      if (listBuffer && listBuffer.ordered !== ordered) {
        flushList();
      }
      if (!listBuffer) {
        listBuffer = { ordered, items: [] };
      }
      listBuffer.items.push(itemText);
      continue;
    }

    flushList();
    flushBlockquote();
    paragraphBuffer.push(line.trim());
  }

  flushAll();

  // space-y-5: paragraflar arasi biraz daha nefes -> uzun yazida okunabilirlik.
  return <div className="space-y-5">{blocks}</div>;
}
