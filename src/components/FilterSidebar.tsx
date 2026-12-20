import { Filter, RotateCcw, Search, X } from 'lucide-react';
import type {
  FilterState,
  PatternStats,
  Problem,
  UnitData,
  UserAttempt,
} from '../types/trainer';
import { attemptKey } from '../utils/grading';

function toPlainOptionLabel(raw: string, maxLen = 42): string {
  const plain = raw
    .replace(/\\mathbb\{R\}\^n/g, 'Rⁿ')
    .replace(/\\mathbb\{C\}\^n/g, 'Cⁿ')
    .replace(/\\mathbb\{R\}/g, 'R')
    .replace(/\\mathbb\{C\}/g, 'C')
    .replace(/A\^\\theta/g, 'A^θ')
    .replace(/\\rho\(\\operatorname\{adj\}\s*A\)/g, 'rank(adj A)')
    .replace(/\\eta\(A-\\lambda I\)/g, 'η(A−λI)')
    .replace(/\\operatorname\{adj\}\s*A/g, 'adj A')
    .replace(/\\operatorname\{adj\}/g, 'adj')
    .replace(/\\Rightarrow/g, '⇒')
    .replace(/\\lambda/g, 'λ')
    .replace(/\\theta/g, 'θ')
    .replace(/\\eta/g, 'η')
    .replace(/\\rho/g, 'rank')
    .replace(/A\^\{-1\}/g, 'A⁻¹')
    .replace(/A\^k/g, 'Aᵏ')
    .replace(/uv\^T/g, 'uvᵀ')
    .replace(/D_k/g, 'Dₖ')
    .replace(/\$/g, '')
    .replace(/\\/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > maxLen ? `${plain.slice(0, maxLen).trimEnd()}…` : plain;
}

interface FilterSidebarProps {
  unit: UnitData;
  filters: FilterState;
  onChangeFilters: (next: FilterState) => void;
  onResetFilters: () => void;
  filteredProblems: Problem[];
  activeProblemId: string;
  onSelectProblem: (problemId: string) => void;
  attempts: Record<string, UserAttempt>;
  flags: Record<string, boolean>;
  patternStats: PatternStats[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function FilterSidebar({
  unit,
  filters,
  onChangeFilters,
  onResetFilters,
  filteredProblems,
  activeProblemId,
  onSelectProblem,
  attempts,
  flags,
  patternStats,
  mobileOpen,
  onCloseMobile,
}: FilterSidebarProps) {
  const weakCount = patternStats.filter((s) => s.isWeak).length;

  const set = <K extends keyof FilterState>(key: K, val: FilterState[K]) => {
    onChangeFilters({ ...filters, [key]: val });
  };

  return (
    <aside
      className={`filter-sidebar ${mobileOpen ? 'is-open' : ''}`}
      aria-label="Practice filters and question navigator"
    >
      <div className="sidebar-head">
        <div className="sidebar-title">
          <Filter size={15} />
          <span>Filters &amp; Palette</span>
        </div>
        <div className="sidebar-head-actions">
          <button
            type="button"
            className="text-btn"
            onClick={onResetFilters}
            title="Reset all filters"
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={onCloseMobile}
            aria-label="Close filters panel"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="filter-group">
        <label className="search-box">
          <Search size={14} className="search-icon" />
          <input
            type="search"
            placeholder="Search Q#, pattern, keyword..."
            value={filters.search}
            onChange={(e) => set('search', e.target.value)}
            aria-label="Search problems"
          />
        </label>
      </div>

      <div className="filter-grid">
        <label className="field-label field-span-2">
          <span>Module</span>
          <select
            value={filters.moduleId}
            onChange={(e) => set('moduleId', e.target.value)}
          >
            <option value="all">All Modules (A–E)</option>
            {unit.modules.map((m) => (
              <option key={m.id} value={m.id}>
                Module {m.id} ({m.rangeLabel})
              </option>
            ))}
          </select>
        </label>

        <label className="field-label field-span-2">
          <span>Pattern</span>
          <select
            value={filters.patternId}
            onChange={(e) => set('patternId', e.target.value)}
          >
            <option value="all">All Patterns (P01–P{unit.patterns.length})</option>
            {unit.patterns.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id} — {toPlainOptionLabel(p.title)}
                {p.flaggedUnderRepresented ? ' ★' : ''}
              </option>
            ))}
          </select>
        </label>

        <label className="field-label">
          <span>Format</span>
          <select
            value={filters.format}
            onChange={(e) => set('format', e.target.value)}
          >
            <option value="all">All Formats</option>
            <option value="MCQ">MCQ (Single)</option>
            <option value="MSQ">MSQ (Multiple)</option>
            <option value="NAT">NAT (Numeric)</option>
          </select>
        </label>

        <label className="field-label">
          <span>Difficulty</span>
          <select
            value={filters.difficulty}
            onChange={(e) => set('difficulty', e.target.value)}
          >
            <option value="all">All Levels</option>
            <option value="Core">Core (1 mark)</option>
            <option value="Exam-Standard">Exam-Standard</option>
            <option value="Trap-Heavy">Trap-Heavy</option>
          </select>
        </label>

        <label className="field-label field-span-2">
          <span>Status</span>
          <select
            value={filters.status}
            onChange={(e) =>
              set('status', e.target.value as FilterState['status'])
            }
          >
            <option value="all">All Statuses</option>
            <option value="unattempted">Unattempted</option>
            <option value="incorrect">Incorrect</option>
            <option value="correct">Correct</option>
            <option value="flagged">Flagged for Review</option>
            <option value="weak">Weak-Pattern Queue ({weakCount} patterns)</option>
          </select>
        </label>
      </div>

      <label className="check-inline">
        <input
          type="checkbox"
          checked={filters.hybridOnly}
          onChange={(e) => set('hybridOnly', e.target.checked)}
        />
        <span>[Hybrid/Twist] questions only</span>
      </label>

      <div className="palette-header">
        <span>
          Questions <strong>{filteredProblems.length}</strong> / {unit.totalProblems}
        </span>
        <div className="palette-legend">
          <span className="dot dot-correct" title="Correct" />
          <span className="dot dot-incorrect" title="Incorrect" />
          <span className="dot dot-flagged" title="Flagged" />
        </div>
      </div>

      <div className="palette-grid" role="navigation" aria-label="Question navigator">
        {filteredProblems.length === 0 ? (
          <div className="palette-empty">No questions match the current filters.</div>
        ) : (
          filteredProblems.map((p) => {
            const k = attemptKey(unit.unitId, p.id);
            const att = attempts[k];
            const isFlagged = !!flags[k];
            const isActive = p.id === activeProblemId;
            let cls = 'q-chip';
            if (att) cls += att.isCorrect ? ' is-correct' : ' is-incorrect';
            if (isFlagged) cls += ' is-flagged';
            if (isActive) cls += ' is-active';
            return (
              <button
                key={p.id}
                type="button"
                className={cls}
                onClick={() => {
                  onSelectProblem(p.id);
                  onCloseMobile();
                }}
                title={`${p.id} · ${p.patternId} · ${p.format} · ${p.difficulty}`}
                aria-current={isActive ? 'true' : undefined}
              >
                {p.number}
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
