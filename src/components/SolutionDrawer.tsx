import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Compass,
  GitBranch,
  Lightbulb,
  ListChecks,
  X,
  Zap,
} from 'lucide-react';
import { MathText } from './MathText';
import type { MistakeEntry, PatternMeta, Problem } from '../types/trainer';

interface SolutionDrawerProps {
  open: boolean;
  onClose: () => void;
  problem: Problem;
  pattern: PatternMeta | undefined;
  mistakeEntry: MistakeEntry | undefined;
  onUpdateMistakeNote: (note: string) => void;
  onToggleMistakeLog: () => void;
  onToggleResolved: () => void;
}

export function SolutionDrawer({
  open,
  onClose,
  problem,
  pattern,
  mistakeEntry,
  onUpdateMistakeNote,
  onToggleMistakeLog,
  onToggleResolved,
}: SolutionDrawerProps) {
  if (!open) return null;

  const fastSteps = problem.solution.fastSteps?.length
    ? problem.solution.fastSteps
    : [problem.solution.explanation];
  const standardSteps = problem.solution.standardSteps ?? [];
  const otherApproaches = problem.solution.otherApproaches ?? [];
  const commonMistakes = problem.solution.commonMistakes?.length
    ? problem.solution.commonMistakes
    : [problem.solution.commonMistake];
  const spotCues = problem.solution.spotItFastPoints?.length
    ? problem.solution.spotItFastPoints
    : pattern?.spotItFastPoints?.length
    ? pattern.spotItFastPoints
    : [problem.solution.spotItFast];
  const patternTraps = problem.solution.patternTrapPoints?.length
    ? problem.solution.patternTrapPoints
    : pattern?.trapPoints?.length
    ? pattern.trapPoints
    : pattern
    ? [pattern.traps]
    : [];

  return (
    <aside className="solution-drawer" aria-label={`Solution and revision notes for ${problem.id}`}>
      <div className="drawer-header">
        <div className="drawer-title">
          <Lightbulb size={16} />
          <span>{problem.id} &middot; Solutions &amp; Revision</span>
        </div>
        <button
          type="button"
          className="icon-btn"
          onClick={onClose}
          aria-label="Close solution drawer"
        >
          <X size={16} />
        </button>
      </div>

      <div className="drawer-body">
        <div className="drawer-section answer-box">
          <div className="section-kicker">Verified Answer Key</div>
          <div className="answer-value">
            {problem.answer.display}
            {problem.format === 'NAT' && problem.answer.rangeLabel && (
              <span className="answer-range"> &middot; {problem.answer.rangeLabel}</span>
            )}
          </div>
        </div>

        <div className="drawer-section">
          <div className="section-kicker">
            <Zap size={13} />
            <span>Fast Exam-Hall Solution</span>
          </div>
          <ol className="step-list">
            {fastSteps.map((step, i) => (
              <li key={i} className="step-item">
                <span className="step-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="step-body">
                  <MathText text={step} breakLongEquations />
                </div>
              </li>
            ))}
          </ol>
          {problem.solution.shortcut && (
            <div className="shortcut-callout">
              <strong>Memory Hook / Shortcut:</strong>{' '}
              <MathText text={problem.solution.shortcut} />
            </div>
          )}
        </div>

        {standardSteps.length > 0 && (
          <details open className="drawer-section solution-details">
            <summary className="solution-details-summary">
              <ListChecks size={14} />
              <span>Standard Fallback Solution</span>
              <span className="details-hint">if you forget the trick</span>
            </summary>
            <ol className="step-list standard-list">
              {standardSteps.map((step, i) => (
                <li key={i} className="step-item">
                  <span className="step-num" aria-hidden="true">
                    {i + 1}
                  </span>
                  <div className="step-body">
                    <MathText text={step} breakLongEquations />
                  </div>
                </li>
              ))}
            </ol>
          </details>
        )}

        {otherApproaches.length > 0 && (
          <div className="drawer-section approaches-box">
            <div className="section-kicker">
              <GitBranch size={13} />
              <span>Other Approaches (Within 2027 Syllabus)</span>
            </div>
            <ul className="readable-list">
              {otherApproaches.map((item, i) => (
                <li key={i} className="readable-item">
                  <div className="list-item-body">
                    <MathText text={item} />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="drawer-section mistake-box">
          <div className="section-kicker">
            <AlertTriangle size={13} />
            <span>Common Mistakes to Avoid</span>
          </div>
          <ul className="readable-list">
            {commonMistakes.map((m, i) => (
              <li key={i} className="readable-item">
                <div className="list-item-body">
                  <MathText text={m} />
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="drawer-section cue-box">
          <div className="section-kicker">
            <Compass size={13} />
            <span>Spot It Fast &amp; Pattern Traps ({problem.patternId})</span>
          </div>
          <div className="subsection-label">Recognition Cues</div>
          <ul className="readable-list">
            {spotCues.map((c, i) => (
              <li key={i} className="readable-item">
                <div className="list-item-body">
                  <MathText text={c} />
                </div>
              </li>
            ))}
          </ul>
          {patternTraps.length > 0 && (
            <>
              <div className="subsection-label trap-sublabel">Pattern Traps</div>
              <ul className="readable-list trap-list">
                {patternTraps.map((t, i) => (
                  <li key={i} className="readable-item">
                    <div className="list-item-body">
                      <MathText text={t} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {pattern && (
            <div className="pattern-meta-mini">
              <div>
                <BookOpen size={12} /> <strong>Short Notes Ref:</strong>{' '}
                <MathText text={pattern.notesRef} />
              </div>
            </div>
          )}
        </div>

        <div className="drawer-section reflection-box">
          <div className="reflection-head">
            <div className="section-kicker">
              <Bookmark size={13} />
              <span>Mistake Log Note</span>
            </div>
            <button
              type="button"
              className={`mini-pill-btn ${mistakeEntry ? 'is-logged' : ''}`}
              onClick={onToggleMistakeLog}
            >
              {mistakeEntry ? 'Remove' : '+ Add to Log'}
            </button>
          </div>
          <textarea
            className="note-textarea"
            rows={3}
            placeholder="Write why you missed it, the shortcut to remember, or trap triggered (auto-saves to Mistake Log)..."
            value={mistakeEntry?.note ?? ''}
            onChange={(e) => onUpdateMistakeNote(e.target.value)}
            aria-label="Personal mistake log reflection note"
          />
          {mistakeEntry && (
            <button
              type="button"
              className={`mini-resolve-btn ${mistakeEntry.resolved ? 'is-resolved' : ''}`}
              onClick={onToggleResolved}
            >
              <CheckCircle2 size={13} />
              <span>{mistakeEntry.resolved ? 'Marked Resolved' : 'Mark as Resolved'}</span>
            </button>
          )}
        </div>
      </div>
    </aside>
  );
}
