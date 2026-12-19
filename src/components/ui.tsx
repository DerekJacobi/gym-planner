import React from 'react';
import type { SaveState } from '../lib/useSection';
import { money } from '../lib/calc';

export function PageHead({ title, sub, state, meta, children }: { title: string; sub?: string; state?: SaveState; meta?: { updated_at?: string; updated_by?: string }; children?: React.ReactNode }) {
  const label = state === 'loading' ? 'Loading…' : state === 'saving' ? 'Saving…' : state === 'error' ? 'Couldn’t save. Check your connection.' :
    meta?.updated_at ? `Saved · last edit ${new Date(meta.updated_at).toLocaleString()}${meta.updated_by ? ' by ' + meta.updated_by : ''}` : state === 'saved' ? 'Saved' : '';
  return (
    <div className="pagehead">
      <div>
        <h1>{title}</h1>
        {sub && <div className="sub">{sub}</div>}
      </div>
      {children}
      {state && <div className={'savestate ' + (state === 'error' ? 'error' : '')}>{label}</div>}
    </div>
  );
}

export function Kpi({ label, value, sub }: { label: string; value: React.ReactNode; sub?: React.ReactNode }) {
  return <div className="kpi"><div className="l">{label}</div><div className="v">{value}</div>{sub && <div className="s">{sub}</div>}</div>;
}

export function Num({ value, onChange, step = 1, min, suffix, prefix, style }: { value: number; onChange: (n: number) => void; step?: number; min?: number; suffix?: string; prefix?: string; style?: React.CSSProperties }) {
  return (
    <span className="row" style={{ gap: 2, flexWrap: 'nowrap', ...style }}>
      {prefix && <span className="muted small">{prefix}</span>}
      <input type="number" value={Number.isFinite(value) ? value : 0} step={step} min={min} onChange={(e) => onChange(e.target.value === '' ? 0 : Number(e.target.value))} />
      {suffix && <span className="muted small">{suffix}</span>}
    </span>
  );
}

export function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="field">{label}{children}</label>;
}

export type Col<T> = {
  key: keyof T & string;
  label: string;
  type?: 'text' | 'number' | 'money' | 'select' | 'checkbox' | 'url' | 'date' | 'textarea';
  options?: string[];
  optionLabels?: Record<string, string>;
  width?: number | string;
  readOnly?: (row: T) => boolean;
};

export const uid = () => Math.random().toString(36).slice(2, 10);

/** Spreadsheet-like table where every cell is editable. */
export function EditableTable<T extends { id: string }>({ rows, cols, onChange, newRow, extra, footer, addLabel = '+ Add row', canDelete }: {
  rows: T[]; cols: Col<T>[]; onChange: (rows: T[]) => void; newRow: () => T; canDelete?: (row: T) => boolean;
  extra?: { label: string; render: (r: T) => React.ReactNode; num?: boolean }[]; footer?: React.ReactNode; addLabel?: string;
}) {
  const set = (id: string, k: keyof T, v: unknown) => onChange(rows.map((r) => (r.id === id ? { ...r, [k]: v } : r)));
  return (
    <div className="tablewrap">
      <table>
        <thead>
          <tr>
            {cols.map((c) => <th key={c.key} className={c.type === 'number' || c.type === 'money' ? 'num' : ''} style={{ width: c.width }}>{c.label}</th>)}
            {extra?.map((e) => <th key={e.label} className={e.num ? 'num' : ''}>{e.label}</th>)}
            <th style={{ width: 30 }} />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id}>
              {cols.map((c) => {
                const v = r[c.key] as unknown;
                const t = c.type ?? 'text';
                if (c.readOnly?.(r)) return <td key={c.key} className={t === 'number' || t === 'money' ? 'num' : ''} style={{ padding: '8px 6px' }}>{t === 'money' ? money(Number(v) || 0) : String(v ?? '')}</td>;
                return (
                  <td key={c.key} className={t === 'number' || t === 'money' ? 'num' : ''}>
                    {t === 'select' ? (
                      <select value={String(v ?? '')} onChange={(e) => set(r.id, c.key, e.target.value)}>{c.options!.map((o) => <option key={o} value={o}>{c.optionLabels?.[o] ?? o}</option>)}</select>
                    ) : t === 'checkbox' ? (
                      <input type="checkbox" checked={!!v} onChange={(e) => set(r.id, c.key, e.target.checked)} />
                    ) : t === 'number' || t === 'money' ? (
                      <Num value={Number(v) || 0} prefix={t === 'money' ? '$' : undefined} onChange={(n) => set(r.id, c.key, n)} />
                    ) : t === 'textarea' ? (
                      <textarea rows={1} value={String(v ?? '')} onChange={(e) => set(r.id, c.key, e.target.value)} />
                    ) : (
                      <span className="row" style={{ flexWrap: 'nowrap', gap: 2 }}>
                        <input type={t === 'date' ? 'date' : 'text'} value={String(v ?? '')} onChange={(e) => set(r.id, c.key, e.target.value)} placeholder={t === 'url' ? 'https://' : ''} />
                        {t === 'url' && typeof v === 'string' && /^https?:\/\//.test(v) && <a href={v} target="_blank" rel="noreferrer" title="Open link">↗</a>}
                      </span>
                    )}
                  </td>
                );
              })}
              {extra?.map((e) => <td key={e.label} className={e.num ? 'num' : ''} style={{ padding: '8px 6px' }}>{e.render(r)}</td>)}
              <td>{(canDelete ? canDelete(r) : true) && <button className="ghost" title="Delete row" onClick={() => confirm('Delete this row?') && onChange(rows.filter((x) => x.id !== r.id))}>✕</button>}</td>
            </tr>
          ))}
        </tbody>
        {footer}
      </table>
      <div style={{ marginTop: 8 }}><button onClick={() => onChange([...rows, newRow()])}>{addLabel}</button></div>
    </div>
  );
}

export const $ = money;
