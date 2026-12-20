import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Compass,
  Lightbulb,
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

  return (
    <aside className="solution-drawer" aria-label={`Solution and revision notes for ${problem.id}`}>
      <div className="drawer-header">
        <div className="drawer-title">
          <Lightbulb size={16} />
          <span>{problem.id} &middot; Exam-Hall Solution</span>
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
            <span>Fast Exam-Hall Micro-Solution</span>
          </div>
          <p className="drawer-text">
            <MathText text={problem.solution.explanation} />
          </p>
          {problem.solution.shortcut && (
            <div className="shortcut-callout">
              <strong>Shortcut:</strong> <MathText text={problem.solution.shortcut} />
            </div>
          )}
        </div>

        <div className="drawer-section mistake-box">
          <div className="section-kicker">
            <AlertTriangle size={13} />
            <span>Common Mistake to Avoid</span>
          </div>
          <p className="drawer-text">
            <MathText text={problem.solution.commonMistake} />
          </p>
        </div>

        <div className="drawer-section cue-box">
          <div className="section-kicker">
            <Compass size={13} />
            <span>Spot It Fast Cue ({problem.patternId})</span>
          </div>
          <p className="drawer-text">
            <MathText text={problem.solution.spotItFast} />
          </p>
          {pattern && (
            <div className="pattern-meta-mini">
              <div>
                <BookOpen size={12} /> <strong>Short Notes Ref:</strong>{' '}
                <MathText text={pattern.notesRef} />
              </div>
              <div className="trap-mini">
                <strong>Pattern Trap(s):</strong> <MathText text={pattern.traps} />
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
