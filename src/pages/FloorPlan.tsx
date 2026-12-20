import { useEffect, useMemo, useRef, useState } from 'react';
import { useSection, useSectionValue } from '../lib/useSection';
import { DEFAULT_EQUIPMENT, DEFAULT_FLOORPLAN, SPACE, ZONE_LINK, type FloorplanData, type Layout, type LibraryItem, type PlanItem, type ZoneState } from '../data/seeds';
import { checkLayout, exitClearZone, fmtFt, libraryFor, libZone, lockerRooms, money, sum, type Warning } from '../lib/calc';
import { Field, Num, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

/** Tabs: whole space, front desk, office, then one tab per locker room in the main plan. */
function zoneTabs(fp: FloorplanData): { id: string; label: string }[] {
  const rooms = lockerRooms(fp);
  return [
    { id: 'main', label: 'Whole space' }, { id: 'frontdesk', label: 'Front Desk' }, { id: 'office', label: 'Office' },
    ...(rooms.length ? rooms.map((r) => ({ id: 'room:' + r.id, label: r.label })) : [{ id: 'lockers', label: 'Lockers' }]),
  ];
}

const pickLayout = (z: ZoneState, id?: string | null) => z.layouts.find((l) => l.id === (id ?? z.activeId)) ?? z.layouts[0];

/** Size of a zone: the whole space, or the matching room block in the main plan. */
function zoneSize(fp: FloorplanData, zone: string): { W: number; H: number; source?: string } {
  if (zone === 'main') return { W: SPACE.width, H: SPACE.depth };
  const main = pickLayout(fp.zones.main, fp.zones.main.chosenId ?? fp.zones.main.activeId);
  if (zone.startsWith('room:')) {
    const r = main.items.find((i) => i.id === zone.slice(5));
    if (r) return { W: r.w, H: r.h, source: r.label };
  }
  const link = ZONE_LINK[libZone(zone) as keyof typeof ZONE_LINK];
  const r = main.items.find((i) => i.type === link.type);
  return r ? { W: r.w, H: r.h, source: r.label } : { W: link.fallback[0], H: link.fallback[1] };
}

export default function FloorPlan() {
  const { value: fp, update, state, meta } = useSection('floorplan', DEFAULT_FLOORPLAN);
  const catalog = useSectionValue('equipment', DEFAULT_EQUIPMENT).catalog;
  const [zone, setZoneKey] = useState<string>('main');
  const [sel, setSel] = useState<string | null>(null);
  const [compare, setCompare] = useState(false);
  const [halos, setHalos] = useState(true);

  const tabs = zoneTabs(fp);
  const z = fp.zones[zone] ?? fp.zones[libZone(zone)];
  const layout = pickLayout(z);
  const lib = useMemo(() => libraryFor(zone, catalog), [zone, catalog]);
  const { W, H, source } = zoneSize(fp, zone);
  // A locker room gets its own plan the first time it's opened, copied from the shared Lockers plan.
  const setZone = (key: string) => {
    if (key.startsWith('room:') && !fp.zones[key]) {
      const base = fp.zones.lockers;
      update((prev) => ({ ...prev, zones: { ...prev.zones, [key]: { ...base, layouts: base.layouts.map((l) => ({ ...l, items: l.items.map((i) => ({ ...i })) })) } } }));
    }
    setZoneKey(key);
  };
  if (zone !== 'main' && !tabs.some((t) => t.id === zone)) setTimeout(() => setZoneKey('main'));
  const snap = zone === 'main' ? 0.5 : 0.25;
  const rearWall = zone === 'main' ? SPACE.rear : 0;
  const warnings = useMemo(() => checkLayout(layout.items, lib, W, H, SPACE.ceiling, rearWall), [layout.items, lib, W, H, rearWall]);
  const selected = layout.items.find((i) => i.id === sel) ?? null;

  const setZoneState = (patch: Partial<typeof z>) => update((prev) => ({ ...prev, zones: { ...prev.zones, [zone]: { ...prev.zones[zone], ...patch } } }));
  const setLayout = (fn: (l: Layout) => Layout) =>
    update((prev) => {
      const zs = prev.zones[zone];
      const cur = pickLayout(zs);
      return { ...prev, zones: { ...prev.zones, [zone]: { ...zs, layouts: zs.layouts.map((l) => (l.id === cur.id ? fn(l) : l)) } } };
    });
  const setItem = (id: string, patch: Partial<PlanItem>) => setLayout((l) => ({ ...l, items: l.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) }));
  const removeItem = (id: string) => { setLayout((l) => ({ ...l, items: l.items.filter((i) => i.id !== id) })); setSel(null); };

  const addItem = (d: LibraryItem) => {
    const id = uid();
    const x = Math.max(0, Math.round((W / 2 - d.w / 2) / snap) * snap);
    const y = Math.max(0, Math.round((H / 2 - d.h / 2) / snap) * snap);
    setLayout((l) => ({ ...l, items: [...l.items, { id, type: d.type, x, y, w: d.w, h: d.h, label: d.label }] }));
    setSel(id);
  };

  const newLayout = (copy: boolean) => {
    const id = uid();
    const name = prompt('Name for the new layout:', copy ? layout.name + ' (copy)' : 'New option');
    if (!name) return;
    const l: Layout = copy ? { ...layout, id, name, items: layout.items.map((i) => ({ ...i })) } : { id, name, items: [], notes: '' };
    setZoneState({ layouts: [...z.layouts, l], activeId: id });
    setSel(null);
  };
  const deleteLayout = () => {
    if (z.layouts.length < 2) return alert('Keep at least one layout.');
    if (!confirm(`Delete layout “${layout.name}”?`)) return;
    const rest = z.layouts.filter((l) => l.id !== layout.id);
    setZoneState({ layouts: rest, activeId: rest[0].id, chosenId: z.chosenId === layout.id ? null : z.chosenId });
  };

  // keyboard: Delete removes, R rotates, arrows nudge
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected || (e.target as HTMLElement).closest('input,textarea,select')) return;
      if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); removeItem(selected.id); }
      if (e.key === 'r' || e.key === 'R') setItem(selected.id, { w: selected.h, h: selected.w });
      const n = e.shiftKey ? 1 : snap;
      const mv: Record<string, [number, number]> = { ArrowLeft: [-n, 0], ArrowRight: [n, 0], ArrowUp: [0, -n], ArrowDown: [0, n] };
      if (mv[e.key]) { e.preventDefault(); setItem(selected.id, { x: selected.x + mv[e.key][0], y: selected.y + mv[e.key][1] }); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const rooms = layout.items.filter((i) => lib.find((d) => d.type === i.type)?.kind === 'room');
  const layoutCost = (l: Layout) => sum(l.items.map((i) => lib.find((d) => d.type === i.type)?.cost ?? 0));

  return (
    <>
      <PageHead title="Floor Plan" sub={`${SPACE.width}′ wide × ${SPACE.depth}′ deep (${SPACE.depth - SPACE.rear}′ gym floor + ${SPACE.rear}′ walled-off rear) · ${SPACE.ceiling}′ ceiling · drag to move, corner handle to resize, R to rotate, Delete to remove`} state={state} meta={meta} />
      <div className="tabs">
        {tabs.map((t) => <button key={t.id} className={zone === t.id ? 'on' : ''} onClick={() => { setZone(t.id); setSel(null); }}>{t.label}{fp.zones[t.id]?.chosenId ? ' ★' : ''}</button>)}
      </div>

      <div className="row" style={{ marginBottom: 12 }}>
        <select value={layout.id} onChange={(e) => { setZoneState({ activeId: e.target.value }); setSel(null); }} style={{ maxWidth: 320, borderColor: 'var(--line)', background: '#fff', fontWeight: 600 }}>
          {z.layouts.map((l) => <option key={l.id} value={l.id}>{l.id === z.chosenId ? '★ ' : ''}{l.name}</option>)}
        </select>
        <button onClick={() => newLayout(true)}>Duplicate</button>
        <button onClick={() => newLayout(false)}>New blank</button>
        <button onClick={() => { const n = prompt('Rename layout:', layout.name); if (n) setLayout((l) => ({ ...l, name: n })); }}>Rename</button>
        <button onClick={deleteLayout}>Delete</button>
        <button title="Adds the built-in starter layout for this tab as a new option" onClick={() => {
          const starter = DEFAULT_FLOORPLAN.zones[libZone(zone)].layouts[0];
          const id = uid();
          setZoneState({ layouts: [...z.layouts, { ...starter, id, name: 'Starter: ' + starter.name, items: starter.items.map((i) => ({ ...i })) }], activeId: id });
          setSel(null);
        }}>+ Starter layout</button>
        <button className={z.chosenId === layout.id ? 'sel' : ''} onClick={() => setZoneState({ chosenId: z.chosenId === layout.id ? null : layout.id })}>{z.chosenId === layout.id ? '★ Chosen' : '☆ Mark as chosen'}</button>
        <span className="spacer" />
        <label className="row small" style={{ gap: 4 }}><input type="checkbox" checked={halos} onChange={(e) => setHalos(e.target.checked)} /> Clearance zones</label>
        <button className={compare ? 'sel' : ''} onClick={() => setCompare(!compare)}>{compare ? 'Back to editor' : `Compare (${z.layouts.length})`}</button>
      </div>

      {zone !== 'main' && (
        <div className="banner" style={{ background: '#eff6ff', borderColor: '#bfdbfe', color: '#1e40af' }}>
          {source
            ? <>This room is {fmtFt(W)} × {fmtFt(H)}, taken from the “{source}” block in the {fp.zones.main.chosenId ? 'chosen' : 'current'} whole-space layout. Resize it there to change it here.{zone.startsWith('room:') && ' Each locker room has its own plan.'}</>
            : <>This room isn’t in the whole-space layout yet, so a default {fmtFt(W)} × {fmtFt(H)} room is shown.</>}
        </div>
      )}

      {compare ? (
        <div className="compare">
          {z.layouts.map((l) => {
            const w = checkLayout(l.items, lib, W, H, SPACE.ceiling, rearWall);
            return (
              <div key={l.id} className="card" style={{ marginBottom: 0, outline: l.id === z.chosenId ? '2px solid var(--brand)' : undefined }}>
                <div className="row" style={{ marginBottom: 6 }}><b>{l.id === z.chosenId ? '★ ' : ''}{l.name}</b></div>
                <Canvas items={l.items} lib={lib} W={W} H={H} zone={zone} readOnly warnings={w} halos={false} />
                <div className="small muted" style={{ marginTop: 6 }}>
                  {l.items.length} items · est. {money(layoutCost(l))} in equipment ·{' '}
                  <span style={{ color: w.length ? 'var(--warn)' : 'var(--ok)' }}>{w.length ? `${w.length} warnings` : 'no warnings'}</span>
                </div>
                {l.notes && <div className="small" style={{ marginTop: 4 }}>{l.notes}</div>}
                <div className="row" style={{ marginTop: 8 }}>
                  <button onClick={() => { setZoneState({ activeId: l.id }); setCompare(false); }}>Edit</button>
                  <button className={l.id === z.chosenId ? 'sel' : ''} onClick={() => setZoneState({ chosenId: l.id === z.chosenId ? null : l.id })}>{l.id === z.chosenId ? '★ Chosen' : '☆ Choose'}</button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="plan-wrap">
          <div className="card lib" style={{ padding: 10 }}>
            <h3>Add</h3>
            {lib.map((d) => (
              <button key={d.type} onClick={() => addItem(d)} title={d.note ?? ''}>
                <span className="sw" style={{ background: d.color }} />
                <span style={{ flex: 1 }}>{d.label}</span>
                <span className="muted small">{d.w}×{d.h}</span>
              </button>
            ))}
          </div>

          <div className="canvas">
            <Canvas items={layout.items} lib={lib} W={W} H={H} zone={zone} snap={snap} sel={sel} setSel={setSel} warnings={warnings} halos={halos}
              onMove={(id, p) => setItem(id, p)} />
          </div>

          <div>
            <div className="card">
              {selected ? (
                <>
                  <h3>{lib.find((d) => d.type === selected.type)?.label ?? selected.type}</h3>
                  <div className="fields" style={{ gridTemplateColumns: '1fr 1fr' }}>
                    <div style={{ gridColumn: '1 / -1' }}><Field label="Label"><input value={selected.label} onChange={(e) => setItem(selected.id, { label: e.target.value })} /></Field></div>
                    <Field label="X (ft from left)"><Num step={snap} value={selected.x} onChange={(n) => setItem(selected.id, { x: n })} /></Field>
                    <Field label="Y (ft from back)"><Num step={snap} value={selected.y} onChange={(n) => setItem(selected.id, { y: n })} /></Field>
                    <Field label="Width (ft)"><Num step={snap} min={0.25} value={selected.w} onChange={(n) => setItem(selected.id, { w: Math.max(0.25, n) })} /></Field>
                    <Field label="Depth (ft)"><Num step={snap} min={0.25} value={selected.h} onChange={(n) => setItem(selected.id, { h: Math.max(0.25, n) })} /></Field>
                  </div>
                  {(() => { const d = lib.find((x) => x.type === selected.type); return d && (
                    <p className="small muted">
                      {d.clearance ? `Needs ${fmtFt(d.clearance)} clear around it. ` : ''}{d.useHeight ? `Needs ~${d.useHeight} ft headroom in use. ` : ''}{d.cost ? `≈ ${money(d.cost)}. ` : ''}{d.note ?? ''}
                      {d.kind === 'room' && ` ${Math.round(selected.w * selected.h)} sq ft.`}
                    </p>); })()}
                  <div className="row">
                    <button onClick={() => setItem(selected.id, { w: selected.h, h: selected.w })}>⟳ Rotate</button>
                    <button onClick={() => { const id = uid(); setLayout((l) => ({ ...l, items: [...l.items, { ...selected, id, x: selected.x + 1, y: selected.y + 1 }] })); setSel(id); }}>Copy</button>
                    <button onClick={() => removeItem(selected.id)} style={{ color: 'var(--err)' }}>Delete</button>
                  </div>
                </>
              ) : <p className="small muted" style={{ margin: 0 }}>Click an item to edit it, or add one from the list.</p>}
            </div>

            <div className="card">
              <h3>Checks {warnings.length === 0 && <span className="pill decided">all clear</span>}</h3>
              <ul className="warnlist">
                {warnings.map((w, i) => <li key={i} className={w.level} onClick={() => setSel(w.ids[0])}>{w.level === 'error' ? '⛔ ' : '⚠️ '}{w.msg}</li>)}
              </ul>
              {zone === 'main' && <p className="small muted" style={{ marginBottom: 0 }}>Exits need a 4 ft clear area inside the door. Final egress, occupancy and ADA rules come from your architect and the fire marshal.</p>}
            </div>

            <div className="card">
              <h3>Areas</h3>
              <table><tbody>
                <tr><td>Total</td><td className="num">{Math.round(W * H).toLocaleString()} sq ft</td></tr>
                {rooms.map((r) => <tr key={r.id}><td>{r.label}</td><td className="num">{Math.round(r.w * r.h)} sq ft</td></tr>)}
                {zone === 'main' && <tr><td><b>Training floor</b></td><td className="num"><b>{Math.round(W * (H - SPACE.rear) - sum(rooms.filter((r) => r.y + r.h / 2 >= SPACE.rear).map((r) => r.w * r.h))).toLocaleString()} sq ft</b></td></tr>}
                <tr><td>Est. cost of items</td><td className="num">{money(layoutCost(layout))}</td></tr>
              </tbody></table>
            </div>

            <div className="card">
              <h3>Layout notes</h3>
              <textarea rows={3} style={{ borderColor: 'var(--line)' }} value={layout.notes} onChange={(e) => setLayout((l) => ({ ...l, notes: e.target.value }))} placeholder="Pros, cons, ideas…" />
            </div>
          </div>
        </div>
      )}
      <DecisionPanel section="floorplan" />
    </>
  );
}

// ------------------------------------------------------------------ canvas
function Canvas({ items, lib, W, H, zone, snap = 0.5, sel, setSel, warnings, halos, onMove, readOnly }: {
  items: PlanItem[]; lib: LibraryItem[]; W: number; H: number; zone: string; snap?: number; sel?: string | null; setSel?: (id: string | null) => void;
  warnings: Warning[]; halos: boolean; onMove?: (id: string, p: Partial<PlanItem>) => void; readOnly?: boolean;
}) {
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; mode: 'move' | 'resize'; dx: number; dy: number } | null>(null);
  const pad = 2.5;
  const bad = new Set(warnings.flatMap((w) => w.ids));
  const fontBase = Math.max(W, H) / (zone === "main" ? 60 : 32);

  const toFt = (e: React.PointerEvent) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };
  const round = (v: number) => Math.round(v / snap) * snap;

  const down = (e: React.PointerEvent, it: PlanItem, mode: 'move' | 'resize') => {
    if (readOnly) return;
    e.stopPropagation();
    setSel?.(it.id);
    const p = toFt(e);
    drag.current = { id: it.id, mode, dx: p.x - (mode === 'move' ? it.x : it.x + it.w), dy: p.y - (mode === 'move' ? it.y : it.y + it.h) };
    svg.current!.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const it = items.find((i) => i.id === d.id);
    if (!it) return;
    const p = toFt(e);
    if (d.mode === 'move') {
      const x = Math.min(Math.max(round(p.x - d.dx), 0), W - it.w);
      const y = Math.min(Math.max(round(p.y - d.dy), 0), H - it.h);
      if (x !== it.x || y !== it.y) onMove?.(it.id, { x, y });
    } else {
      const w = Math.max(snap, round(p.x - d.dx - it.x));
      const h = Math.max(snap, round(p.y - d.dy - it.y));
      if (w !== it.w || h !== it.h) onMove?.(it.id, { w, h });
    }
  };
  const up = () => { drag.current = null; };

  const gridStep = 1;
  const lines = [];
  for (let x = 0; x <= W + 1e-6; x += gridStep) lines.push(<line key={'x' + x} x1={x} y1={0} x2={x} y2={H} stroke={Math.abs(x % 5) < 1e-6 ? '#d6dae0' : '#eef0f3'} strokeWidth={0.05} />);
  for (let y = 0; y <= H + 1e-6; y += gridStep) lines.push(<line key={'y' + y} x1={0} y1={y} x2={W} y2={y} stroke={Math.abs(y % 5) < 1e-6 ? '#d6dae0' : '#eef0f3'} strokeWidth={0.05} />);

  // draw rooms first, then equipment, exits last
  const order = { room: 0, equipment: 1, furniture: 1, exit: 2, mirror: 2 } as const;
  const sorted = [...items].sort((a, b) => order[lib.find((d) => d.type === a.type)?.kind ?? 'equipment'] - order[lib.find((d) => d.type === b.type)?.kind ?? 'equipment']);

  return (
    <svg ref={svg} viewBox={`${-pad} ${-pad} ${W + pad * 2} ${H + pad * 2}`} onPointerMove={move} onPointerUp={up} onPointerCancel={up}
      onPointerDown={() => setSel?.(null)} style={{ maxHeight: readOnly ? 360 : '78vh' }}>
      <rect x={0} y={0} width={W} height={H} fill="#fafafa" />
      {lines}
      <rect x={0} y={0} width={W} height={H} fill="none" stroke="#1f2937" strokeWidth={0.25} />
      <text x={W / 2} y={-0.8} fontSize={fontBase * 1.1} textAnchor="middle" fill="#6b7280">{fmtFt(W)} {zone === 'main' ? '· BACK WALL' : ''}</text>
      <text x={-0.8} y={H / 2} fontSize={fontBase * 1.1} textAnchor="middle" fill="#6b7280" transform={`rotate(-90 ${-0.8} ${H / 2})`}>{fmtFt(H)}</text>
      {zone === 'main' && <text x={W / 2} y={H + 1.8} fontSize={fontBase * 1.1} textAnchor="middle" fill="#6b7280">FRONT · ENTRY</text>}
      {zone === 'main' && SPACE.rear > 0 && (
        <g pointerEvents="none">
          <rect x={0} y={0} width={W} height={SPACE.rear} fill="#e5e7eb" opacity={0.45} />
          <line x1={0} y1={SPACE.rear} x2={W} y2={SPACE.rear} stroke="#1f2937" strokeWidth={0.35} />
          <text x={W + 0.6} y={SPACE.rear / 2} fontSize={fontBase * 0.9} fill="#6b7280" transform={`rotate(90 ${W + 0.6} ${SPACE.rear / 2})`} textAnchor="middle">REAR · {fmtFt(SPACE.rear)} · existing walls</text>
          <text x={W + 0.6} y={SPACE.rear + (H - SPACE.rear) / 2} fontSize={fontBase * 0.9} fill="#6b7280" transform={`rotate(90 ${W + 0.6} ${SPACE.rear + (H - SPACE.rear) / 2})`} textAnchor="middle">GYM FLOOR · {fmtFt(H - SPACE.rear)}</text>
        </g>
      )}

      {halos && sorted.map((it) => {
        const d = lib.find((x) => x.type === it.type);
        if (d?.kind === 'exit') { const zc = exitClearZone(it, W, H); return <rect key={'h' + it.id} {...{ x: zc.x, y: zc.y, width: zc.w, height: zc.h }} fill="#dc2626" opacity={0.08} />; }
        const c = d?.clearance ?? 0;
        if (!c || d?.kind === 'room') return null;
        return <rect key={'h' + it.id} x={it.x - c} y={it.y - c} width={it.w + c * 2} height={it.h + c * 2} rx={c} fill="none" stroke={d!.color} strokeOpacity={0.35} strokeWidth={0.08} strokeDasharray="0.4 0.3" />;
      })}

      {sorted.map((it) => {
        const d = lib.find((x) => x.type === it.type);
        const color = d?.color ?? '#999';
        const isRoom = d?.kind === 'room';
        const isExit = d?.kind === 'exit' || d?.kind === 'mirror'; // thin wall items: solid, no label
        const isSel = sel === it.id;
        const vertical = it.h > it.w * 1.6 && !isRoom;
        const along = vertical ? it.h : it.w, across = vertical ? it.w : it.h;
        const fs = Math.min(fontBase * (isRoom ? 1.05 : 0.85), across * 0.42, (along / Math.max(4, it.label.length)) * 1.7);
        return (
          <g key={it.id} onPointerDown={(e) => down(e, it, 'move')} style={{ cursor: readOnly ? 'default' : 'move' }}>
            <rect x={it.x} y={it.y} width={it.w} height={it.h} rx={isExit ? 0 : 0.2}
              fill={color} fillOpacity={isRoom ? 0.16 : isExit ? 1 : 0.85}
              stroke={bad.has(it.id) ? '#dc2626' : isSel ? '#1f5bff' : isRoom ? color : '#00000033'}
              strokeWidth={bad.has(it.id) || isSel ? 0.22 : isRoom ? 0.15 : 0.06} strokeDasharray={isRoom ? '0.6 0.3' : undefined} />
            {!isExit && fs > 0.25 && (
              <text x={it.x + it.w / 2} y={it.y + it.h / 2} fontSize={fs} textAnchor="middle" dominantBaseline="central"
                fill={isRoom ? '#1f2937' : '#fff'} fontWeight={isRoom ? 600 : 500} pointerEvents="none"
                transform={vertical ? `rotate(-90 ${it.x + it.w / 2} ${it.y + it.h / 2})` : undefined}>
                {it.label}
              </text>
            )}
            {isSel && !readOnly && (
              <rect x={it.x + it.w - 0.35} y={it.y + it.h - 0.35} width={0.7} height={0.7} fill="#1f5bff" style={{ cursor: 'nwse-resize' }}
                onPointerDown={(e) => down(e, it, 'resize')} />
            )}
          </g>
        );
      })}
    </svg>
  );
}
