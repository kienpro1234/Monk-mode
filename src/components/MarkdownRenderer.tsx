import React from 'react';

interface MarkdownRendererProps {
  content: string;
  className?: string;
  onToggleCheckbox?: (checkboxIndex: number) => void;
}

function renderInline(text: string): React.ReactNode[] {
  // Tokenize inline markdown safely into React elements (zero dangerouslySetInnerHTML!)
  const tokens: React.ReactNode[] = [];
  const pattern =
    /(\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\*[^*\n]+\*|~~[^~]+~~|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)|(https?:\/\/[^\s<]+))/g;

  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let keyCounter = 0;

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIdx) {
      tokens.push(text.slice(lastIdx, match.index));
    }
    const raw = match[0];
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(<strong key={`b-${keyCounter++}`}>{raw.slice(2, -2)}</strong>);
    } else if (raw.startsWith('__') && raw.endsWith('__')) {
      tokens.push(<strong key={`u-${keyCounter++}`}>{raw.slice(2, -2)}</strong>);
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code key={`c-${keyCounter++}`} className="nv-md-inline-code">
          {raw.slice(1, -1)}
        </code>
      );
    } else if (raw.startsWith('*') && raw.endsWith('*')) {
      tokens.push(<em key={`i-${keyCounter++}`}>{raw.slice(1, -1)}</em>);
    } else if (raw.startsWith('~~') && raw.endsWith('~~')) {
      tokens.push(<del key={`s-${keyCounter++}`}>{raw.slice(2, -2)}</del>);
    } else if (match[2] && match[3]) {
      tokens.push(
        <a
          key={`a-${keyCounter++}`}
          href={match[3]}
          target="_blank"
          rel="noopener noreferrer"
          className="nv-md-link"
          onClick={(e) => e.stopPropagation()}
        >
          {match[2]}
        </a>
      );
    } else if (match[4]) {
      tokens.push(
        <a
          key={`url-${keyCounter++}`}
          href={match[4]}
          target="_blank"
          rel="noopener noreferrer"
          className="nv-md-link"
          onClick={(e) => e.stopPropagation()}
        >
          {match[4]}
        </a>
      );
    } else {
      tokens.push(raw);
    }
    lastIdx = match.index + raw.length;
  }

  if (lastIdx < text.length) {
    tokens.push(text.slice(lastIdx));
  }
  return tokens;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = React.memo(({
  content,
  className = '',
  onToggleCheckbox,
}) => {
  if (!content || !content.trim()) {
    return null;
  }

  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let checkboxIndex = 0;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      blocks.push(<hr key={`hr-${i}`} className="nv-md-hr" />);
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith('```')) {
      const codeLines: string[] = [];
      const startLine = i;
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i++;
      }
      if (i < lines.length) i++;
      blocks.push(
        <pre key={`code-${startLine}`} className="nv-md-codeblock">
          <code>{codeLines.join('\n')}</code>
        </pre>
      );
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      if (level === 1) {
        blocks.push(
          <h3 key={`h1-${i}`} className="nv-md-h1">
            {renderInline(text)}
          </h3>
        );
      } else if (level === 2) {
        blocks.push(
          <h4 key={`h2-${i}`} className="nv-md-h2">
            {renderInline(text)}
          </h4>
        );
      } else {
        blocks.push(
          <h5 key={`h3-${i}`} className="nv-md-h3">
            {renderInline(text)}
          </h5>
        );
      }
      i++;
      continue;
    }

    // Blockquote / Callout
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      const startLine = i;
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push(
        <blockquote key={`bq-${startLine}`} className="nv-md-quote">
          {quoteLines.map((ql, idx) => (
            <div key={idx}>{ql ? renderInline(ql) : '\u00A0'}</div>
          ))}
        </blockquote>
      );
      continue;
    }

    // Task checklist or bullet list
    if (/^\s*[-*]\s+/.test(line)) {
      const listItems: React.ReactNode[] = [];
      const startLine = i;
      while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
        const curLine = lines[i];
        const taskMatch = curLine.match(/^\s*[-*]\s+\[([ xX])\]\s*(.*)$/);
        if (taskMatch) {
          const checked = taskMatch[1].toLowerCase() === 'x';
          const text = taskMatch[2];
          const capturedIdx = checkboxIndex++;
          listItems.push(
            <li key={`t-${i}`} className={`nv-md-task-item ${checked ? 'is-checked' : ''}`}>
              <label
                className="nv-md-task-label"
                onClick={(e) => {
                  e.stopPropagation();
                }}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={!onToggleCheckbox}
                  onChange={() => onToggleCheckbox?.(capturedIdx)}
                />
                <span>{renderInline(text)}</span>
              </label>
            </li>
          );
        } else {
          const bulletText = curLine.replace(/^\s*[-*]\s+/, '');
          listItems.push(
            <li key={`li-${i}`} className="nv-md-li">
              {renderInline(bulletText)}
            </li>
          );
        }
        i++;
      }
      blocks.push(
        <ul key={`ul-${startLine}`} className="nv-md-ul">
          {listItems}
        </ul>
      );
      continue;
    }

    // Numbered list
    if (/^\s*\d+\.\s+/.test(line)) {
      const olItems: React.ReactNode[] = [];
      const startLine = i;
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        const text = lines[i].replace(/^\s*\d+\.\s+/, '');
        olItems.push(
          <li key={`ol-${i}`} className="nv-md-li">
            {renderInline(text)}
          </li>
        );
        i++;
      }
      blocks.push(
        <ol key={`ol-${startLine}`} className="nv-md-ol">
          {olItems}
        </ol>
      );
      continue;
    }

    // Paragraph (coalesce consecutive plain lines)
    const paraLines: string[] = [];
    const startLine = i;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,3}\s+|>\s?|```|\s*[-*]\s+|\s*\d+\.\s+|(-{3,}|\*{3,}|_{3,})$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i]);
      i++;
    }
    blocks.push(
      <p key={`p-${startLine}`} className="nv-md-p">
        {paraLines.map((pl, idx) => (
          <React.Fragment key={idx}>
            {idx > 0 && <br />}
            {renderInline(pl)}
          </React.Fragment>
        ))}
      </p>
    );
  }

  return <div className={`nv-md-root ${className}`}>{blocks}</div>;
});
