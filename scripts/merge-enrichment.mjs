#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, '..');
const DEFAULT_SCRATCH = '/Users/mrind3v/.gemini/antigravity/brain/97214499-6d0e-406e-a033-dc2e1ad6800a/scratch';
const SCRATCH = process.env.ENRICHMENT_DIR || process.argv[2] || DEFAULT_SCRATCH;

const UNIT_PATH = path.resolve(APP_ROOT, 'src/data/units/linear-algebra.json');
const FLAT_PATH = path.resolve(APP_ROOT, 'src/data/problems.json');

function main() {
  if (!fs.existsSync(SCRATCH)) {
    console.error(`Enrichment directory not found: ${SCRATCH}`);
    console.error('Usage: ENRICHMENT_DIR=/path/to/dir node scripts/merge-enrichment.mjs  (or pass dir as first arg)');
    process.exit(1);
  }
  const unit = JSON.parse(fs.readFileSync(UNIT_PATH, 'utf8'));

  // Snapshot stems, options, answers for byte-for-byte immutability assertion
  const snapshot = unit.problems.map((p) => ({
    id: p.id,
    stem: p.stem,
    options: p.options,
    answer: p.answer,
  }));

  const enrichedPatterns = JSON.parse(
    fs.readFileSync(path.join(SCRATCH, 'enriched_patterns.json'), 'utf8')
  );

  const enrichedProblems = {};
  for (const fname of [
    'enriched_mod_A.json',
    'enriched_mod_B.json',
    'enriched_mod_C.json',
    'enriched_mod_D.json',
    'enriched_mod_E.json',
  ]) {
    const chunk = JSON.parse(fs.readFileSync(path.join(SCRATCH, fname), 'utf8'));
    Object.assign(enrichedProblems, chunk);
  }

  // Merge patterns
  unit.patterns = unit.patterns.map((pat) => {
    const ep = enrichedPatterns[pat.id];
    if (!ep) throw new Error(`Missing enriched pattern: ${pat.id}`);
    return {
      ...pat,
      theoremPoints: ep.theoremPoints,
      spotItFastPoints: ep.spotItFastPoints,
      trapPoints: ep.trapPoints,
    };
  });
  const patternMap = new Map(unit.patterns.map((p) => [p.id, p]));

  // Merge problems (strictly touching ONLY solution enrichment fields!)
  unit.problems = unit.problems.map((p, idx) => {
    const ep = enrichedProblems[p.id];
    if (!ep) throw new Error(`Missing enriched problem: ${p.id}`);
    const pat = patternMap.get(p.patternId);
    const updated = {
      ...p,
      solution: {
        ...p.solution,
        fastSteps: ep.fastSteps,
        shortcut: ep.shortcut && ep.shortcut.trim() ? ep.shortcut.trim() : p.solution.shortcut,
        standardSteps: ep.standardSteps,
        otherApproaches: ep.otherApproaches,
        commonMistakes: ep.commonMistakes,
        spotItFastPoints: pat.spotItFastPoints,
        patternTrapPoints: pat.trapPoints,
      },
    };
    // Verify stem, options, and answer are byte-for-byte unchanged
    const snap = snapshot[idx];
    if (
      updated.id !== snap.id ||
      updated.stem !== snap.stem ||
      JSON.stringify(updated.options) !== JSON.stringify(snap.options) ||
      JSON.stringify(updated.answer) !== JSON.stringify(snap.answer)
    ) {
      throw new Error(`Immutability violation detected on ${p.id}`);
    }
    return updated;
  });

  fs.writeFileSync(UNIT_PATH, JSON.stringify(unit, null, 2) + '\n', 'utf8');
  fs.writeFileSync(FLAT_PATH, JSON.stringify(unit, null, 2) + '\n', 'utf8');

  console.log(`Merged ${unit.patterns.length} patterns and ${unit.problems.length} problems cleanly.`);
  console.log('Immutability check PASSED: all 97 stems, options, and answers are byte-for-byte identical.');
}

main();
