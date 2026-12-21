import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useSection, useSectionValue } from '../lib/useSection';
import { Link } from 'react-router-dom';
import { DEFAULT_MEMBERSHIP, DEFAULT_PROJECTIONS, DEFAULT_VENDORS, type Expense, type ProjectionsData, type Scenario } from '../data/seeds';
import { project, sum, vendorTotals, VENDOR_EXPENSE, withVendorExpenses } from '../lib/calc';
import { useStartup } from '../lib/useStartup';
import { $, EditableTable, Field, Kpi, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

// Validated categorical slots 1–2 (reference palette, light mode)
const C = { revenue: '#257de0', expenses: '#f47230', grid: '#eceef1', axis: '#666666' };
const SC: (keyof ProjectionsData['scenarios'])[] = ['conservative', 'expected', 'optimistic'];

/** Shared by Dashboard: compute the projection from all saved modules. */
export function useProjection() {
  const v = useSectionValue('vendors', DEFAULT_VENDORS);
  const p = withVendorExpenses(useSectionValue('projections', DEFAULT_PROJECTIONS), v);
  const m = useSectionValue('membership', DEFAULT_MEMBERSHIP);
  const startup = useStartup().total;
  return { p, m, startup, result: project(p, p.scenarios[p.active], m, startup) };
}

export default function Projections() {
  const { value: saved, update, state, meta } = useSection('projections', DEFAULT_PROJECTIONS);
  const vendors = useSectionValue('vendors', DEFAULT_VENDORS);
  const vt = vendorTotals(vendors);
  const p = withVendorExpenses(saved, vendors);
  const fromVendors = (e: Expense) => { const k = VENDOR_EXPENSE[e.id]; return !!k && vt[k].names.length > 0; };
  const m = useSectionValue('membership', DEFAULT_MEMBERSHIP);
  const costs = useStartup();
  const set = (patch: Partial<ProjectionsData>) => update({ ...saved, ...patch });
  const setSc = (k: keyof ProjectionsData['scenarios'], patch: Partial<Scenario>) => set({ scenarios: { ...p.scenarios, [k]: { ...p.scenarios[k], ...patch } } });

  const equip = costs.equipment.total;
  const build = costs.buildout.expectedC;
  const startup = equip + build;
  const r = project(p, p.scenarios[p.active], m, startup);
  const best = r.rows.reduce<(typeof r.rows)[number] | null>((a, x) => (!a || x.net > a.net ? x : a), null);
  const all = Object.fromEntries(SC.map((k) => [k, project(p, p.scenarios[k], m, startup)]));
  const chart = r.rows.map((x) => ({ label: x.label, Revenue: Math.round(x.revenue), Expenses: Math.round(x.trainerCost + x.processing + x.fixed), Cash: Math.round(x.cash), Members: Math.round(x.members) }));
  const fmtK = (v: number) => (Math.abs(v) >= 1000 ? `${v < 0 ? '-' : ''}$${Math.round(Math.abs(v) / 1000)}k` : `$${v}`);
  const presaleStart = (() => { const [y, mo] = p.openingDate.split('-').map(Number); const d = new Date(y, (mo || 1) - 1, 1); d.setDate(d.getDate() - p.presaleWeeks * 7); return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); })();

  return (
    <>
      <PageHead title="Presale & Projections" sub="Month-by-month for the first two years after opening. Pricing comes from Membership; startup costs from Equipment + Build-out." state={state} meta={meta}>
        <div className="row">{SC.map((k) => <button key={k} className={p.active === k ? 'sel' : ''} onClick={() => set({ active: k })}>{k[0].toUpperCase() + k.slice(1)}</button>)}</div>
      </PageHead>

      <div className="kpis">
        <Kpi label="Startup cost" value={$(startup)} sub={`equipment ${$(equip)} + build-out ${$(build)}`} />
        <Kpi label="Cash on opening day" value={<span style={{ color: r.openingCash < 0 ? 'var(--err)' : undefined }}>{$(r.openingCash)}</span>} sub={`after lease deposit ${$(r.leaseDeposit)}, pre-open costs ${$(r.preOpenCost)}, presale fees +${$(r.presaleDeposits)}`} />
        <Kpi label="Break-even month" value={r.breakEvenMonth ? `Month ${r.breakEvenMonth}` : 'Not in 24 mo'} sub={r.breakEvenMonth ? r.rows[r.breakEvenMonth - 1].label : 'raise price/members or cut costs'} />
        <Kpi label="Lowest cash point" value={<span style={{ color: r.lowestCash < 0 ? 'var(--err)' : undefined }}>{$(r.lowestCash)}</span>} sub={r.lowestCash < 0 ? 'You’d run out of cash. Need more funding.' : 'cushion remaining'} />
        <Kpi label="Max monthly profit" value={<span style={{ color: best && best.net < 0 ? 'var(--err)' : undefined }}>{best ? $(best.net) : '—'}</span>} sub={best ? `${best.label} · ${$(best.revenue)} revenue, ${Math.round(best.members)} members` : ''} />
        <Kpi label={`Members at month ${p.months}`} value={Math.round(r.rows.at(-1)?.members ?? 0)} sub={r.capacityMembers ? `trainer capacity ${r.capacityMembers}` : ''} />
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Revenue vs. expenses per month</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={chart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.axis }} tickLine={false} axisLine={{ stroke: C.grid }} interval="preserveStartEnd" />
              <YAxis tickFormatter={fmtK} tick={{ fontSize: 11, fill: C.axis }} tickLine={false} axisLine={false} width={52} />
              <Tooltip formatter={(v) => $(Number(v))} />
              <Legend iconType="plainline" wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="Revenue" stroke={C.revenue} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
              <Line type="monotone" dataKey="Expenses" stroke={C.expenses} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="card">
          <h2>Cash in the bank</h2>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={chart} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={C.grid} vertical={false} />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: C.axis }} tickLine={false} axisLine={{ stroke: C.grid }} interval="preserveStartEnd" />
              <YAxis tickFormatter={fmtK} tick={{ fontSize: 11, fill: C.axis }} tickLine={false} axisLine={false} width={52} />
              <ReferenceLine y={0} stroke="#999" strokeDasharray="3 3" />
              <Tooltip formatter={(v) => $(Number(v))} />
              <Line type="monotone" dataKey="Cash" stroke={C.revenue} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Timing & funding</h2>
          <div className="fields">
            <Field label="Opening month"><input type="month" value={p.openingDate} onChange={(ev) => set({ openingDate: ev.target.value })} /></Field>
            <Field label="Presale length"><Num suffix="weeks" value={p.presaleWeeks} onChange={(n) => set({ presaleWeeks: n })} /></Field>
            <Field label="Security deposit (months of rent)"><Num value={p.securityMonths} onChange={(n) => set({ securityMonths: n })} /></Field>
            <Field label="Rent paid up front at signing (months)"><Num value={p.upfrontMonths} onChange={(n) => set({ upfrontMonths: n })} /></Field>
            <Field label="Rent payments before opening"><Num suffix="months" value={p.preOpenMonths} onChange={(n) => set({ preOpenMonths: n })} /></Field>
            <Field label="Presale marketing"><Num prefix="$" value={p.presaleMarketing} onChange={(n) => set({ presaleMarketing: n })} /></Field>
            <Field label="Starting cash (loan + investment)"><Num prefix="$" value={p.startingCash} onChange={(n) => set({ startingCash: n })} /></Field>
            <Field label="Card processing"><Num suffix="%" step={0.1} value={p.processingPct} onChange={(n) => set({ processingPct: n })} /></Field>
          </div>
          <p className="small muted">Presale starts around <b>{presaleStart}</b>. Founding members pay the enrollment fee during presale and get a {m.foundingDiscountPct}% discount for {m.foundingDiscountMonths} months.</p>
          <h3 style={{ marginTop: 14 }}>Scenarios</h3>
          <table>
            <thead><tr><th /><th className="num">Presale members</th><th className="num">New / month</th><th className="num">Churn % / mo</th><th className="num">Break-even</th><th className="num">Lowest cash</th></tr></thead>
            <tbody>
              {SC.map((k) => (
                <tr key={k} style={{ fontWeight: p.active === k ? 600 : 400 }}>
                  <td style={{ padding: 8, textTransform: 'capitalize' }}>{k}</td>
                  <td><Num value={p.scenarios[k].presaleMembers} onChange={(n) => setSc(k, { presaleMembers: n })} /></td>
                  <td><Num value={p.scenarios[k].newPerMonth} onChange={(n) => setSc(k, { newPerMonth: n })} /></td>
                  <td><Num step={0.5} value={p.scenarios[k].churnPct} onChange={(n) => setSc(k, { churnPct: n })} /></td>
                  <td className="num" style={{ padding: 8 }}>{all[k].breakEvenMonth ? `Mo ${all[k].breakEvenMonth}` : '—'}</td>
                  <td className="num" style={{ padding: 8, color: all[k].lowestCash < 0 ? 'var(--err)' : undefined }}>{$(all[k].lowestCash)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>Monthly fixed expenses <span className="muted small">({$(sum(p.expenses.map((x) => x.monthly)))} / mo)</span></h2>
          <EditableTable<Expense>
            rows={p.expenses}
            onChange={(expenses) => set({ expenses })}
            newRow={() => ({ id: uid(), name: '', monthly: 0 })}
            cols={[{ key: 'name', label: 'Expense' }, { key: 'monthly', label: 'Per month', type: 'money', width: 130, readOnly: fromVendors }]}
            extra={[{ label: '', render: (e) => (fromVendors(e) ? <Link to="/vendors" className="small">from Vendors</Link> : null) }]}
          />
          <p className="small muted">Trainer pay is calculated from the Membership tiers, so don’t list it here. Software, cleaning and maintenance use the total of what’s picked on the Software &amp; Vendors page once something is picked there.</p>
        </div>
      </div>

      <div className="card">
        <h2>Other monthly income <span className="muted small">({$(sum((p.otherIncome ?? []).map((x) => x.monthly)))} / mo)</span></h2>
        <EditableTable<Expense>
          rows={p.otherIncome ?? []}
          onChange={(otherIncome) => set({ otherIncome })}
          newRow={() => ({ id: uid(), name: '', monthly: 0 })}
          addLabel="+ Add income"
          cols={[{ key: 'name', label: 'Income' }, { key: 'monthly', label: 'Per month', type: 'money', width: 130 }]}
        />
        <p className="small muted">Added to revenue every month from opening, with no card-processing fee. Independent trainers renting 9–5 use floor space and equipment during those hours, so check the Membership capacity numbers still work for your own trainers.</p>
      </div>

      <div className="card">
        <h2>Month by month ({p.active})</h2>
        <div className="tablewrap">
          <table>
            <thead><tr><th>#</th><th>Month</th><th className="num">Members</th><th className="num">New</th><th className="num">Lost</th><th className="num">Revenue</th><th className="num">incl. space rent</th><th className="num">Trainer pay</th><th className="num">Processing</th><th className="num">Fixed</th><th className="num">Net</th><th className="num">Cash</th></tr></thead>
            <tbody>
              {r.rows.map((x) => (
                <tr key={x.index}>
                  <td style={{ padding: 6 }}>{x.index}</td><td>{x.label}</td>
                  <td className="num">{Math.round(x.members)}</td><td className="num">{Math.round(x.newMembers)}</td><td className="num">{Math.round(x.churned)}</td>
                  <td className="num">{$(x.revenue)}</td><td className="num">{$(x.otherIncome)}</td><td className="num">{$(x.trainerCost)}</td><td className="num">{$(x.processing)}</td><td className="num">{$(x.fixed)}</td>
                  <td className="num" style={{ color: x.net < 0 ? 'var(--err)' : 'var(--ok)' }}>{$(x.net)}</td>
                  <td className="num" style={{ color: x.cash < 0 ? 'var(--err)' : undefined }}>{$(x.cash)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <DecisionPanel section="projections" />
    </>
  );
}
