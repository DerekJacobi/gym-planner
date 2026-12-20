import { useSectionValue } from './useSection';
import { DEFAULT_BUILDOUT, DEFAULT_EQUIPMENT, DEFAULT_FLOORPLAN, RETIRED_BUILDOUT_LINES, SPACE, type BuildoutData, type EquipmentData, type FloorplanData } from '../data/seeds';
import { autoBuildout, buildoutTotals, equipmentTotal, libraryFor, pickLayout, placedCounts } from './calc';

/** Startup costs from the saved floor plan, equipment and build-out (shared by several pages). */
export function startupFrom(fp: FloorplanData, e: EquipmentData, b: BuildoutData) {
  const counts = placedCounts(fp);
  const equipment = equipmentTotal(e, counts);
  const mainItems = pickLayout(fp.zones.main)?.items ?? [];
  const auto = autoBuildout(b, mainItems, libraryFor('main', e.catalog), SPACE.width, SPACE.depth, SPACE.rear);
  const buildout = buildoutTotals({ ...b, lines: b.lines.filter((l) => !RETIRED_BUILDOUT_LINES.includes(l.id)) }, auto);
  return { counts, equipment, auto, buildout, total: equipment.total + buildout.expectedC };
}

export function useStartup() {
  const fp = useSectionValue('floorplan', DEFAULT_FLOORPLAN);
  const e = useSectionValue('equipment', DEFAULT_EQUIPMENT);
  const b = useSectionValue('buildout', DEFAULT_BUILDOUT);
  return { fp, e, b, ...startupFrom(fp, e, b) };
}
