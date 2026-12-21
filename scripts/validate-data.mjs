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

  if (unit.problems.length !== 121) errors.push(`Expected 121 problems, got ${unit.problems.length}`);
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

  function checkForbidden(label, text) {
    if (!text) return;
    for (const re of FORBIDDEN_2027) {
      if (re.test(text)) errors.push(`${label}: forbidden out-of-2027 term ${re}`);
    }
  }

  for (const pat of unit.patterns) {
    checkKatex(`${pat.id}.title`, pat.title);
    checkKatex(`${pat.id}.theorem`, pat.theorem);
    checkKatex(`${pat.id}.spotItFast`, pat.spotItFast);
    checkKatex(`${pat.id}.traps`, pat.traps);

    if (typeof pat.archetypeSummary !== 'string' || pat.archetypeSummary.trim().length < 60) {
      errors.push(`${pat.id}: archetypeSummary must be a string >= 60 chars`);
    } else {
      checkKatex(`${pat.id}.archetypeSummary`, pat.archetypeSummary);
      checkForbidden(`${pat.id}.archetypeSummary`, pat.archetypeSummary);
    }
    if (typeof pat.coverageNote !== 'string' || pat.coverageNote.trim().length < 60) {
      errors.push(`${pat.id}: coverageNote must be a string >= 60 chars`);
    } else {
      checkKatex(`${pat.id}.coverageNote`, pat.coverageNote);
      checkForbidden(`${pat.id}.coverageNote`, pat.coverageNote);
    }

    if (!Array.isArray(pat.theoremPoints) || pat.theoremPoints.length < 2) {
      errors.push(`${pat.id}: theoremPoints must have >= 2 items`);
    } else {
      pat.theoremPoints.forEach((s, i) => {
        checkKatex(`${pat.id}.theoremPoints[${i}]`, s);
        checkForbidden(`${pat.id}.theoremPoints[${i}]`, s);
      });
    }
    if (!Array.isArray(pat.spotItFastPoints) || pat.spotItFastPoints.length < 2) {
      errors.push(`${pat.id}: spotItFastPoints must have >= 2 items`);
    } else {
      pat.spotItFastPoints.forEach((s, i) => {
        checkKatex(`${pat.id}.spotItFastPoints[${i}]`, s);
        checkForbidden(`${pat.id}.spotItFastPoints[${i}]`, s);
      });
    }
    if (!Array.isArray(pat.trapPoints) || pat.trapPoints.length < 2) {
      errors.push(`${pat.id}: trapPoints must have >= 2 items`);
    } else {
      pat.trapPoints.forEach((s, i) => {
        checkKatex(`${pat.id}.trapPoints[${i}]`, s);
        checkForbidden(`${pat.id}.trapPoints[${i}]`, s);
      });
    }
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

    const sol = p.solution;
    if (!Array.isArray(sol?.fastSteps) || sol.fastSteps.length < 2) errors.push(`${p.id}: fastSteps must have >= 2 items`);
    if (!Array.isArray(sol?.standardSteps) || sol.standardSteps.length < 2) errors.push(`${p.id}: standardSteps must have >= 2 items`);
    if (!Array.isArray(sol?.otherApproaches) || sol.otherApproaches.length < 1) errors.push(`${p.id}: otherApproaches must have >= 1 item`);
    if (!Array.isArray(sol?.commonMistakes) || sol.commonMistakes.length < 2) errors.push(`${p.id}: commonMistakes must have >= 2 items`);

    checkForbidden(`${p.id}.stem`, p.stem);
    for (const o of p.options || []) {
      checkForbidden(`${p.id}.opt.${o.label}`, o.text);
      checkKatex(`${p.id}.opt.${o.label}`, o.text);
    }
    checkKatex(`${p.id}.stem`, p.stem);
    checkKatex(`${p.id}.shortcut`, sol?.shortcut);
    checkForbidden(`${p.id}.shortcut`, sol?.shortcut);

    (sol?.fastSteps || []).forEach((s, i) => {
      checkKatex(`${p.id}.fastSteps[${i}]`, s);
      checkForbidden(`${p.id}.fastSteps[${i}]`, s);
    });
    (sol?.standardSteps || []).forEach((s, i) => {
      checkKatex(`${p.id}.standardSteps[${i}]`, s);
      checkForbidden(`${p.id}.standardSteps[${i}]`, s);
    });
    (sol?.otherApproaches || []).forEach((s, i) => {
      checkKatex(`${p.id}.otherApproaches[${i}]`, s);
      checkForbidden(`${p.id}.otherApproaches[${i}]`, s);
    });
    (sol?.commonMistakes || []).forEach((s, i) => {
      checkKatex(`${p.id}.commonMistakes[${i}]`, s);
      checkForbidden(`${p.id}.commonMistakes[${i}]`, s);
    });
  });

  console.log(`Validated ${unit.problems.length} problems, ${unit.patterns.length} patterns, ${mathChecked} KaTeX math expressions.`);
  if (errors.length > 0) {
    console.error(`VALIDATION FAILED (${errors.length} error(s)):`);
    for (const e of errors.slice(0, 60)) console.error('  -', e);
    if (errors.length > 60) console.error(`  ... and ${errors.length - 60} more`);
    process.exit(1);
  }
  console.log('ALL ENRICHED DATA, STRICT-2027 & KATEX CHECKS PASSED!');
}

main();
