import { describe, expect, it } from 'vitest';
import { blendedMember, capacity, checkLayout, gapBetween, project, tierEconomics } from './calc';
import { DEFAULT_FLOORPLAN, DEFAULT_MEMBERSHIP, DEFAULT_PROJECTIONS, LIBRARY, SPACE, ZONE_LINK, type MembershipData, type ProjectionsData } from '../data/seeds';

const simpleMembership: MembershipData = {
  ...DEFAULT_MEMBERSHIP,
  tiers: [{ id: 'a', name: 'A', sessionsPerMonth: 4, groupSize: 1, price: 400, trainerPayPerSession: 50, mixPct: 100, notes: '' }],
  enrollmentFee: 0, foundingDiscountPct: 0, addonRevenuePerMember: 0,
  trainers: 1, hoursPerTrainerWeek: 30, utilizationPct: 100,
};

describe('membership math', () => {
  it('tier economics', () => {
    const e = tierEconomics({ id: 'x', name: '', sessionsPerMonth: 8, groupSize: 2, price: 450, trainerPayPerSession: 45, mixPct: 0, notes: '' });
    expect(e.trainerSessions).toBe(4);
    expect(e.trainerCost).toBe(180);
    expect(e.margin).toBe(270);
  });
  it('blends by mix', () => {
    const b = blendedMember({ ...simpleMembership, tiers: [
      { ...simpleMembership.tiers[0], price: 100, mixPct: 50 },
      { ...simpleMembership.tiers[0], id: 'b', price: 300, mixPct: 50 },
    ] });
    expect(b.price).toBe(200);
  });
  it('capacity = trainer hours / sessions per member', () => {
    // 1 trainer × 30 h × 52/12 = 130 sessions; 4 per member → 32 members
    expect(capacity(simpleMembership).maxMembers).toBe(32);
  });
});

describe('projection', () => {
  const p: ProjectionsData = {
    ...DEFAULT_PROJECTIONS,
    expenses: [{ id: 'r', name: 'Rent', monthly: 1000 }],
    preOpenMonths: 0, presaleMarketing: 0, startingCash: 10000, processingPct: 0, months: 3,
  };
  it('matches a hand-worked case', () => {
    // 5 presale + 0 new, no churn: revenue 5×400 = 2000, trainers 5×200 = 1000, rent 1000 → net 0
    const r = project(p, { presaleMembers: 5, newPerMonth: 0, churnPct: 0 }, simpleMembership, 4000);
    expect(r.openingCash).toBe(6000);
    expect(r.rows[0].members).toBe(5);
    expect(r.rows[0].net).toBe(0);
    expect(r.breakEvenMonth).toBe(1);
    expect(r.rows[2].cash).toBe(6000);
  });
  it('break-even comes later with fewer members', () => {
    // 2 members month 1, +2 each month: net = members*200 - 1000 → >= 0 at 5+ members (month 3: 6)
    const r = project(p, { presaleMembers: 0, newPerMonth: 2, churnPct: 0 }, simpleMembership, 0);
    expect(r.rows.map((x) => x.members)).toEqual([2, 4, 6]);
    expect(r.breakEvenMonth).toBe(3);
    expect(r.lowestCash).toBe(10000 - 600 - 200);
  });
  it('caps members at trainer capacity', () => {
    const r = project({ ...p, months: 6 }, { presaleMembers: 30, newPerMonth: 10, churnPct: 0 }, simpleMembership, 0);
    expect(Math.max(...r.rows.map((x) => x.members))).toBe(32);
  });
});

describe('floor plan checks', () => {
  it('gap is euclidean between boxes', () => {
    expect(gapBetween({ x: 0, y: 0, w: 1, h: 1 }, { x: 4, y: 5, w: 1, h: 1 })).toBe(5);
  });
  it('default layouts have no warnings', () => {
    const main = DEFAULT_FLOORPLAN.zones.main.layouts[0].items;
    expect(checkLayout(main, LIBRARY.main, SPACE.width, SPACE.depth, SPACE.ceiling)).toEqual([]);
    for (const z of ['frontdesk', 'office', 'lockers'] as const) {
      const room = main.find((i) => i.type === ZONE_LINK[z].type)!;
      const items = DEFAULT_FLOORPLAN.zones[z].layouts[0].items;
      expect(checkLayout(items, LIBRARY[z], room.w, room.h, SPACE.ceiling)).toEqual([]);
    }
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
