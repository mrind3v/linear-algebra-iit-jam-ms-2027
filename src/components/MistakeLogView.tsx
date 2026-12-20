import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  Play,
  Trash2,
} from 'lucide-react';
import { MathText } from './MathText';
import type { MistakeEntry, Problem, UnitData } from '../types/trainer';
import { exportMistakesCsv, exportMistakesJson } from '../utils/storage';

interface MistakeLogViewProps {
  unit: UnitData;
  mistakes: Record<string, MistakeEntry>;
  onUpdateNote: (key: string, note: string) => void;
  onToggleResolved: (key: string) => void;
  onDelete: (key: string) => void;
  onOpenProblem: (problemId: string) => void;
  onDrillMistakes: (problemIds: string[]) => void;
}

export function MistakeLogView({
  unit,
  mistakes,
  onUpdateNote,
  onToggleResolved,
  onDelete,
  onOpenProblem,
  onDrillMistakes,
}: MistakeLogViewProps) {
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('all');
  const problemMap = new Map<string, Problem>(unit.problems.map((p) => [p.id, p]));

  const allEntries = Object.values(mistakes)
    .filter((m) => m.unitId === unit.unitId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const openEntries = allEntries.filter((e) => !e.resolved);
  const shown =
    filter === 'open'
      ? openEntries
      : filter === 'resolved'
      ? allEntries.filter((e) => e.resolved)
      : allEntries;

  return (
    <main className="page-container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Persistent Mistake Log</h1>
          <p className="page-subtitle">
            Stored locally in your browser. Incorrect attempts auto-log here; export anytime as JSON or CSV.
          </p>
        </div>
        <div className="header-actions-wrap">
          {openEntries.length > 0 && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onDrillMistakes(openEntries.map((e) => e.problemId))}
            >
              <Play size={14} />
              <span>Drill Open ({openEntries.length})</span>
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => exportMistakesJson(allEntries, unit.title)}
            disabled={allEntries.length === 0}
          >
            <Download size={14} />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={() => exportMistakesCsv(allEntries, problemMap)}
            disabled={allEntries.length === 0}
          >
            <Download size={14} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      <div className="pill-tab-row" role="tablist" aria-label="Filter mistake log">
        {(['all', 'open', 'resolved'] as const).map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            className={`filter-pill ${filter === f ? 'is-active' : ''}`}
            onClick={() => setFilter(f)}
          >
            {f === 'all' && `All (${allEntries.length})`}
            {f === 'open' && `Open (${openEntries.length})`}
            {f === 'resolved' && `Resolved (${allEntries.length - openEntries.length})`}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <div className="empty-state">
          <p>
            {allEntries.length === 0
              ? 'No mistakes logged yet. Any incorrect check in Practice or Mock mode is automatically added here, or click "Log Mistake" on any question.'
              : 'No entries match this filter.'}
          </p>
        </div>
      ) : (
        <div className="mistake-list">
          {shown.map((entry) => {
            const p = problemMap.get(entry.problemId);
            return (
              <div
                key={entry.key}
                className={`mistake-card ${entry.resolved ? 'is-resolved' : ''}`}
              >
                <div className="mistake-card-top">
                  <div className="tag-row">
                    <strong className="mistake-qid">{entry.problemId}</strong>
                    <span className="pill pill-pattern">{entry.patternId}</span>
                    <span className={`pill pill-${entry.format.toLowerCase()}`}>
                      {entry.format}
                    </span>
                    <span className="pill pill-time">
                      {entry.autoLogged ? 'Auto-logged' : 'Manual'}
                    </span>
                    {entry.resolved && (
                      <span className="pill pill-core">Resolved</span>
                    )}
                  </div>
                  <div className="mistake-card-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onOpenProblem(entry.problemId)}
                    >
                      <ExternalLink size={13} />
                      <span>Open</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => onToggleResolved(entry.key)}
                    >
                      <CheckCircle2 size={13} />
                      <span>{entry.resolved ? 'Reopen' : 'Resolve'}</span>
                    </button>
                    <button
                      type="button"
                      className="icon-btn"
                      onClick={() => onDelete(entry.key)}
                      aria-label={`Delete ${entry.problemId} from mistake log`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {p && (
                  <div className="mistake-trap-line">
                    <strong>Common mistakes:</strong>
                    <ul className="readable-list">
                      {(p.solution.commonMistakes?.length
                        ? p.solution.commonMistakes
                        : [p.solution.commonMistake]
                      ).map((cm, i) => (
                        <li key={i} className="readable-item">
                          <div className="list-item-body">
                            <MathText text={cm} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <textarea
                  className="note-textarea"
                  rows={2}
                  placeholder="Add your personal trap note or recall cue..."
                  value={entry.note}
                  onChange={(e) => onUpdateNote(entry.key, e.target.value)}
                  aria-label={`Reflection note for ${entry.problemId}`}
                />
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
