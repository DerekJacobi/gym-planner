import { useSection } from '../lib/useSection';
import { DEFAULT_BUILDOUT, SPACE, type BuildLine } from '../data/seeds';
import { buildoutTotals } from '../lib/calc';
import { $, EditableTable, Field, Kpi, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

export default function Buildout() {
  const { value: b, update, state, meta } = useSection('buildout', DEFAULT_BUILDOUT);
  const t = buildoutTotals(b);
  const sf = SPACE.width * SPACE.depth;
  return (
    <>
      <PageHead title="Initial Build-out" sub={`${SPACE.width}′ × ${SPACE.depth}′ = ${sf.toLocaleString()} sq ft, ${SPACE.ceiling}′ ceilings`} state={state} meta={meta} />
      <div className="kpis">
        <Kpi label="Low (with contingency)" value={$(t.lowC)} sub={`${$(t.lowC / sf)} / sq ft`} />
        <Kpi label="Expected (with contingency)" value={$(t.expectedC)} sub={`${$(t.expectedC / sf)} / sq ft`} />
        <Kpi label="High (with contingency)" value={$(t.highC)} sub={`${$(t.highC / sf)} / sq ft`} />
      </div>
      <div className="card">
        <EditableTable<BuildLine>
          rows={b.lines}
          onChange={(lines) => update({ ...b, lines })}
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
              <tr><td colSpan={2}><b>Subtotal</b></td><td className="num">{$(t.low)}</td><td className="num">{$(t.expected)}</td><td className="num">{$(t.high)}</td><td colSpan={4} /></tr>
              <tr><td colSpan={2}>Contingency {b.contingencyPct}%</td><td className="num">{$(t.lowC - t.low)}</td><td className="num">{$(t.expectedC - t.expected)}</td><td className="num">{$(t.highC - t.high)}</td><td colSpan={4} /></tr>
              <tr><td colSpan={2}><b>Total</b></td><td className="num"><b>{$(t.lowC)}</b></td><td className="num"><b>{$(t.expectedC)}</b></td><td className="num"><b>{$(t.highC)}</b></td><td colSpan={4} /></tr>
            </tfoot>
          }
        />
        <div className="fields" style={{ marginTop: 12, maxWidth: 240 }}>
          <Field label="Contingency"><Num suffix="%" value={b.contingencyPct} onChange={(n) => update({ ...b, contingencyPct: n })} /></Field>
        </div>
        <p className="small muted">“Typical” notes are rough rules of thumb to sanity-check quotes, not estimates for your space. Replace with real contractor quotes.</p>
      </div>
      <DecisionPanel section="buildout" />
    </>
  );
}
