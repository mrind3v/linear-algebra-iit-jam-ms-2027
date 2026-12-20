export type QuestionFormat = 'MCQ' | 'MSQ' | 'NAT';
export type DifficultyLevel = 'Core' | 'Exam-Standard' | 'Trap-Heavy';
export type ThemePreference = 'system' | 'light' | 'dark';
export type AppTab = 'practice' | 'mock' | 'audit' | 'analytics' | 'mistakes';

export interface OptionItem {
  label: string;
  text: string;
}

export interface ProblemAnswer {
  display: string;
  options?: string[];
  numericValue?: number;
  tolerance?: number;
  rangeLabel?: string;
  roundingRule?: string;
}

export interface ProblemSolution {
  explanation: string;
  fastSteps?: string[];
  shortcut?: string;
  standardSteps?: string[];
  otherApproaches?: string[];
  commonMistake: string;
  commonMistakes?: string[];
  spotItFast: string;
  spotItFastPoints?: string[];
  notesRef: string;
  patternTrap: string;
  patternTrapPoints?: string[];
}

export interface Problem {
  id: string;
  number: number;
  unitId: string;
  moduleId: string;
  moduleTitle: string;
  patternId: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  targetMinutes: number;
  isHybrid: boolean;
  styleTag: string;
  marks: number;
  negativeMarks: number;
  stem: string;
  options: OptionItem[];
  answer: ProblemAnswer;
  solution: ProblemSolution;
}

export interface PatternMeta {
  id: string;
  title: string;
  archetypeSummary?: string;
  coverageNote?: string;
  flaggedUnderRepresented: boolean;
  pyqCount: number;
  pyqRefs: string[];
  notesRef: string;
  theorem: string;
  theoremPoints?: string[];
  spotItFast: string;
  spotItFastPoints?: string[];
  traps: string;
  trapPoints?: string[];
}

export interface ModuleMeta {
  id: string;
  title: string;
  rangeLabel: string;
  count: number;
}

export interface ExcludedTopic {
  topic: string;
  source: string;
  reason: string;
}

export interface UnitData {
  unitId: string;
  syllabusSection: string;
  title: string;
  exam: string;
  edition: string;
  totalProblems: number;
  totalPatterns: number;
  totalTargetMinutes: number;
  modules: ModuleMeta[];
  patterns: PatternMeta[];
  excludedTopics: ExcludedTopic[];
  problems: Problem[];
}

export type ResponseValue =
  | { kind: 'choice'; options: string[] }
  | { kind: 'numeric'; raw: string };

export interface UserAttempt {
  key: string; // `${unitId}:${problemId}`
  unitId: string;
  problemId: string;
  patternId: string;
  format: QuestionFormat;
  response: ResponseValue;
  isCorrect: boolean;
  marksAwardedRaw: number; // without negative marking
  marksAwardedWithNeg: number; // with JAM negative marking
  maxMarks: number;
  attemptedAt: string;
  attemptsCount: number;
  solutionRevealed?: boolean;
}

export interface MistakeEntry {
  key: string; // `${unitId}:${problemId}`
  unitId: string;
  problemId: string;
  patternId: string;
  format: QuestionFormat;
  difficulty: DifficultyLevel;
  loggedAt: string;
  updatedAt: string;
  autoLogged: boolean;
  note: string;
  resolved: boolean;
}

export interface MockResultItem {
  problemId: string;
  patternId: string;
  format: QuestionFormat;
  status: 'correct' | 'incorrect' | 'unattempted';
  marksRaw: number;
  marksWithNeg: number;
  maxMarks: number;
  response: ResponseValue | null;
}

export interface MockSessionRecord {
  id: string;
  unitId: string;
  presetName: string;
  completedAt: string;
  durationSeconds: number;
  elapsedSeconds: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  scoreRaw: number;
  scoreWithNeg: number;
  maxScore: number;
  items: MockResultItem[];
}

export interface FilterState {
  moduleId: string;
  patternId: string;
  format: string;
  difficulty: string;
  hybridOnly: boolean;
  status: 'all' | 'unattempted' | 'incorrect' | 'correct' | 'flagged' | 'weak';
  search: string;
}

export interface PatternStats {
  pattern: PatternMeta;
  total: number;
  attempted: number;
  correct: number;
  incorrect: number;
  accuracy: number | null; // 0..100 or null if unattempted
  scoreRaw: number;
  scoreWithNeg: number;
  maxAttemptedMarks: number;
  isWeak: boolean;
}
