import { AlertTriangle, ShieldCheck, Target, TrendingUp } from 'lucide-react';
import { MathText } from './MathText';
import type { PatternStats, UnitData, UserAttempt } from '../types/trainer';
import { buildWeakPatternQueue, formatMarks } from '../utils/grading';

interface AnalyticsViewProps {
  unit: UnitData;
  attempts: Record<string, UserAttempt>;
  patternStats: PatternStats[];
  negMarking: boolean;
  onPracticePattern: (patternId: string) => void;
  onOpenAudit: (patternId: string) => void;
  onLaunchWeakQueue: () => void;
}

export function AnalyticsView({
  unit,
  attempts,
  patternStats,
  negMarking,
  onPracticePattern,
  onOpenAudit,
  onLaunchWeakQueue,
}: AnalyticsViewProps) {
  const unitAttempts = Object.values(attempts).filter((a) => a.unitId === unit.unitId);
  const attempted = unitAttempts.length;
  const correct = unitAttempts.filter((a) => a.isCorrect).length;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;
  const scoreRaw = unitAttempts.reduce((s, a) => s + a.marksAwardedRaw, 0);
  const scoreNeg = unitAttempts.reduce((s, a) => s + a.marksAwardedWithNeg, 0);
  const maxAttempted = unitAttempts.reduce((s, a) => s + a.maxMarks, 0);
  const weakQueue = buildWeakPatternQueue(patternStats);

  const byFormat = (['MCQ', 'MSQ', 'NAT'] as const).map((fmt) => {
    const tot = unit.problems.filter((p) => p.format === fmt).length;
    const atts = unitAttempts.filter((a) => a.format === fmt);
    const cor = atts.filter((a) => a.isCorrect).length;
    return {
      fmt,
      tot,
      attempted: atts.length,
      correct: cor,
      acc: atts.length > 0 ? Math.round((cor / atts.length) * 100) : null,
    };
  });

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Analytics &amp; Weak-Pattern Queue</h1>
          <p className="page-subtitle">
            {unit.title} &middot; {unit.syllabusSection} ({unit.edition})
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={onLaunchWeakQueue}
        >
          <Target size={15} />
          <span>Drill Weak-Pattern Queue ({weakQueue.length})</span>
        </button>
      </div>

      <div className="kpi-grid">
        <div className="kpi-card">
          <span className="kpi-label">Progress</span>
          <strong className="kpi-value">
            {attempted} / {unit.totalProblems}
          </strong>
          <span className="kpi-sub">
            {Math.round((attempted / unit.totalProblems) * 100)}% attempted
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Accuracy</span>
          <strong className="kpi-value">{attempted > 0 ? `${accuracy}%` : '—'}</strong>
          <span className="kpi-sub">
            {correct} correct &middot; {attempted - correct} incorrect
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">
            Score ({negMarking ? 'JAM Neg. ON' : 'No Neg.'})
          </span>
          <strong className="kpi-value">
            {attempted > 0
              ? `${formatMarks(negMarking ? scoreNeg : scoreRaw)} / ${maxAttempted}`
              : '—'}
          </strong>
          <span className="kpi-sub">
            Alt: {formatMarks(negMarking ? scoreRaw : scoreNeg)} / {maxAttempted}
          </span>
        </div>
        <div className="kpi-card">
          <span className="kpi-label">Weak / Flagged Queue</span>
          <strong className="kpi-value">{weakQueue.length}</strong>
          <span className="kpi-sub">patterns &lt;70% or high-risk unattempted</span>
        </div>
      </div>

      <section className="format-strip" aria-label="Accuracy by question format">
        {byFormat.map((f) => (
          <div key={f.fmt} className="format-card">
            <div className="format-card-top">
              <span className={`pill pill-${f.fmt.toLowerCase()}`}>{f.fmt}</span>
              <span className="format-count">
                {f.attempted} / {f.tot} done
              </span>
            </div>
            <div className="format-bar-wrap">
              <progress
                className="brand-progress"
                max={100}
                value={f.acc ?? 0}
                aria-label={`${f.fmt} accuracy`}
              >
                {f.acc ?? 0}%
              </progress>
            </div>
            <div className="format-acc">
              {f.acc !== null ? `${f.acc}% accuracy (${f.correct}/${f.attempted})` : 'Not attempted yet'}
            </div>
          </div>
        ))}
      </section>

      {weakQueue.length > 0 && (
        <section className="weak-queue-section">
          <h2 className="section-heading">
            <AlertTriangle size={16} /> Weak-Pattern Queue (Prioritized)
          </h2>
          <div className="weak-queue-grid">
            {weakQueue.slice(0, 6).map((s) => (
              <div key={s.pattern.id} className="weak-card">
                <div className="weak-card-head">
                  <span className="pill pill-pattern">{s.pattern.id}</span>
                  <span className="weak-badge">
                    {s.accuracy !== null
                      ? `${Math.round(s.accuracy)}% acc.`
                      : 'Flagged 2027 Clause'}
                  </span>
                </div>
                <div className="weak-title">
                  <MathText text={s.pattern.title} />
                </div>
                <div className="weak-cue">
                  <strong>Spot It Fast:</strong>{' '}
                  <MathText text={s.pattern.spotItFastPoints?.[0] ?? s.pattern.spotItFast} />
                </div>
                <div className="weak-actions">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => onPracticePattern(s.pattern.id)}
                  >
                    Practice {s.pattern.id} ({s.total} Qs)
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => onOpenAudit(s.pattern.id)}
                  >
                    Audit Card
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="table-section">
        <h2 className="section-heading" id="pattern-breakdown-caption">
          <TrendingUp size={16} /> Accuracy Breakdown by Pattern (P01–P{unit.patterns.length})
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="pattern-breakdown-caption"
          className="table-wrapper"
        >
          <table className="data-table pattern-table">
            <thead>
              <tr>
                <th>Pattern</th>
                <th>Archetype</th>
                <th>Done</th>
                <th>Accuracy</th>
                <th>Score</th>
                <th>Notes Ref</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {patternStats.map((s) => (
                <tr key={s.pattern.id} className={s.isWeak ? 'is-weak-row' : ''}>
                  <th scope="row">
                    <span className="pill pill-pattern">{s.pattern.id}</span>
                    {s.pattern.flaggedUnderRepresented && (
                      <span className="flag-star" title="Under-represented 2027 syllabus clause">
                        ★
                      </span>
                    )}
                  </th>
                  <td>
                    <MathText text={s.pattern.title} />
                  </td>
                  <td>
                    {s.attempted} / {s.total}
                  </td>
                  <td>
                    {s.accuracy !== null ? (
                      <span className={s.accuracy < 70 ? 'acc-low' : 'acc-ok'}>
                        {Math.round(s.accuracy)}%
                      </span>
                    ) : (
                      <span className="muted">—</span>
                    )}
                  </td>
                  <td>
                    {s.attempted > 0
                      ? `${formatMarks(negMarking ? s.scoreWithNeg : s.scoreRaw)}/${s.maxAttemptedMarks}`
                      : '—'}
                  </td>
                  <td className="muted">{s.pattern.notesRef}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onPracticePattern(s.pattern.id)}
                    >
                      Practice
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {unit.excludedTopics.length > 0 && (
        <details className="excluded-details">
          <summary className="excluded-summary">
            <ShieldCheck size={16} />
            <span>
              Strict 2027 Syllabus Filter: {unit.excludedTopics.length} Excluded Out-of-Syllabus Topics
            </span>
          </summary>
          <div className="excluded-list">
            {unit.excludedTopics.map((ex, i) => (
              <div key={i} className="excluded-item">
                <strong>
                  <MathText text={ex.topic} />
                </strong>{' '}
                <span className="muted">
                  (<MathText text={ex.source} />)
                </span>
                <p>
                  <MathText text={ex.reason} />
                </p>
              </div>
            ))}
          </div>
        </details>
      )}
    </main>
  );
}
