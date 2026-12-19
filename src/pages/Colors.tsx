import { useSection } from '../lib/useSection';
import { getCurrentEmail } from '../lib/store';
import { DEFAULT_COLORS, type Palette } from '../data/seeds';
import { Field, PageHead, uid } from '../components/ui';
import { DecisionPanel } from '../components/DecisionPanel';

const lum = (hex: string) => {
  const c = hex.replace('#', '').match(/.{2}/g)?.map((x) => parseInt(x, 16) / 255) ?? [0, 0, 0];
  const [r, g, b] = c.map((v) => (v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const KEYS: (keyof Palette & ('primary' | 'accent' | 'neutral' | 'floor' | 'wall'))[] = ['primary', 'accent', 'neutral', 'floor', 'wall'];

function Preview({ p, name }: { p: Palette; name: string }) {
  const [first, ...rest] = name.split(' ');
  return (
    <svg viewBox="0 0 320 170" style={{ width: '100%', borderRadius: 8, display: 'block' }}>
      <rect width="320" height="120" fill={p.wall} />
      <rect y="120" width="320" height="50" fill={p.floor} />
      <rect y="40" width="320" height="2" fill={p.accent} opacity="0.9" />
      {/* turf lane */}
      <polygon points="130,120 190,120 230,170 90,170" fill={p.neutral} opacity="0.25" />
      {/* front desk */}
      <rect x="200" y="92" width="100" height="40" rx="3" fill={p.primary} />
      <rect x="200" y="130" width="100" height="2" fill={p.accent} />
      {/* logo on wall */}
      <text x="250" y="70" textAnchor="middle" fontSize="17" fontWeight="800" fill={p.accent} fontStyle="italic">{first.toUpperCase()}</text>
      <text x="250" y="84" textAnchor="middle" fontSize="7" letterSpacing="3" fill={p.neutral}>{rest.join(' ').toUpperCase()}</text>
      {/* rack */}
      <g stroke={p.primary === p.wall ? '#444' : p.primary} strokeWidth="4"><line x1="30" y1="60" x2="30" y2="135" /><line x1="70" y1="60" x2="70" y2="135" /><line x1="25" y1="85" x2="75" y2="85" /></g>
      <circle cx="22" cy="85" r="9" fill="#222" /><circle cx="78" cy="85" r="9" fill="#222" />
    </svg>
  );
}

export default function Colors() {
  const { value: c, update, state, meta } = useSection('colors', DEFAULT_COLORS);
  const me = getCurrentEmail();
  const setPal = (id: string, patch: Partial<Palette>) => update({ ...c, palettes: c.palettes.map((p) => (p.id === id ? { ...p, ...patch } : p)) });
  return (
    <>
      <PageHead title="Colors & Brand" sub="Try palettes on a mock wall, desk and floor. Vote, then pick one." state={state} meta={meta} />
      <div className="card" style={{ maxWidth: 420 }}>
        <Field label="Gym name (shown in the sidebar and previews)"><input value={c.gymName} onChange={(e) => update({ ...c, gymName: e.target.value })} /></Field>
      </div>
      <div className="compare">
        {c.palettes.map((p) => {
          const voted = p.votes.includes(me);
          const cr = contrast(p.accent, p.wall);
          return (
            <div key={p.id} className="card" style={{ marginBottom: 0, outline: c.chosenId === p.id ? '2px solid var(--brand)' : undefined }}>
              <input value={p.name} onChange={(e) => setPal(p.id, { name: e.target.value })} style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }} />
              <Preview p={p} name={c.gymName || 'Gym'} />
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6, marginTop: 10 }}>
                {KEYS.map((k) => (
                  <label key={k} className="small muted" style={{ textAlign: 'center' }}>
                    <input type="color" value={p[k]} onChange={(e) => setPal(p.id, { [k]: e.target.value })} className="swatch" style={{ padding: 0, height: 34 }} />
                    {k}
                  </label>
                ))}
              </div>
              <p className="small" style={{ color: cr < 3 ? 'var(--warn)' : 'var(--muted)' }}>Accent on wall contrast {cr.toFixed(1)}:1 {cr < 3 ? '(hard to read for signage)' : ''}</p>
              <textarea rows={2} placeholder="Notes" value={p.notes} onChange={(e) => setPal(p.id, { notes: e.target.value })} style={{ borderColor: 'var(--line)' }} />
              <div className="row" style={{ marginTop: 8 }}>
                <button className={voted ? 'sel' : ''} onClick={() => setPal(p.id, { votes: voted ? p.votes.filter((v) => v !== me) : [...p.votes, me] })}>👍 {p.votes.length}</button>
                <button className={c.chosenId === p.id ? 'sel' : ''} onClick={() => update({ ...c, chosenId: c.chosenId === p.id ? null : p.id })}>{c.chosenId === p.id ? '★ Chosen' : '☆ Choose'}</button>
                <span className="spacer" />
                <button className="ghost" onClick={() => confirm('Delete this palette?') && update({ ...c, palettes: c.palettes.filter((x) => x.id !== p.id) })}>✕</button>
              </div>
              {p.votes.length > 0 && <div className="small muted" style={{ marginTop: 4 }}>Votes: {p.votes.join(', ')}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ margin: '12px 0 16px' }}>
        <button onClick={() => update({ ...c, palettes: [...c.palettes, { id: uid(), name: 'New palette', primary: '#222222', accent: '#ff5a1f', neutral: '#e5e5e5', floor: '#2a2a2a', wall: '#f7f7f7', votes: [], notes: '' }] })}>+ Add palette</button>
      </div>
      <DecisionPanel section="colors" />
    </>
  );
}
