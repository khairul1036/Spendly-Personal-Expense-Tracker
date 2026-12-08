import { lazy, Suspense, useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Navigate, Outlet, Route, Routes, useNavigate } from 'react-router-dom';
import { CheckCircle2, X } from 'lucide-react';
import { Button, ErrorPanel, Loading } from './components/ui.jsx';
import { Layout } from './components/Layout.jsx';
import { LedgerDialog } from './features/LedgerDialog.jsx';
import { AuthPage } from './features/Auth.jsx';
import { api, useApi } from './services/api.js';
import { today } from './utils/format.js';

const Dashboard = lazy(() => import('./features/Dashboard.jsx'));
const Expenses = lazy(() => import('./features/Expenses.jsx'));
const Fixed = lazy(() => import('./features/Fixed.jsx'));
const Reports = lazy(() => import('./features/Reports.jsx'));
const Settings = lazy(() => import('./features/Settings.jsx'));

export default function App() {
  const client = useQueryClient();
  const navigate = useNavigate();
  const session = useApi(['session'], '/auth/me', { retry: false });
  const user = session.error?.status === 401 ? null : session.data;
  const [month, setMonth] = useState(() => today().slice(0, 7));
  const [dialog, setDialog] = useState(null);
  const [notice, setNotice] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  useEffect(() => {
    document.documentElement.dataset.theme = user?.settings.theme || 'light';
  }, [user?.settings.theme]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 3800);
    return () => clearTimeout(timer);
  }, [notice]);

  async function refreshLedger() {
    await client.invalidateQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
  }
  async function authenticate(profile) {
    await client.cancelQueries();
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
    client.setQueryData(['session'], profile);
    setMonth(today().slice(0, 7));
    navigate('/', { replace: true });
  }
  async function logout() {
    setSigningOut(true);
    setLogoutError('');
    try {
      await api('/auth/logout', { method: 'POST' });
      await client.cancelQueries();
      client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
      client.setQueryData(['session'], null);
      setDialog(null);
      setNotice('');
      navigate('/login', { replace: true });
    } catch (error) {
      setLogoutError(error.message);
    } finally {
      setSigningOut(false);
    }
  }
  const context = {
    user, month, setMonth, setDialog, refreshLedger, notify: setNotice, logout, signingOut, logoutError,
    updateProfile: (profile) => client.setQueryData(['session'], profile),
  };

  if (session.isPending) return <main className="initial"><Loading /></main>;
  if (session.isError && session.error.status !== 401) {
    return <main className="initial"><ErrorPanel error={session.error} retry={session.refetch} /></main>;
  }

  return <>
    <Suspense fallback={<main className="initial"><Loading /></main>}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <AuthPage key="login" onAuth={authenticate} />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <AuthPage key="register" registerMode onAuth={authenticate} />} />
        <Route element={user ? <Layout context={context}><Outlet context={context} /></Layout> : <Navigate to="/login" replace />}>
          <Route index element={<Dashboard />} />
          <Route path="/expenses" element={<Expenses />} />
          <Route path="/balance" element={<Expenses key="balance" balance />} />
          <Route path="/fixed-expenses" element={<Fixed />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </Suspense>
    {user && dialog && <LedgerDialog key={dialog.kind + (dialog.item?._id || '')} dialog={dialog}
      month={month} close={() => setDialog(null)} onSaved={async (message) => {
        setDialog(null);
        setNotice(message);
        await refreshLedger();
      }} />}
    {notice && <div className="toast" role="status"><CheckCircle2 size={20} /><span>{notice}</span>
      <Button kind="ghost" aria-label="Dismiss notification" icon={X} onClick={() => setNotice('')} />
    </div>}
  </>;
}
