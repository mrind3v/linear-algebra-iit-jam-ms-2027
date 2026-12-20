import linearAlgebraRaw from './linear-algebra.json';
import type { UnitData } from '../../types/trainer';

/**
 * Multi-unit registry.
 * To add another IIT JAM MS 2027 unit (e.g., Sequence & Series or Differential Calculus):
 *   1. Drop the unit JSON file into `src/data/units/<unit-slug>.json` following the `UnitData` schema.
 *   2. Import it here and append it to `UNITS`.
 * No UI component changes are required.
 */
export const UNITS: UnitData[] = [
  linearAlgebraRaw as UnitData,
];

export const DEFAULT_UNIT_ID = UNITS[0].unitId;

export function getUnitById(unitId: string): UnitData {
  return UNITS.find((u) => u.unitId === unitId) ?? UNITS[0];
}
