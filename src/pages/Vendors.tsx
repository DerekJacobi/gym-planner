import { useState } from 'react';
import { useSection } from '../lib/useSection';
import { DEFAULT_VENDORS, type VendorRow, type VendorsData } from '../data/seeds';
import { vendorTotals } from '../lib/calc';
import { $, EditableTable, Kpi, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

const CATS: { key: keyof VendorsData; label: string; hint: string }[] = [
  { key: 'software', label: 'Gym software', hint: 'Billing, scheduling PT sessions, member app, door access integration. Pick a billing/scheduling system and, if you want one, a workout-programming app. Prices researched Dec 2026; confirm before signing.' },
  { key: 'cleaning', label: 'Cleaning', hint: 'Compare nightly vs. 3×/week, what’s included (locker rooms, mats, equipment wipe-down), and proof of insurance.' },
  { key: 'maintenance', label: 'Maintenance', hint: 'Preventive service for cardio/strength equipment, HVAC service contract, handyman.' },
];

export default function Vendors() {
  const { value: v, update, state, meta } = useSection('vendors', DEFAULT_VENDORS);
  const [tab, setTab] = useState<keyof VendorsData>('software');
  const cat = CATS.find((c) => c.key === tab)!;
  const tot = vendorTotals(v);
  return (
    <>
      <PageHead title="Software & Vendors" sub="Compare quotes and tick everything you’ll use. Each total adds up all picked rows, and Projections uses it." state={state} meta={meta} />
      <div className="kpis">
        {CATS.map((c) => { const t = tot[c.key]; return (
          <Kpi key={c.key} label={`${c.label} (picked)`} value={t.names.length ? `${$(t.monthly)}/mo` : '—'}
            sub={t.names.length ? `${t.names.join(' + ')}${t.setup ? ` · ${$(t.setup)} setup` : ''}` : 'nothing picked yet'} />
        ); })}
        <Kpi label="All vendors" value={`${$(tot.software.monthly + tot.cleaning.monthly + tot.maintenance.monthly)}/mo`} sub="used in Projections once picked" />
      </div>
      <div className="tabs">{CATS.map((c) => <button key={c.key} className={tab === c.key ? 'on' : ''} onClick={() => setTab(c.key)}>{c.label}</button>)}</div>
      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>{cat.hint}</p>
        <EditableTable<VendorRow>
          rows={v[tab]}
          onChange={(rows) => update({ ...v, [tab]: rows })}
          newRow={() => ({ id: uid(), name: '', monthly: 0, setup: 0, features: '', pros: '', cons: '', link: '', chosen: false })}
          cols={[
            { key: 'chosen', label: 'Pick', type: 'checkbox', width: 40 },
            { key: 'name', label: 'Vendor', width: '14%' },
            { key: 'monthly', label: tab === 'cleaning' ? 'Monthly total' : 'Monthly', type: 'money', width: 110 },
            { key: 'setup', label: 'Setup', type: 'money', width: 100 },
            { key: 'features', label: tab === 'cleaning' ? 'Frequency / scope' : 'Features', type: 'textarea' },
            { key: 'pros', label: 'Pros', type: 'textarea' },
            { key: 'cons', label: 'Cons', type: 'textarea' },
            { key: 'link', label: 'Link', type: 'url' },
          ]}
          extra={[{ label: 'Year 1', num: true, render: (r) => $(r.monthly * 12 + r.setup) }]}
        />
      </div>
      <DecisionPanel section="vendors" />
    </>
  );
}
