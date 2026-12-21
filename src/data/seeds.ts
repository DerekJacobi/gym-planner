// Default content for every module. Edit freely: once saved, the team's data
// in the database is used instead.

/** feet. depth = entry wall to back wall: a 62 ft gym floor in front of a 25 ft rear area (locker rooms, office) that is already walled off. */
export const SPACE = { width: 36, depth: 87, ceiling: 10, rear: 25 };
export const GYM_DEPTH = SPACE.depth - SPACE.rear;

// ---------------------------------------------------------------- floor plan
export type ZoneId = 'main' | 'frontdesk' | 'office' | 'lockers';
export type ItemKind = 'equipment' | 'room' | 'exit' | 'furniture' | 'mirror';

export type LibraryItem = {
  type: string;
  label: string;
  w: number; // ft (left-right)
  h: number; // ft (front-back)
  kind: ItemKind;
  clearance?: number; // ft of open space needed around it
  useHeight?: number; // ft of headroom needed in use
  cost?: number; // rough default unit cost for the Equipment list
  category?: string;
  color: string;
  note?: string;
};

export const LIBRARY: Record<ZoneId, LibraryItem[]> = {
  main: [
    { type: 'power-rack', label: 'Power rack', w: 4, h: 7, kind: 'equipment', clearance: 3, useHeight: 9, cost: 1800, category: 'Strength', color: '#4b5563', note: 'Check overhead press height for tall clients' },
    { type: 'rack-platform', label: 'Rack on platform', w: 8, h: 8, kind: 'equipment', clearance: 3, useHeight: 9, cost: 2800, category: 'Strength', color: '#b7864b', note: 'Rack + 8×8 wood/rubber platform' },
    { type: 'half-rack', label: 'Half rack', w: 4, h: 5, kind: 'equipment', clearance: 3, useHeight: 9, cost: 1200, category: 'Strength', color: '#6b7280' },
    { type: 'functional-trainer', label: 'Functional trainer', w: 6, h: 4, kind: 'equipment', clearance: 3, useHeight: 8, cost: 3500, category: 'Strength', color: '#374151' },
    { type: 'leg-press', label: 'Leg press / hack squat', w: 5, h: 7, kind: 'equipment', clearance: 2, cost: 4000, category: 'Machines', color: '#1f2937' },
    { type: 'selectorized', label: 'Selectorized machine', w: 4, h: 6, kind: 'equipment', clearance: 2, cost: 3500, category: 'Machines', color: '#111827' },
    { type: 'dumbbell-rack', label: 'Dumbbell rack (5–50 lb)', w: 8, h: 2.5, kind: 'equipment', clearance: 3, cost: 3500, category: 'Free weights', color: '#78716c' },
    { type: 'adj-bench', label: 'Adjustable bench', w: 2, h: 5, kind: 'equipment', clearance: 2, cost: 400, category: 'Free weights', color: '#a8a29e' },
    { type: 'storage-rack', label: 'KB / plate storage', w: 5, h: 2, kind: 'equipment', clearance: 2, cost: 600, category: 'Free weights', color: '#a16207' },
    { type: 'platform', label: 'Lifting platform', w: 8, h: 8, kind: 'equipment', clearance: 2, useHeight: 9.5, cost: 900, category: 'Strength', color: '#92400e' },
    { type: 'pt-station', label: 'PT floor station (mats)', w: 8, h: 8, kind: 'equipment', clearance: 1, cost: 500, category: 'Functional', color: '#0f766e' },
    { type: 'turf', label: 'Turf lane (sled)', w: 6, h: 30, kind: 'equipment', clearance: 1, cost: 0, category: 'Functional', color: '#15803d', note: 'Priced per sq ft in Build-out' },
    { type: 'treadmill', label: 'Treadmill', w: 3, h: 7, kind: 'equipment', clearance: 2, cost: 4500, category: 'Cardio', color: '#1d4ed8', note: 'Manufacturers want ~6.5 ft clear behind the deck' },
    { type: 'bike', label: 'Bike / air bike', w: 2, h: 4, kind: 'equipment', clearance: 1.5, cost: 1000, category: 'Cardio', color: '#2563eb' },
    { type: 'rower', label: 'Rower', w: 2, h: 8, kind: 'equipment', clearance: 1.5, cost: 1100, category: 'Cardio', color: '#3b82f6' },
    { type: 'ski-erg', label: 'Ski erg', w: 2, h: 4, kind: 'equipment', clearance: 2, cost: 1000, category: 'Cardio', color: '#60a5fa' },
    { type: 'wall-ball', label: 'Wall-ball target', w: 3, h: 3, kind: 'equipment', clearance: 3, useHeight: 10, cost: 200, category: 'Functional', color: '#be185d', note: 'Standard 10 ft target hits a 10 ft ceiling' },
    { type: 'rope-climb', label: 'Rope climb', w: 3, h: 3, kind: 'equipment', clearance: 3, useHeight: 15, cost: 300, category: 'Functional', color: '#9d174d' },
    { type: 'frontdesk-zone', label: 'Front desk area', w: 14, h: 10, kind: 'room', color: '#f59e0b' },
    { type: 'office-zone', label: 'Office', w: 8, h: 10, kind: 'room', color: '#8b5cf6' },
    { type: 'lockers-zone', label: 'Locker room', w: 10, h: 14, kind: 'room', color: '#06b6d4' },
    { type: 'restroom', label: 'ADA restroom', w: 8, h: 8, kind: 'room', color: '#0891b2', note: '60 in turning circle inside' },
    { type: 'storage', label: 'Storage', w: 6, h: 5, kind: 'room', color: '#94a3b8' },
    { type: 'janitor', label: 'Janitor closet', w: 4, h: 4, kind: 'room', color: '#cbd5e1' },
    { type: 'exit', label: 'Exit door', w: 3, h: 0.5, kind: 'exit', color: '#dc2626' },
    { type: 'mirror', label: 'Mirror wall', w: 0.25, h: 10, kind: 'mirror', color: '#60a5fa', note: 'Place against a wall; length is priced in Build-out' },
  ],
  frontdesk: [
    { type: 'desk-l', label: 'L-shaped desk', w: 8, h: 6, kind: 'furniture', clearance: 3, cost: 2500, category: 'Front desk', color: '#b45309' },
    { type: 'desk-straight', label: 'Straight counter', w: 8, h: 2.5, kind: 'furniture', clearance: 3, cost: 1800, category: 'Front desk', color: '#d97706' },
    { type: 'kiosk', label: 'Check-in kiosk', w: 1.5, h: 1.5, kind: 'furniture', clearance: 2, cost: 600, category: 'Front desk', color: '#0ea5e9' },
    { type: 'retail', label: 'Retail shelf', w: 4, h: 1.5, kind: 'furniture', clearance: 2.5, cost: 400, category: 'Front desk', color: '#a3a3a3' },
    { type: 'fridge', label: 'Drink fridge', w: 2.5, h: 2.5, kind: 'furniture', clearance: 2.5, cost: 900, category: 'Front desk', color: '#64748b' },
    { type: 'bench-seat', label: 'Waiting bench', w: 5, h: 1.5, kind: 'furniture', clearance: 2, cost: 300, category: 'Front desk', color: '#78716c' },
    { type: 'chair', label: 'Chair', w: 2, h: 2, kind: 'furniture', clearance: 0, cost: 150, category: 'Front desk', color: '#57534e' },
    { type: 'exit', label: 'Door', w: 3, h: 0.5, kind: 'exit', color: '#dc2626' },
  ],
  office: [
    { type: 'desk', label: 'Desk', w: 5, h: 2.5, kind: 'furniture', clearance: 0, cost: 500, category: 'Office', color: '#7c3aed' },
    { type: 'chair', label: 'Desk chair', w: 2, h: 2, kind: 'furniture', clearance: 0, cost: 250, category: 'Office', color: '#57534e' },
    { type: 'guest-chair', label: 'Guest chair', w: 2, h: 2, kind: 'furniture', clearance: 0, cost: 150, category: 'Office', color: '#a8a29e' },
    { type: 'consult-table', label: 'Consult table', w: 3, h: 3, kind: 'furniture', clearance: 1.5, cost: 250, category: 'Office', color: '#6d28d9' },
    { type: 'file', label: 'File cabinet', w: 1.5, h: 2, kind: 'furniture', clearance: 2.5, cost: 200, category: 'Office', color: '#64748b' },
    { type: 'shelf', label: 'Bookshelf', w: 3, h: 1, kind: 'furniture', clearance: 2, cost: 150, category: 'Office', color: '#94a3b8' },
    { type: 'scale', label: 'Body-comp scale (InBody)', w: 2, h: 3, kind: 'furniture', clearance: 2, cost: 6000, category: 'Office', color: '#0d9488' },
    { type: 'exit', label: 'Door', w: 3, h: 0.5, kind: 'exit', color: '#dc2626' },
  ],
  lockers: [
    { type: 'locker-1', label: 'Locker column 12×18 in', w: 1, h: 1.5, kind: 'furniture', clearance: 0, cost: 250, category: 'Lockers', color: '#0e7490' },
    { type: 'locker-6', label: 'Locker bank (6 cols)', w: 6, h: 1.5, kind: 'furniture', clearance: 0, cost: 1400, category: 'Lockers', color: '#155e75' },
    { type: 'cubby', label: 'Open cubbies', w: 4, h: 1.25, kind: 'furniture', clearance: 0, cost: 400, category: 'Lockers', color: '#22d3ee' },
    { type: 'locker-bench', label: 'Locker bench', w: 4, h: 1.25, kind: 'furniture', clearance: 1.5, cost: 250, category: 'Lockers', color: '#78716c' },
    { type: 'shower', label: 'Shower stall', w: 3, h: 3, kind: 'furniture', clearance: 2.5, cost: 3500, category: 'Lockers', color: '#38bdf8' },
    { type: 'ada-shower', label: 'ADA shower', w: 5, h: 3, kind: 'furniture', clearance: 5, cost: 6000, category: 'Lockers', color: '#0284c7' },
    { type: 'vanity', label: 'Sink vanity', w: 4, h: 2, kind: 'furniture', clearance: 2.5, cost: 1200, category: 'Lockers', color: '#94a3b8' },
    { type: 'toilet', label: 'Toilet stall', w: 3, h: 5, kind: 'furniture', clearance: 2, cost: 2500, category: 'Lockers', color: '#cbd5e1' },
    { type: 'exit', label: 'Door', w: 3, h: 0.5, kind: 'exit', color: '#dc2626' },
  ],
};

export const ZONE_LINK: Record<Exclude<ZoneId, 'main'>, { type: string; label: string; fallback: [number, number] }> = {
  frontdesk: { type: 'frontdesk-zone', label: 'Front Desk', fallback: [14, 10] },
  office: { type: 'office-zone', label: 'Office', fallback: [8, 10] },
  lockers: { type: 'lockers-zone', label: 'Lockers', fallback: [10, 14] },
};

export type PlanItem = { id: string; type: string; x: number; y: number; w: number; h: number; label: string };
export type Layout = { id: string; name: string; items: PlanItem[]; notes: string };
export type ZoneState = { layouts: Layout[]; activeId: string; chosenId: string | null };
/** zones: main/frontdesk/office/lockers, plus one 'room:<itemId>' zone per locker room in the main plan. */
export type FloorplanData = { zones: Record<string, ZoneState> };

const L = (id: string, name: string, items: PlanItem[], notes = ''): Layout => ({ id, name, items, notes });
const it = (id: string, type: string, x: number, y: number, zone: ZoneId = 'main'): PlanItem => {
  const d = LIBRARY[zone].find((i) => i.type === type)!;
  return { id, type, x, y, w: d.w, h: d.h, label: d.label };
};
const sized = (p: PlanItem, w: number, h: number): PlanItem => ({ ...p, w, h });

export const DEFAULT_FLOORPLAN: FloorplanData = {
  zones: {
    main: {
      activeId: 'm1',
      chosenId: null,
      layouts: [
        L('m1', 'Northshore concept: turf down the middle', [
          // Rear area (y 0–25, already walled off): locker rooms, office beside the restroom, hall to the gym
          { ...sized(it('lm', 'lockers-zone', 0, 0), 11, 15), label: "Men's locker room" },
          { ...sized(it('lw', 'lockers-zone', 11, 0), 11, 15), label: "Women's locker room" },
          it('rr', 'restroom', 22, 0), it('of', 'office-zone', 22, 8),
          sized(it('st', 'storage', 30, 0), 6, 10), it('jc', 'janitor', 30, 10),
          it('hd', 'exit', 16.5, 24.75),
          // Gym floor (y 25–87). Back of the floor: open PT stations
          it('p1', 'pt-station', 2.5, 28), it('p2', 'pt-station', 24, 28),
          // Center turf lane toward the entry
          sized(it('tf', 'turf', 14, 33), 8, 40),
          // Left wall: mirrors, racks on platforms set 2 ft off the wall, side exit
          sized(it('e2', 'exit', 0, 39), 0.5, 3),
          it('r1', 'rack-platform', 2.5, 43), it('r2', 'rack-platform', 2.5, 54), it('r3', 'rack-platform', 2.5, 65),
          sized(it('mr', 'mirror', 0, 43), 0.25, 30),
          // Front left: dumbbells + benches by the entry
          sized(it('db', 'dumbbell-rack', 0.5, 76), 2.5, 8), it('b1', 'adj-bench', 6, 77), it('b2', 'adj-bench', 10, 77),
          // Right side: cardio next to the turf, cable + machines on the wall
          it('t1', 'treadmill', 24, 42), it('t2', 'treadmill', 24, 52), it('bk', 'bike', 24.5, 61), it('rw', 'rower', 24.5, 67),
          sized(it('ft', 'functional-trainer', 31.5, 42), 4, 6), it('s1', 'selectorized', 31.5, 51), it('s2', 'selectorized', 31.5, 60), it('s3', 'selectorized', 31.5, 69),
          // Front: entry + front desk
          it('fd', 'frontdesk-zone', 22, 77), it('e1', 'exit', 16.5, 86.5),
        ], 'Based on the Northshore Athletics concept: 62 ft gym floor in front of the 25 ft walled-off rear area. Locker rooms, restroom and office (next to the restroom) in the rear; turf down the center, racks left, cardio and machines right, desk by the entry.'),
      ],
    },
    frontdesk: {
      activeId: 'f1', chosenId: null,
      layouts: [L('f1', 'Desk facing door', [it('a', 'desk-straight', 3, 1, 'frontdesk'), it('b', 'kiosk', 12, 7, 'frontdesk'), it('c', 'retail', 0.5, 8, 'frontdesk'), it('d', 'exit', 5.5, 9.5, 'frontdesk')])],
    },
    office: {
      activeId: 'o1', chosenId: null,
      layouts: [L('o1', 'Desk + consult', [it('a', 'desk', 0.5, 0.5, 'office'), it('b', 'chair', 2, 3.5, 'office'), it('c', 'consult-table', 5, 7, 'office'), it('e', 'exit', 0, 9.5, 'office')])],
    },
    lockers: {
      activeId: 'l1', chosenId: null,
      layouts: [L('l1', 'Lockers + bench', [it('a', 'locker-6', 0.5, 0, 'lockers'), sized(it('b', 'locker-6', 8.5, 0, 'lockers'), 1.5, 6), it('c', 'locker-bench', 2, 4, 'lockers'), it('d', 'shower', 0, 11, 'lockers'), it('e', 'vanity', 6, 12, 'lockers'), it('f', 'exit', 3, 13.5, 'lockers')], 'Same plan used for both the men\'s and women\'s rooms (10×14 ft each).')],
    },
  },
};

// ---------------------------------------------------------------- permits
export type PermitStatus = 'todo' | 'in progress' | 'submitted' | 'approved' | 'n/a';
export type PermitItem = { id: string; title: string; agency: string; detail: string; status: PermitStatus; cost: number; due: string; contact: string; link: string; notes: string };
export type PermitsData = { jurisdiction: 'unknown' | 'village' | 'town'; items: PermitItem[] };

const P = (id: string, title: string, agency: string, detail: string): PermitItem => ({ id, title, agency, detail, status: 'todo', cost: 0, due: '', contact: '', link: '', notes: '' });

export const DEFAULT_PERMITS: PermitsData = {
  jurisdiction: 'unknown',
  items: [
    P('juris', 'Confirm jurisdiction & zoning district', 'Village of Northport or Town of Huntington', 'Addresses with a Northport mailing address can be inside the Village (Village Building Dept) or in unincorporated Town of Huntington (Town Planning & Building). Check the tax map / ask the landlord. Confirm a fitness studio / "health club" is allowed in the zoning district.'),
    P('use', 'Change of use / site plan review (if needed)', 'Planning Board / Zoning Board of Appeals', 'Needed if the previous use was different (e.g., retail → gym) or parking is short. Ask whether parking calculations for a gym trigger a variance.'),
    P('arch', 'Hire NY-licensed architect/engineer for drawings', 'Private', 'Stamped drawings are usually required for the building permit: layout, egress, occupancy load, plumbing fixture count, ADA.'),
    P('bldg', 'Building permit for build-out', 'Building Department', 'NYS Uniform Fire Prevention & Building Code. Submit stamped plans, contractor insurance certificates, permit fee.'),
    P('elec', 'Electrical permit & inspection', 'Building Dept + approved 3rd-party electrical inspector', 'Treadmills often need dedicated 20A circuits. Use a Suffolk County–licensed electrician.'),
    P('plumb', 'Plumbing permit', 'Building Department', 'For restrooms, showers, sinks. Use a Suffolk County–licensed plumber.'),
    P('hvac', 'Mechanical / HVAC review', 'Building Department', 'Gyms need higher ventilation rates; confirm existing RTU capacity.'),
    P('fire', 'Fire marshal review: occupancy load, exits, alarms', 'Fire Marshal (Village or Town of Huntington)', 'Occupancy posting, exit signs, emergency lights, extinguishers, fire alarm if required.'),
    P('ada', 'ADA accessibility check', 'Building Department', 'Accessible entrance, restroom, route through the gym, counter height section at the front desk.'),
    P('co', 'Certificate of Occupancy / Completion', 'Building Department', 'Final inspections → CO before members can use the space.'),
    P('sign', 'Sign permit', 'Building Dept / Architectural Review Board', 'Village of Northport has historic-district design rules on Main Street area signs; check before ordering.'),
    P('health', 'Suffolk County health review (only if showers/food)', 'Suffolk County Dept of Health Services', 'Usually not needed for a basic gym; confirm if you add showers or sell food/drinks prepared on site.'),
    P('biz', 'Form LLC / file DBA, get EIN', 'NYS Dept of State / IRS', 'LLC formation requires NY publication within 120 days.'),
    P('tax', 'NYS sales tax registration', 'NYS Dept of Taxation & Finance', 'NY can tax gym membership dues/admissions; separately billed personal training may be treated differently. Confirm with an accountant before setting prices.'),
    P('ins', 'Insurance: general liability, professional, property, workers comp', 'Insurance broker', 'Landlord will want a certificate naming them. Trainers need professional liability coverage (yours or their own).'),
    P('certs', 'Trainer certifications + CPR/AED', 'NASM / ACE / NSCA etc.', 'Keep copies on file; have an AED on site.'),
    P('waiver', 'Member waiver & contract reviewed by an attorney', 'Attorney', 'NY health club contract rules (cancellation rights, contract length limits) apply to memberships.'),
  ],
};

// ---------------------------------------------------------------- membership
/** price is per bi-weekly bill (26 bills a year). sessionsPerMonth is legacy (pre bi-weekly data). */
export type Tier = { id: string; name: string; sessionsPerWeek: number; groupSize: number; price: number; trainerPayPerSession: number; mixPct: number; notes: string; sessionsPerMonth?: number };
export type MembershipData = {
  tiers: Tier[];
  enrollmentFee: number;
  foundingDiscountPct: number;
  foundingDiscountMonths: number;
  extraSessionPrice: number;
  addonRevenuePerMember: number; // retail / extra sessions per member per month
  trainers: number;
  hoursPerTrainerWeek: number;
  utilizationPct: number;
  sessionMinutes: number;
};

export const DEFAULT_MEMBERSHIP: MembershipData = {
  tiers: [
    { id: 't1', name: 'Essentials: PT 1×/wk + gym access', sessionsPerWeek: 1, groupSize: 1, price: 184, trainerPayPerSession: 40, mixPct: 30, notes: '' },
    { id: 't2', name: 'Core: PT 2×/wk + gym access', sessionsPerWeek: 2, groupSize: 1, price: 332, trainerPayPerSession: 40, mixPct: 35, notes: 'Most popular target' },
    { id: 't3', name: 'Elite: PT 3×/wk + gym access', sessionsPerWeek: 3, groupSize: 1, price: 461, trainerPayPerSession: 40, mixPct: 10, notes: '' },
    { id: 't4', name: 'Partner: 2×/wk, 2 people (per person)', sessionsPerWeek: 2, groupSize: 2, price: 207, trainerPayPerSession: 45, mixPct: 15, notes: '' },
    { id: 't5', name: 'Semi-private: 2×/wk, up to 4 (per person)', sessionsPerWeek: 2, groupSize: 4, price: 138, trainerPayPerSession: 50, mixPct: 10, notes: '' },
  ],
  enrollmentFee: 99,
  foundingDiscountPct: 15,
  foundingDiscountMonths: 12,
  extraSessionPrice: 95,
  addonRevenuePerMember: 15,
  trainers: 3,
  hoursPerTrainerWeek: 30,
  utilizationPct: 75,
  sessionMinutes: 45,
};

// ---------------------------------------------------------------- equipment
export type EquipStatus = 'researching' | 'quoted' | 'ordered' | 'delivered';
/** Misc equipment that isn't placed on the floor plan (barbells, AED, sound system...). */
export type EquipLine = { id: string; category: string; item: string; qty: number; unitCost: number; vendor: string; condition: 'new' | 'used'; leadTime: string; status: EquipStatus; link: string; sourceType?: string };
/** Equipment/furniture that can be placed on the floor plan. id = `${zone}:${type}`. */
export type CatalogItem = {
  id: string; type: string; zone: ZoneId; label: string; category: string;
  w: number; h: number; clearance: number; useHeight?: number; color: string;
  unitCost: number; extraQty: number; vendor: string; condition: 'new' | 'used'; status: EquipStatus; link: string;
  custom?: boolean;
  note?: string; // size/clearance source or storage note, shown on the floor plan
};
export type EquipmentData = { catalog: CatalogItem[]; lines: EquipLine[]; taxShippingPct: number };

export const catalogFromLibrary = (): CatalogItem[] =>
  (Object.entries(LIBRARY) as [ZoneId, LibraryItem[]][]).flatMap(([zone, items]) =>
    items.filter((d) => d.kind === 'equipment' || d.kind === 'furniture').map((d) => ({
      id: `${zone}:${d.type}`, type: d.type, zone, label: d.label, category: d.category ?? 'Other',
      w: d.w, h: d.h, clearance: d.clearance ?? 0, useHeight: d.useHeight, color: d.color,
      unitCost: d.cost ?? 0, extraQty: 0, vendor: '', condition: 'new' as const, status: 'researching' as const, link: '',
    })));

export const DEFAULT_EQUIPMENT: EquipmentData = {
  taxShippingPct: 12,
  catalog: catalogFromLibrary(),
  lines: [
    { id: 'q1', category: 'Free weights', item: 'Barbells + bumper/iron plate sets', qty: 3, unitCost: 900, vendor: '', condition: 'new', leadTime: '', status: 'researching', link: '' },
    { id: 'q2', category: 'Free weights', item: 'Kettlebell set', qty: 1, unitCost: 1200, vendor: '', condition: 'new', leadTime: '', status: 'researching', link: '' },
    { id: 'q4', category: 'Tech', item: 'Sound system', qty: 1, unitCost: 1500, vendor: '', condition: 'new', leadTime: '', status: 'researching', link: '' },
    { id: 'q5', category: 'Safety', item: 'AED + first aid', qty: 1, unitCost: 1600, vendor: '', condition: 'new', leadTime: '', status: 'researching', link: '' },
  ],
};

// ---------------------------------------------------------------- build-out
export type BuildLine = { id: string; category: string; item: string; low: number; expected: number; high: number; hint: string; vendor: string; notes: string };
export type Rate = { low: number; expected: number; high: number };
export type BuildoutRates = { rubber: Rate; turf: Rate; roomFloor: Rate; mirror: Rate; circuit: Rate };
export type BuildoutData = { lines: BuildLine[]; contingencyPct: number; rates: BuildoutRates; mirrorHeight: number; wastePct: number };
/** Starting estimates for Northport / Long Island, Dec 2026. Replace with contractor quotes. */
export const BUILD_ESTIMATES: Record<string, { low: number; expected: number; high: number; notes: string }> = {
  b1: { low: 4000, expected: 8000, high: 15000, notes: 'Sealed drawings for a ~2,200 sf fit-out incl. MEP' },
  b2: { low: 1500, expected: 3500, high: 7000, notes: 'Usually a % of construction cost; confirm with Village/Town' },
  b3: { low: 0, expected: 3000, high: 8000, notes: '$0 if the space is a clean white box' },
  b4: { low: 2000, expected: 6000, high: 12000, notes: 'Rear area is already walled off; this covers changes there and any new partitions (e.g. front desk wall)' },
  b5: { low: 5000, expected: 8000, high: 12000, notes: '~4,400 sf of wall + black ceiling' },
  b9: { low: 5000, expected: 15000, high: 35000, notes: 'Low: existing unit OK; high: new 5–7.5 ton rooftop unit' },
  b10: { low: 4000, expected: 8000, high: 15000, notes: 'Outlets, desk/office, panel work (treadmill circuits are calculated above)' },
  b11: { low: 6000, expected: 10000, high: 18000, notes: 'LED fixtures for 2,232 sf, ≈$3–8/sf installed' },
  b12: { low: 12000, expected: 24000, high: 42000, notes: 'Rough-in only: supply lines, drains, water heater, restroom toilet + sink, mop sink. Locker-room showers/sinks/toilets are priced in Equipment from the plan.' },
  b14: { low: 0, expected: 0, high: 0, notes: 'The desk on the Front Desk plan is priced in Equipment. For a custom-built desk (≈$3k–$12k), enter it here and set that desk to $0 in Equipment.' },
  b15: { low: 3000, expected: 6000, high: 10000, notes: 'Mesh Wi-Fi, 4–8 cameras, 1–2 fob/app doors' },
  b18: { low: 1500, expected: 4000, high: 8000, notes: 'Printed wallcovering (low) vs painted mural (high)' },
  b19: { low: 1500, expected: 3500, high: 7000, notes: 'Perimeter LED channel + drivers' },
  b20: { low: 1500, expected: 3000, high: 6000, notes: 'Slat panels ~10×8 ft installed' },
  b16: { low: 3000, expected: 7000, high: 12000, notes: 'Lit exterior sign + window/interior graphics' },
  b17: { low: 1000, expected: 2000, high: 3500, notes: 'Exit/emergency combo units, extinguishers, signage' },
};
const B = (id: string, category: string, item: string, hint: string): BuildLine => ({ id, category, item, hint, vendor: '', ...(BUILD_ESTIMATES[id] ?? { low: 0, expected: 0, high: 0, notes: '' }) });
/** Manual lines replaced by calculated ones (removed from saved data). */
export const RETIRED_BUILDOUT_LINES = ['b6', 'b7', 'b8', 'b13'];
export const DEFAULT_BUILDOUT: BuildoutData = {
  contingencyPct: 15,
  wastePct: 10,
  mirrorHeight: 6,
  rates: {
    rubber: { low: 5, expected: 6, high: 7 }, // 3/8" rolled rubber, installed, per sq ft
    turf: { low: 5, expected: 7, high: 9 },
    roomFloor: { low: 5, expected: 8, high: 12 }, // LVP / tile in office, desk, locker rooms
    mirror: { low: 15, expected: 20, high: 25 }, // safety-backed glass, installed, per sq ft
    circuit: { low: 300, expected: 450, high: 600 }, // dedicated 20A circuit per treadmill
  },
  lines: [
    B('b1', 'Design & fees', 'Architect / engineer drawings', 'often $3k–$12k for a ~2,200 sf fit-out'),
    B('b2', 'Design & fees', 'Permit & filing fees', 'varies by Village/Town; ask Building Dept'),
    B('b3', 'Construction', 'Demolition', 'depends on existing space'),
    B('b4', 'Construction', 'Framing & drywall (office, lockers, restroom)', 'priced by linear ft of wall'),
    B('b5', 'Construction', 'Paint', '2,232 sf + walls; $2–4/sf of wall'),
    B('b9', 'MEP', 'HVAC upgrades / ventilation', 'gyms need more cooling & fresh air'),
    B('b10', 'MEP', 'Electrical: dedicated circuits, outlets', 'treadmills ≈ 20A each'),
    B('b11', 'MEP', 'Lighting (LED)', ''),
    B('b12', 'MEP', 'Plumbing rough-in: lines, drains, water heater, restroom', 'shower fixtures are in Equipment'),
    B('b14', 'Finishes', 'Front desk millwork', ''),
    B('b15', 'Tech & security', 'Wi-Fi, cameras, door access (key fob)', 'members-only access hours need fob/app entry'),
    B('b18', 'Finishes', 'Accent mural / large wall graphic', 'statue mural wall in the concept'),
    B('b19', 'MEP', 'Blue LED cove / strip lighting', 'perimeter accent lighting in the concept'),
    B('b20', 'Finishes', 'Wood-slat feature wall behind desk', ''),
    B('b16', 'Signage', 'Exterior sign + interior graphics', 'needs sign permit'),
    B('b17', 'Life safety', 'Exit signs, emergency lights, extinguishers', ''),
  ],
};

// ---------------------------------------------------------------- projections
export type Expense = { id: string; name: string; monthly: number };
export type Scenario = { presaleMembers: number; newPerMonth: number; churnPct: number };
export type ProjectionsData = {
  openingDate: string; // YYYY-MM
  presaleWeeks: number;
  preOpenMonths: number; // rent payments made before opening (build-out)
  securityMonths: number; // security deposit, in months of rent, paid at signing
  upfrontMonths: number; // extra months of rent paid up front at signing
  presaleMarketing: number;
  startingCash: number; // loans + investment
  processingPct: number;
  months: number;
  expenses: Expense[];
  otherIncome?: Expense[]; // e.g. independent trainers renting space; added to revenue every month
  scenarios: { conservative: Scenario; expected: Scenario; optimistic: Scenario };
  active: 'conservative' | 'expected' | 'optimistic';
};
export const DEFAULT_PROJECTIONS: ProjectionsData = {
  openingDate: '2027-06',
  presaleWeeks: 8,
  preOpenMonths: 0,
  securityMonths: 3,
  upfrontMonths: 1,
  presaleMarketing: 6000,
  startingCash: 250000,
  processingPct: 3,
  months: 24,
  expenses: [
    { id: 'x1', name: 'Rent (placeholder: enter your lease)', monthly: 7500 },
    { id: 'x2', name: 'CAM / property tax pass-through', monthly: 1000 },
    { id: 'x3', name: 'Utilities (electric, water, gas)', monthly: 1200 },
    { id: 'x4', name: 'Insurance', monthly: 450 },
    { id: 'x5', name: 'Gym software', monthly: 250 },
    { id: 'x6', name: 'Cleaning service', monthly: 1200 },
    { id: 'x7', name: 'Equipment maintenance / HVAC contract', monthly: 300 },
    { id: 'x8', name: 'Marketing', monthly: 1500 },
    { id: 'x9', name: 'Internet / phone', monthly: 200 },
    { id: 'x10', name: 'Front desk / manager payroll', monthly: 0 },
    { id: 'x11', name: 'Loan payment', monthly: 0 },
    { id: 'x12', name: 'Misc / supplies', monthly: 400 },
  ],
  otherIncome: [
    { id: 'i1', name: 'Independent trainer 1: space rent, 9–5', monthly: 2000 },
    { id: 'i2', name: 'Independent trainer 2: space rent, 9–5', monthly: 2000 },
  ],
  scenarios: {
    conservative: { presaleMembers: 25, newPerMonth: 6, churnPct: 5 },
    expected: { presaleMembers: 40, newPerMonth: 10, churnPct: 4 },
    optimistic: { presaleMembers: 60, newPerMonth: 15, churnPct: 3 },
  },
  active: 'expected',
};

// ---------------------------------------------------------------- vendors
export type VendorRow = { id: string; name: string; monthly: number; setup: number; features: string; pros: string; cons: string; link: string; chosen: boolean };
export type VendorsData = { software: VendorRow[]; cleaning: VendorRow[]; maintenance: VendorRow[] };
type VP = Partial<VendorRow>;
const V = (id: string, name: string, features = '', more: VP = {}): VendorRow => ({ id, name, monthly: 0, setup: 0, features, pros: '', cons: '', link: '', chosen: false, ...more });
/** Prices researched Dec 2026 from vendor sites and review sites (Capterra, G2). Confirm with each vendor. */
export const VENDOR_PRICES: Record<string, VP> = {
  s1: { monthly: 159, link: 'https://www.pushpress.com/pricing', pros: 'Flat price, free tier to start, strong PT/appointment booking', cons: 'Workout app (Train) ≈ $79/mo extra; branded app ≈ $97/mo extra' },
  s2: { monthly: 79, link: 'https://www.mindbodyonline.com/business/pricing', pros: 'Consumer marketplace for new leads', cons: '$79 is Starter; Accelerate/Ultimate are quote-only (≈$260–$700/mo)' },
  s3: { monthly: 99, link: 'https://www.glofox.com/plans/', pros: 'Branded app included', cons: 'Quote-based; waivers/POS need higher tiers (≈$160–$250/mo)' },
  s4: { monthly: 199, link: 'https://www.wellnessliving.com/pricing/', pros: 'Business plan: multiple staff, marketing tools', cons: 'Starter ($69) is 1 user; SMS and website cost extra' },
  s5: { monthly: 249, link: 'https://zenplanner.com/pricing/', pros: 'Priced by active members; Studio $99 up to ~45 members', cons: 'At ~150 members expect the Engage tier (≈$249/mo); card readers extra' },
  s6: { monthly: 275, link: 'https://www.trainerize.com/pricing/', pros: 'Studio Plus: programming, client app, multiple trainers', cons: '≈$248/mo if paid yearly; needs separate billing software' },
  s7: { monthly: 165, link: 'https://truecoach.co/pricing/', pros: 'Simple programming for coaches', cons: 'Pro tier is 50 clients; priced by client count' },
  c1: { monthly: 650, setup: 700, features: '3 visits/week, ~2.5 h each; floors, locker rooms, showers, restroom, trash', pros: 'Lowest cost', cons: 'Staff must wipe down and empty trash on off days', link: '' },
  c2: { monthly: 1100, setup: 700, features: '5 visits/week (Mon–Fri), ~2.5 h each', pros: 'Showers and locker rooms cleaned every weekday', cons: '', link: '' },
  c3: { monthly: 1500, setup: 700, features: '7 visits/week (daily), ~2.5 h each', pros: 'Matches daily shower use', cons: 'Highest cost', link: '' },
  m1: { monthly: 175, features: 'Preventive maintenance: 3 treadmills ≈ $300–$800/yr each, plus bike, rower and strength inspection; 2–4 visits/yr', cons: 'Repairs outside the contract billed hourly' },
  m2: { monthly: 60, features: 'Rooftop unit service, 2 visits/yr (spring/fall), filters', cons: 'Parts and emergency calls extra' },
};
const priced = (r: VendorRow): VendorRow => ({ ...r, ...VENDOR_PRICES[r.id] });
export const DEFAULT_VENDORS: VendorsData = {
  software: [
    V('s1', 'PushPress (Pro)', 'Memberships, billing, check-in, app'),
    V('s2', 'Mindbody (Starter)', 'Scheduling, billing, marketplace'),
    V('s3', 'Glofox', 'Branded app, billing, scheduling'),
    V('s4', 'WellnessLiving (Business)', 'Scheduling, billing, marketing'),
    V('s5', 'Zen Planner', 'Memberships, billing, scheduling'),
    V('s6', 'Trainerize (Studio Plus)', 'Workout programming & client app (pairs with billing software)'),
    V('s7', 'TrueCoach (Pro)', 'Workout programming for coaches'),
  ].map(priced),
  cleaning: [V('c1', 'Cleaning estimate: 3×/week'), V('c2', 'Cleaning estimate: 5×/week'), V('c3', 'Cleaning estimate: daily')].map(priced),
  maintenance: [V('m1', 'Equipment service contract (estimate)'), V('m2', 'HVAC service contract (estimate)')].map(priced),
};

// ---------------------------------------------------------------- colors
export type Palette = { id: string; name: string; primary: string; accent: string; neutral: string; floor: string; wall: string; votes: string[]; notes: string };
export type ColorsData = { palettes: Palette[]; chosenId: string | null; gymName: string };
export const DEFAULT_COLORS: ColorsData = {
  gymName: 'Northshore Athletics',
  chosenId: null,
  palettes: [
    { id: 'c0', name: 'Northshore: black + electric blue', primary: '#0b0b0d', accent: '#1f5bff', neutral: '#2a2b30', floor: '#161616', wall: '#111114', votes: [], notes: 'From the concept renders: matte black walls/ceiling, electric-blue LED cove lighting, wood-slat front desk and platforms, black-and-white statue mural accent wall.' },
    { id: 'c1', name: 'Harbor Navy', primary: '#1e3a5f', accent: '#f2a541', neutral: '#e8e4dc', floor: '#2b2b2b', wall: '#f5f3ee', votes: [], notes: 'Nod to Northport harbor' },
    { id: 'c2', name: 'Forest & Brass', primary: '#20402f', accent: '#c8a24a', neutral: '#ece8df', floor: '#1f1f1f', wall: '#f4f1ea', votes: [], notes: '' },
    { id: 'c3', name: 'Charcoal & Coral', primary: '#2f3437', accent: '#ff6b57', neutral: '#d9d9d9', floor: '#151515', wall: '#fafafa', votes: [], notes: '' },
    { id: 'c4', name: 'Clean White & Electric Blue', primary: '#0b5fff', accent: '#00c2a8', neutral: '#eef1f5', floor: '#3a3a3a', wall: '#ffffff', votes: [], notes: '' },
  ],
};

// ---------------------------------------------------------------- suggested decisions
export const SUGGESTED_DECISIONS: Record<string, string[]> = {
  floorplan: ['Choose main floor layout', 'Choose front desk layout', 'Choose office layout', 'Choose locker layout', 'Showers: yes or no?'],
  permits: ['Confirm jurisdiction (Village vs Town)', 'Pick architect', 'Pick general contractor'],
  membership: ['Final tier lineup', 'Founding member offer', 'Trainer pay model (per session vs hourly)'],
  equipment: ['New vs used equipment', 'Primary equipment vendor'],
  buildout: ['Approve build-out budget', 'Flooring choice'],
  projections: ['Opening date', 'Presale start date', 'Financing amount'],
  vendors: ['Gym software', 'Cleaning company', 'Maintenance provider'],
  colors: ['Gym colors', 'Logo direction'],
};

export const SECTION_NAMES: Record<string, string> = {
  floorplan: 'Floor Plan', permits: 'Permits', membership: 'Membership & Pricing', equipment: 'Equipment',
  buildout: 'Build-out', projections: 'Projections', vendors: 'Vendors', colors: 'Colors',
};
