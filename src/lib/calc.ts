// Pure math used by several pages. Covered by calc.test.ts.
import type { BuildoutData, EquipmentData, MembershipData, ProjectionsData, Scenario, Tier, PlanItem, LibraryItem } from '../data/seeds';

export const sum = (xs: number[]) => xs.reduce((a, b) => a + (Number(b) || 0), 0);
export const money = (n: number) =>
  (n < 0 ? '-' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');

// ------------------------------------------------------------ membership
export function tierEconomics(t: Tier) {
  const trainerSessions = t.sessionsPerMonth / Math.max(1, t.groupSize); // trainer-hours this member uses
  const trainerCost = trainerSessions * t.trainerPayPerSession;
  const margin = t.price - trainerCost;
  return { trainerSessions, trainerCost, margin, marginPct: t.price ? margin / t.price : 0, perSession: t.sessionsPerMonth ? t.price / t.sessionsPerMonth : 0 };
}

/** Weighted averages across the tier mix (mixPct normalized to 100%). */
export function blendedMember(m: MembershipData) {
  const total = sum(m.tiers.map((t) => t.mixPct)) || 1;
  let price = 0, trainerCost = 0, trainerSessions = 0;
  for (const t of m.tiers) {
    const w = t.mixPct / total;
    const e = tierEconomics(t);
    price += w * t.price;
    trainerCost += w * e.trainerCost;
    trainerSessions += w * e.trainerSessions;
  }
  return { price, trainerCost, trainerSessions };
}

export const WEEKS_PER_MONTH = 52 / 12;

export function capacity(m: MembershipData) {
  const sessionsPerMonth = m.trainers * m.hoursPerTrainerWeek * WEEKS_PER_MONTH * (m.utilizationPct / 100);
  const b = blendedMember(m);
  const maxMembers = b.trainerSessions > 0 ? Math.floor(sessionsPerMonth / b.trainerSessions) : 0;
  return { sessionsPerMonth, maxMembers, revenueAtCapacity: maxMembers * b.price };
}

// ------------------------------------------------------------ costs
export function equipmentTotal(e: EquipmentData) {
  const sub = sum(e.lines.map((l) => l.qty * l.unitCost));
  return { subtotal: sub, total: sub * (1 + e.taxShippingPct / 100) };
}

export function buildoutTotals(b: BuildoutData) {
  const k = 1 + b.contingencyPct / 100;
  const low = sum(b.lines.map((l) => l.low));
  const expected = sum(b.lines.map((l) => l.expected));
  const high = sum(b.lines.map((l) => l.high));
  return { low, expected, high, lowC: low * k, expectedC: expected * k, highC: high * k };
}

// ------------------------------------------------------------ projections
export type MonthRow = {
  index: number; label: string; members: number; newMembers: number; churned: number;
  revenue: number; trainerCost: number; processing: number; fixed: number; net: number; cash: number;
};

export type ProjectionResult = {
  rows: MonthRow[];
  startupCost: number;
  preOpenCost: number;
  presaleDeposits: number;
  openingCash: number;
  breakEvenMonth: number | null; // first month (1-based) with net >= 0
  lowestCash: number;
  capacityMembers: number;
};

export function monthLabel(start: string, offset: number) {
  const [y, m] = start.split('-').map(Number);
  const d = new Date(y || 2027, (m || 1) - 1 + offset, 1);
  return d.toLocaleString('en-US', { month: 'short' }) + " '" + String(d.getFullYear()).slice(2);
}

export function project(
  p: ProjectionsData,
  s: Scenario,
  m: MembershipData,
  startupCost: number,
): ProjectionResult {
  const b = blendedMember(m);
  const cap = capacity(m).maxMembers || Infinity;
  const fixed = sum(p.expenses.map((e) => e.monthly));
  const rent = sum(p.expenses.filter((e) => /rent|cam/i.test(e.name)).map((e) => e.monthly));

  const presale = Math.min(s.presaleMembers, cap);
  const presaleDeposits = presale * m.enrollmentFee;
  const preOpenCost = rent * p.preOpenMonths + p.presaleMarketing;
  const openingCash = p.startingCash - startupCost - preOpenCost + presaleDeposits;

  const rows: MonthRow[] = [];
  let members = 0;
  let cash = openingCash;
  let breakEven: number | null = null;
  let lowest = openingCash;

  for (let i = 0; i < p.months; i++) {
    const churned = i === 0 ? 0 : members * (s.churnPct / 100);
    const room = Math.max(0, cap - (members - churned));
    const wanted = i === 0 ? presale + s.newPerMonth : s.newPerMonth;
    const newMembers = Math.min(wanted, room);
    members = members - churned + newMembers;

    // founding members (presale, decaying with churn) get a discount for N months
    const foundersLeft = presale * Math.pow(1 - s.churnPct / 100, i);
    const discount = i < m.foundingDiscountMonths ? foundersLeft * b.price * (m.foundingDiscountPct / 100) : 0;
    const newNonPresale = i === 0 ? newMembers - presale : newMembers; // presale already paid enrollment

    const revenue = members * b.price - discount + Math.max(0, newNonPresale) * m.enrollmentFee + members * m.addonRevenuePerMember;
    const trainerCost = members * b.trainerCost;
    const processing = revenue * (p.processingPct / 100);
    const net = revenue - trainerCost - processing - fixed;
    cash += net;
    if (breakEven === null && net >= 0) breakEven = i + 1;
    lowest = Math.min(lowest, cash);
    rows.push({ index: i + 1, label: monthLabel(p.openingDate, i), members, newMembers, churned, revenue, trainerCost, processing, fixed, net, cash });
  }

  return { rows, startupCost, preOpenCost, presaleDeposits, openingCash, breakEvenMonth: breakEven, lowestCash: lowest, capacityMembers: cap === Infinity ? 0 : cap };
}

// ------------------------------------------------------------ floor plan checks
export type Warning = { level: 'error' | 'warn'; msg: string; ids: string[] };

type Box = { x: number; y: number; w: number; h: number };
const overlaps = (a: Box, b: Box) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
export const gapBetween = (a: Box, b: Box) => {
  const dx = Math.max(0, b.x - (a.x + a.w), a.x - (b.x + b.w));
  const dy = Math.max(0, b.y - (a.y + a.h), a.y - (b.y + b.h));
  return Math.hypot(dx, dy);
};

/** The 4 ft deep area just inside an exit door that must stay clear. */
export function exitClearZone(door: Box, W: number, H: number): Box {
  const d = 4;
  const vertical = door.h > door.w;
  if (vertical) return door.x + door.w / 2 < W / 2 ? { x: door.x + door.w, y: door.y, w: d, h: door.h } : { x: door.x - d, y: door.y, w: d, h: door.h };
  return door.y + door.h / 2 < H / 2 ? { x: door.x, y: door.y + door.h, w: door.w, h: d } : { x: door.x, y: door.y - d, w: door.w, h: d };
}

export function checkLayout(items: PlanItem[], lib: LibraryItem[], W: number, H: number, ceiling: number): Warning[] {
  const out: Warning[] = [];
  const def = (t: string) => lib.find((l) => l.type === t);
  const solid = items.filter((i) => def(i.type)?.kind !== 'exit');
  const things = items.filter((i) => ['equipment', 'furniture'].includes(def(i.type)?.kind ?? ''));
  const exits = items.filter((i) => def(i.type)?.kind === 'exit');

  for (const i of items) {
    if (i.x < -0.01 || i.y < -0.01 || i.x + i.w > W + 0.01 || i.y + i.h > H + 0.01) out.push({ level: 'error', msg: `${i.label} is outside the walls`, ids: [i.id] });
  }
  for (let a = 0; a < solid.length; a++)
    for (let b = a + 1; b < solid.length; b++) {
      const A = solid[a], B = solid[b];
      if (overlaps(A, B)) { out.push({ level: 'error', msg: `${A.label} overlaps ${B.label}`, ids: [A.id, B.id] }); continue; }
      const kA = def(A.type), kB = def(B.type);
      if (kA?.kind === 'room' && kB?.kind === 'room') continue;
      const need = Math.max(kA?.clearance ?? 0, kB?.clearance ?? 0);
      const g = gapBetween(A, B);
      if (g < need - 0.01) out.push({ level: 'warn', msg: `Only ${fmtFt(g)} between ${A.label} and ${B.label} (needs ${fmtFt(need)})`, ids: [A.id, B.id] });
    }
  for (const e of exits) {
    const z = exitClearZone(e, W, H);
    for (const t of things) if (overlaps(z, t)) out.push({ level: 'error', msg: `${t.label} blocks ${e.label}`, ids: [t.id, e.id] });
  }
  for (const t of things) {
    const u = def(t.type)?.useHeight;
    if (u && u >= ceiling) out.push({ level: 'warn', msg: `${t.label} needs ~${u} ft of headroom; ceiling is ${ceiling} ft`, ids: [t.id] });
  }
  return out;
}

export function fmtFt(ft: number) {
  const whole = Math.floor(ft + 1e-6);
  const inches = Math.round((ft - whole) * 12);
  return inches === 0 ? `${whole} ft` : whole === 0 ? `${inches} in` : `${whole} ft ${inches} in`;
}
