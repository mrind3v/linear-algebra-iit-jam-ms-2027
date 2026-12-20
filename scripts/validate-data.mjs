#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import katex from 'katex';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const UNIT_PATH = path.resolve(APP_ROOT, 'src/data/units/linear-algebra.json');

const FORBIDDEN_2027 = [
  /wronskian/i,
  /jordan/i,
  /minimal polynomial/i,
  /m_a\(x\)/i,
  /m_b\(x\)/i,
  /diagonaliz/i,
  /z\[\\sqrt/i,
  /q\(\\sqrt/i,
  /linear transformation/i,
  /linear operator/i,
  /\[t\]_b/i,
  /p\(\\mathbb\{r\}\)/i,
  /p_2\(\\mathbb\{r\}\)/i,
  /\\mathbb\{r\}\(\\mathbb\{q\}\)/i,
];

function extractMathExpressions(text) {
  const exprs = [];
  if (!text) return exprs;
  let i = 0;
  while (i < text.length) {
    if (text.startsWith('$$', i)) {
      const j = text.indexOf('$$', i + 2);
      if (j === -1) throw new Error(`Unclosed $$ in: ${text.slice(i, i + 80)}`);
      exprs.push({ expr: text.slice(i + 2, j), displayMode: true });
      i = j + 2;
    } else if (text[i] === '$' && text[i - 1] !== '\\') {
      let j = i + 1;
      while (j < text.length) {
        if (text[j] === '\\' && j + 1 < text.length) {
          j += 2;
        } else if (text[j] === '$') {
          break;
        } else {
          j++;
        }
      }
      if (j >= text.length) throw new Error(`Unclosed $ in: ${text.slice(i, i + 80)}`);
      exprs.push({ expr: text.slice(i + 1, j), displayMode: false });
      i = j + 1;
    } else {
      i++;
    }
  }
  return exprs;
}

function main() {
  const unit = JSON.parse(fs.readFileSync(UNIT_PATH, 'utf8'));
  const errors = [];

  if (unit.problems.length !== 97) errors.push(`Expected 97 problems, got ${unit.problems.length}`);
  if (unit.patterns.length !== 19) errors.push(`Expected 19 patterns, got ${unit.patterns.length}`);

  const patternIds = new Set(unit.patterns.map((p) => p.id));
  let mathChecked = 0;

  function checkKatex(label, text) {
    try {
      const exprs = extractMathExpressions(text);
      for (const { expr, displayMode } of exprs) {
        katex.renderToString(expr, { displayMode, throwOnError: true, strict: 'ignore' });
        mathChecked++;
      }
    } catch (err) {
      errors.push(`KaTeX error in ${label}: ${err.message}`);
    }
  }

  for (const pat of unit.patterns) {
    checkKatex(`${pat.id}.title`, pat.title);
    checkKatex(`${pat.id}.theorem`, pat.theorem);
    checkKatex(`${pat.id}.spotItFast`, pat.spotItFast);
    checkKatex(`${pat.id}.traps`, pat.traps);
  }

  unit.problems.forEach((p, idx) => {
    const expectedId = `Q${idx + 1}`;
    if (p.id !== expectedId) errors.push(`Order mismatch at ${idx}: got ${p.id}, expected ${expectedId}`);
    if (!patternIds.has(p.patternId)) errors.push(`${p.id}: unknown patternId ${p.patternId}`);
    if (!p.stem?.trim()) errors.push(`${p.id}: empty stem`);
    if (p.format === 'MCQ' || p.format === 'MSQ') {
      if (!Array.isArray(p.options) || p.options.length !== 4) errors.push(`${p.id}: expected 4 options`);
      if (!Array.isArray(p.answer?.options) || p.answer.options.length === 0) errors.push(`${p.id}: missing answer options`);
      if (p.format === 'MCQ' && p.answer?.options?.length !== 1) errors.push(`${p.id}: MCQ must have 1 answer option`);
    } else if (p.format === 'NAT') {
      if (typeof p.answer?.numericValue !== 'number' || Number.isNaN(p.answer.numericValue)) {
        errors.push(`${p.id}: invalid NAT numericValue`);
      }
    } else {
      errors.push(`${p.id}: invalid format ${p.format}`);
    }
    if (!p.solution?.explanation?.trim()) errors.push(`${p.id}: missing explanation`);
    if (!p.solution?.commonMistake?.trim()) errors.push(`${p.id}: missing commonMistake`);
    if (!p.solution?.spotItFast?.trim()) errors.push(`${p.id}: missing spotItFast`);

    // Strict 2027 compliance check
    const probText = [p.stem, ...(p.options || []).map((o) => o.text)].join('\n');
    for (const re of FORBIDDEN_2027) {
      if (re.test(probText)) errors.push(`${p.id}: forbidden out-of-2027 term ${re}`);
    }

    checkKatex(`${p.id}.stem`, p.stem);
    for (const o of p.options || []) {
      checkKatex(`${p.id}.opt.${o.label}`, o.text);
    }
    checkKatex(`${p.id}.explanation`, p.solution.explanation);
    checkKatex(`${p.id}.shortcut`, p.solution.shortcut);
    checkKatex(`${p.id}.commonMistake`, p.solution.commonMistake);
  });

  console.log(`Validated ${unit.problems.length} problems, ${unit.patterns.length} patterns, ${mathChecked} KaTeX math expressions.`);
  if (errors.length > 0) {
    console.error(`VALIDATION FAILED (${errors.length} error(s)):`);
    for (const e of errors) console.error('  -', e);
    process.exit(1);
  }
  console.log('ALL DATA & KATEX CHECKS PASSED!');
}

main();
