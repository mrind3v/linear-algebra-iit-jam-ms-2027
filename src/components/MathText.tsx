import { useMemo } from 'react';
import katex from 'katex';

interface Token {
  type: 'display-math' | 'inline-math' | 'code' | 'bold' | 'italic' | 'text';
  value: string;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const n = input.length;

  while (i < n) {
    if (input.startsWith('$$', i)) {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        tokens.push({ type: 'display-math', value: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }
    if (input[i] === '$' && input[i - 1] !== '\\') {
      let end = i + 1;
      while (end < n) {
        if (input[end] === '\\' && end + 1 < n) {
          end += 2;
        } else if (input[end] === '$') {
          break;
        } else {
          end++;
        }
      }
      if (end < n) {
        tokens.push({ type: 'inline-math', value: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end !== -1) {
        tokens.push({ type: 'code', value: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }
    if (input.startsWith('**', i)) {
      const end = input.indexOf('**', i + 2);
      if (end !== -1) {
        tokens.push({ type: 'bold', value: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }
    if (input[i] === '*' && input[i + 1] !== ' ' && input[i + 1] !== '*') {
      const end = input.indexOf('*', i + 1);
      if (end !== -1 && input[end - 1] !== ' ') {
        tokens.push({ type: 'italic', value: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    let j = i + 1;
    while (j < n && input[j] !== '$' && input[j] !== '`' && input[j] !== '*') {
      j++;
    }
    tokens.push({ type: 'text', value: input.slice(i, j) });
    i = j;
  }

  return tokens;
}

function renderKatex(expr: string, displayMode: boolean): string {
  try {
    return katex.renderToString(expr, {
      displayMode,
      throwOnError: false,
      strict: 'ignore',
      trust: false,
    });
  } catch {
    return expr;
  }
}

interface MathTextProps {
  text: string;
  className?: string;
}

export function MathText({ text, className }: MathTextProps) {
  const tokens = useMemo(() => tokenize(text ?? ''), [text]);

  return (
    <span className={className}>
      {tokens.map((tok, idx) => {
        if (tok.type === 'display-math') {
          return (
            <span
              key={idx}
              className="math-display"
              dangerouslySetInnerHTML={{ __html: renderKatex(tok.value, true) }}
            />
          );
        }
        if (tok.type === 'inline-math') {
          return (
            <span
              key={idx}
              className="math-inline"
              dangerouslySetInnerHTML={{ __html: renderKatex(tok.value, false) }}
            />
          );
        }
        if (tok.type === 'code') {
          return (
            <code key={idx} className="inline-code">
              {tok.value}
            </code>
          );
        }
        if (tok.type === 'bold') {
          return (
            <strong key={idx}>
              <MathText text={tok.value} />
            </strong>
          );
        }
        if (tok.type === 'italic') {
          return (
            <em key={idx}>
              <MathText text={tok.value} />
            </em>
          );
        }
        return <span key={idx}>{tok.value}</span>;
      })}
    </span>
  );
}
