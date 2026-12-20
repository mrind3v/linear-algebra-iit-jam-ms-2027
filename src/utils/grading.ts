import type {
  PatternStats,
  Problem,
  ResponseValue,
  UnitData,
  UserAttempt,
} from '../types/trainer';

export interface GradeResult {
  isValid: boolean;
  isCorrect: boolean;
  marksRaw: number;
  marksWithNeg: number;
  errorMessage?: string;
}

export function attemptKey(unitId: string, problemId: string): string {
  return `${unitId}:${problemId}`;
}

export function parseNumericInput(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  if (!/^[+-]?(\d+\.?\d*|\.\d+)$/.test(cleaned)) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

export function gradeResponse(problem: Problem, response: ResponseValue | null): GradeResult {
  if (!response) {
    return { isValid: false, isCorrect: false, marksRaw: 0, marksWithNeg: 0, errorMessage: 'Select or enter an answer first.' };
  }

  if (problem.format === 'MCQ') {
    if (response.kind !== 'choice' || response.options.length !== 1) {
      return { isValid: false, isCorrect: false, marksRaw: 0, marksWithNeg: 0, errorMessage: 'Select exactly one option.' };
    }
    const chosen = response.options[0];
    const expected = problem.answer.options?.[0];
    const isCorrect = chosen === expected;
    return {
      isValid: true,
      isCorrect,
      marksRaw: isCorrect ? problem.marks : 0,
      marksWithNeg: isCorrect ? problem.marks : -problem.negativeMarks,
    };
  }

  if (problem.format === 'MSQ') {
    if (response.kind !== 'choice' || response.options.length === 0) {
      return { isValid: false, isCorrect: false, marksRaw: 0, marksWithNeg: 0, errorMessage: 'Select at least one option.' };
    }
    const chosenSorted = [...new Set(response.options)].sort();
    const expectedSorted = [...(problem.answer.options ?? [])].sort();
    const isCorrect =
      chosenSorted.length === expectedSorted.length &&
      chosenSorted.every((val, i) => val === expectedSorted[i]);
    return {
      isValid: true,
      isCorrect,
      marksRaw: isCorrect ? problem.marks : 0,
      marksWithNeg: isCorrect ? problem.marks : 0, // MSQ has zero negative marking in JAM
    };
  }

  // NAT
  if (response.kind !== 'numeric') {
    return { isValid: false, isCorrect: false, marksRaw: 0, marksWithNeg: 0, errorMessage: 'Enter a numerical value.' };
  }
  const parsed = parseNumericInput(response.raw);
  if (parsed === null) {
    return { isValid: false, isCorrect: false, marksRaw: 0, marksWithNeg: 0, errorMessage: 'Enter a valid number (e.g., 12, -2, or 1.73).' };
  }
  const expected = problem.answer.numericValue ?? 0;
  const tol = problem.answer.tolerance ?? 1e-6;
  const isCorrect = Math.abs(parsed - expected) <= tol + 1e-12;
  return {
    isValid: true,
    isCorrect,
    marksRaw: isCorrect ? problem.marks : 0,
    marksWithNeg: isCorrect ? problem.marks : 0, // NAT has zero negative marking in JAM
  };
}

export function formatMarks(value: number): string {
  if (Number.isInteger(value)) return `${value}`;
  return value.toFixed(2);
}

export function formatResponseSummary(_problem: Problem, response: ResponseValue | null): string {
  if (!response) return '—';
  if (response.kind === 'choice') {
    return response.options.length > 0 ? `(${[...response.options].sort().join(', ')})` : '—';
  }
  return response.raw.trim() || '—';
}

export function computePatternStats(
  unit: UnitData,
  attempts: Record<string, UserAttempt>
): PatternStats[] {
  return unit.patterns.map((pattern) => {
    const probs = unit.problems.filter((p) => p.patternId === pattern.id);
    let attempted = 0;
    let correct = 0;
    let incorrect = 0;
    let scoreRaw = 0;
    let scoreWithNeg = 0;
    let maxAttemptedMarks = 0;

    for (const p of probs) {
      const a = attempts[attemptKey(unit.unitId, p.id)];
      if (!a) continue;
      attempted++;
      maxAttemptedMarks += p.marks;
      scoreRaw += a.marksAwardedRaw;
      scoreWithNeg += a.marksAwardedWithNeg;
      if (a.isCorrect) correct++;
      else incorrect++;
    }

    const accuracy = attempted > 0 ? (correct / attempted) * 100 : null;
    const isWeak =
      (attempted > 0 && accuracy !== null && accuracy < 70) ||
      (attempted === 0 && pattern.flaggedUnderRepresented);

    return {
      pattern,
      total: probs.length,
      attempted,
      correct,
      incorrect,
      accuracy,
      scoreRaw,
      scoreWithNeg,
      maxAttemptedMarks,
      isWeak,
    };
  });
}

export function buildWeakPatternQueue(stats: PatternStats[]): PatternStats[] {
  return [...stats]
    .filter((s) => s.isWeak)
    .sort((a, b) => {
      // Attempted weak patterns first (lowest accuracy first), then unattempted flagged patterns
      if (a.accuracy !== null && b.accuracy !== null) {
        if (a.accuracy !== b.accuracy) return a.accuracy - b.accuracy;
        return b.incorrect - a.incorrect;
      }
      if (a.accuracy !== null) return -1;
      if (b.accuracy !== null) return 1;
      return (b.pattern.flaggedUnderRepresented ? 1 : 0) - (a.pattern.flaggedUnderRepresented ? 1 : 0);
    });
}
