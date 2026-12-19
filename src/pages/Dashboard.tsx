import { Link } from 'react-router-dom';
import { useDecisions } from '../components/DecisionPanel';
import { useSectionValue } from '../lib/useSection';
import { useProjection } from './Projections';
import { DEFAULT_BUILDOUT, DEFAULT_EQUIPMENT, DEFAULT_FLOORPLAN, DEFAULT_PERMITS, DEFAULT_VENDORS, DEFAULT_COLORS, SECTION_NAMES, SPACE } from '../data/seeds';
import { buildoutTotals, capacity, equipmentTotal } from '../lib/calc';
import { $, Kpi, PageHead } from '../components/ui';

export default function Dashboard() {
  const { list } = useDecisions();
  const { m, result: r, p } = useProjection();
  const e = useSectionValue('equipment', DEFAULT_EQUIPMENT);
  const b = useSectionValue('buildout', DEFAULT_BUILDOUT);
  const fp = useSectionValue('floorplan', DEFAULT_FLOORPLAN);
  const permits = useSectionValue('permits', DEFAULT_PERMITS);
  const vendors = useSectionValue('vendors', DEFAULT_VENDORS);
  const colors = useSectionValue('colors', DEFAULT_COLORS);

  const counts = { open: 0, leaning: 0, decided: 0 };
  list.forEach((d) => counts[d.status]++);
  const upcoming = list.filter((d) => d.status !== 'decided').sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')).slice(0, 8);
  const today = new Date().toISOString().slice(0, 10);

  const checklist: [string, boolean, string][] = [
    ['Main floor layout chosen', !!fp.zones.main.chosenId, '/floorplan'],
    ['Front desk layout chosen', !!fp.zones.frontdesk.chosenId, '/floorplan'],
    ['Office layout chosen', !!fp.zones.office.chosenId, '/floorplan'],
    ['Locker layout chosen', !!fp.zones.lockers.chosenId, '/floorplan'],
    ['Jurisdiction confirmed', permits.jurisdiction !== 'unknown', '/permits'],
    ['Gym software picked', vendors.software.some((v) => v.chosen), '/vendors'],
    ['Cleaning company picked', vendors.cleaning.some((v) => v.chosen), '/vendors'],
    ['Maintenance picked', vendors.maintenance.some((v) => v.chosen), '/vendors'],
    ['Colors picked', !!colors.chosenId, '/colors'],
  ];

  return (
    <>
      <PageHead title={`${colors.gymName || 'Gym'}: opening plan`} sub={`${SPACE.width}′ wide × ${SPACE.depth}′ deep · ${(SPACE.width * SPACE.depth).toLocaleString()} sq ft · ${SPACE.ceiling}′ ceilings · Northport, NY · personal-training gym`} />
      <div className="kpis">
        <Kpi label="Equipment" value={$(equipmentTotal(e).total)} />
        <Kpi label="Build-out (expected)" value={$(buildoutTotals(b).expectedC)} />
        <Kpi label={`Break-even (${p.active})`} value={r.breakEvenMonth ? `Month ${r.breakEvenMonth}` : '—'} sub={r.breakEvenMonth ? r.rows[r.breakEvenMonth - 1].label : 'not within 24 months'} />
        <Kpi label="Lowest cash point" value={<span style={{ color: r.lowestCash < 0 ? 'var(--err)' : undefined }}>{$(r.lowestCash)}</span>} />
        <Kpi label="Member capacity" value={capacity(m).maxMembers} sub={`${m.trainers} trainers`} />
        <Kpi label="Decisions" value={`${counts.decided} / ${list.length}`} sub={`${counts.open} open · ${counts.leaning} leaning`} />
      </div>
      <div className="grid2">
        <div className="card">
          <h2>Next decisions due</h2>
          {upcoming.length === 0 ? <p className="small muted">Nothing open. Add decisions at the bottom of each page.</p> : (
            <table><tbody>
              {upcoming.map((d) => (
                <tr key={d.id}>
                  <td style={{ padding: 6 }}><span className={'pill ' + d.status}>{d.status}</span></td>
                  <td style={{ padding: 6 }}>{d.title}<div className="small muted">{SECTION_NAMES[d.section] ?? d.section}{d.owner ? ' · ' + d.owner : ''}</div></td>
                  <td className="num" style={{ padding: 6, color: d.due_date && d.due_date < today ? 'var(--err)' : undefined }}>{d.due_date ?? ''}</td>
                </tr>
              ))}
            </tbody></table>
          )}
        </div>
        <div className="card">
          <h2>Key picks</h2>
          <table><tbody>
            {checklist.map(([label, ok, to]) => (
              <tr key={label}><td style={{ padding: 6, width: 24 }}>{ok ? '✅' : '⬜'}</td><td style={{ padding: 6 }}><Link to={to}>{label}</Link></td></tr>
            ))}
          </tbody></table>
        </div>
      </div>
      <div className="card">
        <h2>All decisions by area</h2>
        <table>
          <thead><tr><th>Area</th><th>Decision</th><th>Status</th><th>Choice</th><th>Owner</th><th>Due</th></tr></thead>
          <tbody>
            {[...list].sort((a, b) => a.section.localeCompare(b.section)).map((d) => (
              <tr key={d.id}>
                <td style={{ padding: 6 }}>{SECTION_NAMES[d.section] ?? d.section}</td><td>{d.title}</td>
                <td><span className={'pill ' + d.status}>{d.status}</span></td><td>{d.choice}</td><td>{d.owner}</td><td>{d.due_date ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
