import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Play,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { QuestionCard } from './QuestionCard';
import type {
  MockSessionRecord,
  PatternStats,
  Problem,
  ResponseValue,
  UnitData,
} from '../types/trainer';
import { formatMarks } from '../utils/grading';

interface MockPreset {
  id: string;
  title: string;
  desc: string;
  count: number;
  minutes: number;
  featured?: boolean;
  pick: (unit: UnitData, weakPatternIds: Set<string>) => Problem[];
}

function getFullTestMinutes(unit: UnitData): number {
  const rawMinutes =
    unit.totalTargetMinutes ||
    unit.problems.reduce((sum, p) => sum + p.targetMinutes, 0);
  return Math.max(15, Math.ceil(rawMinutes / 5) * 5);
}

function formatDurationBadge(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0
    ? `${h}h (${minutes} min)`
    : `${h}h ${String(m).padStart(2, '0')}m (${minutes} min)`;
}

function buildPresets(unit: UnitData): MockPreset[] {
  const fullMinutes = getFullTestMinutes(unit);
  const mcqCount = unit.problems.filter((p) => p.format === 'MCQ').length;
  const msqCount = unit.problems.filter((p) => p.format === 'MSQ').length;
  const natCount = unit.problems.filter((p) => p.format === 'NAT').length;
  const totalMarks = unit.problems.reduce((sum, p) => sum + p.marks, 0);

  return [
    {
      id: 'full-length',
      title: `Full-Length Test (${unit.totalProblems} Qs)`,
      desc: `All ${unit.totalProblems} questions (${mcqCount} MCQ · ${msqCount} MSQ · ${natCount} NAT · ${totalMarks} marks) across all ${unit.patterns.length} patterns, timed to the full set’s target pace.`,
      count: unit.totalProblems,
      minutes: fullMinutes,
      featured: true,
      pick: (u) => [...u.problems].sort((a, b) => a.number - b.number),
    },
    {
      id: 'mini-jam',
      title: 'JAM MS Mini-Mock (20 Qs)',
      desc: 'Balanced mix of MCQ, MSQ, and NAT across all 19 strict-2027 patterns.',
      count: 20,
      minutes: 42,
      pick: (u) => {
        const mcqs = u.problems.filter((p) => p.format === 'MCQ');
        const msqs = u.problems.filter((p) => p.format === 'MSQ');
        const nats = u.problems.filter((p) => p.format === 'NAT');
        const pickEvery = (arr: Problem[], n: number) => {
          const res: Problem[] = [];
          const step = Math.max(1, arr.length / n);
          for (let i = 0; i < n && Math.floor(i * step) < arr.length; i++) {
            res.push(arr[Math.floor(i * step)]);
          }
          return res;
        };
        return [...pickEvery(mcqs, 8), ...pickEvery(msqs, 5), ...pickEvery(nats, 7)].sort(
          (a, b) => a.number - b.number
        );
      },
    },
    {
      id: 'weak-drill',
      title: 'Weak-Pattern Blitz (15 Qs)',
      desc: 'Targets your lowest-accuracy patterns plus unattempted flagged 2027 clauses.',
      count: 15,
      minutes: 32,
      pick: (u, weakIds) => {
        const pool = u.problems.filter((p) => weakIds.has(p.patternId));
        const base = pool.length > 0 ? pool : u.problems;
        return base.slice(0, 15);
      },
    },
    {
      id: 'mod-a',
      title: 'Module A Sprint (Q1–Q26)',
      desc: 'Matrix algebra, special real/complex matrices, determinants, adjoint & inverse.',
      count: 26,
      minutes: 52,
      pick: (u) => u.problems.filter((p) => p.moduleId === 'A'),
    },
    {
      id: 'mod-b',
      title: 'Module B Sprint (Q27–Q47)',
      desc: 'Rank, nullity, echelon forms, linear systems & Cramer’s rule.',
      count: 21,
      minutes: 45,
      pick: (u) => u.problems.filter((p) => p.moduleId === 'B'),
    },
    {
      id: 'mod-c',
      title: 'Module C Sprint (Q48–Q70)',
      desc: 'Characteristic roots, spectral mapping, rank-1 & Cayley–Hamilton.',
      count: 23,
      minutes: 48,
      pick: (u) => u.problems.filter((p) => p.moduleId === 'C'),
    },
    {
      id: 'mod-de',
      title: 'Modules D + E Sprint (Q71–Q97)',
      desc: 'Eigenspaces, quadratic forms, Rⁿ & Cⁿ over R, null space basis & coordinates.',
      count: 27,
      minutes: 55,
      pick: (u) => u.problems.filter((p) => p.moduleId === 'D' || p.moduleId === 'E'),
    },
  ];
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function attachClosedByFallback(dialog: HTMLDialogElement) {
  if ('closedBy' in HTMLDialogElement.prototype) return () => {};
  const outside = (e: PointerEvent) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  const onDown = (e: PointerEvent) => {
    pressedOutside = outside(e);
  };
  const onUp = (e: PointerEvent) => {
    if (pressedOutside && outside(e)) dialog.close();
  };
  dialog.addEventListener('pointerdown', onDown);
  dialog.addEventListener('pointerup', onUp);
  return () => {
    dialog.removeEventListener('pointerdown', onDown);
    dialog.removeEventListener('pointerup', onUp);
  };
}

interface MockViewProps {
  unit: UnitData;
  patternStats: PatternStats[];
  negMarking: boolean;
  mockHistory: MockSessionRecord[];
  activeMock: {
    presetName: string;
    problems: Problem[];
    responses: Record<string, ResponseValue | null>;
    flags: Record<string, boolean>;
    activeIdx: number;
    durationSeconds: number;
    remainingSeconds: number;
  } | null;
  onStartMock: (presetName: string, problems: Problem[], minutes: number) => void;
  onUpdateMockResponse: (problemId: string, val: ResponseValue | null) => void;
  onToggleMockFlag: (problemId: string) => void;
  onSelectMockIndex: (idx: number) => void;
  onSubmitMock: () => MockSessionRecord;
  onAbandonMock: () => void;
  onReviewProblems: (problemIds: string[]) => void;
}

export function MockView({
  unit,
  patternStats,
  negMarking,
  mockHistory,
  activeMock,
  onStartMock,
  onUpdateMockResponse,
  onToggleMockFlag,
  onSelectMockIndex,
  onSubmitMock,
  onAbandonMock,
  onReviewProblems,
}: MockViewProps) {
  const [customCount, setCustomCount] = useState(15);
  const [customMinutes, setCustomMinutes] = useState(30);
  const [customFormat, setCustomFormat] = useState<'all' | 'MCQ' | 'MSQ' | 'NAT'>('all');
  const [lastResult, setLastResult] = useState<MockSessionRecord | null>(null);

  const submitDialogRef = useRef<HTMLDialogElement>(null);
  const resultDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const cleanups: (() => void)[] = [];
    if (submitDialogRef.current) cleanups.push(attachClosedByFallback(submitDialogRef.current));
    if (resultDialogRef.current) cleanups.push(attachClosedByFallback(resultDialogRef.current));
    return () => cleanups.forEach((fn) => fn());
  }, [activeMock, lastResult]);

  const presets = useMemo(() => buildPresets(unit), [unit]);
  const maxCustomMinutes = Math.max(360, getFullTestMinutes(unit));
  const weakIds = new Set(patternStats.filter((s) => s.isWeak).map((s) => s.pattern.id));

  const startCustom = () => {
    const pool =
      customFormat === 'all'
        ? unit.problems
        : unit.problems.filter((p) => p.format === customFormat);
    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const picked = shuffled
      .slice(0, Math.min(customCount, pool.length))
      .sort((a, b) => a.number - b.number);
    if (picked.length > 0) {
      onStartMock(
        `Custom Mock (${picked.length} Qs${customFormat === 'all' ? '' : ` · ${customFormat}`})`,
        picked,
        customMinutes
      );
    }
  };

  const handleConfirmSubmit = () => {
    submitDialogRef.current?.close();
    const record = onSubmitMock();
    setLastResult(record);
    queueMicrotask(() => resultDialogRef.current?.showModal());
  };

  if (activeMock) {
    const cur = activeMock.problems[activeMock.activeIdx];
    const answeredCount = activeMock.problems.filter((p) => {
      const r = activeMock.responses[p.id];
      if (!r) return false;
      return r.kind === 'choice' ? r.options.length > 0 : r.raw.trim().length > 0;
    }).length;

    return (
      <div className="mock-runner">
        <div className="mock-topbar">
          <div>
            <h2 className="mock-title">{activeMock.presetName}</h2>
            <p className="mock-sub">
              Answered <strong>{answeredCount}</strong> / {activeMock.problems.length} &middot;
              No instant feedback until submission
            </p>
          </div>
          <div className="mock-topbar-actions">
            <div className={`mock-clock ${activeMock.remainingSeconds < 120 ? 'is-urgent' : ''}`}>
              <Clock size={16} />
              <span>{formatTime(activeMock.remainingSeconds)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => submitDialogRef.current?.showModal()}
            >
              <Send size={15} />
              <span>Submit Mock</span>
            </button>
            <button type="button" className="btn btn-ghost" onClick={onAbandonMock}>
              Exit
            </button>
          </div>
        </div>

        <div className="mock-layout">
          <aside className="mock-palette-card" aria-label="Mock question palette">
            <div className="palette-header">
              <span>Question Palette</span>
            </div>
            <div className="palette-grid">
              {activeMock.problems.map((p, i) => {
                const r = activeMock.responses[p.id];
                const isAnswered =
                  !!r && (r.kind === 'choice' ? r.options.length > 0 : r.raw.trim().length > 0);
                let cls = 'q-chip';
                if (isAnswered) cls += ' is-answered';
                if (activeMock.flags[p.id]) cls += ' is-flagged';
                if (i === activeMock.activeIdx) cls += ' is-active';
                return (
                  <button
                    key={p.id}
                    type="button"
                    className={cls}
                    onClick={() => onSelectMockIndex(i)}
                  >
                    {i + 1}
                  </button>
                );
              })}
            </div>
            <div className="mock-legend-text">
              <span>Blue = Answered</span>
              <span>Amber border = Flagged</span>
            </div>
          </aside>

          <main className="mock-question-area">
            <QuestionCard
              problem={cur}
              index={activeMock.activeIdx}
              totalInList={activeMock.problems.length}
              response={activeMock.responses[cur.id] ?? null}
              onChangeResponse={(val) => onUpdateMockResponse(cur.id, val)}
              attempt={undefined}
              isFlagged={!!activeMock.flags[cur.id]}
              isInMistakeLog={false}
              negMarking={negMarking}
              validationError={null}
              mode="mock"
              onCheck={() => {}}
              onClear={() => onUpdateMockResponse(cur.id, null)}
              onPrev={() => onSelectMockIndex(Math.max(0, activeMock.activeIdx - 1))}
              onNext={() =>
                onSelectMockIndex(
                  Math.min(activeMock.problems.length - 1, activeMock.activeIdx + 1)
                )
              }
              onToggleFlag={() => onToggleMockFlag(cur.id)}
              onToggleMistakeLog={() => {}}
              onOpenSolution={() => {}}
              solutionOpen={false}
            />
          </main>
        </div>

        <dialog
          ref={submitDialogRef}
          id="mock-submit-dialog"
          className="native-dialog"
          aria-labelledby="submit-dialog-title"
          {...({ closedby: 'any' } as Record<string, string>)}
        >
          <div className="dialog-inner">
            <h1 id="submit-dialog-title" className="dialog-title">
              Submit timed mock?
            </h1>
            <p className="dialog-desc">
              You have answered <strong>{answeredCount}</strong> of{' '}
              <strong>{activeMock.problems.length}</strong> questions with{' '}
              <strong>{formatTime(activeMock.remainingSeconds)}</strong> remaining.
              Unattempted questions receive 0 marks.
            </p>
            <div className="dialog-actions">
              <form method="dialog">
                <button type="submit" className="btn btn-outline" autoFocus>
                  Continue Mock
                </button>
              </form>
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleConfirmSubmit}
              >
                Submit &amp; Grade
              </button>
            </div>
          </div>
        </dialog>
      </div>
    );
  }

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Timed Mock Mode</h1>
          <p className="page-subtitle">
            Exam-style CBT sessions with countdown timer, deferred grading, and JAM negative marking.
          </p>
        </div>
      </div>

      <div className="preset-grid">
        {presets.map((preset) => (
          <div
            key={preset.id}
            className={`preset-card ${preset.featured ? 'is-featured' : ''}`}
          >
            <div className="preset-head">
              <h3>{preset.title}</h3>
              <span className="pill pill-time">
                <Clock size={11} />
                {formatDurationBadge(preset.minutes)}
              </span>
            </div>
            <p className="preset-desc">{preset.desc}</p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() =>
                onStartMock(preset.title, preset.pick(unit, weakIds), preset.minutes)
              }
            >
              <Play size={14} />
              <span>Start Session</span>
            </button>
          </div>
        ))}
      </div>

      <div className="custom-mock-card">
        <h3>Build a Custom Timed Mock</h3>
        <div className="custom-mock-row">
          <label className="field-label">
            <span>Questions</span>
            <input
              type="number"
              min={5}
              max={unit.totalProblems}
              value={customCount}
              onChange={(e) => setCustomCount(Math.max(5, Math.min(unit.totalProblems, Number(e.target.value) || 5)))}
            />
          </label>
          <label className="field-label">
            <span>Duration (min)</span>
            <input
              type="number"
              min={5}
              max={maxCustomMinutes}
              value={customMinutes}
              onChange={(e) => setCustomMinutes(Math.max(5, Math.min(maxCustomMinutes, Number(e.target.value) || 5)))}
            />
          </label>
          <label className="field-label">
            <span>Format Filter</span>
            <select
              value={customFormat}
              onChange={(e) => setCustomFormat(e.target.value as typeof customFormat)}
            >
              <option value="all">Mixed (MCQ + MSQ + NAT)</option>
              <option value="MCQ">MCQ Only</option>
              <option value="MSQ">MSQ Only</option>
              <option value="NAT">NAT Only</option>
            </select>
          </label>
          <button type="button" className="btn btn-secondary" onClick={startCustom}>
            <Play size={14} />
            <span>Launch Custom Mock</span>
          </button>
        </div>
      </div>

      {mockHistory.length > 0 && (
        <section className="history-section">
          <h2 className="section-heading">Recent Mock Sessions</h2>
          <div className="history-list">
            {mockHistory.slice(0, 6).map((m) => (
              <div key={m.id} className="history-card">
                <div>
                  <strong>{m.presetName}</strong>
                  <div className="history-meta">
                    {new Date(m.completedAt).toLocaleString()} &middot; {formatTime(m.elapsedSeconds)} elapsed
                  </div>
                </div>
                <div className="history-score">
                  <strong>
                    {formatMarks(negMarking ? m.scoreWithNeg : m.scoreRaw)} / {m.maxScore}
                  </strong>
                  <span className="history-meta">
                    {m.correctCount}✓ &middot; {m.incorrectCount}✗ &middot; {m.unattemptedCount} skipped
                  </span>
                </div>
                {m.incorrectCount > 0 && (
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() =>
                      onReviewProblems(
                        m.items.filter((it) => it.status === 'incorrect').map((it) => it.problemId)
                      )
                    }
                  >
                    Review Incorrect
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {lastResult && (
        <dialog
          ref={resultDialogRef}
          id="mock-result-dialog"
          className="native-dialog dialog-wide"
          aria-labelledby="result-dialog-title"
          {...({ closedby: 'any' } as Record<string, string>)}
        >
          <div className="dialog-inner">
            <div className="dialog-head-row">
              <h1 id="result-dialog-title" className="dialog-title">
                <Trophy size={20} /> Mock Scorecard
              </h1>
              <form method="dialog">
                <button type="submit" className="icon-btn" aria-label="Close scorecard">
                  <X size={18} />
                </button>
              </form>
            </div>
            <p className="dialog-desc">{lastResult.presetName}</p>
            <div className="score-stat-grid">
              <div className="stat-box">
                <span className="stat-label">With JAM Neg. Marking</span>
                <span className="stat-value">
                  {formatMarks(lastResult.scoreWithNeg)} / {lastResult.maxScore}
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">Raw Score (No Neg.)</span>
                <span className="stat-value">
                  {formatMarks(lastResult.scoreRaw)} / {lastResult.maxScore}
                </span>
              </div>
              <div className="stat-box">
                <span className="stat-label">Correct / Wrong / Skip</span>
                <span className="stat-value">
                  {lastResult.correctCount} / {lastResult.incorrectCount} / {lastResult.unattemptedCount}
                </span>
              </div>
            </div>

            <div className="dialog-actions">
              <form method="dialog">
                <button type="submit" className="btn btn-outline">
                  <CheckCircle2 size={15} />
                  <span>Done</span>
                </button>
              </form>
              {lastResult.incorrectCount > 0 && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => {
                    resultDialogRef.current?.close();
                    onReviewProblems(
                      lastResult.items
                        .filter((it) => it.status === 'incorrect')
                        .map((it) => it.problemId)
                    );
                  }}
                >
                  Review Incorrect in Practice
                </button>
              )}
            </div>
          </div>
        </dialog>
      )}
    </main>
  );
}
