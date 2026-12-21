import { useState } from 'react';
import { useSection } from '../lib/useSection';
import { DEFAULT_EQUIPMENT, DEFAULT_FLOORPLAN, type CatalogItem, type EquipLine, type ZoneId } from '../data/seeds';
import { equipmentTotal, lockerRooms, placedCounts, sum } from '../lib/calc';
import { $, EditableTable, Field, Kpi, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

const AREAS: Record<ZoneId, string> = { main: 'Gym floor', frontdesk: 'Front desk', office: 'Office', lockers: 'Locker rooms' };
const CUSTOM_COLORS = ['#0f766e', '#7c2d12', '#4338ca', '#a21caf', '#065f46', '#9a3412', '#1e40af', '#854d0e'];
type Filter = ZoneId | 'all' | 'custom';

export default function Equipment() {
  const { value: e, update, state, meta } = useSection('equipment', DEFAULT_EQUIPMENT);
  const { value: fp, update: updateFp } = useSection('floorplan', DEFAULT_FLOORPLAN);
  const [filter, setFilter] = useState<Filter>('all');
  const counts = placedCounts(fp);
  const t = equipmentTotal(e, counts);
  const onPlan = (c: CatalogItem) => counts.get(c.id) ?? 0;
  const qty = (c: CatalogItem) => onPlan(c) + (c.extraQty || 0);
  // which layout each area's counts come from (sets the same ★ chosen flag as the Floor Plan page)
  const planZones: { key: string; label: string }[] = [
    { key: 'main', label: 'Gym floor' }, { key: 'frontdesk', label: 'Front desk' }, { key: 'office', label: 'Office' },
    ...lockerRooms(fp).map((r) => fp.zones['room:' + r.id] ? { key: 'room:' + r.id, label: r.label } : null).filter((x): x is { key: string; label: string } => !!x),
  ];
  if (lockerRooms(fp).some((r) => !fp.zones['room:' + r.id])) planZones.push({ key: 'lockers', label: 'Shared locker plan' });
  const choose = (key: string, id: string) =>
    updateFp((prev) => ({ ...prev, zones: { ...prev.zones, [key]: { ...prev.zones[key], chosenId: id || null } } }));

  const shown = e.catalog.filter((c) => filter === 'all' || (filter === 'custom' ? c.custom : c.zone === filter));
  const setCatalog = (catalog: CatalogItem[]) => update({ ...e, catalog });
  // merge edits from the filtered view back into the full catalog (custom items get a new id if their area changes)
  const onTableChange = (rows: CatalogItem[]) => {
    const byId = new Map(rows.map((r) => [r.id, r]));
    const shownIds = new Set(shown.map((c) => c.id));
    const kept = e.catalog.filter((c) => !shownIds.has(c.id) || byId.has(c.id)).map((c) => byId.get(c.id) ?? c);
    const added = rows.filter((r) => !e.catalog.some((c) => c.id === r.id));
    setCatalog([...kept, ...added]);
  };
  const setZone = (c: CatalogItem, zone: ZoneId) =>
    setCatalog(e.catalog.map((x) => (x.id === c.id ? { ...x, zone, id: `${zone}:${x.type}` } : x)));

  const newItem = (): CatalogItem => {
    const type = 'custom-' + uid();
    const zone: ZoneId = filter === 'all' || filter === 'custom' ? 'main' : filter;
    return {
      id: `${zone}:${type}`, type, zone, label: 'New equipment', category: 'Other', w: 4, h: 4, clearance: 2,
      color: CUSTOM_COLORS[e.catalog.filter((c) => c.custom).length % CUSTOM_COLORS.length],
      unitCost: 0, extraQty: 0, vendor: '', condition: 'new', status: 'researching', link: '', custom: true,
    };
  };

  const byArea = (Object.keys(AREAS) as ZoneId[]).map((z) => ({ z, total: sum(e.catalog.filter((c) => c.zone === z).map((c) => qty(c) * c.unitCost)) }));

  return (
    <>
      <PageHead title="Equipment" sub="Quantities on the floor plan are counted automatically. Add extras or brand-new equipment here." state={state} meta={meta} />
      <div className="kpis">
        <Kpi label="Total incl. tax & shipping" value={$(t.total)} sub={`subtotal ${$(t.subtotal)} + ${e.taxShippingPct}%`} />
        {byArea.map(({ z, total }) => <Kpi key={z} label={AREAS[z]} value={$(total)} />)}
        <Kpi label="Other (not on plan)" value={$(t.other)} />
      </div>

      <div className="card">
        <h2>Equipment & furniture</h2>
        <p className="small muted" style={{ marginTop: 0 }}>
          <b>On plan</b> counts every item in the layout selected below for each area (the same ★ chosen layout as on the Floor Plan). Rooms, doors and mirrors are priced in Build-out; each locker room is counted from its own plan.
          Use <b>Extra</b> for spares or items you haven’t placed yet. New equipment you add appears in the Floor Plan’s Add list for its area, at the size you enter.
        </p>
        {(() => {
          const unsized = e.catalog.filter((c) => c.custom && c.w === 4 && c.h === 4);
          return unsized.length > 0 && (
            <p className="small" style={{ color: 'var(--warn, #b45309)' }}>
              ⚠ {unsized.length} added item{unsized.length > 1 ? 's' : ''} still use the 4×4 ft placeholder size: {unsized.map((c) => c.label).join(', ')}. Enter the real width/depth from the spec sheet so the floor plan checks are accurate.
            </p>
          );
        })()}
        <div className="row" style={{ marginBottom: 10, gap: 14, alignItems: 'flex-end' }}>
          <b className="small">Count from:</b>
          {planZones.map(({ key, label }) => {
            const z = fp.zones[key];
            if (!z) return null;
            const open = z.layouts.find((l) => l.id === z.activeId)?.name ?? '';
            return (
              <label key={key} className="small">
                {label}<br />
                <select value={z.chosenId ?? ''} onChange={(ev) => choose(key, ev.target.value)} style={!z.chosenId && z.layouts.length > 1 ? { borderColor: 'var(--warn, #b45309)' } : undefined}>
                  {(!z.chosenId) && <option value="">Not chosen: using “{open}”</option>}
                  {z.layouts.map((l) => <option key={l.id} value={l.id}>★ {l.name}</option>)}
                </select>
              </label>
            );
          })}
        </div>
        <div className="row" style={{ marginBottom: 10 }}>
          {(['all', 'main', 'frontdesk', 'office', 'lockers', 'custom'] as Filter[]).map((f) => (
            <button key={f} className={filter === f ? 'sel' : ''} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'custom' ? 'Added by you' : AREAS[f]}
            </button>
          ))}
        </div>
        <EditableTable<CatalogItem>
          rows={shown}
          onChange={onTableChange}
          newRow={newItem}
          addLabel="+ Add new equipment"
          canDelete={(c) => !!c.custom}
          cols={[
            { key: 'label', label: 'Item', width: '17%' },
            { key: 'category', label: 'Category', width: 110 },
            { key: 'w', label: 'Width ft', type: 'number', width: 70 },
            { key: 'h', label: 'Depth ft', type: 'number', width: 70 },
            { key: 'clearance', label: 'Clearance ft', type: 'number', width: 70 },
            { key: 'unitCost', label: 'Unit cost', type: 'money', width: 110 },
            { key: 'extraQty', label: 'Extra', type: 'number', width: 64 },
            { key: 'condition', label: 'New/used', type: 'select', options: ['new', 'used'], width: 80 },
            { key: 'vendor', label: 'Vendor' },
            { key: 'status', label: 'Status', type: 'select', options: ['researching', 'quoted', 'ordered', 'delivered'], width: 110 },
            { key: 'link', label: 'Link', type: 'url' },
            { key: 'note', label: 'Size note' },
          ]}
          extra={[
            { label: 'Area', render: (c) => c.custom
              ? <select value={c.zone} onChange={(ev) => setZone(c, ev.target.value as ZoneId)}>{(Object.keys(AREAS) as ZoneId[]).map((z) => <option key={z} value={z}>{AREAS[z]}</option>)}</select>
              : <span className="small muted">{AREAS[c.zone]}</span> },
            { label: 'On plan', num: true, render: (c) => onPlan(c) || <span className="muted">0</span> },
            { label: 'Total qty', num: true, render: (c) => <b>{qty(c)}</b> },
            { label: 'Line total', num: true, render: (c) => $(qty(c) * c.unitCost) },
          ]}
        />
      </div>

      <div className="card">
        <h2>Other equipment (not on the floor plan)</h2>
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
