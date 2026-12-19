// Tiny storage layer: Supabase when configured, localStorage otherwise.
import { supabase } from './supabase';

export type Decision = {
  id: string;
  section: string;
  title: string;
  status: 'open' | 'leaning' | 'decided';
  choice: string;
  owner: string;
  due_date: string | null;
  notes: string;
  updated_at: string;
};
export type Comment = { id: string; decision_id: string; author: string; body: string; created_at: string };

const LS = 'gymplanner:';
const lsGet = <T,>(k: string, d: T): T => {
  try { const v = localStorage.getItem(LS + k); return v ? (JSON.parse(v) as T) : d; } catch { return d; }
};
const lsSet = (k: string, v: unknown) => localStorage.setItem(LS + k, JSON.stringify(v));
const uid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random()));

let currentEmail = 'me';
export const setCurrentEmail = (e: string) => { currentEmail = e; };
export const getCurrentEmail = () => currentEmail;

// ---------- sections ----------
export async function loadSection<T>(id: string): Promise<{ data: T; updated_at?: string; updated_by?: string } | null> {
  if (!supabase) {
    const v = lsGet<{ data: T; updated_at?: string } | null>('section:' + id, null);
    return v;
  }
  const { data, error } = await supabase.from('sections').select('*').eq('id', id).maybeSingle();
  if (error) throw error;
  return data ? { data: data.data as T, updated_at: data.updated_at, updated_by: data.updated_by } : null;
}

export async function saveSection<T>(id: string, value: T) {
  const row = { id, data: value, updated_at: new Date().toISOString(), updated_by: currentEmail };
  if (!supabase) { lsSet('section:' + id, row); return; }
  const { error } = await supabase.from('sections').upsert(row);
  if (error) throw error;
}

export function subscribe(table: 'sections' | 'decisions' | 'comments', onChange: (payload: any) => void) {
  if (!supabase) return () => {};
  const ch = supabase
    .channel('rt-' + table + '-' + uid())
    .on('postgres_changes', { event: '*', schema: 'public', table }, onChange)
    .subscribe();
  return () => { supabase!.removeChannel(ch); };
}

// ---------- decisions ----------
export async function listDecisions(): Promise<Decision[]> {
  if (!supabase) return lsGet<Decision[]>('decisions', []);
  const { data, error } = await supabase.from('decisions').select('*').order('updated_at', { ascending: false });
  if (error) throw error;
  return data as Decision[];
}

export async function upsertDecision(d: Partial<Decision> & { section: string; title: string }): Promise<Decision> {
  const row: Decision = {
    id: d.id ?? uid(), status: 'open', choice: '', owner: '', due_date: null, notes: '',
    ...d, updated_at: new Date().toISOString(),
  } as Decision;
  if (!supabase) {
    const all = lsGet<Decision[]>('decisions', []).filter((x) => x.id !== row.id);
    lsSet('decisions', [row, ...all]);
    return row;
  }
  const { data, error } = await supabase.from('decisions').upsert(row).select().single();
  if (error) throw error;
  return data as Decision;
}

export async function deleteDecision(id: string) {
  if (!supabase) { lsSet('decisions', lsGet<Decision[]>('decisions', []).filter((x) => x.id !== id)); return; }
  const { error } = await supabase.from('decisions').delete().eq('id', id);
  if (error) throw error;
}

// ---------- comments ----------
export async function listComments(decisionId: string): Promise<Comment[]> {
  if (!supabase) return lsGet<Comment[]>('comments', []).filter((c) => c.decision_id === decisionId);
  const { data, error } = await supabase.from('comments').select('*').eq('decision_id', decisionId).order('created_at');
  if (error) throw error;
  return data as Comment[];
}

export async function addComment(decisionId: string, body: string) {
  const row: Comment = { id: uid(), decision_id: decisionId, author: currentEmail, body, created_at: new Date().toISOString() };
  if (!supabase) { lsSet('comments', [...lsGet<Comment[]>('comments', []), row]); return row; }
  const { error } = await supabase.from('comments').insert(row);
  if (error) throw error;
  return row;
}
