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
  breakLongEquations?: boolean;
}

const RELATION_RE = /(=|\\implies|\\Rightarrow|\\iff|\\le|\\ge|\\neq|\\to)/;

function shouldPromoteEquation(expr: string): boolean {
  if (expr.includes('\\begin{')) return true;
  return expr.length >= 34 && RELATION_RE.test(expr);
}

interface ProcessedToken {
  type: Token['type'] | 'block-equation';
  value: string;
  punct?: string;
}

function renderTextWithBreaks(value: string, keyPrefix: number) {
  if (!value.includes('\n')) return <span key={keyPrefix}>{value}</span>;
  const lines = value.split('\n');
  return (
    <span key={keyPrefix}>
      {lines.map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {line}
        </span>
      ))}
    </span>
  );
}

export function MathText({ text, className, breakLongEquations = false }: MathTextProps) {
  const tokens = useMemo<ProcessedToken[]>(() => {
    const raw = tokenize(text ?? '');
    if (!breakLongEquations) return raw;
    const out: ProcessedToken[] = [];
    for (let i = 0; i < raw.length; i++) {
      const tok = raw[i];
      if (tok.type === 'inline-math' && shouldPromoteEquation(tok.value)) {
        let punct: string | undefined;
        const next = raw[i + 1];
        if (next && next.type === 'text') {
          const m = next.value.match(/^([.,:;])(\s*)/);
          if (m) {
            punct = m[1];
            const rest = next.value.slice(m[0].length);
            if (rest) {
              raw[i + 1] = { ...next, value: rest };
            } else {
              raw[i + 1] = { ...next, value: '' };
            }
          }
        }
        out.push({ type: 'block-equation', value: tok.value, punct });
        continue;
      }
      if (tok.type === 'text' && tok.value === '') continue;
      out.push(tok);
    }
    return out;
  }, [text, breakLongEquations]);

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
        if (tok.type === 'block-equation') {
          return (
            <span key={idx} className="math-block-line">
              <span
                className="math-inline"
                dangerouslySetInnerHTML={{ __html: renderKatex(tok.value, false) }}
              />
              {tok.punct && <span className="math-block-punct">{tok.punct}</span>}
            </span>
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
        return renderTextWithBreaks(tok.value, idx);
      })}
    </span>
  );
}
