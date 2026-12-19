import { useEffect, useState } from 'react';
import { addComment, deleteDecision, listComments, listDecisions, subscribe, upsertDecision, type Comment, type Decision } from '../lib/store';
import { SUGGESTED_DECISIONS } from '../data/seeds';

export function useDecisions() {
  const [list, setList] = useState<Decision[]>([]);
  const reload = () => listDecisions().then(setList).catch(() => {});
  useEffect(() => { reload(); return subscribe('decisions', reload); }, []);
  return { list, reload };
}

/** Decisions for one module: status, chosen option, owner, due date, comments. */
export function DecisionPanel({ section }: { section: string }) {
  const { list, reload } = useDecisions();
  const mine = list.filter((d) => d.section === section);
  const [open, setOpen] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const suggestions = (SUGGESTED_DECISIONS[section] ?? []).filter((s) => !mine.some((d) => d.title === s));

  const save = async (d: Partial<Decision> & { section: string; title: string }) => { await upsertDecision(d); reload(); };
  const add = async (t: string) => { if (!t.trim()) return; await save({ section, title: t.trim() }); setTitle(''); };

  return (
    <div className="card">
      <h2>Decisions</h2>
      {mine.length === 0 && <p className="muted small">No decisions logged for this area yet.</p>}
      <div className="tablewrap">
        <table>
          {mine.length > 0 && (
            <thead><tr><th>Decision</th><th>Status</th><th>Choice</th><th>Owner</th><th>Due</th><th /></tr></thead>
          )}
          <tbody>
            {mine.map((d) => (
              <DecisionRow key={d.id} d={d} onSave={save} open={open === d.id} toggle={() => setOpen(open === d.id ? null : d.id)}
                onDelete={async () => { if (confirm('Delete this decision and its comments?')) { await deleteDecision(d.id); reload(); } }} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="row" style={{ marginTop: 10 }}>
        <input style={{ maxWidth: 320, borderColor: 'var(--line)', background: '#fff' }} placeholder="New decision…" value={title}
          onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add(title)} />
        <button onClick={() => add(title)}>Add</button>
        {suggestions.length > 0 && <span className="muted small">Suggested:</span>}
        {suggestions.map((s) => <button key={s} className="small" onClick={() => add(s)}>+ {s}</button>)}
      </div>
    </div>
  );
}

function DecisionRow({ d, onSave, onDelete, open, toggle }: { d: Decision; onSave: (d: Decision) => void; onDelete: () => void; open: boolean; toggle: () => void }) {
  const [local, setLocal] = useState(d);
  useEffect(() => setLocal(d), [d]);
  const commit = (patch: Partial<Decision>) => { const n = { ...local, ...patch }; setLocal(n); onSave(n); };
  return (
    <>
      <tr>
        <td><input value={local.title} onChange={(e) => setLocal({ ...local, title: e.target.value })} onBlur={() => commit({})} /></td>
        <td style={{ width: 110 }}>
          <select value={local.status} onChange={(e) => commit({ status: e.target.value as Decision['status'] })} className={'pill ' + local.status}>
            <option value="open">Open</option><option value="leaning">Leaning</option><option value="decided">Decided</option>
          </select>
        </td>
        <td><input value={local.choice} placeholder="—" onChange={(e) => setLocal({ ...local, choice: e.target.value })} onBlur={() => commit({})} /></td>
        <td style={{ width: 120 }}><input value={local.owner} placeholder="—" onChange={(e) => setLocal({ ...local, owner: e.target.value })} onBlur={() => commit({})} /></td>
        <td style={{ width: 140 }}><input type="date" value={local.due_date ?? ''} onChange={(e) => commit({ due_date: e.target.value || null })} /></td>
        <td style={{ whiteSpace: 'nowrap' }}>
          <button className="small" onClick={toggle}>{open ? 'Hide' : 'Notes'}</button>
          <button className="ghost" onClick={onDelete} title="Delete">✕</button>
        </td>
      </tr>
      {open && (
        <tr><td colSpan={6} style={{ background: '#fafbfc', padding: 10 }}>
          <textarea rows={2} placeholder="Notes, options considered, why…" value={local.notes} style={{ borderColor: 'var(--line)', background: '#fff' }}
            onChange={(e) => setLocal({ ...local, notes: e.target.value })} onBlur={() => commit({})} />
          <Comments decisionId={d.id} />
        </td></tr>
      )}
    </>
  );
}

function Comments({ decisionId }: { decisionId: string }) {
  const [list, setList] = useState<Comment[]>([]);
  const [body, setBody] = useState('');
  const reload = () => listComments(decisionId).then(setList).catch(() => {});
  useEffect(() => { reload(); return subscribe('comments', reload); }, [decisionId]);
  const send = async () => { if (!body.trim()) return; await addComment(decisionId, body.trim()); setBody(''); reload(); };
  return (
    <div style={{ marginTop: 8 }}>
      {list.map((c) => (
        <div key={c.id} className="comment"><div className="meta">{c.author} · {new Date(c.created_at).toLocaleString()}</div>{c.body}</div>
      ))}
      <div className="row" style={{ marginTop: 6 }}>
        <input style={{ borderColor: 'var(--line)', background: '#fff', maxWidth: 480 }} placeholder="Add a comment…" value={body}
          onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} />
        <button onClick={send}>Comment</button>
      </div>
    </div>
  );
}
