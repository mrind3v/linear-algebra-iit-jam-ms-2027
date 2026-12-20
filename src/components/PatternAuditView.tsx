import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Compass,
  FileText,
  Layers,
  Play,
  Search,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { MathText } from './MathText';
import type { PatternStats, UnitData } from '../types/trainer';

interface PatternAuditViewProps {
  unit: UnitData;
  patternStats: PatternStats[];
  onPracticePattern: (patternId: string) => void;
  focusPatternId?: string | null;
  onClearFocus?: () => void;
}

export function PatternAuditView({
  unit,
  patternStats,
  onPracticePattern,
  focusPatternId = null,
  onClearFocus,
}: PatternAuditViewProps) {
  const [search, setSearch] = useState('');
  const [moduleFilter, setModuleFilter] = useState('all');
  const [flaggedOnly, setFlaggedOnly] = useState(false);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const statsMap = useMemo(
    () => new Map(patternStats.map((s) => [s.pattern.id, s])),
    [patternStats]
  );

  // Determine module for each pattern from problems
  const patternModuleMap = useMemo(() => {
    const m = new Map<string, string>();
    for (const p of unit.problems) {
      if (!m.has(p.patternId)) m.set(p.patternId, p.moduleId);
    }
    return m;
  }, [unit.problems]);

  // When deep-linked from Analytics ("Audit Card"), ensure target pattern is visible, scroll, and briefly highlight
  useEffect(() => {
    if (!focusPatternId) return;
    const targetPat = unit.patterns.find((p) => p.id === focusPatternId);
    if (!targetPat) {
      onClearFocus?.();
      return;
    }
    const targetMod = patternModuleMap.get(focusPatternId);
    if (flaggedOnly && !targetPat.flaggedUnderRepresented) setFlaggedOnly(false);
    if (moduleFilter !== 'all' && targetMod !== moduleFilter) setModuleFilter('all');
    if (search.trim()) setSearch('');

    setHighlightedId(focusPatternId);
    const raf = window.requestAnimationFrame(() => {
      const el = document.getElementById(`audit-${focusPatternId}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });
    const timer = window.setTimeout(() => {
      setHighlightedId((cur) => (cur === focusPatternId ? null : cur));
      onClearFocus?.();
    }, 2800);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [focusPatternId, unit.patterns, patternModuleMap, flaggedOnly, moduleFilter, search, onClearFocus]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return unit.patterns.filter((pat) => {
      if (flaggedOnly && !pat.flaggedUnderRepresented) return false;
      if (moduleFilter !== 'all' && patternModuleMap.get(pat.id) !== moduleFilter) return false;
      if (q) {
        const hay = [
          pat.id,
          pat.title,
          pat.archetypeSummary ?? '',
          pat.coverageNote ?? '',
          pat.notesRef,
          ...(pat.theoremPoints ?? [pat.theorem]),
          ...(pat.spotItFastPoints ?? [pat.spotItFast]),
          ...(pat.trapPoints ?? [pat.traps]),
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [unit.patterns, flaggedOnly, moduleFilter, patternModuleMap, search]);

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Pattern Audit &amp; Traps (Strict 2027)</h1>
          <p className="page-subtitle">
            {unit.title} &middot; {unit.patterns.length} verbatim 2027 patterns mapped to PYQs, short-note references, recognition cues, and elaborative traps.
          </p>
        </div>
      </div>

      <div className="audit-toolbar">
        <label className="search-box audit-search">
          <Search size={14} className="search-icon" />
          <input
            type="search"
            placeholder="Search patterns, theorems, cues, or traps..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search pattern audit"
          />
        </label>

        <label className="audit-select-label">
          <span>Module</span>
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
          >
            <option value="all">All Modules</option>
            {unit.modules.map((m) => (
              <option key={m.id} value={m.id}>
                Module {m.id} ({m.rangeLabel})
              </option>
            ))}
          </select>
        </label>

        <label className="check-inline audit-flagged-toggle">
          <input
            type="checkbox"
            checked={flaggedOnly}
            onChange={(e) => setFlaggedOnly(e.target.checked)}
          />
          <span>Under-represented 2027 clauses only (★)</span>
        </label>
      </div>

      <div className="audit-card-list">
        {filtered.length === 0 ? (
          <div className="empty-state">No patterns match your search/filter.</div>
        ) : (
          filtered.map((pat) => {
            const st = statsMap.get(pat.id);
            const thmList = pat.theoremPoints?.length ? pat.theoremPoints : [pat.theorem];
            const cueList = pat.spotItFastPoints?.length ? pat.spotItFastPoints : [pat.spotItFast];
            const trapList = pat.trapPoints?.length ? pat.trapPoints : [pat.traps];
            const modCode = patternModuleMap.get(pat.id);

            return (
              <article
                key={pat.id}
                id={`audit-${pat.id}`}
                className={`audit-card ${pat.flaggedUnderRepresented ? 'is-flagged-clause' : ''} ${highlightedId === pat.id ? 'is-focused' : ''}`}
              >
                <div className="audit-card-header">
                  <div className="audit-card-title-block">
                    <div className="tag-row">
                      <span className="pill pill-pattern">{pat.id}</span>
                      {modCode && <span className="pill pill-time">Module {modCode}</span>}
                      {pat.flaggedUnderRepresented && (
                        <span className="pill pill-hybrid">★ Flagged 2027 Clause</span>
                      )}
                      <span className="pill pill-time">
                        {pat.pyqCount} PYQ{pat.pyqCount === 1 ? '' : 's'}
                      </span>
                      {st && st.attempted > 0 && (
                        <span className={`pill ${st.accuracy !== null && st.accuracy < 70 ? 'pill-trap' : 'pill-core'}`}>
                          {Math.round(st.accuracy ?? 0)}% acc. ({st.correct}/{st.attempted})
                        </span>
                      )}
                    </div>
                    <h2 className="audit-card-title">
                      <MathText text={pat.title} />
                    </h2>
                    <div className="audit-card-meta">
                      <span>
                        <BookOpen size={12} /> <strong>Short Notes:</strong>{' '}
                        <MathText text={pat.notesRef} />
                      </span>
                      <span>
                        <strong>In-Syllabus PYQs:</strong>{' '}
                        {pat.pyqRefs.length > 0
                          ? pat.pyqRefs.join(', ')
                          : 'None in 2005–2025 set (high-yield 2027 clause)'}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => onPracticePattern(pat.id)}
                  >
                    <Play size={13} />
                    <span>Practice {pat.id} ({st?.total ?? 0} Qs)</span>
                  </button>
                </div>

                <div className="audit-card-body">
                  {(pat.archetypeSummary || pat.coverageNote) && (
                    <div className="audit-overview-grid">
                      {pat.archetypeSummary && (
                        <section className="audit-block audit-summary-block">
                          <div className="section-kicker">
                            <Layers size={13} />
                            <span>Archetype Overview</span>
                          </div>
                          <p className="audit-prose">
                            <MathText text={pat.archetypeSummary} />
                          </p>
                        </section>
                      )}
                      {pat.coverageNote && (
                        <section className="audit-block audit-coverage-block">
                          <div className="section-kicker">
                            <FileText size={13} />
                            <span>Syllabus vs. PYQ Coverage</span>
                          </div>
                          <p className="audit-prose">
                            <MathText text={pat.coverageNote} />
                          </p>
                        </section>
                      )}
                    </div>
                  )}

                  <section className="audit-block audit-theorems">
                    <div className="section-kicker">
                      <Zap size={13} />
                      <span>Core Theorems &amp; Shortcuts</span>
                    </div>
                    <ul className="readable-list">
                      {thmList.map((pt, i) => (
                        <li key={i} className="readable-item">
                          <div className="list-item-body">
                            <MathText text={pt} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <div className="audit-two-col">
                    <section className="audit-block cue-box">
                      <div className="section-kicker">
                        <Compass size={13} />
                        <span>Spot It Fast Cues</span>
                      </div>
                      <ul className="readable-list">
                        {cueList.map((pt, i) => (
                          <li key={i} className="readable-item">
                            <div className="list-item-body">
                              <MathText text={pt} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section className="audit-block mistake-box">
                      <div className="section-kicker">
                        <AlertTriangle size={13} />
                        <span>Pattern Traps &amp; Counterexamples</span>
                      </div>
                      <ul className="readable-list">
                        {trapList.map((pt, i) => (
                          <li key={i} className="readable-item">
                            <div className="list-item-body">
                              <MathText text={pt} />
                            </div>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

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
