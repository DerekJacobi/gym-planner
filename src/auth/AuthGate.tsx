import { useState, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import { setCurrentEmail } from '../lib/store';

// Email-only login: the email is checked against the team list (allowed_members)
// and remembered in this browser. No email is sent and there is no password,
// so this is a convenience gate, not security (see supabase/email-only-login.sql).
const KEY = 'gymplanner:email';

export function AuthGate({ children }: { children: (email: string, signOut: () => void) => ReactNode }) {
  const [email, setEmail] = useState<string | null>(() => localStorage.getItem(KEY));

  if (!supabase) { setCurrentEmail('local'); return <>{children('Local mode (this browser only)', () => {})}</>; }

  const signOut = () => { localStorage.removeItem(KEY); setEmail(null); };
  if (!email) return <SignIn onIn={(e) => { localStorage.setItem(KEY, e); setEmail(e); }} />;
  setCurrentEmail(email);
  return <>{children(email, signOut)}</>;
}

function SignIn({ onIn }: { onIn: (email: string) => void }) {
  const [email, setEmail] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    const e = email.trim().toLowerCase();
    if (!e) return;
    setErr(''); setBusy(true);
    const { data, error } = await supabase!.rpc('check_member', { p_email: e });
    setBusy(false);
    if (error) setErr('Couldn’t reach the database. Try again in a moment.');
    else if (data === true) onIn(e);
    else setErr('That email isn’t on the team list.');
  };
  return (
    <div className="signin">
      <div className="card">
        <h2>Team sign-in</h2>
        <p className="small muted">Enter your team email to open the plan.</p>
        <div className="row">
          <input type="email" style={{ borderColor: 'var(--line)' }} placeholder="you@email.com" value={email}
            onChange={(ev) => setEmail(ev.target.value)} onKeyDown={(ev) => ev.key === 'Enter' && go()} />
          <button className="primary" onClick={go} disabled={busy}>{busy ? 'Checking…' : 'Sign in'}</button>
        </div>
        {err && <p className="small" style={{ color: 'var(--err)' }}>{err}</p>}
      </div>
    </div>
  );
}
