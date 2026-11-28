import { FormEvent, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, ShieldCheck, WalletCards } from 'lucide-react';
import Notice from '../components/Notice';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const { user, login, signup } = useAuth();
  const location = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === 'signup';
  const redirect = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname || '/';

  if (user) return <Navigate to={redirect} replace />;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError('');
    if (isSignup && password !== confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      if (isSignup) await signup(name, email, password);
      else await login(email, password);
    } catch (caught) {
      setError(getErrorMessage(caught));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-decoration auth-decoration-one" />
      <div className="auth-decoration auth-decoration-two" />
      <header className="auth-topbar">
        <Link to="/login" className="brand auth-brand"><span className="brand-mark"><WalletCards size={21} /></span><span>split<span className="brand-light">smart</span></span></Link>
        <span className="auth-topbar-note"><ShieldCheck size={15} /> Private and secure</span>
      </header>
      <div className="auth-content">
        <section className="auth-card">
          <div className="auth-card-mark"><WalletCards size={22} /></div>
          <span className="eyebrow">{isSignup ? 'START SPLITTING SMARTER' : 'WELCOME BACK'}</span>
          <h1>{isSignup ? 'Create your account' : 'Sign in to SplitSmart'}</h1>
          <p className="auth-subtitle">{isSignup ? 'One account for all your shared expenses.' : 'Your groups and balances are right where you left them.'}</p>
          <Notice message={error} />
          <form onSubmit={(event) => void submit(event)} className="auth-form">
            {isSignup && <label className="field-label">Your name<input className="input" autoComplete="name" required minLength={2} maxLength={80} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex Morgan" /></label>}
            <label className="field-label">Email address<input className="input" type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
            <label className="field-label">Password<div className="password-input"><input className="input" type={showPassword ? 'text' : 'password'} autoComplete={isSignup ? 'new-password' : 'current-password'} required minLength={8} maxLength={72} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isSignup ? 'At least 8 characters' : 'Enter your password'} /><button type="button" className="password-toggle" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            {isSignup && <label className="field-label">Confirm password<input className="input" type={showPassword ? 'text' : 'password'} autoComplete="new-password" required minLength={8} maxLength={72} value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Type your password again" />{password && confirmPassword && password !== confirmPassword && <small className="field-error">Passwords don’t match.</small>}</label>}
            <button className="button button-primary auth-submit" disabled={submitting}>{submitting ? 'Please wait…' : isSignup ? 'Create account' : 'Sign in'}<ArrowRight size={16} /></button>
          </form>
          <div className="auth-switch">{isSignup ? 'Already have an account?' : 'New to SplitSmart?'} <Link to={isSignup ? '/login' : '/signup'}>{isSignup ? 'Sign in' : 'Create an account'}</Link></div>
          <div className="auth-security"><ShieldCheck size={15} /><span>Your password is encrypted and never stored as plain text.</span></div>
        </section>
        <aside className="auth-promo">
          <div className="promo-orbit orbit-one" /><div className="promo-orbit orbit-two" />
          <div className="promo-content"><span className="promo-tag">LESS SETTLING. MORE LIVING.</span><h2>Good times are better when the math is handled.</h2><p>Keep shared expenses fair, transparent, and stress-free.</p><div className="promo-feature"><span><ShieldCheck size={17} /></span><div><strong>Your groups, all in one place</strong><small>Sign in securely and pick up where you left off.</small></div></div></div>
          <span className="promo-footer">SPLITSMART · EXPENSES MADE SIMPLE</span>
        </aside>
      </div>
      <footer className="auth-footer">SplitSmart · Expense splitting, made simple</footer>
    </main>
  );
}
