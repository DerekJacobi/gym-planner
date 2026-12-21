// Pure math used by several pages. Covered by calc.test.ts.
import { LIBRARY, type BuildoutData, type BuildoutRates, type CatalogItem, type EquipmentData, type FloorplanData, type MembershipData, type ProjectionsData, type Scenario, type VendorsData, type Tier, type PlanItem, type LibraryItem, type ZoneId, type ZoneState } from '../data/seeds';

export const sum = (xs: number[]) => xs.reduce((a, b) => a + (Number(b) || 0), 0);
export const money = (n: number) =>
  (n < 0 ? '-' : '') + '$' + Math.round(Math.abs(n)).toLocaleString('en-US');

// ------------------------------------------------------------ membership
// Billing is bi-weekly: a tier's price is charged 26 times a year.
export const WEEKS_PER_MONTH = 52 / 12;
export const BILLS_PER_MONTH = 26 / 12;

export const sessionsPerWeek = (t: Tier) => t.sessionsPerWeek ?? (t.sessionsPerMonth ?? 0) / WEEKS_PER_MONTH;

export function tierEconomics(t: Tier) {
  const perWeek = sessionsPerWeek(t);
  const sessionsPerMonth = perWeek * WEEKS_PER_MONTH;
  const monthlyPrice = t.price * BILLS_PER_MONTH;
  const trainerSessions = sessionsPerMonth / Math.max(1, t.groupSize); // trainer slots this member uses per month
  const trainerCost = trainerSessions * t.trainerPayPerSession; // per month
  const margin = monthlyPrice - trainerCost;
  return {
    sessionsPerMonth, monthlyPrice, trainerSessions, trainerCost, margin,
    marginPct: monthlyPrice ? margin / monthlyPrice : 0,
    perSession: perWeek ? t.price / (perWeek * 2) : 0, // price per session within one bi-weekly bill
    trainerCostPerBill: (perWeek * 2 / Math.max(1, t.groupSize)) * t.trainerPayPerSession,
  };
}

/** Weighted monthly averages across the tier mix (mixPct normalized to 100%). */
export function blendedMember(m: MembershipData) {
  const total = sum(m.tiers.map((t) => t.mixPct)) || 1;
  let price = 0, trainerCost = 0, trainerSessions = 0;
  for (const t of m.tiers) {
    const w = t.mixPct / total;
    const e = tierEconomics(t);
    price += w * e.monthlyPrice;
    trainerCost += w * e.trainerCost;
    trainerSessions += w * e.trainerSessions;
  }
  return { price, trainerCost, trainerSessions };
}

export function capacity(m: MembershipData) {
  const minutes = m.sessionMinutes || 60;
  const slotsPerTrainerWeek = m.hoursPerTrainerWeek * (60 / minutes);
  const sessionsPerMonth = m.trainers * slotsPerTrainerWeek * WEEKS_PER_MONTH * (m.utilizationPct / 100);
  const b = blendedMember(m);
  const maxMembers = b.trainerSessions > 0 ? Math.floor(sessionsPerMonth / b.trainerSessions) : 0;
  return { slotsPerTrainerWeek, sessionsPerMonth, maxMembers, revenueAtCapacity: maxMembers * b.price };
}

// ------------------------------------------------------------ floor plan → equipment counts
/** Which library a zone key uses: per-locker-room zones ('room:<id>') use the lockers library. */
export const libZone = (key: string): ZoneId => (key.startsWith('room:') ? 'lockers' : (key as ZoneId));

export const pickLayout = (z: ZoneState | undefined, id?: string | null) =>
  z ? z.layouts.find((l) => l.id === (id ?? z.chosenId ?? z.activeId)) ?? z.layouts[0] : undefined;

/** The locker-room blocks in the main plan (chosen layout, else the one being edited). */
export const lockerRooms = (fp: FloorplanData) =>
  (pickLayout(fp.zones.main)?.items ?? []).filter((i) => i.type === 'lockers-zone');

/** Library for a zone, with catalog edits (size, cost, label) and custom equipment applied. */
export function libraryFor(zoneKey: string, catalog: CatalogItem[]): LibraryItem[] {
  const zone = libZone(zoneKey);
  const cat = catalog.filter((c) => c.zone === zone);
  const base = LIBRARY[zone].map((b) => {
    const c = cat.find((x) => x.type === b.type);
    return c ? { ...b, label: c.label, w: c.w, h: c.h, clearance: c.clearance, useHeight: c.useHeight, cost: c.unitCost, category: c.category, color: c.color } : b;
  });
  const custom: LibraryItem[] = cat.filter((c) => !LIBRARY[zone].some((b) => b.type === c.type)).map((c) => ({
    type: c.type, label: c.label, w: c.w, h: c.h, kind: zone === 'main' ? 'equipment' : 'furniture',
    clearance: c.clearance, useHeight: c.useHeight, cost: c.unitCost, category: c.category, color: c.color, note: c.note,
  }));
  return [...base, ...custom];
}

/** How many of each catalog item (by key) are placed in the chosen/current layouts. */
export function placedCounts(fp: FloorplanData): Map<string, number> {
  const counts = new Map<string, number>();
  const add = (zone: ZoneId, items: PlanItem[], mult = 1) => {
    for (const i of items) counts.set(`${zone}:${i.type}`, (counts.get(`${zone}:${i.type}`) ?? 0) + mult);
  };
  add('main', pickLayout(fp.zones.main)?.items ?? []);
  add('frontdesk', pickLayout(fp.zones.frontdesk)?.items ?? []);
  add('office', pickLayout(fp.zones.office)?.items ?? []);
  const rooms = lockerRooms(fp);
  const perRoom = rooms.filter((r) => fp.zones['room:' + r.id]);
  for (const r of perRoom) add('lockers', pickLayout(fp.zones['room:' + r.id])?.items ?? []);
  const shared = rooms.length - perRoom.length; // rooms without their own plan use the shared Lockers plan
  if (shared > 0) add('lockers', pickLayout(fp.zones.lockers)?.items ?? [], shared);
  return counts;
}

// ------------------------------------------------------------ costs
export function equipmentTotal(e: EquipmentData, counts: Map<string, number>) {
  const catalog = sum(e.catalog.map((c) => ((counts.get(c.id) ?? 0) + (c.extraQty || 0)) * c.unitCost));
  const other = sum(e.lines.map((l) => l.qty * l.unitCost));
  const sub = catalog + other;
  return { catalog, other, subtotal: sub, total: sub * (1 + e.taxShippingPct / 100) };
}

export type AutoLine = { key: keyof BuildoutRates; item: string; qty: number; unit: string; low: number; expected: number; high: number };

/** Build-out lines calculated from the main floor plan: flooring, turf, mirrors, treadmill circuits. */
/** rear: depth of the walled-off rear area (rooms, hall); its floor is priced as room flooring. */
export function autoBuildout(b: BuildoutData, items: PlanItem[], lib: LibraryItem[], W: number, H: number, rear = 0): AutoLine[] {
  const kind = (i: PlanItem) => lib.find((d) => d.type === i.type)?.kind;
  const area = (xs: PlanItem[]) => sum(xs.map((i) => i.w * i.h));
  const waste = 1 + (b.wastePct ?? 0) / 100;
  // Rooms on the gym floor (e.g. front desk) vs. the rear area, which is all room flooring
  const frontRooms = area(items.filter((i) => kind(i) === 'room' && i.y + i.h / 2 >= rear));
  const rooms = W * rear + frontRooms;
  const turf = area(items.filter((i) => i.type === 'turf'));
  const rubber = Math.max(0, W * (H - rear) - frontRooms - turf);
  const mirrorFt = sum(items.filter((i) => kind(i) === 'mirror').map((i) => Math.max(i.w, i.h)));
  const treadmills = items.filter((i) => i.type === 'treadmill').length;
  const line = (key: keyof BuildoutRates, item: string, qty: number, unit: string): AutoLine => {
    const r = b.rates[key];
    return { key, item, qty, unit, low: qty * r.low, expected: qty * r.expected, high: qty * r.high };
  };
  return [
    line('rubber', `Rubber flooring, training floor (+${b.wastePct}% waste)`, Math.round(rubber * waste), 'sq ft'),
    line('turf', `Turf (+${b.wastePct}% waste)`, Math.round(turf * waste), 'sq ft'),
    line('roomFloor', `Room flooring: ${rear ? 'rear area (locker rooms, office, hall) + front desk' : 'office, desk, locker rooms'} (+${b.wastePct}% waste)`, Math.round(rooms * waste), 'sq ft'),
    line('mirror', `Mirrors: ${Math.round(mirrorFt)} ft of wall × ${b.mirrorHeight} ft tall`, Math.round(mirrorFt * b.mirrorHeight), 'sq ft'),
    line('circuit', 'Dedicated 20A circuits for treadmills', treadmills, 'each'),
  ];
}

export function buildoutTotals(b: BuildoutData, auto: AutoLine[] = []) {
  const k = 1 + b.contingencyPct / 100;
  const all = [...b.lines, ...auto];
  const low = sum(all.map((l) => l.low));
  const expected = sum(all.map((l) => l.expected));
  const high = sum(all.map((l) => l.high));
  return { low, expected, high, lowC: low * k, expectedC: expected * k, highC: high * k };
}

// ------------------------------------------------------------ projections
export type MonthRow = {
  index: number; label: string; members: number; newMembers: number; churned: number;
  revenue: number; otherIncome: number; trainerCost: number; processing: number; fixed: number; net: number; cash: number;
};

export type ProjectionResult = {
  rows: MonthRow[];
  startupCost: number;
  preOpenCost: number;
  presaleDeposits: number;
  leaseDeposit: number;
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
  const otherIncome = sum((p.otherIncome ?? []).map((e) => e.monthly));
  const rent = sum(p.expenses.filter((e) => /rent|cam/i.test(e.name)).map((e) => e.monthly));

  const presale = Math.min(s.presaleMembers, cap);
  const baseRent = sum(p.expenses.filter((e) => /\brent\b/i.test(e.name)).map((e) => e.monthly));
  const presaleDeposits = presale * m.enrollmentFee;
  const preOpenCost = rent * p.preOpenMonths + p.presaleMarketing;
  // Paid at lease signing: security deposit + rent paid up front (rent then starts in month 1).
  const leaseDeposit = baseRent * ((p.securityMonths ?? 0) + (p.upfrontMonths ?? 0));
  const openingCash = p.startingCash - startupCost - preOpenCost - leaseDeposit + presaleDeposits;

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

    const memberRevenue = members * b.price - discount + Math.max(0, newNonPresale) * m.enrollmentFee + members * m.addonRevenuePerMember;
    const revenue = memberRevenue + otherIncome;
    const trainerCost = members * b.trainerCost;
    const processing = memberRevenue * (p.processingPct / 100); // space rent is paid by ACH/check, no card fees
    const net = revenue - trainerCost - processing - fixed;
    cash += net;
    if (breakEven === null && net >= 0) breakEven = i + 1;
    lowest = Math.min(lowest, cash);
    rows.push({ index: i + 1, label: monthLabel(p.openingDate, i), members, newMembers, churned, revenue, otherIncome, trainerCost, processing, fixed, net, cash });
  }

  return { rows, startupCost, preOpenCost, presaleDeposits, leaseDeposit, openingCash, breakEvenMonth: breakEven, lowestCash: lowest, capacityMembers: cap === Infinity ? 0 : cap };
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

/** rear: y of an existing full-width wall (0 = none). Items may not straddle it; doors may. */
export function checkLayout(items: PlanItem[], lib: LibraryItem[], W: number, H: number, ceiling: number, rear = 0): Warning[] {
  const out: Warning[] = [];
  const def = (t: string) => lib.find((l) => l.type === t);
  const solid = items.filter((i) => !['exit', 'mirror'].includes(def(i.type)?.kind ?? ''));
  const things = items.filter((i) => ['equipment', 'furniture'].includes(def(i.type)?.kind ?? ''));
  const exits = items.filter((i) => def(i.type)?.kind === 'exit');

  for (const i of items) {
    if (i.x < -0.01 || i.y < -0.01 || i.x + i.w > W + 0.01 || i.y + i.h > H + 0.01) out.push({ level: 'error', msg: `${i.label} is outside the walls`, ids: [i.id] });
  }
  if (rear > 0) for (const i of items) {
    if (def(i.type)?.kind === 'exit') continue;
    if (i.y < rear - 0.01 && i.y + i.h > rear + 0.01) out.push({ level: 'error', msg: `${i.label} crosses the existing rear wall`, ids: [i.id] });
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

// ---------------------------------------------------------------- vendors
export type VendorTotal = { monthly: number; setup: number; names: string[] };
/** Totals of every picked row in each vendor category (e.g. billing software + a workout app). */
export function vendorTotals(v: VendorsData): Record<keyof VendorsData, VendorTotal> {
  const t = (rows: VendorsData[keyof VendorsData]): VendorTotal => {
    const on = rows.filter((r) => r.chosen);
    return { monthly: sum(on.map((r) => r.monthly)), setup: sum(on.map((r) => r.setup)), names: on.map((r) => r.name) };
  };
  return { software: t(v.software), cleaning: t(v.cleaning), maintenance: t(v.maintenance) };
}
/** Projection expense lines that follow the Vendors page when something is picked there. */
export const VENDOR_EXPENSE: Record<string, keyof VendorsData> = { x5: 'software', x6: 'cleaning', x7: 'maintenance' };
export function withVendorExpenses(p: ProjectionsData, v: VendorsData): ProjectionsData {
  const tot = vendorTotals(v);
  return { ...p, expenses: p.expenses.map((e) => {
    const k = VENDOR_EXPENSE[e.id];
    return k && tot[k].names.length ? { ...e, monthly: tot[k].monthly } : e;
  }) };
}
