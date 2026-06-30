import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
}

/**
 * Simple markdown renderer for chat messages
 * Supports: headers, bold, italic, code blocks, inline code, links, lists
 */
export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content, className = '' }) => {
  const renderMarkdown = (text: string): React.ReactNode => {
    const lines = text.split('\n');
    const elements: React.ReactNode[] = [];
    let inCodeBlock = false;
    let codeBlockContent = '';
    let codeBlockLanguage = '';
    let listItems: string[] = [];
    let listType: 'ul' | 'ol' | null = null;

    const flushList = () => {
      if (listItems.length > 0 && listType) {
        const items = listItems.map((item, idx) => (
          <li key={idx} className="ml-4 my-1">
            {renderInline(item)}
          </li>
        ));
        elements.push(
          listType === 'ul' ? (
            <ul key={`list-${elements.length}`} className="list-disc">
              {items}
            </ul>
          ) : (
            <ol key={`list-${elements.length}`} className="list-decimal">
              {items}
            </ol>
          )
        );
        listItems = [];
        listType = null;
      }
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code block
      if (line.startsWith('```')) {
        flushList();
        if (inCodeBlock) {
          elements.push(
            <pre
              key={`code-${elements.length}`}
              className="bg-gray-100 dark:bg-gray-800 rounded p-3 my-2 overflow-x-auto text-sm"
            >
              <code className={`language-${codeBlockLanguage}`}>{codeBlockContent}</code>
            </pre>
          );
          codeBlockContent = '';
          codeBlockLanguage = '';
        } else {
          codeBlockLanguage = line.slice(3).trim();
        }
        inCodeBlock = !inCodeBlock;
        continue;
      }

      if (inCodeBlock) {
        codeBlockContent += (codeBlockContent ? '\n' : '') + line;
        continue;
      }

      // Headers
      if (line.startsWith('### ')) {
        flushList();
        elements.push(
          <h3 key={i} className="text-lg font-bold mt-4 mb-2">
            {renderInline(line.slice(4))}
          </h3>
        );
        continue;
      }
      if (line.startsWith('## ')) {
        flushList();
        elements.push(
          <h2 key={i} className="text-xl font-bold mt-4 mb-2">
            {renderInline(line.slice(3))}
          </h2>
        );
        continue;
      }
      if (line.startsWith('# ')) {
        flushList();
        elements.push(
          <h1 key={i} className="text-2xl font-bold mt-4 mb-2">
            {renderInline(line.slice(2))}
          </h1>
        );
        continue;
      }

      // Unordered list
      if (line.startsWith('- ') || line.startsWith('* ')) {
        if (listType !== 'ul') {
          flushList();
          listType = 'ul';
        }
        listItems.push(line.slice(2));
        continue;
      }

      // Ordered list
      const orderedMatch = line.match(/^(\d+)\.\s+(.*)/);
      if (orderedMatch) {
        if (listType !== 'ol') {
          flushList();
          listType = 'ol';
        }
        listItems.push(orderedMatch[2]);
        continue;
      }

      // Empty line
      if (line.trim() === '') {
        flushList();
        elements.push(<br key={i} />);
        continue;
      }

      // Regular paragraph
      flushList();
      elements.push(
        <p key={i} className="my-1">
          {renderInline(line)}
        </p>
      );
    }

    flushList();

    // Handle trailing code block
    if (inCodeBlock && codeBlockContent) {
      elements.push(
        <pre
          key="code-final"
          className="bg-gray-100 dark:bg-gray-800 rounded p-3 my-2 overflow-x-auto text-sm"
        >
          <code>{codeBlockContent}</code>
        </pre>
      );
    }

    return elements;
  };

  const renderInline = (text: string): React.ReactNode => {
    // Inline code
    text = text.replace(
      /`([^`]+)`/g,
      '<code class="bg-gray-100 dark:bg-gray-800 px-1 rounded text-sm font-mono">$1</code>'
    );

    // Bold
    text = text.replace(
      /\*\*([^*]+)\*\*/g,
      '<strong class="font-bold">$1</strong>'
    );

    // Italic
    text = text.replace(
      /\*([^*]+)\*/g,
      '<em class="italic">$1</em>'
    );

    // Links
    text = text.replace(
      /\[([^\]]+)\]\(([^)]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-blue-500 hover:underline">$1</a>'
    );

    return <span dangerouslySetInnerHTML={{ __html: text }} />;
  };

  return (
    <div className={`markdown-content prose dark:prose-invert max-w-none ${className}`}>
      {renderMarkdown(content)}
    </div>
  );
};
