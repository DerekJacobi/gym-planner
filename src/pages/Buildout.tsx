import { useSection } from '../lib/useSection';
import { useStartup } from '../lib/useStartup';
import { DEFAULT_BUILDOUT, RETIRED_BUILDOUT_LINES, SPACE, type BuildLine, type Rate } from '../data/seeds';
import { autoBuildout, buildoutTotals, libraryFor, pickLayout } from '../lib/calc';
import { $, EditableTable, Field, Kpi, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';
import { Link } from 'react-router-dom';

export default function Buildout() {
  const { value: b, update, state, meta } = useSection('buildout', DEFAULT_BUILDOUT);
  const { fp, e, equipment } = useStartup();
  const lines = b.lines.filter((l) => !RETIRED_BUILDOUT_LINES.includes(l.id));
  const main = pickLayout(fp.zones.main);
  const auto = autoBuildout(b, main?.items ?? [], libraryFor('main', e.catalog), SPACE.width, SPACE.depth, SPACE.rear);
  const t = buildoutTotals({ ...b, lines }, auto);
  const sf = SPACE.width * SPACE.depth;
  const setRate = (key: keyof typeof b.rates, patch: Partial<Rate>) => update({ ...b, rates: { ...b.rates, [key]: { ...b.rates[key], ...patch } } });

  return (
    <>
      <PageHead title="Initial Build-out" sub={`${SPACE.width}′ × ${SPACE.depth}′ = ${sf.toLocaleString()} sq ft (${SPACE.depth - SPACE.rear}′ gym floor + ${SPACE.rear}′ walled-off rear), ${SPACE.ceiling}′ ceilings`} state={state} meta={meta} />
      <div className="kpis">
        <Kpi label="Build-out, expected (with contingency)" value={$(t.expectedC)} sub={`low ${$(t.lowC)} · high ${$(t.highC)}`} />
        <Kpi label="Equipment (from Equipment tab)" value={$(equipment.total)} sub="incl. tax & shipping" />
        <Kpi label="Build-out + equipment" value={$(t.expectedC + equipment.total)} sub={`${$((t.expectedC + equipment.total) / sf)} / sq ft`} />
      </div>

      <div className="card">
        <h2>Calculated from the floor plan</h2>
        <p className="small muted" style={{ marginTop: 0 }}>
          Uses the {fp.zones.main?.chosenId ? 'chosen' : 'current'} whole-space layout (“{main?.name}”). Move rooms, turf, mirror walls or treadmills on the <Link to="/floorplan">Floor Plan</Link> and these update. Edit the rates to match quotes.
        </p>
        <div className="tablewrap">
          <table>
            <thead><tr><th>Item</th><th className="num">Quantity</th><th className="num">Low rate</th><th className="num">Expected rate</th><th className="num">High rate</th><th className="num">Low</th><th className="num">Expected</th><th className="num">High</th></tr></thead>
            <tbody>
              {auto.map((a) => (
                <tr key={a.key}>
                  <td style={{ padding: 6 }}>{a.item}</td>
                  <td className="num" style={{ padding: 6 }}>{a.qty.toLocaleString()} {a.unit}</td>
                  {(['low', 'expected', 'high'] as const).map((k) => (
                    <td key={k} style={{ width: 110 }}><Num prefix="$" step={0.5} value={b.rates[a.key][k]} onChange={(n) => setRate(a.key, { [k]: n })} /></td>
                  ))}
                  <td className="num" style={{ padding: 6 }}>{$(a.low)}</td>
                  <td className="num" style={{ padding: 6 }}><b>{$(a.expected)}</b></td>
                  <td className="num" style={{ padding: 6 }}>{$(a.high)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="fields" style={{ marginTop: 12, maxWidth: 420 }}>
          <Field label="Mirror height"><Num suffix="ft" step={0.5} value={b.mirrorHeight} onChange={(n) => update({ ...b, mirrorHeight: n })} /></Field>
          <Field label="Flooring waste allowance"><Num suffix="%" value={b.wastePct} onChange={(n) => update({ ...b, wastePct: n })} /></Field>
        </div>
        {auto.find((a) => a.key === 'mirror')?.qty === 0 && <p className="small" style={{ color: 'var(--warn)' }}>No mirrors on the floor plan. Add a “Mirror wall” on the Floor Plan to price them.</p>}
      </div>

      <div className="card">
        <h2>Other build-out items</h2>
        <EditableTable<BuildLine>
          rows={lines}
          onChange={(next) => update({ ...b, lines: next })}
          newRow={() => ({ id: uid(), category: 'Other', item: '', low: 0, expected: 0, high: 0, hint: '', vendor: '', notes: '' })}
          cols={[
            { key: 'category', label: 'Category', width: 120 },
            { key: 'item', label: 'Item', width: '24%' },
            { key: 'low', label: 'Low', type: 'money', width: 110 },
            { key: 'expected', label: 'Expected', type: 'money', width: 110 },
            { key: 'high', label: 'High', type: 'money', width: 110 },
            { key: 'vendor', label: 'Contractor / quote' },
            { key: 'notes', label: 'Notes' },
          ]}
          extra={[{ label: 'Typical', render: (l) => <span className="muted small">{l.hint}</span> }]}
          footer={
            <tfoot>
              <tr><td colSpan={2}>Calculated lines (above)</td><td className="num">{$(t.low - sumOf(lines, 'low'))}</td><td className="num">{$(t.expected - sumOf(lines, 'expected'))}</td><td className="num">{$(t.high - sumOf(lines, 'high'))}</td><td colSpan={4} /></tr>
              <tr><td colSpan={2}><b>Subtotal</b></td><td className="num">{$(t.low)}</td><td className="num">{$(t.expected)}</td><td className="num">{$(t.high)}</td><td colSpan={4} /></tr>
              <tr><td colSpan={2}>Contingency {b.contingencyPct}%</td><td className="num">{$(t.lowC - t.low)}</td><td className="num">{$(t.expectedC - t.expected)}</td><td className="num">{$(t.highC - t.high)}</td><td colSpan={4} /></tr>
              <tr><td colSpan={2}><b>Build-out total</b></td><td className="num"><b>{$(t.lowC)}</b></td><td className="num"><b>{$(t.expectedC)}</b></td><td className="num"><b>{$(t.highC)}</b></td><td colSpan={4} /></tr>
              <tr><td colSpan={2}>Equipment (Equipment tab)</td><td className="num">{$(equipment.total)}</td><td className="num">{$(equipment.total)}</td><td className="num">{$(equipment.total)}</td><td colSpan={4} /></tr>
              <tr><td colSpan={2}><b>Build-out + equipment</b></td><td className="num"><b>{$(t.lowC + equipment.total)}</b></td><td className="num"><b>{$(t.expectedC + equipment.total)}</b></td><td className="num"><b>{$(t.highC + equipment.total)}</b></td><td colSpan={4} /></tr>
            </tfoot>
          }
        />
        <div className="fields" style={{ marginTop: 12, maxWidth: 240 }}>
          <Field label="Contingency"><Num suffix="%" value={b.contingencyPct} onChange={(n) => update({ ...b, contingencyPct: n })} /></Field>
        </div>
        <p className="small muted">“Typical” notes and default rates are rough rules of thumb, not quotes for your space. Replace them with real contractor quotes.</p>
      </div>
      <DecisionPanel section="buildout" />
    </>
  );
}

const sumOf = (ls: BuildLine[], k: 'low' | 'expected' | 'high') => ls.reduce((a, l) => a + (Number(l[k]) || 0), 0);
