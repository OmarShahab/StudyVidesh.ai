import React from 'react';

function renderInline(text: string): React.ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 font-mono text-[0.85em] text-slate-800 dark:text-slate-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

export function MarkdownRenderer({ content }: { content: string }) {
  const lines = content.split('\n');
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let orderedItems: string[] = [];

  const flushLists = (keyPrefix: string) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} className="list-disc pl-5 space-y-1.5 my-2">
          {listItems.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      listItems = [];
    }
    if (orderedItems.length > 0) {
      blocks.push(
        <ol key={`${keyPrefix}-ol`} className="list-decimal pl-5 space-y-1.5 my-2">
          {orderedItems.map((item, i) => (
            <li key={i} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      orderedItems = [];
    }
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trimEnd();
    const trimmed = line.trim();

    if (!trimmed) {
      flushLists(`b-${idx}`);
      return;
    }

    if (trimmed.startsWith('### ')) {
      flushLists(`h3-${idx}`);
      blocks.push(
        <h4
          key={`h3-${idx}`}
          className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-3 mb-1"
        >
          {renderInline(trimmed.slice(4))}
        </h4>
      );
      return;
    }

    if (trimmed.startsWith('## ')) {
      flushLists(`h2-${idx}`);
      blocks.push(
        <h3
          key={`h2-${idx}`}
          className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-4 mb-1.5"
        >
          {renderInline(trimmed.slice(3))}
        </h3>
      );
      return;
    }

    if (trimmed.startsWith('# ')) {
      flushLists(`h1-${idx}`);
      blocks.push(
        <h2
          key={`h1-${idx}`}
          className="text-base font-bold text-slate-900 dark:text-slate-100 mt-4 mb-1.5"
        >
          {renderInline(trimmed.slice(2))}
        </h2>
      );
      return;
    }

    if (/^[-*•]\s+/.test(trimmed)) {
      if (orderedItems.length > 0) flushLists(`sw-${idx}`);
      listItems.push(trimmed.replace(/^[-*•]\s+/, ''));
      return;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      if (listItems.length > 0) flushLists(`sw2-${idx}`);
      orderedItems.push(trimmed.replace(/^\d+\.\s+/, ''));
      return;
    }

    flushLists(`p-${idx}`);
    blocks.push(
      <p key={`p-${idx}`} className="leading-relaxed my-1.5">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushLists('end');

  return <div className="text-sm text-slate-700 dark:text-slate-300 space-y-1">{blocks}</div>;
}
