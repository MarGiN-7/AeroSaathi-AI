import React from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

/** Safe markdown renderer component for AI message content */
export const MarkdownContent: React.FC<{ content: string; isUser: boolean }> = ({ content, isUser }) => {
  if (isUser) {
    return <div className="whitespace-pre-wrap">{content}</div>;
  }
  return (
    <div className="text-xs leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        disallowedElements={["img"]}
        components={{
          // Disable raw HTML to prevent XSS

          // Style headings at reduced size
          h1: ({ children }) => <strong className="block mt-2 mb-1 text-sm font-bold text-[var(--text-primary)]">{children}</strong>,
          h2: ({ children }) => <strong className="block mt-2 mb-0.5 text-xs font-bold text-[var(--text-primary)]">{children}</strong>,
          h3: ({ children }) => <strong className="block mt-1 mb-0.5 text-xs font-semibold text-[var(--text-primary)]">{children}</strong>,
          // Style lists
          ul: ({ children }) => <ul className="list-disc pl-4 my-1 space-y-0.5">{children}</ul>,
          ol: ({ children }) => <ol className="list-decimal pl-4 my-1 space-y-0.5">{children}</ol>,
          li: ({ children }) => <li className="text-xs leading-relaxed text-[var(--text-primary)]">{children}</li>,
          // Style paragraphs
          p: ({ children }) => <p className="text-xs leading-relaxed mb-1 text-[var(--text-primary)]">{children}</p>,
          // Style inline code
          code: ({ children }) => (
            <code className="rounded bg-emerald-100/60 dark:bg-emerald-950/40 px-1 py-0.5 text-[11px] font-mono text-emerald-800 dark:text-emerald-200">
              {children}
            </code>
          ),
          // Style tables
          table: ({ children }) => (
            <div className="overflow-x-auto my-2">
              <table className="text-[11px] border-collapse w-full">{children}</table>
            </div>
          ),
          th: ({ children }) => (
            <th className="border border-[var(--border-subtle)] px-2 py-1 bg-[var(--bg-surface-muted)] font-semibold text-left text-[var(--text-primary)]">
              {children}
            </th>
          ),
          td: ({ children }) => (
            <td className="border border-[var(--border-subtle)] px-2 py-1 text-[var(--text-primary)]">{children}</td>
          ),
          // Style blockquotes as callouts
          blockquote: ({ children }) => (
            <div className="border-l-2 border-emerald-500 pl-3 my-1 text-[var(--text-secondary)]">
              {children}
            </div>
          ),
          // Style horizontal rules
          hr: () => <hr className="border-[var(--border-subtle)] my-2" />,
          // Bold/italic
          strong: ({ children }) => <strong className="font-semibold text-[var(--text-primary)]">{children}</strong>,
          em: ({ children }) => <em className="italic text-[var(--text-secondary)]">{children}</em>,
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

