# IIT JAM MS 2027 — Linear Algebra Trainer

Interactive, multi-unit-ready exam trainer built around the **121 strict IIT JAM Mathematical Statistics (MS) 2027** Linear Algebra problems (`Q1`–`Q121`, `P01`–`P19`, including 24 newly appended problems from the handwritten practice sheet).

- **Live App:** https://mrind3v.github.io/linear-algebra-iit-jam-ms-2027/
- **Repository:** https://github.com/mrind3v/linear-algebra-iit-jam-ms-2027

## Features
- **KaTeX math rendering** for stems, options, matrices, multi-line solutions, Pattern Audit cards, and cues (all **8,367** math expressions validated at build time).
- **Exact JAM formats:** MCQ (single choice), MSQ (multi-select checkboxes, no partial credit, no negative marking), and NAT (numeric input with rounding/tolerance checks).
- **Practice Filters & Palette:** Filter by Module (`A`–`E`), Pattern (`P01`–`P19`), Format, Difficulty, `[Hybrid/Twist]`, Status, or keyword search. Keyboard shortcuts: `N` next, `P` prev, `S` solution drawer, `F` flag, `Enter` check.
- **Timed Mock Mode:** Pre-built sprints (20-Q Mini-Mock, 15-Q Weak-Pattern Blitz, Module sprints) or custom mocks with countdown timer, native `<dialog>` confirmation & scorecard modals, and deferred grading.
- **Grading & Analytics:** JAM-style negative-marking toggle (`-1/3` for 1-mark MCQ, `-2/3` for 2-mark MCQ), accuracy breakdown by pattern and format, and a prioritized **Weak-Pattern Queue**.
- **3-Tier Solution Drawer & Mistake Log:** Multi-line **Fast Exam-Hall Solution** + shortcut hook, full **Standard Fallback Solution**, brief syllabus-bound **Other Approaches**, elaborated multi-line **Common Mistakes & Pattern Traps**, "Spot It Fast" cues, and persistent `localStorage` Mistake Log with reflection notes plus **JSON / CSV export** (exporting the full multi-line mistakes list).
- **Dedicated Pattern Audit Tab:** Expanded cards for all 19 patterns (`P01`–`P19`) with **Archetype Overview**, **Syllabus vs. PYQ Coverage** notes (explicitly flagging 0-PYQ and 1-PYQ 2027 clauses), multi-line theorems, cues, counterexample traps, search/module/flagged filters, and direct deep-links from **Analytics** (`Audit Card`) to `#audit-Pxx` and back to `Practice Pxx`.
- **Strict 2027 Syllabus Audit:** Zero out-of-syllabus topics (abstract fields, Wronskians, polynomial spaces, Jordan blocks, minimal polynomials, abstract diagonalizability, abstract linear maps `[T]_B`).
- **Light / Dark / System Theme:** Honors OS color scheme by default with persistent override.

## Local Development
```bash
pnpm install
pnpm run validate:data   # Verify schema, strict-2027 compliance & all KaTeX expressions
pnpm run dev             # Start local Vite dev server
pnpm run build           # Type-check & build production bundle to dist/
pnpm run deploy          # Validate, build, and push dist/ to gh-pages
```

## Adding Another Unit (Multi-Unit Schema)
No UI component changes are required:
1. Create `src/data/units/<unit-slug>.json` following the `UnitData` interface in `src/types/trainer.ts` (see `src/data/units/linear-algebra.json` as the template).
2. Import and append it to the `UNITS` array in `src/data/units/index.ts`.
3. Run `pnpm run build` (the unit automatically appears in the header Unit Switcher, keeping progress, flags, and mistake logs isolated by `unitId:problemId`).

## Data Sources
- Official IIT JAM MS 2027 Syllabus — Section 3 (*Matrices and Determinants*)
- Personal revision short notes (`LA-short-notes-v2.pdf`)
- Past papers (`Linear Algebra-IIT JAM 2005–2025`), audited & filtered strictly to the 2027 syllabus
