import { useCallback, useEffect, useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { FilterSidebar } from './components/FilterSidebar';
import { Header } from './components/Header';
import { MistakeLogView } from './components/MistakeLogView';
import { MockView } from './components/MockView';
import { PatternAuditView } from './components/PatternAuditView';
import { QuestionCard } from './components/QuestionCard';
import { SolutionDrawer } from './components/SolutionDrawer';
import { DEFAULT_UNIT_ID, getUnitById, UNITS } from './data/units';
import type {
  AppTab,
  FilterState,
  MistakeEntry,
  MockResultItem,
  MockSessionRecord,
  Problem,
  ResponseValue,
  ThemePreference,
  UserAttempt,
} from './types/trainer';
import {
  attemptKey,
  computePatternStats,
  gradeResponse,
} from './utils/grading';
import {
  applyThemePreference,
  loadAttempts,
  loadFlags,
  loadMistakes,
  loadMockHistory,
  loadNegMarking,
  loadThemePreference,
  saveAttempts,
  saveFlags,
  saveMistakes,
  saveMockHistory,
  saveNegMarking,
} from './utils/storage';

const DEFAULT_FILTERS: FilterState = {
  moduleId: 'all',
  patternId: 'all',
  format: 'all',
  difficulty: 'all',
  hybridOnly: false,
  status: 'all',
  search: '',
};

interface ActiveMockState {
  presetName: string;
  problems: Problem[];
  responses: Record<string, ResponseValue | null>;
  flags: Record<string, boolean>;
  activeIdx: number;
  durationSeconds: number;
  remainingSeconds: number;
  startedAtMs: number;
}

export function App() {
  const [unitId, setUnitId] = useState(DEFAULT_UNIT_ID);
  const unit = useMemo(() => getUnitById(unitId), [unitId]);

  const [activeTab, setActiveTab] = useState<AppTab>('practice');
  const [focusedAuditPatternId, setFocusedAuditPatternId] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [customReviewIds, setCustomReviewIds] = useState<string[] | null>(null);
  const [activeProblemId, setActiveProblemId] = useState<string>(unit.problems[0].id);
  const [responses, setResponses] = useState<Record<string, ResponseValue | null>>({});
  const [validationError, setValidationError] = useState<string | null>(null);
  const [solutionOpen, setSolutionOpen] = useState(false);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const [attempts, setAttempts] = useState<Record<string, UserAttempt>>(() => loadAttempts());
  const [flags, setFlags] = useState<Record<string, boolean>>(() => loadFlags());
  const [mistakes, setMistakes] = useState<Record<string, MistakeEntry>>(() => loadMistakes());
  const [mockHistory, setMockHistory] = useState<MockSessionRecord[]>(() => loadMockHistory());
  const [negMarking, setNegMarking] = useState<boolean>(() => loadNegMarking());
  const [themePref, setThemePref] = useState<ThemePreference>(() => loadThemePreference());
  const [activeMock, setActiveMock] = useState<ActiveMockState | null>(null);

  // Sync theme changes across tabs and persist
  useEffect(() => {
    applyThemePreference(themePref);
  }, [themePref]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'jam-ms-color-scheme') {
        setThemePref(loadThemePreference());
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => { saveAttempts(attempts); }, [attempts]);
  useEffect(() => { saveFlags(flags); }, [flags]);
  useEffect(() => { saveMistakes(mistakes); }, [mistakes]);
  useEffect(() => { saveMockHistory(mockHistory); }, [mockHistory]);
  useEffect(() => { saveNegMarking(negMarking); }, [negMarking]);

  // Two-state theme toggle honoring system preference (per Modern Web Guidance)
  const handleToggleTheme = useCallback(() => {
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const currentRendered =
      themePref === 'system' ? (systemDark ? 'dark' : 'light') : themePref;
    const target: 'light' | 'dark' = currentRendered === 'dark' ? 'light' : 'dark';
    const matchesSystem = (target === 'dark') === systemDark;
    setThemePref(matchesSystem ? 'system' : target);
  }, [themePref]);

  const patternStats = useMemo(
    () => computePatternStats(unit, attempts),
    [unit, attempts]
  );

  const weakPatternIds = useMemo(
    () => new Set(patternStats.filter((s) => s.isWeak).map((s) => s.pattern.id)),
    [patternStats]
  );

  const patternMap = useMemo(
    () => new Map(unit.patterns.map((p) => [p.id, p])),
    [unit]
  );

  const filteredProblems = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return unit.problems.filter((p) => {
      if (customReviewIds && !customReviewIds.includes(p.id)) return false;
      if (filters.moduleId !== 'all' && p.moduleId !== filters.moduleId) return false;
      if (filters.patternId !== 'all' && p.patternId !== filters.patternId) return false;
      if (filters.format !== 'all' && p.format !== filters.format) return false;
      if (filters.difficulty !== 'all' && p.difficulty !== filters.difficulty) return false;
      if (filters.hybridOnly && !p.isHybrid) return false;

      const k = attemptKey(unit.unitId, p.id);
      const att = attempts[k];
      if (filters.status === 'unattempted' && att) return false;
      if (filters.status === 'correct' && (!att || !att.isCorrect)) return false;
      if (filters.status === 'incorrect' && (!att || att.isCorrect)) return false;
      if (filters.status === 'flagged' && !flags[k]) return false;
      if (filters.status === 'weak' && !weakPatternIds.has(p.patternId)) return false;

      if (q) {
        const hay = `${p.id} ${p.patternId} ${p.format} ${p.difficulty} ${p.stem}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unit, filters, customReviewIds, attempts, flags, weakPatternIds]);

  // Keep activeProblemId valid when filters change
  useEffect(() => {
    if (filteredProblems.length > 0 && !filteredProblems.some((p) => p.id === activeProblemId)) {
      setActiveProblemId(filteredProblems[0].id);
      setValidationError(null);
    }
  }, [filteredProblems, activeProblemId]);

  const activeIdx = filteredProblems.findIndex((p) => p.id === activeProblemId);
  const activeProblem = activeIdx >= 0 ? filteredProblems[activeIdx] : null;
  const activeKey = activeProblem ? attemptKey(unit.unitId, activeProblem.id) : '';
  const activeAttempt = activeKey ? attempts[activeKey] : undefined;

  const upsertMistake = useCallback(
    (problem: Problem, autoLogged: boolean) => {
      const k = attemptKey(unit.unitId, problem.id);
      const now = new Date().toISOString();
      setMistakes((prev) => {
        if (prev[k]) {
          return {
            ...prev,
            [k]: { ...prev[k], resolved: false, updatedAt: now },
          };
        }
        return {
          ...prev,
          [k]: {
            key: k,
            unitId: unit.unitId,
            problemId: problem.id,
            patternId: problem.patternId,
            format: problem.format,
            difficulty: problem.difficulty,
            loggedAt: now,
            updatedAt: now,
            autoLogged,
            note: '',
            resolved: false,
          },
        };
      });
    },
    [unit.unitId]
  );

  const handleCheck = useCallback(() => {
    if (!activeProblem) return;
    const k = attemptKey(unit.unitId, activeProblem.id);
    const resp = responses[k] ?? null;
    const res = gradeResponse(activeProblem, resp);
    if (!res.isValid) {
      setValidationError(res.errorMessage ?? 'Invalid answer.');
      return;
    }
    setValidationError(null);
    const now = new Date().toISOString();
    setAttempts((prev) => ({
      ...prev,
      [k]: {
        key: k,
        unitId: unit.unitId,
        problemId: activeProblem.id,
        patternId: activeProblem.patternId,
        format: activeProblem.format,
        response: resp!,
        isCorrect: res.isCorrect,
        marksAwardedRaw: res.marksRaw,
        marksAwardedWithNeg: res.marksWithNeg,
        maxMarks: activeProblem.marks,
        attemptedAt: now,
        attemptsCount: (prev[k]?.attemptsCount ?? 0) + 1,
        solutionRevealed: true,
      },
    }));
    if (!res.isCorrect) {
      upsertMistake(activeProblem, true);
    }
    setSolutionOpen(true);
  }, [activeProblem, responses, unit.unitId, upsertMistake]);

  const handleToggleFlag = useCallback(
    (problemId: string) => {
      const k = attemptKey(unit.unitId, problemId);
      setFlags((prev) => ({ ...prev, [k]: !prev[k] }));
    },
    [unit.unitId]
  );

  const handleToggleMistake = useCallback(
    (problem: Problem) => {
      const k = attemptKey(unit.unitId, problem.id);
      setMistakes((prev) => {
        if (prev[k]) {
          const next = { ...prev };
          delete next[k];
          return next;
        }
        const now = new Date().toISOString();
        return {
          ...prev,
          [k]: {
            key: k,
            unitId: unit.unitId,
            problemId: problem.id,
            patternId: problem.patternId,
            format: problem.format,
            difficulty: problem.difficulty,
            loggedAt: now,
            updatedAt: now,
            autoLogged: false,
            note: '',
            resolved: false,
          },
        };
      });
    },
    [unit.unitId]
  );

  const handleUpdateMistakeNote = useCallback(
    (key: string, note: string, problemFallback?: Problem) => {
      const now = new Date().toISOString();
      setMistakes((prev) => {
        const existing = prev[key];
        if (existing) {
          return { ...prev, [key]: { ...existing, note, updatedAt: now } };
        }
        if (!problemFallback) return prev;
        return {
          ...prev,
          [key]: {
            key,
            unitId: problemFallback.unitId,
            problemId: problemFallback.id,
            patternId: problemFallback.patternId,
            format: problemFallback.format,
            difficulty: problemFallback.difficulty,
            loggedAt: now,
            updatedAt: now,
            autoLogged: false,
            note,
            resolved: false,
          },
        };
      });
    },
    []
  );

  const handleToggleResolved = useCallback((key: string) => {
    setMistakes((prev) => {
      const existing = prev[key];
      if (!existing) return prev;
      return {
        ...prev,
        [key]: { ...existing, resolved: !existing.resolved, updatedAt: new Date().toISOString() },
      };
    });
  }, []);

  const handleDeleteMistake = useCallback((key: string) => {
    setMistakes((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }, []);

  // Mock countdown timer
  const handleSubmitMock = useCallback((): MockSessionRecord => {
    const mock = activeMock!;
    const items: MockResultItem[] = [];
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    let scoreRaw = 0;
    let scoreWithNeg = 0;
    let maxScore = 0;
    const now = new Date().toISOString();

    const newAttempts: Record<string, UserAttempt> = {};
    for (const p of mock.problems) {
      maxScore += p.marks;
      const resp = mock.responses[p.id] ?? null;
      const hasResp =
        !!resp && (resp.kind === 'choice' ? resp.options.length > 0 : resp.raw.trim().length > 0);
      if (!hasResp) {
        unattemptedCount++;
        items.push({
          problemId: p.id,
          patternId: p.patternId,
          format: p.format,
          status: 'unattempted',
          marksRaw: 0,
          marksWithNeg: 0,
          maxMarks: p.marks,
          response: null,
        });
        continue;
      }
      const res = gradeResponse(p, resp);
      if (!res.isValid) {
        unattemptedCount++;
        items.push({
          problemId: p.id,
          patternId: p.patternId,
          format: p.format,
          status: 'unattempted',
          marksRaw: 0,
          marksWithNeg: 0,
          maxMarks: p.marks,
          response: resp,
        });
        continue;
      }
      scoreRaw += res.marksRaw;
      scoreWithNeg += res.marksWithNeg;
      if (res.isCorrect) correctCount++;
      else {
        incorrectCount++;
        upsertMistake(p, true);
      }
      items.push({
        problemId: p.id,
        patternId: p.patternId,
        format: p.format,
        status: res.isCorrect ? 'correct' : 'incorrect',
        marksRaw: res.marksRaw,
        marksWithNeg: res.marksWithNeg,
        maxMarks: p.marks,
        response: resp,
      });
      const k = attemptKey(unit.unitId, p.id);
      newAttempts[k] = {
        key: k,
        unitId: unit.unitId,
        problemId: p.id,
        patternId: p.patternId,
        format: p.format,
        response: resp,
        isCorrect: res.isCorrect,
        marksAwardedRaw: res.marksRaw,
        marksAwardedWithNeg: res.marksWithNeg,
        maxMarks: p.marks,
        attemptedAt: now,
        attemptsCount: (attempts[k]?.attemptsCount ?? 0) + 1,
      };
    }

    setAttempts((prev) => ({ ...prev, ...newAttempts }));
    const record: MockSessionRecord = {
      id: `mock-${Date.now()}`,
      unitId: unit.unitId,
      presetName: mock.presetName,
      completedAt: now,
      durationSeconds: mock.durationSeconds,
      elapsedSeconds: Math.max(1, mock.durationSeconds - mock.remainingSeconds),
      totalQuestions: mock.problems.length,
      correctCount,
      incorrectCount,
      unattemptedCount,
      scoreRaw,
      scoreWithNeg,
      maxScore,
      items,
    };
    setMockHistory((prev) => [record, ...prev].slice(0, 25));
    setActiveMock(null);
    return record;
  }, [activeMock, attempts, unit.unitId, upsertMistake]);

  useEffect(() => {
    if (!activeMock) return;
    const id = window.setInterval(() => {
      setActiveMock((prev) => {
        if (!prev) return null;
        if (prev.remainingSeconds <= 1) {
          return { ...prev, remainingSeconds: 0 };
        }
        return { ...prev, remainingSeconds: prev.remainingSeconds - 1 };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeMock !== null]);

  // Keyboard shortcuts in Practice mode (guarded outside inputs/textareas/dialogs)
  useEffect(() => {
    if (activeTab !== 'practice') return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      if (key === 'n' && activeIdx < filteredProblems.length - 1) {
        setActiveProblemId(filteredProblems[activeIdx + 1].id);
        setValidationError(null);
      } else if (key === 'p' && activeIdx > 0) {
        setActiveProblemId(filteredProblems[activeIdx - 1].id);
        setValidationError(null);
      } else if (key === 's' && activeProblem) {
        setSolutionOpen((v) => !v);
      } else if (key === 'f' && activeProblem) {
        handleToggleFlag(activeProblem.id);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeTab, activeIdx, filteredProblems, activeProblem, handleToggleFlag]);

  const openMistakeCount = useMemo(
    () => Object.values(mistakes).filter((m) => m.unitId === unit.unitId && !m.resolved).length,
    [mistakes, unit.unitId]
  );

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    setCustomReviewIds(null);
  };

  const handleReviewProblems = (ids: string[]) => {
    if (ids.length === 0) return;
    setFilters(DEFAULT_FILTERS);
    setCustomReviewIds(ids);
    setActiveProblemId(ids[0]);
    setSolutionOpen(false);
    setActiveTab('practice');
  };

  const handleSelectUnit = (nextId: string) => {
    const nextUnit = getUnitById(nextId);
    setUnitId(nextUnit.unitId);
    setFocusedAuditPatternId(null);
    setFilters(DEFAULT_FILTERS);
    setCustomReviewIds(null);
    setActiveProblemId(nextUnit.problems[0].id);
    setSolutionOpen(false);
    setActiveMock(null);
  };

  return (
    <div className="app-shell">
      <Header
        units={UNITS}
        activeUnit={unit}
        onSelectUnit={handleSelectUnit}
        activeTab={activeTab}
        onSelectTab={(tab) => {
          if (tab !== 'audit') setFocusedAuditPatternId(null);
          setActiveTab(tab);
        }}
        negMarking={negMarking}
        onToggleNegMarking={() => setNegMarking((v) => !v)}
        themePref={themePref}
        onToggleTheme={handleToggleTheme}
        openMistakeCount={openMistakeCount}
        mockActive={activeMock !== null}
        mockRemainingSec={activeMock?.remainingSeconds ?? 0}
      />

      {activeTab === 'practice' && (
        <div className={`practice-layout ${solutionOpen ? 'has-drawer' : ''}`}>
          <div className="mobile-filter-bar">
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => setMobileFilterOpen(true)}
            >
              <Filter size={14} />
              <span>Filters &amp; Palette ({filteredProblems.length})</span>
            </button>
            {customReviewIds && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleResetFilters}
              >
                Clear Review Set
              </button>
            )}
          </div>

          <FilterSidebar
            unit={unit}
            filters={filters}
            onChangeFilters={(next) => {
              setCustomReviewIds(null);
              setFilters(next);
            }}
            onResetFilters={handleResetFilters}
            filteredProblems={filteredProblems}
            activeProblemId={activeProblemId}
            onSelectProblem={(pid) => {
              setActiveProblemId(pid);
              setValidationError(null);
            }}
            attempts={attempts}
            flags={flags}
            patternStats={patternStats}
            mobileOpen={mobileFilterOpen}
            onCloseMobile={() => setMobileFilterOpen(false)}
          />

          <main className="workspace-main">
            {customReviewIds && (
              <div className="review-banner">
                <span>
                  Reviewing custom set ({customReviewIds.length} question{customReviewIds.length === 1 ? '' : 's'})
                </span>
                <button
                  type="button"
                  className="text-btn"
                  onClick={handleResetFilters}
                >
                  Show all {unit.totalProblems}
                </button>
              </div>
            )}

            {activeProblem ? (
              <QuestionCard
                problem={activeProblem}
                index={activeIdx}
                totalInList={filteredProblems.length}
                response={responses[activeKey] ?? activeAttempt?.response ?? null}
                onChangeResponse={(val) => {
                  setResponses((prev) => ({ ...prev, [activeKey]: val }));
                  setValidationError(null);
                }}
                attempt={activeAttempt}
                isFlagged={!!flags[activeKey]}
                isInMistakeLog={!!mistakes[activeKey]}
                negMarking={negMarking}
                validationError={validationError}
                mode="practice"
                onCheck={handleCheck}
                onClear={() => {
                  setResponses((prev) => ({ ...prev, [activeKey]: null }));
                  setValidationError(null);
                }}
                onPrev={() => {
                  if (activeIdx > 0) {
                    setActiveProblemId(filteredProblems[activeIdx - 1].id);
                    setValidationError(null);
                  }
                }}
                onNext={() => {
                  if (activeIdx < filteredProblems.length - 1) {
                    setActiveProblemId(filteredProblems[activeIdx + 1].id);
                    setValidationError(null);
                  }
                }}
                onToggleFlag={() => handleToggleFlag(activeProblem.id)}
                onToggleMistakeLog={() => handleToggleMistake(activeProblem)}
                onOpenSolution={() => setSolutionOpen((v) => !v)}
                solutionOpen={solutionOpen}
              />
            ) : (
              <div className="empty-state">
                <p>No problems match your current filters.</p>
                <button type="button" className="btn btn-primary" onClick={handleResetFilters}>
                  Reset Filters
                </button>
              </div>
            )}
          </main>

          {activeProblem && (
            <SolutionDrawer
              open={solutionOpen}
              onClose={() => setSolutionOpen(false)}
              problem={activeProblem}
              pattern={patternMap.get(activeProblem.patternId)}
              mistakeEntry={mistakes[activeKey]}
              onUpdateMistakeNote={(note) =>
                handleUpdateMistakeNote(activeKey, note, activeProblem)
              }
              onToggleMistakeLog={() => handleToggleMistake(activeProblem)}
              onToggleResolved={() => handleToggleResolved(activeKey)}
            />
          )}
        </div>
      )}

      {activeTab === 'mock' && (
        <MockView
          unit={unit}
          patternStats={patternStats}
          negMarking={negMarking}
          mockHistory={mockHistory}
          activeMock={activeMock}
          onStartMock={(presetName, problems, minutes) =>
            setActiveMock({
              presetName,
              problems,
              responses: {},
              flags: {},
              activeIdx: 0,
              durationSeconds: minutes * 60,
              remainingSeconds: minutes * 60,
              startedAtMs: Date.now(),
            })
          }
          onUpdateMockResponse={(pid, val) =>
            setActiveMock((prev) =>
              prev ? { ...prev, responses: { ...prev.responses, [pid]: val } } : null
            )
          }
          onToggleMockFlag={(pid) =>
            setActiveMock((prev) =>
              prev ? { ...prev, flags: { ...prev.flags, [pid]: !prev.flags[pid] } } : null
            )
          }
          onSelectMockIndex={(idx) =>
            setActiveMock((prev) => (prev ? { ...prev, activeIdx: idx } : null))
          }
          onSubmitMock={handleSubmitMock}
          onAbandonMock={() => setActiveMock(null)}
          onReviewProblems={handleReviewProblems}
        />
      )}

      {activeTab === 'audit' && (
        <PatternAuditView
          unit={unit}
          patternStats={patternStats}
          focusPatternId={focusedAuditPatternId}
          onClearFocus={() => setFocusedAuditPatternId(null)}
          onPracticePattern={(pid) => {
            setFocusedAuditPatternId(null);
            setCustomReviewIds(null);
            setFilters({ ...DEFAULT_FILTERS, patternId: pid });
            setSolutionOpen(false);
            setActiveTab('practice');
          }}
        />
      )}

      {activeTab === 'analytics' && (
        <AnalyticsView
          unit={unit}
          attempts={attempts}
          patternStats={patternStats}
          negMarking={negMarking}
          onPracticePattern={(pid) => {
            setFocusedAuditPatternId(null);
            setCustomReviewIds(null);
            setFilters({ ...DEFAULT_FILTERS, patternId: pid });
            setSolutionOpen(false);
            setActiveTab('practice');
          }}
          onOpenAudit={(pid) => {
            setFocusedAuditPatternId(pid);
            setActiveTab('audit');
          }}
          onLaunchWeakQueue={() => {
            setCustomReviewIds(null);
            setFilters({ ...DEFAULT_FILTERS, status: 'weak' });
            setSolutionOpen(false);
            setActiveTab('practice');
          }}
        />
      )}

      {activeTab === 'mistakes' && (
        <MistakeLogView
          unit={unit}
          mistakes={mistakes}
          onUpdateNote={(k, note) => handleUpdateMistakeNote(k, note)}
          onToggleResolved={handleToggleResolved}
          onDelete={handleDeleteMistake}
          onOpenProblem={(pid) => handleReviewProblems([pid])}
          onDrillMistakes={handleReviewProblems}
        />
      )}
    </div>
  );
}
