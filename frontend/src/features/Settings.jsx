import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { BarChart3, ChevronRight, LogOut, Pencil, Plus, Trash2, WalletCards } from 'lucide-react';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import { Button, Empty, ErrorPanel, Field, Loading, PageHeading } from '../components/ui.jsx';
import { api, useApi } from '../services/api.js';
import { icons } from '../utils/format.js';
import { forms } from './forms.js';

function PasswordForm({ notify }) {
  const { register, handleSubmit, reset, clearErrors, setError, formState: { errors, isSubmitting } } = useForm({
    defaultValues: { currentPassword: '', password: '', confirmPassword: '' }, resolver: zodResolver(forms.password),
  });
  async function submit(body) {
    clearErrors('root');
    try {
      await api('/user/password', { method: 'PATCH', body });
      reset();
      notify('Password changed');
    } catch (error) {
      setError('root', { message: error.message });
    }
  }
  return <form className="form-stack settings-form" onSubmit={handleSubmit(submit)} noValidate>
    <Field label="Current password" error={errors.currentPassword?.message}>
      <input type="password" {...register('currentPassword')} autoComplete="current-password" />
    </Field>
    <Field label="New password" error={errors.password?.message}>
      <input type="password" {...register('password')} autoComplete="new-password" />
    </Field>
    <Field label="Confirm new password" error={errors.confirmPassword?.message}>
      <input type="password" {...register('confirmPassword')} autoComplete="new-password" />
    </Field>
    {errors.root && <p className="form-error" role="alert">{errors.root.message}</p>}
    <Button kind="secondary" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Saving…' : 'Change password'}</Button>
  </form>;
}

export default function Settings() {
  const { user, setDialog, updateProfile, notify, logout, signingOut, logoutError, refreshLedger } = useOutletContext();
  const categories = useApi(['categories'], '/categories');
  const [pendingSettings, setPendingSettings] = useState(null);
  const [error, setError] = useState('');
  const { hash } = useLocation();
  useEffect(() => {
    if (hash === '#categories') document.getElementById('categories')?.scrollIntoView({ block: 'start' });
  }, [hash]);

  async function save(changes) {
    setPendingSettings(changes);
    setError('');
    try {
      updateProfile(await api('/user/settings', { method: 'PATCH', body: changes }));
      notify('Preferences saved');
      await refreshLedger();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setPendingSettings(null);
    }
  }
  return <>
    <PageHeading title="Profile & settings" detail="Manage your account, monthly preferences, and spending categories." />
    <div className="settings-links">
      <Link className="card quick-link" to="/balance"><WalletCards size={20} /> Balance history <ChevronRight size={17} /></Link>
      <Link className="card quick-link" to="/reports"><BarChart3 size={20} /> Reports <ChevronRight size={17} /></Link>
    </div>
    <div className="settings-grid">
      <section className="card"><header className="card-heading"><h2>Account</h2></header>
        <dl className="profile-details">
          <div><dt>Full name</dt><dd>{user.name}</dd></div>
          <div><dt>Email</dt><dd>{user.email}</dd></div>
          <div><dt>Currency</dt><dd>{user.settings.currency}</dd></div>
          <div><dt>Time zone</dt><dd>{user.settings.timezone}</dd></div>
        </dl>
        <header className="card-heading subheading"><h3>Change password</h3></header>
        <PasswordForm notify={notify} />
        <div className="settings-form signout">
          <Button kind="secondary" icon={LogOut} onClick={logout} disabled={signingOut}>Sign out</Button>
          {logoutError && <p className="form-error" role="alert">{logoutError}</p>}
        </div>
      </section>
      <div>
        <section className="card section-space"><header className="card-heading"><h2>Preferences</h2></header>
          <div className="preferences">
            <label className="preference"><span><strong>Carry forward balance</strong><small>Apply the previous month’s positive balance starting with this month.</small></span>
              <input type="checkbox" role="switch" checked={pendingSettings?.carryForward ?? user.settings.carryForward} disabled={pendingSettings !== null}
                onChange={(event) => save({ carryForward: event.target.checked })} />
            </label>
            <label className="preference"><span><strong>Dark theme</strong></span>
              <input type="checkbox" role="switch" checked={(pendingSettings?.theme ?? user.settings.theme) === 'dark'} disabled={pendingSettings !== null}
                onChange={(event) => save({ theme: event.target.checked ? 'dark' : 'light' })} />
            </label>
            {error && <p className="form-error" role="alert">{error}</p>}
          </div>
        </section>
        <section className="card" id="categories">
          <header className="card-heading"><h2>Categories</h2><Button kind="secondary" icon={Plus}
            onClick={() => setDialog({ kind: 'category' })}>Add category</Button></header>
          {categories.isPending ? <Loading /> : categories.isError ? <ErrorPanel error={categories.error} retry={categories.refetch} />
            : categories.data.length ? <ul className="transactions">{categories.data.map((item) => {
              const Icon = icons[item.icon] || icons.shapes;
              return <li className="transaction" key={item._id}>
                <span className="transaction-icon" style={{ color: item.color, background: item.color + '1b' }}><Icon size={18} /></span>
                <div className="transaction-info"><strong>{item.name}</strong></div>
                <div className="transaction-actions">
                  <button type="button" className="icon-button" aria-label={'Edit ' + item.name}
                    onClick={() => setDialog({ kind: 'category', item })}><Pencil size={16} /></button>
                  <button type="button" className="icon-button delete" aria-label={'Archive ' + item.name}
                    onClick={() => setDialog({ kind: 'category', item, remove: true, title: 'Archive category',
                      description: 'Archive this category? Existing entries will keep their category details.' })}><Trash2 size={16} /></button>
                </div>
              </li>;
            })}</ul> : <Empty title="No active categories" detail="Add a category to start grouping your expenses." />}
        </section>
      </div>
    </div>
  </>;
}
