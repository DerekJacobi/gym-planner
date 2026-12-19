import { useCallback, useEffect, useRef, useState } from 'react';
import { loadSection, saveSection, subscribe, getCurrentEmail } from './store';

export type SaveState = 'loading' | 'saved' | 'saving' | 'error';

/** Load a module's JSON document, save edits (debounced), and pick up
 *  partners' edits live. `defaults` is used until something has been saved. */
export function useSection<T>(id: string, defaults: T) {
  const [value, setValue] = useState<T>(defaults);
  const [state, setState] = useState<SaveState>('loading');
  const [meta, setMeta] = useState<{ updated_at?: string; updated_by?: string }>({});
  const timer = useRef<number | undefined>(undefined);
  const latest = useRef<T>(defaults);

  useEffect(() => {
    let alive = true;
    loadSection<T>(id)
      .then((r) => {
        if (!alive) return;
        if (r) { const merged = { ...defaults, ...r.data }; latest.current = merged; setValue(merged); setMeta(r); }
        setState('saved');
      })
      .catch(() => alive && setState('error'));
    const off = subscribe('sections', (p) => {
      const row = p.new as { id: string; data: T; updated_at: string; updated_by: string } | undefined;
      if (!row || row.id !== id || row.updated_by === getCurrentEmail()) return;
      const merged = { ...defaults, ...row.data };
      latest.current = merged;
      setValue(merged);
      setMeta(row);
    });
    return () => { alive = false; off(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const update = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(latest.current) : next;
      latest.current = v;
      setValue(v);
      setState('saving');
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => {
        saveSection(id, latest.current)
          .then(() => { setState('saved'); setMeta({ updated_at: new Date().toISOString(), updated_by: getCurrentEmail() }); })
          .catch(() => setState('error'));
      }, 600);
    },
    [id],
  );

  return { value, update, state, meta };
}

/** Read-only peek at another module's data (used by Dashboard / Projections). */
export function useSectionValue<T>(id: string, defaults: T) {
  return useSection<T>(id, defaults).value;
}
