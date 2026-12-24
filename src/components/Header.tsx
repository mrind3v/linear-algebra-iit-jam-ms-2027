import {
  BarChart3,
  BookOpen,
  BookmarkCheck,
  Clock,
  Compass,
  Moon,
  Sun,
} from 'lucide-react';
import type { AppTab, ThemePreference, UnitData } from '../types/trainer';

interface HeaderProps {
  units: UnitData[];
  activeUnit: UnitData;
  onSelectUnit: (unitId: string) => void;
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  negMarking: boolean;
  onToggleNegMarking: () => void;
  themePref: ThemePreference;
  onToggleTheme: () => void;
  openMistakeCount: number;
  mockActive: boolean;
  mockRemainingSec: number;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function Header({
  units,
  activeUnit,
  onSelectUnit,
  activeTab,
  onSelectTab,
  negMarking,
  onToggleNegMarking,
  themePref,
  onToggleTheme,
  openMistakeCount,
  mockActive,
  mockRemainingSec,
}: HeaderProps) {
  const navItems: { id: AppTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'practice', label: 'Practice', icon: <BookOpen size={15} /> },
    { id: 'mock', label: 'Timed Mock', icon: <Clock size={15} /> },
    { id: 'audit', label: 'Pattern Audit', icon: <Compass size={15} /> },
    { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={15} /> },
    { id: 'mistakes', label: 'Mistakes', icon: <BookmarkCheck size={15} />, badge: openMistakeCount },
  ];

  return (
    <header className="app-header">
      <div className="header-left">
        <div className="brand-mark" aria-hidden="true">Σ</div>
        <div className="brand-text">
          <div className="brand-title">JAM MS 2027 Trainer</div>
          <label className="unit-select-wrap">
            <span className="visually-hidden">Select syllabus unit</span>
            <select
              className="unit-select"
              value={activeUnit.unitId}
              onChange={(e) => onSelectUnit(e.target.value)}
            >
              {units.map((u) => (
                <option key={u.unitId} value={u.unitId}>
                  {u.title} ({u.totalProblems} Qs)
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <nav className="header-nav" aria-label="Primary trainer modes">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-tab ${activeTab === item.id ? 'is-active' : ''}`}
            aria-current={activeTab === item.id ? 'page' : undefined}
            onClick={() => onSelectTab(item.id)}
          >
            {item.icon}
            <span>{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="nav-badge" aria-label={`${item.badge} open mistakes`}>
                {item.badge}
              </span>
            )}
          </button>
        ))}
      </nav>

      <div className="header-right">
        {mockActive && (
          <div
            className={`mock-timer-pill ${mockRemainingSec < 120 ? 'is-urgent' : ''}`}
            aria-live="polite"
          >
            <Clock size={14} />
            <span>{formatTimer(mockRemainingSec)}</span>
          </div>
        )}

        <label className="neg-toggle" title="Toggle JAM-style MCQ negative marking (-1/3 for 1-mark, -2/3 for 2-mark)">
          <input
            type="checkbox"
            checked={negMarking}
            onChange={onToggleNegMarking}
          />
          <span>JAM Neg. Marking</span>
        </label>

        <button
          type="button"
          className="icon-btn theme-btn"
          onClick={onToggleTheme}
          title={
            themePref === 'system'
              ? 'Theme: System (click to override)'
              : `Theme: ${themePref} (click to toggle / return to system)`
          }
          aria-label="Toggle color theme"
        >
          <span className="theme-icon-sun" aria-hidden="true">
            <Sun size={16} />
          </span>
          <span className="theme-icon-moon" aria-hidden="true">
            <Moon size={16} />
          </span>
        </button>
      </div>
    </header>
  );
}
