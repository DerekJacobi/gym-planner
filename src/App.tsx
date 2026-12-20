import { HashRouter, NavLink, Route, Routes } from 'react-router-dom';
import { AuthGate } from './auth/AuthGate';
import { isLocalMode } from './lib/supabase';
import { useSectionValue } from './lib/useSection';
import { DEFAULT_COLORS } from './data/seeds';
import Dashboard from './pages/Dashboard';
import FloorPlan from './pages/FloorPlan';
import Permits from './pages/Permits';
import Membership from './pages/Membership';
import Equipment from './pages/Equipment';
import Buildout from './pages/Buildout';
import Projections from './pages/Projections';
import Vendors from './pages/Vendors';
import Colors from './pages/Colors';

const NAV = [
  ['/', 'Dashboard'], ['/projections', 'Presale & Projections'], ['/floorplan', 'Floor Plan'], ['/permits', 'Permits'],
  ['/membership', 'Membership & Pricing'], ['/equipment', 'Equipment'], ['/buildout', 'Build-out'],
  ['/vendors', 'Software & Vendors'], ['/colors', 'Colors & Brand'],
] as const;

function Shell({ email, signOut }: { email: string; signOut: () => void }) {
  const colors = useSectionValue('colors', DEFAULT_COLORS);
  const [first, ...rest] = (colors.gymName || 'Gym Planner').split(' ');
  return (
    <div className="app">
      <aside className="side">
        <div className="brand">{first.toUpperCase()}<small>{rest.join(' ').toUpperCase() || 'PLANNER'}</small></div>
        <nav>{NAV.map(([to, label]) => <NavLink key={to} to={to} end={to === '/'}>{label}</NavLink>)}</nav>
        <div className="who">{email}{!isLocalMode && <div><button className="ghost" style={{ color: '#8b8f98', padding: 0, marginTop: 6 }} onClick={signOut}>Sign out</button></div>}</div>
      </aside>
      <main className="main">
        {isLocalMode && <div className="banner">Local mode: Supabase isn’t connected, so changes are saved in this browser only. See README to connect the shared database.</div>}
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/floorplan" element={<FloorPlan />} />
          <Route path="/permits" element={<Permits />} />
          <Route path="/membership" element={<Membership />} />
          <Route path="/equipment" element={<Equipment />} />
          <Route path="/buildout" element={<Buildout />} />
          <Route path="/projections" element={<Projections />} />
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/colors" element={<Colors />} />
        </Routes>
      </main>
    </div>
  );
}

export function App() {
  return (
    <HashRouter>
      <AuthGate>{(email, signOut) => <Shell email={email} signOut={signOut} />}</AuthGate>
    </HashRouter>
  );
}
