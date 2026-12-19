import { useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { setCurrentEmail } from '../lib/store';

/** Shows a sign-in page until an invited team member is signed in. */
export function AuthGate({ children }: { children: (email: string, signOut: () => void) => ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [member, setMember] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) { setMember(undefined); return; }
    setCurrentEmail(session.user.email ?? 'unknown');
    supabase.rpc('is_member').then(({ data, error }) => setMember(!error && data === true));
  }, [session]);

  if (!supabase) { setCurrentEmail('local'); return <>{children('Local mode (this browser only)', () => {})}</>; }
  const signOut = () => supabase!.auth.signOut();
  if (session === undefined || (session && member === undefined)) return <div className="signin"><div className="card">Loading…</div></div>;
  if (!session) return <SignIn />;
  if (!member)
    return (
      <div className="signin"><div className="card">
        <h2>Not on the team list</h2>
        <p className="small">{session.user.email} isn’t invited yet. Ask an owner to add this email to <code>allowed_members</code> in Supabase.</p>
        <button onClick={signOut}>Sign out</button>
      </div></div>
    );
  return <>{children(session.user.email ?? '', signOut)}</>;
}

function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  const go = async () => {
    setErr('');
    const { error } = await supabase!.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: window.location.origin + window.location.pathname },
    });
    if (error) setErr(error.message); else setSent(true);
  };
  return (
    <div className="signin">
      <div className="card">
        <h2>Team sign-in</h2>
        {sent ? (
          <p className="small">Check <b>{email}</b> for a sign-in link.</p>
        ) : (
          <>
            <p className="small muted">Enter your email and we’ll send you a sign-in link. Only invited team members can see the plan.</p>
            <div className="row">
              <input type="email" style={{ borderColor: 'var(--line)' }} placeholder="you@email.com" value={email}
                onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && go()} />
              <button className="primary" onClick={go}>Send link</button>
            </div>
            {err && <p className="small" style={{ color: 'var(--err)' }}>{err}</p>}
          </>
        )}
      </div>
    </div>
  );
}
