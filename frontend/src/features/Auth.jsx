import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { ChartNoAxesCombined, ShieldCheck, Wallet } from 'lucide-react';
import { Brand } from '../components/Layout.jsx';
import { Button, Field } from '../components/ui.jsx';
import { api } from '../services/api.js';
import { forms } from './forms.js';

export function AuthPage({ registerMode = false, onAuth }) {
  const kind = registerMode ? 'register' : 'login';
  const { register, handleSubmit, setError, clearErrors, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(forms[kind]),
    defaultValues: registerMode ? { name: '', email: '', password: '', confirmPassword: '' }
      : { email: '', password: '', remember: false },
  });
  async function submit(values) {
    clearErrors('root');
    try {
      await onAuth(await api('/auth/' + kind, { method: 'POST', body: values }));
    } catch (error) {
      setError('root', { message: error.message });
    }
  }

  return <main className="auth-shell">
    <section className="auth-brand">
      <Brand />
      <div className="auth-intro"><span className="auth-mark"><Wallet size={34} /></span>
        <h1>Track your money.<br />Manage your month.</h1>
        <p>See where your money goes, keep track of bills, and know what you have left to spend.</p>
        <div className="auth-benefits"><span><ChartNoAxesCombined size={18} /> Monthly insight</span><span><ShieldCheck size={18} /> Private by default</span></div>
      </div>
    </section>
    <section className="auth-main">
      <div className="auth-mobile-brand"><Brand /></div>
      <div className="auth-form">
        <h2>{registerMode ? 'Create your account' : 'Welcome back'}</h2>
        <p>{registerMode ? 'Start managing your money with Spendly.' : 'Sign in to see your wallet and monthly expenses.'}</p>
        <form className="form-stack" onSubmit={handleSubmit(submit)} noValidate>
          {registerMode && <Field label="Full name" error={errors.name?.message}><input {...register('name')} autoComplete="name" placeholder="Your full name" /></Field>}
          <Field label="Email" error={errors.email?.message}><input {...register('email')} type="email" autoComplete="email" placeholder="you@example.com" /></Field>
          <Field label="Password" error={errors.password?.message}><input {...register('password')} type="password"
            autoComplete={registerMode ? 'new-password' : 'current-password'} placeholder={registerMode ? 'At least 8 characters' : 'Your password'} /></Field>
          {registerMode ? <Field label="Confirm password" error={errors.confirmPassword?.message}>
            <input {...register('confirmPassword')} type="password" autoComplete="new-password" placeholder="Repeat your password" />
          </Field> : <label className="check"><input type="checkbox" {...register('remember')} /> Remember me</label>}
          {errors.root && <p className="form-error" role="alert">{errors.root.message}</p>}
          <Button type="submit" disabled={isSubmitting}>{isSubmitting ? 'Please wait…' : registerMode ? 'Create account' : 'Sign in'}</Button>
        </form>
        <p className="auth-switch">{registerMode ? 'Already have an account?' : 'New to Spendly?'}{' '}
          <Link to={registerMode ? '/login' : '/register'}>{registerMode ? 'Sign in' : 'Create an account'}</Link>
        </p>
      </div>
    </section>
  </main>;
}
