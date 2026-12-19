import { useSection, useSectionValue } from '../lib/useSection';
import { DEFAULT_EQUIPMENT, DEFAULT_FLOORPLAN, LIBRARY, type EquipLine } from '../data/seeds';
import { equipmentTotal, sum } from '../lib/calc';
import { $, EditableTable, Field, Kpi, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

const ALL_LIB = Object.values(LIBRARY).flat();

export default function Equipment() {
  const { value: e, update, state, meta } = useSection('equipment', DEFAULT_EQUIPMENT);
  const plan = useSectionValue('floorplan', DEFAULT_FLOORPLAN);
  const t = equipmentTotal(e);
  const cats = [...new Set(e.lines.map((l) => l.category))];

  const syncFromPlan = () => {
    const counts = new Map<string, number>();
    for (const [zoneId, z] of Object.entries(plan.zones)) {
      const layout = z.layouts.find((l) => l.id === (z.chosenId ?? z.activeId)) ?? z.layouts[0];
      // lockers layout is used for every locker room in the main plan
      const mult = zoneId === 'lockers' ? Math.max(1, (plan.zones.main.layouts.find((l) => l.id === (plan.zones.main.chosenId ?? plan.zones.main.activeId))?.items ?? []).filter((i) => i.type === 'lockers-zone').length) : 1;
      for (const i of layout?.items ?? []) {
        const d = ALL_LIB.find((x) => x.type === i.type);
        if (!d || !d.cost) continue;
        counts.set(i.type, (counts.get(i.type) ?? 0) + mult);
      }
    }
    let lines = [...e.lines];
    counts.forEach((qty, type) => {
      const d = ALL_LIB.find((x) => x.type === type)!;
      const existing = lines.find((l) => l.sourceType === type);
      if (existing) lines = lines.map((l) => (l === existing ? { ...l, qty } : l));
      else lines.push({ id: uid(), category: d.category ?? 'Other', item: d.label, qty, unitCost: d.cost ?? 0, vendor: '', condition: 'new', leadTime: '', status: 'researching', link: '', sourceType: type });
    });
    update({ ...e, lines });
  };

  return (
    <>
      <PageHead title="Equipment" sub="Gym floor, front desk, office and locker items with costs." state={state} meta={meta}>
        <button onClick={syncFromPlan} title="Adds/updates quantities for everything placed in the chosen (or current) layouts">↻ Sync quantities from floor plan</button>
      </PageHead>
      <div className="kpis">
        <Kpi label="Subtotal" value={$(t.subtotal)} />
        <Kpi label="Total incl. tax & shipping" value={$(t.total)} sub={`+${e.taxShippingPct}%`} />
        {cats.slice(0, 4).map((c) => <Kpi key={c} label={c} value={$(sum(e.lines.filter((l) => l.category === c).map((l) => l.qty * l.unitCost)))} />)}
      </div>
      <div className="card">
        <EditableTable<EquipLine>
          rows={e.lines}
          onChange={(lines) => update({ ...e, lines })}
          newRow={() => ({ id: uid(), category: 'Other', item: '', qty: 1, unitCost: 0, vendor: '', condition: 'new', leadTime: '', status: 'researching', link: '' })}
          cols={[
            { key: 'category', label: 'Category', width: 120 },
            { key: 'item', label: 'Item', width: '22%' },
            { key: 'qty', label: 'Qty', type: 'number', width: 70 },
            { key: 'unitCost', label: 'Unit cost', type: 'money', width: 110 },
            { key: 'condition', label: 'New/used', type: 'select', options: ['new', 'used'], width: 80 },
            { key: 'vendor', label: 'Vendor' },
            { key: 'leadTime', label: 'Lead time', width: 90 },
            { key: 'status', label: 'Status', type: 'select', options: ['researching', 'quoted', 'ordered', 'delivered'], width: 110 },
            { key: 'link', label: 'Link', type: 'url' },
          ]}
          extra={[{ label: 'Line total', num: true, render: (l) => $(l.qty * l.unitCost) }]}
        />
        <div className="fields" style={{ marginTop: 12, maxWidth: 240 }}>
          <Field label="Tax + shipping allowance"><Num suffix="%" value={e.taxShippingPct} onChange={(n) => update({ ...e, taxShippingPct: n })} /></Field>
        </div>
      </div>
      <DecisionPanel section="equipment" />
    </>
  );
}
