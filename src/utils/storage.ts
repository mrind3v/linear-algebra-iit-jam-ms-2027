import type {
  MistakeEntry,
  MockSessionRecord,
  Problem,
  ThemePreference,
  UserAttempt,
} from '../types/trainer';

const KEYS = {
  attempts: 'jam-ms-trainer:v1:attempts',
  flags: 'jam-ms-trainer:v1:flags',
  mistakes: 'jam-ms-trainer:v1:mistakes',
  mocks: 'jam-ms-trainer:v1:mocks',
  negMarking: 'jam-ms-trainer:v1:neg-marking',
  theme: 'jam-ms-color-scheme',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function loadAttempts(): Record<string, UserAttempt> {
  return safeRead<Record<string, UserAttempt>>(KEYS.attempts, {});
}
export function saveAttempts(data: Record<string, UserAttempt>): void {
  safeWrite(KEYS.attempts, data);
}

export function loadFlags(): Record<string, boolean> {
  return safeRead<Record<string, boolean>>(KEYS.flags, {});
}
export function saveFlags(data: Record<string, boolean>): void {
  safeWrite(KEYS.flags, data);
}

export function loadMistakes(): Record<string, MistakeEntry> {
  return safeRead<Record<string, MistakeEntry>>(KEYS.mistakes, {});
}
export function saveMistakes(data: Record<string, MistakeEntry>): void {
  safeWrite(KEYS.mistakes, data);
}

export function loadMockHistory(): MockSessionRecord[] {
  return safeRead<MockSessionRecord[]>(KEYS.mocks, []);
}
export function saveMockHistory(data: MockSessionRecord[]): void {
  safeWrite(KEYS.mocks, data);
}

export function loadNegMarking(): boolean {
  return safeRead<boolean>(KEYS.negMarking, true);
}
export function saveNegMarking(val: boolean): void {
  safeWrite(KEYS.negMarking, val);
}

export function loadThemePreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(KEYS.theme);
    if (raw === 'light' || raw === 'dark') return raw;
  } catch {
    // ignore
  }
  return 'system';
}

export function applyThemePreference(pref: ThemePreference): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = pref === 'system' ? 'light dark' : pref;
  }
  try {
    if (pref === 'system') {
      window.localStorage.removeItem(KEYS.theme);
    } else {
      window.localStorage.setItem(KEYS.theme, pref);
    }
  } catch {
    // ignore
  }
}

function triggerDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function csvCell(val: string | number | boolean): string {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportMistakesJson(entries: MistakeEntry[], unitTitle: string): void {
  const payload = {
    exportedAt: new Date().toISOString(),
    unit: unitTitle,
    count: entries.length,
    mistakes: entries,
  };
  triggerDownload(
    `jam-ms-2027-mistake-log-${new Date().toISOString().slice(0, 10)}.json`,
    JSON.stringify(payload, null, 2),
    'application/json'
  );
}

export function exportMistakesCsv(
  entries: MistakeEntry[],
  problemMap: Map<string, Problem>
): void {
  const header = [
    'Unit',
    'Problem',
    'Pattern',
    'Format',
    'Difficulty',
    'Answer',
    'Status',
    'Source',
    'Logged At',
    'Reflection Note',
    'Common Mistake To Avoid',
  ];
  const rows = entries.map((e) => {
    const p = problemMap.get(e.problemId);
    return [
      e.unitId,
      e.problemId,
      e.patternId,
      e.format,
      e.difficulty,
      p?.answer.display ?? '',
      e.resolved ? 'Resolved' : 'Open',
      e.autoLogged ? 'Auto-logged (Incorrect)' : 'Manual',
      e.loggedAt,
      e.note,
      p?.solution.commonMistakes?.length
        ? p.solution.commonMistakes.join(' | ')
        : (p?.solution.commonMistake ?? ''),
    ]
      .map(csvCell)
      .join(',');
  });
  triggerDownload(
    `jam-ms-2027-mistake-log-${new Date().toISOString().slice(0, 10)}.csv`,
    [header.join(','), ...rows].join('\n'),
    'text/csv;charset=utf-8'
  );
}
