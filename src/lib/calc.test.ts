import { describe, expect, it } from 'vitest';
import { vendorTotals, withVendorExpenses, autoBuildout, blendedMember, capacity, checkLayout, equipmentTotal, gapBetween, libraryFor, placedCounts, project, tierEconomics } from './calc';
import { DEFAULT_BUILDOUT, DEFAULT_EQUIPMENT, DEFAULT_FLOORPLAN, DEFAULT_MEMBERSHIP, DEFAULT_PROJECTIONS, DEFAULT_VENDORS, LIBRARY, SPACE, ZONE_LINK, type FloorplanData, type MembershipData, type ProjectionsData } from '../data/seeds';

// Billing is bi-weekly (26 bills/yr). 3 sessions/week = 13 a month; $240/bill = $520 a month.
const simpleMembership: MembershipData = {
  ...DEFAULT_MEMBERSHIP,
  tiers: [{ id: 'a', name: 'A', sessionsPerWeek: 3, groupSize: 1, price: 240, trainerPayPerSession: 20, mixPct: 100, notes: '' }],
  enrollmentFee: 0, foundingDiscountPct: 0, addonRevenuePerMember: 0,
  trainers: 1, hoursPerTrainerWeek: 26, utilizationPct: 100, sessionMinutes: 60,
};

describe('membership math', () => {
  it('tier economics with bi-weekly billing', () => {
    const e = tierEconomics({ id: 'x', name: '', sessionsPerWeek: 2, groupSize: 2, price: 450, trainerPayPerSession: 45, mixPct: 0, notes: '' });
    expect(e.monthlyPrice).toBeCloseTo(975);
    expect(e.sessionsPerMonth).toBeCloseTo(8.667, 2);
    expect(e.trainerSessions).toBeCloseTo(4.333, 2);
    expect(e.trainerCost).toBeCloseTo(195);
    expect(e.margin).toBeCloseTo(780);
    expect(e.perSession).toBeCloseTo(112.5); // 450 / 4 sessions per bill
  });
  it('reads legacy per-month sessions', () => {
    const e = tierEconomics({ id: 'x', name: '', sessionsPerMonth: 8, groupSize: 1, price: 0, trainerPayPerSession: 0, mixPct: 0, notes: '' } as never);
    expect(e.sessionsPerMonth).toBeCloseTo(8);
  });
  it('blends by mix (monthly)', () => {
    const b = blendedMember({ ...simpleMembership, tiers: [
      { ...simpleMembership.tiers[0], price: 120, mixPct: 50 },
      { ...simpleMembership.tiers[0], id: 'b', price: 360, mixPct: 50 },
    ] });
    expect(b.price).toBeCloseTo(520);
  });
  it('capacity uses session length', () => {
    // 26 h → 26 one-hour slots × 52/12 = 112.7 sessions; 13 per member → 8
    expect(capacity(simpleMembership).maxMembers).toBe(8);
    // 45 min → 34.7 slots × 52/12 = 150.2 sessions → 11 members
    expect(capacity({ ...simpleMembership, sessionMinutes: 45 }).maxMembers).toBe(11);
  });
});

describe('projection', () => {
  const p: ProjectionsData = {
    ...DEFAULT_PROJECTIONS,
    expenses: [{ id: 'r', name: 'Rent', monthly: 1300 }], otherIncome: [],
    preOpenMonths: 0, securityMonths: 0, upfrontMonths: 0, presaleMarketing: 0, startingCash: 10000, processingPct: 0, months: 3,
  };
  it('matches a hand-worked case', () => {
    // 5 members: revenue 5×520 = 2600, trainers 5×260 = 1300, rent 1300 → net 0
    const r = project(p, { presaleMembers: 5, newPerMonth: 0, churnPct: 0 }, simpleMembership, 4000);
    expect(r.openingCash).toBe(6000);
    expect(r.rows[0].members).toBe(5);
    expect(r.rows[0].net).toBeCloseTo(0);
    expect(r.breakEvenMonth).toBe(1);
    expect(r.rows[2].cash).toBeCloseTo(6000);
  });
  it('break-even comes later with fewer members', () => {
    // net = members×260 − 1300 → 2, 4, 6 members → break-even month 3
    const r = project(p, { presaleMembers: 0, newPerMonth: 2, churnPct: 0 }, simpleMembership, 0);
    expect(r.rows.map((x) => x.members)).toEqual([2, 4, 6]);
    expect(r.breakEvenMonth).toBe(3);
    expect(r.lowestCash).toBeCloseTo(10000 - 780 - 260);
  });
  it('caps members at trainer capacity', () => {
    const r = project({ ...p, months: 6 }, { presaleMembers: 30, newPerMonth: 10, churnPct: 0 }, simpleMembership, 0);
    expect(Math.max(...r.rows.map((x) => x.members))).toBe(8);
  });
  it('takes the lease deposit (security + up front) before opening', () => {
    const r = project({ ...p, securityMonths: 3, upfrontMonths: 1 }, { presaleMembers: 5, newPerMonth: 0, churnPct: 0 }, simpleMembership, 4000);
    expect(r.leaseDeposit).toBe(5200);
    expect(r.openingCash).toBe(800);
    expect(r.rows[0].fixed).toBe(1300); // first month's rent is paid in month 1
  });
  it('adds space rent from independent trainers to revenue, with no processing fee', () => {
    const r = project({ ...p, processingPct: 3, otherIncome: [{ id: 'i', name: 'Trainer rent', monthly: 2000 }, { id: 'j', name: 'Trainer rent', monthly: 2000 }] }, { presaleMembers: 5, newPerMonth: 0, churnPct: 0 }, simpleMembership, 4000);
    expect(r.rows[0].otherIncome).toBe(4000);
    expect(r.rows[0].revenue).toBeCloseTo(2600 + 4000);
    expect(r.rows[0].processing).toBeCloseTo(2600 * 0.03);
  });
});

describe('equipment and build-out from the floor plan', () => {
  const fp = DEFAULT_FLOORPLAN;
  it('counts the shared locker plan once per locker room', () => {
    const c = placedCounts(fp);
    expect(c.get('lockers:shower')).toBe(2);
    expect(c.get('main:treadmill')).toBe(2);
  });
  it('a locker room with its own plan is counted from it', () => {
    const own: FloorplanData = { zones: { ...fp.zones, 'room:lm': { activeId: 'x', chosenId: null, layouts: [{ id: 'x', name: 'x', notes: '', items: [
      { id: 'a', type: 'shower', x: 0, y: 0, w: 3, h: 3, label: 'Shower' }, { id: 'b', type: 'shower', x: 5, y: 0, w: 3, h: 3, label: 'Shower' }] }] } } };
    expect(placedCounts(own).get('lockers:shower')).toBe(3); // 2 in Men's own plan + 1 from shared plan for Women's
  });
  it('custom equipment shows in the library and is priced', () => {
    const catalog = [...DEFAULT_EQUIPMENT.catalog, { ...DEFAULT_EQUIPMENT.catalog[0], id: 'main:custom-1', type: 'custom-1', label: 'Reformer', unitCost: 5000, custom: true }];
    expect(libraryFor('main', catalog).some((d) => d.label === 'Reformer')).toBe(true);
    const counts = new Map([['main:custom-1', 2]]);
    expect(equipmentTotal({ ...DEFAULT_EQUIPMENT, catalog, lines: [], taxShippingPct: 0 }, counts).total).toBe(10000);
  });
  it('calculates flooring, mirrors and circuits from the default layout', () => {
    const items = fp.zones.main.layouts[0].items;
    const a = autoBuildout(DEFAULT_BUILDOUT, items, LIBRARY.main, SPACE.width, SPACE.depth, SPACE.rear);
    const q = Object.fromEntries(a.map((l) => [l.key, l.qty]));
    // gym floor 36×62 = 2,232 − front desk 140 − turf 320 = 1,772 rubber; rear 36×25 = 900 + desk 140 room flooring (+10% waste)
    expect(q.rubber).toBe(1949);
    expect(q.turf).toBe(352);
    expect(q.roomFloor).toBe(1144);
    expect(q.mirror).toBe(180); // 30 ft × 6 ft
    expect(q.circuit).toBe(2);
    expect(a.find((l) => l.key === 'mirror')!.expected).toBe(180 * 20);
  });
});

describe('floor plan checks', () => {
  it('gap is euclidean between boxes', () => {
    expect(gapBetween({ x: 0, y: 0, w: 1, h: 1 }, { x: 4, y: 5, w: 1, h: 1 })).toBe(5);
  });
  it('default layouts have no warnings', () => {
    const main = DEFAULT_FLOORPLAN.zones.main.layouts[0].items;
    expect(checkLayout(main, LIBRARY.main, SPACE.width, SPACE.depth, SPACE.ceiling, SPACE.rear)).toEqual([]);
    for (const z of ['frontdesk', 'office', 'lockers'] as const) {
      const room = main.find((i) => i.type === ZONE_LINK[z].type)!;
      const items = DEFAULT_FLOORPLAN.zones[z].layouts[0].items;
      expect(checkLayout(items, LIBRARY[z], room.w, room.h, SPACE.ceiling)).toEqual([]);
    }
  });
  it('flags items crossing the existing rear wall, but not doors', () => {
    const items = [
      { id: 'a', type: 'treadmill', x: 10, y: 22, w: 3, h: 7, label: 'Treadmill' },
      { id: 'd', type: 'exit', x: 20, y: 24.75, w: 3, h: 0.5, label: 'Door' },
    ];
    const w = checkLayout(items, LIBRARY.main, 36, 87, 10, 25);
    expect(w.map((x) => x.msg)).toEqual(['Treadmill crosses the existing rear wall']);
  });
  it('flags overlap, blocked exit and low ceiling', () => {
    const lib = LIBRARY.main;
    const w = checkLayout([
      { id: 'a', type: 'power-rack', x: 0, y: 0, w: 4, h: 7, label: 'Rack' },
      { id: 'b', type: 'power-rack', x: 2, y: 2, w: 4, h: 7, label: 'Rack 2' },
      { id: 'd', type: 'exit', x: 20, y: 59.5, w: 3, h: 0.5, label: 'Exit' },
      { id: 'c', type: 'rope-climb', x: 20, y: 57, w: 3, h: 2, label: 'Rope' },
    ], lib, 50, 60, 10);
    const msgs = w.map((x) => x.msg).join('|');
    expect(msgs).toMatch(/overlaps/);
    expect(msgs).toMatch(/blocks Exit/);
    expect(msgs).toMatch(/headroom/);
  });
});

describe('vendors', () => {
  it('software total adds every picked row and feeds projections', () => {
    const v = { ...DEFAULT_VENDORS, software: DEFAULT_VENDORS.software.map((r) => ({ ...r, chosen: r.id === 's1' || r.id === 's6' })) };
    const t = vendorTotals(v);
    expect(t.software.monthly).toBe(159 + 275);
    expect(t.software.names).toHaveLength(2);
    const p = withVendorExpenses(DEFAULT_PROJECTIONS, v);
    expect(p.expenses.find((e) => e.id === 'x5')!.monthly).toBe(434);
    expect(p.expenses.find((e) => e.id === 'x6')!.monthly).toBe(DEFAULT_PROJECTIONS.expenses.find((e) => e.id === 'x6')!.monthly); // nothing picked → unchanged
  });
});
