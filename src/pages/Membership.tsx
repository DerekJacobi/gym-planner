import { useSection } from '../lib/useSection';
import { DEFAULT_MEMBERSHIP, type Tier } from '../data/seeds';
import { BILLS_PER_MONTH, blendedMember, capacity, sum, tierEconomics } from '../lib/calc';
import { $, EditableTable, Field, Kpi, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

export default function Membership() {
  const { value: m, update, state, meta } = useSection('membership', DEFAULT_MEMBERSHIP);
  const set = (patch: Partial<typeof m>) => update({ ...m, ...patch });
  const b = blendedMember(m);
  const cap = capacity(m);
  const mixTotal = sum(m.tiers.map((t) => t.mixPct));

  return (
    <>
      <PageHead title="Membership & Pricing" sub={`Every membership includes personal training plus open-gym access. Billed every 2 weeks (26 bills a year); sessions are ${m.sessionMinutes} minutes.`} state={state} meta={meta} />
      <div className="kpis">
        <Kpi label="Avg revenue / member / month" value={$(b.price)} sub={`${$(b.price / BILLS_PER_MONTH)} per bi-weekly bill`} />
        <Kpi label="Avg trainer cost / member" value={$(b.trainerCost)} sub={`${b.trainerSessions.toFixed(1)} trainer sessions / mo`} />
        <Kpi label="Avg margin / member" value={$(b.price - b.trainerCost)} sub={b.price ? `${Math.round(((b.price - b.trainerCost) / b.price) * 100)}% before overhead` : ''} />
        <Kpi label="Max members (trainer capacity)" value={cap.maxMembers} sub={`${Math.round(cap.sessionsPerMonth)} sessions / mo`} />
        <Kpi label="Revenue at capacity" value={$(cap.revenueAtCapacity)} sub="per month" />
      </div>

      <div className="card">
        <h2>Tiers</h2>
        <EditableTable<Tier>
          rows={m.tiers}
          onChange={(tiers) => set({ tiers })}
          newRow={() => ({ id: uid(), name: 'New tier', sessionsPerWeek: 1, groupSize: 1, price: 0, trainerPayPerSession: 40, mixPct: 0, notes: '' })}
          cols={[
            { key: 'name', label: 'Tier', width: '30%' },
            { key: 'sessionsPerWeek', label: 'PT sessions / week', type: 'number' },
            { key: 'groupSize', label: 'People / session', type: 'number' },
            { key: 'price', label: 'Price / 2 weeks (per person)', type: 'money' },
            { key: 'trainerPayPerSession', label: 'Trainer pay / session', type: 'money' },
            { key: 'mixPct', label: 'Mix %', type: 'number' },
            { key: 'notes', label: 'Notes' },
          ]}
          extra={[
            { label: '$ / session', num: true, render: (t) => $(tierEconomics(t).perSession) },
            { label: 'Per month', num: true, render: (t) => $(tierEconomics(t).monthlyPrice) },
            { label: 'Margin / month', num: true, render: (t) => { const e = tierEconomics(t); return <span style={{ color: e.margin < 0 ? 'var(--err)' : undefined }}>{$(e.margin)} ({Math.round(e.marginPct * 100)}%)</span>; } },
          ]}
        />
        {mixTotal !== 100 && <p className="small" style={{ color: 'var(--warn)' }}>Tier mix adds up to {mixTotal}%. It’s scaled to 100% in the math.</p>}
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Fees & founding members</h2>
          <div className="fields">
            <Field label="Enrollment fee"><Num prefix="$" value={m.enrollmentFee} onChange={(n) => set({ enrollmentFee: n })} /></Field>
            <Field label="Founding (presale) discount"><Num suffix="%" value={m.foundingDiscountPct} onChange={(n) => set({ foundingDiscountPct: n })} /></Field>
            <Field label="Discount lasts"><Num suffix="months" value={m.foundingDiscountMonths} onChange={(n) => set({ foundingDiscountMonths: n })} /></Field>
            <Field label="Extra session price"><Num prefix="$" value={m.extraSessionPrice} onChange={(n) => set({ extraSessionPrice: n })} /></Field>
            <Field label="Add-on revenue / member / mo"><Num prefix="$" value={m.addonRevenuePerMember} onChange={(n) => set({ addonRevenuePerMember: n })} /></Field>
          </div>
          <p className="small muted">NY may apply sales tax to gym dues; separately stated training can be treated differently. Confirm with your accountant before publishing prices.</p>
        </div>
        <div className="card">
          <h2>Trainer capacity</h2>
          <div className="fields">
            <Field label="Trainers"><Num value={m.trainers} onChange={(n) => set({ trainers: n })} /></Field>
            <Field label="Bookable hours / trainer / week"><Num value={m.hoursPerTrainerWeek} onChange={(n) => set({ hoursPerTrainerWeek: n })} /></Field>
            <Field label="Session length"><Num suffix="min" step={5} value={m.sessionMinutes} onChange={(n) => set({ sessionMinutes: n })} /></Field>
            <Field label="Realistic utilization"><Num suffix="%" value={m.utilizationPct} onChange={(n) => set({ utilizationPct: n })} /></Field>
          </div>
          <p className="small muted">
            {m.trainers} trainers × {m.hoursPerTrainerWeek} h ({cap.slotsPerTrainerWeek.toFixed(0)} × {m.sessionMinutes}-min sessions a week) × 4.33 weeks × {m.utilizationPct}% = <b>{Math.round(cap.sessionsPerMonth)}</b> sessions a month.
            An average member uses {b.trainerSessions.toFixed(1)} trainer sessions a month, so you can serve about <b>{cap.maxMembers}</b> members before you need another trainer.
          </p>
        </div>
      </div>
      <DecisionPanel section="membership" />
    </>
  );
}
