import {
  AlertCircle,
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Lightbulb,
  Sparkles,
} from 'lucide-react';
import { MathText } from './MathText';
import type {
  Problem,
  ResponseValue,
  UserAttempt,
} from '../types/trainer';
import { formatMarks } from '../utils/grading';

interface QuestionCardProps {
  problem: Problem;
  index: number;
  totalInList: number;
  response: ResponseValue | null;
  onChangeResponse: (val: ResponseValue | null) => void;
  attempt: UserAttempt | undefined;
  isFlagged: boolean;
  isInMistakeLog: boolean;
  negMarking: boolean;
  validationError: string | null;
  mode: 'practice' | 'mock';
  onCheck: () => void;
  onClear: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleFlag: () => void;
  onToggleMistakeLog: () => void;
  onOpenSolution: () => void;
  solutionOpen: boolean;
}

export function QuestionCard({
  problem,
  index,
  totalInList,
  response,
  onChangeResponse,
  attempt,
  isFlagged,
  isInMistakeLog,
  negMarking,
  validationError,
  mode,
  onCheck,
  onClear,
  onPrev,
  onNext,
  onToggleFlag,
  onToggleMistakeLog,
  onOpenSolution,
  solutionOpen,
}: QuestionCardProps) {
  const selectedOpts = response?.kind === 'choice' ? response.options : [];
  const numericVal = response?.kind === 'numeric' ? response.raw : '';

  const handleMcqSelect = (label: string) => {
    onChangeResponse({ kind: 'choice', options: [label] });
  };

  const handleMsqToggle = (label: string) => {
    const exists = selectedOpts.includes(label);
    const next = exists
      ? selectedOpts.filter((o) => o !== label)
      : [...selectedOpts, label].sort();
    onChangeResponse({ kind: 'choice', options: next });
  };

  const handleNatChange = (raw: string) => {
    onChangeResponse({ kind: 'numeric', raw });
  };

  const diffClass =
    problem.difficulty === 'Core'
      ? 'pill-core'
      : problem.difficulty === 'Trap-Heavy'
      ? 'pill-trap'
      : 'pill-std';

  const fmtClass =
    problem.format === 'MCQ'
      ? 'pill-mcq'
      : problem.format === 'MSQ'
      ? 'pill-msq'
      : 'pill-nat';

  const negLabel =
    problem.format === 'MCQ'
      ? negMarking
        ? `-${formatMarks(problem.negativeMarks)}`
        : '0'
      : '0';

  return (
    <article className="question-card" aria-labelledby={`q-heading-${problem.id}`}>
      <div className="q-top-bar">
        <div className="q-title-group">
          <h2 id={`q-heading-${problem.id}`} className="q-number">
            {problem.id}
          </h2>
          <span className="q-pos">
            {index + 1} of {totalInList}
          </span>
        </div>

        <div className="q-meta-actions">
          <button
            type="button"
            className={`icon-pill-btn ${isFlagged ? 'is-flagged' : ''}`}
            onClick={onToggleFlag}
            aria-pressed={isFlagged}
            title="Flag for review (shortcut: F)"
          >
            <Flag size={14} />
            <span>{isFlagged ? 'Flagged' : 'Flag'}</span>
          </button>

          {mode === 'practice' && (
            <button
              type="button"
              className={`icon-pill-btn ${isInMistakeLog ? 'is-logged' : ''}`}
              onClick={onToggleMistakeLog}
              aria-pressed={isInMistakeLog}
              title="Add or remove from persistent Mistake Log"
            >
              <Bookmark size={14} />
              <span>{isInMistakeLog ? 'In Mistake Log' : 'Log Mistake'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="tag-row">
        <span className="pill pill-pattern">{problem.patternId}</span>
        <span className={`pill ${fmtClass}`}>{problem.format}</span>
        <span className={`pill ${diffClass}`}>{problem.difficulty}</span>
        <span className="pill pill-time">
          <Clock size={11} />
          {problem.targetMinutes} min
        </span>
        {problem.isHybrid && (
          <span className="pill pill-hybrid">
            <Sparkles size={11} />
            Hybrid/Twist
          </span>
        )}
        <span className="pill pill-marks" title="JAM marking scheme">
          +{problem.marks} / {negLabel}
        </span>
      </div>

      <div className="q-stem">
        <MathText text={problem.stem} />
      </div>

      {(problem.format === 'MCQ' || problem.format === 'MSQ') && (
        <fieldset className="options-list">
          <legend className="visually-hidden">
            {problem.format === 'MCQ'
              ? 'Select one option'
              : 'Select one or more options'}
          </legend>
          {problem.format === 'MSQ' && (
            <p className="format-hint">
              Multiple Select (MSQ): Select <strong>one or more</strong> correct options. No partial credit, no negative marking.
            </p>
          )}
          {problem.options.map((opt) => {
            const checked = selectedOpts.includes(opt.label);
            const showFeedback = mode === 'practice' && !!attempt;
            const isCorrectOpt = problem.answer.options?.includes(opt.label) ?? false;
            let optCls = 'option-card';
            if (checked) optCls += ' is-selected';
            if (showFeedback) {
              if (isCorrectOpt) optCls += ' is-correct-opt';
              else if (checked && !isCorrectOpt) optCls += ' is-wrong-opt';
            }

            return (
              <label key={opt.label} className={optCls}>
                <input
                  type={problem.format === 'MCQ' ? 'radio' : 'checkbox'}
                  name={`q-${problem.id}`}
                  value={opt.label}
                  checked={checked}
                  onChange={() =>
                    problem.format === 'MCQ'
                      ? handleMcqSelect(opt.label)
                      : handleMsqToggle(opt.label)
                  }
                />
                <span className="option-label-wrap">
                  <span className="option-letter">{opt.label}</span>
                  <span className="option-text">
                    <MathText text={opt.text} />
                  </span>
                </span>
              </label>
            );
          })}
        </fieldset>
      )}

      {problem.format === 'NAT' && (
        <div className="nat-block">
          <label className="nat-label" htmlFor={`nat-${problem.id}`}>
            Numerical Answer (NAT)
          </label>
          <div className="nat-input-row">
            <input
              id={`nat-${problem.id}`}
              type="text"
              inputMode="decimal"
              className="nat-input"
              placeholder="e.g., 12, -2, or 1.73"
              value={numericVal}
              onChange={(e) => handleNatChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && mode === 'practice') {
                  e.preventDefault();
                  onCheck();
                }
              }}
            />
            <span className="nat-rule-pill">
              {problem.answer.roundingRule ?? 'Exact value'}
            </span>
          </div>
          <p className="format-hint">
            Virtual-calculator friendly. No negative marking on NAT questions.
          </p>
        </div>
      )}

      {validationError && (
        <div className="feedback-banner is-warn" role="alert">
          <AlertCircle size={16} />
          <span>{validationError}</span>
        </div>
      )}

      {mode === 'practice' && attempt && (
        <div
          className={`feedback-banner ${attempt.isCorrect ? 'is-correct' : 'is-incorrect'}`}
          role="status"
          aria-live="polite"
        >
          {attempt.isCorrect ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <div className="feedback-body">
            <strong>
              {attempt.isCorrect ? 'Correct!' : 'Incorrect'} &middot; Answer:{' '}
              {problem.answer.display}
              {problem.format === 'NAT' && problem.answer.rangeLabel && (
                <span className="feedback-sub"> ({problem.answer.rangeLabel})</span>
              )}
            </strong>
            <span className="feedback-marks">
              Marks:{' '}
              {negMarking
                ? `${attempt.marksAwardedWithNeg > 0 ? '+' : ''}${formatMarks(attempt.marksAwardedWithNeg)}`
                : `${attempt.marksAwardedRaw > 0 ? '+' : ''}${formatMarks(attempt.marksAwardedRaw)}`}{' '}
              / {problem.marks}
              {negMarking && !attempt.isCorrect && problem.format === 'MCQ' && ' (JAM negative marking applied)'}
            </span>
          </div>
        </div>
      )}

      <div className="q-action-bar">
        <div className="action-group-left">
          {mode === 'practice' && (
            <button type="button" className="btn btn-primary" onClick={onCheck}>
              Check Answer
            </button>
          )}
          <button type="button" className="btn btn-ghost" onClick={onClear}>
            Clear
          </button>
          {mode === 'practice' && (
            <button
              type="button"
              className={`btn btn-secondary ${solutionOpen ? 'is-active' : ''}`}
              onClick={onOpenSolution}
              aria-expanded={solutionOpen}
            >
              <Lightbulb size={15} />
              <span>{solutionOpen ? 'Hide Solution' : 'Solution & Cue'}</span>
            </button>
          )}
        </div>

        <div className="action-group-right">
          <button
            type="button"
            className="btn btn-outline"
            onClick={onPrev}
            disabled={index <= 0}
            title="Previous (shortcut: P)"
          >
            <ChevronLeft size={15} />
            <span>Prev</span>
          </button>
          <button
            type="button"
            className="btn btn-outline"
            onClick={onNext}
            disabled={index >= totalInList - 1}
            title="Next (shortcut: N)"
          >
            <span>Next</span>
            <ChevronRight size={15} />
          </button>
        </div>
      </div>

      {mode === 'practice' && (
        <div className="shortcut-bar" aria-hidden="true">
          Shortcuts: <kbd>N</kbd> Next &middot; <kbd>P</kbd> Prev &middot; <kbd>S</kbd> Solution &middot; <kbd>F</kbd> Flag &middot; <kbd>Enter</kbd> Check
        </div>
      )}
    </article>
  );
}
