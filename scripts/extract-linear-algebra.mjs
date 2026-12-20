#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const SOURCE_MD = path.resolve(APP_ROOT, '../Linear_Algebra_JAM_MS_2027_Problem_Set.md');
const UNIT_OUT = path.resolve(APP_ROOT, 'src/data/units/linear-algebra.json');
const FLAT_OUT = path.resolve(APP_ROOT, 'src/data/problems.json');

const TOLERANCE_OVERRIDES = {
  '0.20': { tolerance: 0.01, rangeLabel: '0.19 to 0.21 (2 d.p.)', roundingRule: 'Round off to two decimal places' },
  '0.50': { tolerance: 0.01, rangeLabel: '0.49 to 0.51 (2 d.p.)', roundingRule: 'Round off to two decimal places' },
  '1.73': { tolerance: 0.01, rangeLabel: '1.72 to 1.74 (2 d.p.)', roundingRule: 'Round off to two decimal places' },
  '5.00': { tolerance: 0.01, rangeLabel: '4.99 to 5.01 (2 d.p.)', roundingRule: 'Round off to two decimal places' },
  '6.32': { tolerance: 0.01, rangeLabel: '6.31 to 6.33 (2 d.p.)', roundingRule: 'Round off to two decimal places' },
};

function splitMdRow(row) {
  let s = row.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  const cells = [];
  let cur = '';
  let inMath = false;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (ch === '\\' && i + 1 < s.length) {
      cur += s.slice(i, i + 2);
      i++;
      continue;
    }
    if (ch === '$') {
      inMath = !inMath;
      cur += ch;
    } else if (ch === '|' && !inMath) {
      cells.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur.trim());
  return cells;
}

function stripOuterBold(s) {
  return s.replace(/^\*\*(.*)\*\*$/, '$1').trim();
}

function extractPatterns(md) {
  const secMatch = md.match(/### 1\.2 Master Pattern Taxonomy[^\n]*\n([\s\S]*?)\n### 1\.3/);
  if (!secMatch) throw new Error('Could not find Section 1.2 Master Pattern Taxonomy');
  const lines = secMatch[1].split('\n').filter((l) => l.trim().startsWith('|'));
  const rows = lines.slice(2).map(splitMdRow);
  return rows.map((cells) => {
    const [idRaw, archRaw, pyqRaw, notesRef, theorem, spotItFast, traps] = cells;
    const id = stripOuterBold(idRaw);
    const flagged = /\*\*\[FLAGGED\]\*\*/i.test(archRaw) || /\[FLAGGED\]/i.test(archRaw);
    const title = archRaw.replace(/\s*\*\*\[FLAGGED\]\*\*/i, '').replace(/\s*\[FLAGGED\]/i, '').trim();
    const pyqCountMatch = pyqRaw.match(/\*\*(\d+)\*\*/);
    const pyqCount = pyqCountMatch ? Number(pyqCountMatch[1]) : 0;
    const pyqRefs = [...pyqRaw.matchAll(/`([^`]+)`/g)].map((m) => m[1]);
    return {
      id,
      title,
      flaggedUnderRepresented: flagged,
      pyqCount,
      pyqRefs,
      notesRef: notesRef.trim(),
      theorem: theorem.trim(),
      spotItFast: spotItFast.trim(),
      traps: traps.trim(),
    };
  });
}

function extractExcludedTopics(md) {
  const secMatch = md.match(/### 1\.4 Topics Intentionally Excluded[^\n]*\n([\s\S]*?)\n---\n/);
  if (!secMatch) throw new Error('Could not find Section 1.4 Excluded Topics');
  const lines = secMatch[1].split('\n').filter((l) => l.trim().startsWith('|'));
  return lines.slice(2).map((ln) => {
    const [topic, source, reason] = splitMdRow(ln);
    return {
      topic: stripOuterBold(topic),
      source: source.trim(),
      reason: reason.trim(),
    };
  });
}

function extractModulesAndProblems(md) {
  const step2Match = md.match(/## Step 2[^\n]*\n([\s\S]*?)\n## Step 3/);
  if (!step2Match) throw new Error('Could not find Step 2');
  const step2 = step2Match[1];

  const moduleMatches = [...step2.matchAll(/^### (Module ([A-E]) — [^\n]+)$/gm)];
  if (moduleMatches.length !== 5) {
    throw new Error(`Expected 5 modules, found ${moduleMatches.length}`);
  }

  const modules = [];
  const problems = [];

  for (let i = 0; i < moduleMatches.length; i++) {
    const fullHeader = moduleMatches[i][1];
    const modCode = moduleMatches[i][2];
    const cleanTitle = fullHeader.replace(/\s*\(`Q\d+`–`Q\d+`\)\s*$/, '').trim();
    const start = moduleMatches[i].index + moduleMatches[i][0].length;
    const end = i + 1 < moduleMatches.length ? moduleMatches[i + 1].index : step2.length;
    const chunk = step2.slice(start, end);

    const blocks = chunk.split(/\n---\s*\n+/);
    const qIds = [];
    for (const rawBlock of blocks) {
      const b = rawBlock.trim();
      if (!b || b === '---') continue;
      const m = b.match(/^#### Q(\d+)\s*\n([^\n]+)\n+([\s\S]*)$/);
      if (!m) throw new Error(`Failed to parse problem block:\n${b.slice(0, 140)}`);
      const number = Number(m[1]);
      const id = `Q${number}`;
      const tagLine = m[2].trim();
      const body = m[3].trim();

      const patternId = tagLine.match(/\[Pattern ID:\s*(P\d+)\]/)?.[1];
      const format = tagLine.match(/\[Format:\s*(MCQ|MSQ|NAT)\]/)?.[1];
      const difficulty = tagLine.match(/\[Difficulty:\s*(Core|Exam-Standard|Trap-Heavy)\]/)?.[1];
      const targetMinutes = Number(tagLine.match(/\[Target Time:\s*([\d.]+)\s*min\]/)?.[1]);
      const isHybrid = tagLine.includes('[Hybrid/Twist]');
      const styleTag = tagLine.includes('[PYQ-Style]') ? 'PYQ-Style' : 'Practice';

      if (!patternId || !format || !difficulty || Number.isNaN(targetMinutes)) {
        throw new Error(`Incomplete tags on ${id}: ${tagLine}`);
      }

      let stem = body;
      let options = [];
      const optIdx = body.search(/\n- \(A\) /);
      if (optIdx !== -1) {
        stem = body.slice(0, optIdx).trim();
        const optsRaw = body.slice(optIdx).trim();
        options = [...optsRaw.matchAll(/^- \(([A-D])\)\s+(.+)$/gm)].map((om) => ({
          label: om[1],
          text: om[2].trim(),
        }));
        if (options.length !== 4) {
          throw new Error(`Expected 4 options for ${id}, found ${options.length}`);
        }
      }

      // Mirror IIT JAM MS mark weights: Core = 1 mark (-1/3 MCQ), Exam-Standard/Trap-Heavy = 2 marks (-2/3 MCQ); MSQ/NAT = 0 negative
      const marks = format === 'MSQ' ? 2 : difficulty === 'Core' ? 1 : 2;
      const negativeMarks = format === 'MCQ' ? (marks === 1 ? 1 / 3 : 2 / 3) : 0;

      qIds.push(id);
      problems.push({
        id,
        number,
        unitId: 'linear-algebra',
        moduleId: modCode,
        moduleTitle: cleanTitle,
        patternId,
        format,
        difficulty,
        targetMinutes,
        isHybrid,
        styleTag,
        marks,
        negativeMarks,
        stem,
        options,
      });
    }

    modules.push({
      id: modCode,
      title: cleanTitle,
      rangeLabel: `${qIds[0]}–${qIds[qIds.length - 1]}`,
      count: qIds.length,
    });
  }

  return { modules, problems };
}

function extractSolutions(md) {
  const solMatch = md.match(/### 3\.2 Fast Exam-Hall Micro-Solutions[^\n]*\n([\s\S]*)$/);
  if (!solMatch) throw new Error('Could not find Section 3.2 Micro-Solutions');
  const solText = solMatch[1];

  const blocks = solText.split(/\n(?=- \*\*Q\d+\s*→)/);
  const map = new Map();
  for (const raw of blocks) {
    const b = raw.trim();
    if (!b.startsWith('- **Q')) continue;
    const m = b.match(/^- \*\*Q(\d+)\s*→\s*([^*]+)\*\*:\s*([\s\S]*)$/);
    if (!m) throw new Error(`Could not parse solution:\n${b.slice(0, 140)}`);
    const id = `Q${Number(m[1])}`;
    const rawAns = m[2].replace(/`/g, '').trim();
    const lines = m[3].split('\n').map((l) => l.trim()).filter(Boolean);
    let explanation = lines[0];
    let shortcut = '';
    let commonMistake = '';
    for (const ln of lines.slice(1)) {
      if (ln.startsWith('- *Shortcut*:')) {
        shortcut = ln.slice('- *Shortcut*:'.length).trim();
      } else if (ln.startsWith('- *Common mistake*:')) {
        commonMistake = ln.slice('- *Common mistake*:'.length).trim();
      } else if (ln.startsWith('#### ')) {
        // Module header at end of previous block — stop
        break;
      } else {
        explanation += ' ' + ln;
      }
    }
    map.set(id, { rawAns, explanation, shortcut, commonMistake });
  }
  return map;
}

function parseAnswer(format, rawAns) {
  if (format === 'NAT') {
    const num = Number(rawAns);
    if (Number.isNaN(num)) throw new Error(`Invalid NAT numeric answer: ${rawAns}`);
    const meta = TOLERANCE_OVERRIDES[rawAns];
    if (meta) {
      return {
        display: rawAns,
        numericValue: num,
        tolerance: meta.tolerance,
        rangeLabel: meta.rangeLabel,
        roundingRule: meta.roundingRule,
      };
    }
    return {
      display: rawAns,
      numericValue: num,
      tolerance: 1e-6,
      rangeLabel: `Exact integer (${rawAns})`,
      roundingRule: 'Exact integer value',
    };
  }
  const letters = [...rawAns.matchAll(/\b([A-D])\b/g)].map((m) => m[1]);
  // For MCQ entries like "(A) 180", take only the first option letter inside parentheses
  if (format === 'MCQ') {
    const first = rawAns.match(/\(([A-D])\)/)?.[1] ?? letters[0];
    if (!first) throw new Error(`Invalid MCQ answer: ${rawAns}`);
    return { display: `(${first})`, options: [first] };
  }
  const parenBlock = rawAns.match(/\(([A-D,\s]+)\)/)?.[1];
  const msqOpts = parenBlock
    ? parenBlock.split(',').map((s) => s.trim()).filter(Boolean).sort()
    : [...new Set(letters)].sort();
  if (msqOpts.length === 0) throw new Error(`Invalid MSQ answer: ${rawAns}`);
  return { display: `(${msqOpts.join(', ')})`, options: msqOpts };
}

function main() {
  // Preserve existing enriched fields when re-running extraction
  let prevPatterns = new Map();
  let prevProblems = new Map();
  if (fs.existsSync(UNIT_OUT)) {
    const existing = JSON.parse(fs.readFileSync(UNIT_OUT, 'utf8'));
    prevPatterns = new Map((existing.patterns || []).map((p) => [p.id, p]));
    prevProblems = new Map((existing.problems || []).map((q) => [q.id, q]));
  }

  const md = fs.readFileSync(SOURCE_MD, 'utf8');
  const patterns = extractPatterns(md).map((pat) => {
    const prev = prevPatterns.get(pat.id);
    if (!prev) return pat;
    const kept = {};
    for (const k of ['archetypeSummary', 'coverageNote', 'theoremPoints', 'spotItFastPoints', 'trapPoints']) {
      if (prev[k] !== undefined) kept[k] = prev[k];
    }
    return { ...pat, ...kept };
  });
  const patternMap = new Map(patterns.map((p) => [p.id, p]));
  const excludedTopics = extractExcludedTopics(md);
  const { modules, problems } = extractModulesAndProblems(md);
  const solMap = extractSolutions(md);

  const enriched = problems.map((p) => {
    const sol = solMap.get(p.id);
    if (!sol) throw new Error(`Missing solution for ${p.id}`);
    const pat = patternMap.get(p.patternId);
    if (!pat) throw new Error(`Unknown patternId ${p.patternId} on ${p.id}`);
    const answer = parseAnswer(p.format, sol.rawAns);
    const prevSol = prevProblems.get(p.id)?.solution || {};
    const keptSol = {};
    for (const k of ['fastSteps', 'standardSteps', 'otherApproaches', 'commonMistakes', 'spotItFastPoints', 'patternTrapPoints']) {
      if (prevSol[k] !== undefined) keptSol[k] = prevSol[k];
    }
    return {
      ...p,
      answer,
      solution: {
        explanation: sol.explanation,
        shortcut: prevSol.shortcut || sol.shortcut || undefined,
        commonMistake: sol.commonMistake,
        spotItFast: pat.spotItFast,
        notesRef: pat.notesRef,
        patternTrap: pat.traps,
        ...keptSol,
      },
    };
  });

  const unitPayload = {
    unitId: 'linear-algebra',
    syllabusSection: 'Section 3 — Matrices and Determinants',
    title: 'Linear Algebra',
    exam: 'IIT JAM Mathematical Statistics (MS) 2027',
    edition: 'Strict 2027 Syllabus Edition',
    totalProblems: enriched.length,
    totalPatterns: patterns.length,
    totalTargetMinutes: enriched.reduce((acc, p) => acc + p.targetMinutes, 0),
    modules,
    patterns,
    excludedTopics,
    problems: enriched,
  };

  fs.mkdirSync(path.dirname(UNIT_OUT), { recursive: true });
  fs.writeFileSync(UNIT_OUT, JSON.stringify(unitPayload, null, 2) + '\n', 'utf8');
  fs.writeFileSync(FLAT_OUT, JSON.stringify(unitPayload, null, 2) + '\n', 'utf8');

  console.log(`Extracted ${enriched.length} problems across ${patterns.length} patterns and ${modules.length} modules.`);
  console.log(`Wrote: ${UNIT_OUT}`);
  console.log(`Wrote: ${FLAT_OUT}`);
}

main();
