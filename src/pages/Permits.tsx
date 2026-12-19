import { useSection } from '../lib/useSection';
import { DEFAULT_PERMITS, type PermitItem } from '../data/seeds';
import { sum } from '../lib/calc';
import { $, EditableTable, Kpi, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

const STATUSES = ['todo', 'in progress', 'submitted', 'approved', 'n/a'];

export default function Permits() {
  const { value: p, update, state, meta } = useSection('permits', DEFAULT_PERMITS);
  const done = p.items.filter((i) => i.status === 'approved' || i.status === 'n/a').length;
  return (
    <>
      <PageHead title="Permits & Approvals" sub="Northport, NY (Suffolk County)" state={state} meta={meta} />
      <div className="card">
        <h2>Which building department?</h2>
        <div className="row">
          {([['unknown', 'Not sure yet'], ['village', 'Village of Northport'], ['town', 'Town of Huntington (unincorporated)']] as const).map(([k, l]) => (
            <button key={k} className={p.jurisdiction === k ? 'sel' : ''} onClick={() => update({ ...p, jurisdiction: k })}>{l}</button>
          ))}
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          {p.jurisdiction === 'village' && 'Village of Northport Building Department handles permits, with Village Planning/Zoning boards and the Board of Architectural & Historic Review for exterior changes and signs. Call Village Hall to confirm.'}
          {p.jurisdiction === 'town' && 'Town of Huntington Department of Planning & Environment / Building Division handles permits; the Town Fire Marshal reviews occupancy and life safety. Call to confirm.'}
          {p.jurisdiction === 'unknown' && 'A Northport mailing address doesn’t tell you which. Check the property tax bill or ask the landlord whether the space is inside the incorporated Village.'}
        </p>
      </div>
      <div className="kpis">
        <Kpi label="Complete" value={`${done} / ${p.items.length}`} />
        <Kpi label="Submitted, waiting" value={p.items.filter((i) => i.status === 'submitted').length} />
        <Kpi label="Fees tracked" value={$(sum(p.items.map((i) => i.cost)))} />
      </div>
      <div className="card">
        <EditableTable<PermitItem>
          rows={p.items}
          onChange={(items) => update({ ...p, items })}
          newRow={() => ({ id: uid(), title: '', agency: '', detail: '', status: 'todo', cost: 0, due: '', contact: '', link: '', notes: '' })}
          cols={[
            { key: 'title', label: 'Item', width: '20%' },
            { key: 'agency', label: 'Agency', width: '14%' },
            { key: 'status', label: 'Status', type: 'select', options: STATUSES, width: 110 },
            { key: 'cost', label: 'Fee', type: 'money', width: 100 },
            { key: 'due', label: 'Target date', type: 'date', width: 130 },
            { key: 'contact', label: 'Contact' },
            { key: 'link', label: 'Link', type: 'url' },
            { key: 'notes', label: 'Notes', type: 'textarea' },
          ]}
          extra={[{ label: 'What it involves', render: (i) => <span className="small muted">{i.detail}</span> }]}
        />
        <p className="small muted">General guidance only, not legal advice. Your architect, the building department and an accountant/attorney have the final word.</p>
      </div>
      <DecisionPanel section="permits" />
    </>
  );
}
