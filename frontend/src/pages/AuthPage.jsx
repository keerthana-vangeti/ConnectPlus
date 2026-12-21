import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { ConnectIntro } from '../components/ConnectExperience';

export default function AuthPage() {
  const { login, signup, showToast } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [demoAccounts, setDemoAccounts] = useState([]);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('aarav@campus.edu');
  const [password, setPassword] = useState('password123');
  const [major, setMajor] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    apiRequest('/auth/demo-accounts')
      .then((d) => {
        setDemoAccounts(d.accounts || []);
        setError('');
      })
      .catch((err) => setError(err.message));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const u = await login(email, password);
        showToast(`Welcome back, ${u.full_name.split(' ')[0]}!`);
        navigate(u.role === 'organizer' ? '/organizer' : '/');
      } else {
        const u = await signup({
          full_name: fullName,
          email,
          password,
          major: major || 'Campus Student',
        });
        showToast(`Account created — verified role: ${u.role}`);
        navigate('/');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const quickLogin = async (acc) => {
    setSubmitting(true);
    setError('');
    try {
      const u = await login(acc.email, 'password123');
      showToast(`Signed in as ${u.full_name}`);
      navigate(u.role === 'organizer' ? '/organizer' : '/');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <ConnectIntro />
      <section className="auth-hero">
        <div className="auth-orb auth-orb-1" />
        <div className="auth-orb auth-orb-2" />
        <div className="row" style={{ gap: 12, position: 'relative', zIndex: 2 }}>
          <span className="brand-mark" style={{ width: 42, height: 42, fontSize: '1rem' }}>
            C+
          </span>
          <div>
            <strong style={{ fontSize: '1.25rem', fontFamily: 'var(--font-display)' }}>
              Connect+
            </strong>
            <div style={{ fontSize: '0.78rem', opacity: 0.72 }}>Campus Belonging Engine</div>
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          style={{ maxWidth: 480, position: 'relative', zIndex: 2 }}
        >
          <span className="chip chip-glass" style={{ marginBottom: 16 }}>
            <Sparkles size={13} /> Challenge 03 · From Discovery to Belonging
          </span>
          <h1 style={{ fontSize: 'clamp(2.2rem, 4vw, 3.2rem)', lineHeight: 1.05 }}>
            Never miss a concert just because you’re going solo.
          </h1>
          <p style={{ marginTop: 18, fontSize: '1rem', lineHeight: 1.6, opacity: 0.85 }}>
            Turn strangers walking in alone into real campus squads with 3-tap vibe matching,
            Meetup Pins, automatic First Icebreakers, Live Squad Pulse, and your Connect+ Passport.
          </p>
        </motion.div>

        <div className="row" style={{ gap: 18, fontSize: '0.84rem', opacity: 0.82, position: 'relative', zIndex: 2 }}>
          <span className="row" style={{ gap: 6 }}>
            <Users size={15} /> Event-scoped squads (no cold DMs)
          </span>
          <span className="row" style={{ gap: 6 }}>
            <ShieldCheck size={15} /> Server-verified student roles
          </span>
        </div>
      </section>

      <section className="auth-form-side">
        <div className="auth-card stack">
          <div>
            <h2 style={{ fontSize: '1.75rem' }}>
              {mode === 'login' ? 'Sign in to Connect+' : 'Create a student account'}
            </h2>
            <p className="muted text-sm" style={{ marginTop: 6 }}>
              {mode === 'login'
                ? 'Jump straight in with a demo persona or your credentials.'
                : 'Public signup always assigns the student role server-side.'}
            </p>
          </div>

          <div className="row" style={{ background: 'var(--surface-subtle)', padding: 4, borderRadius: 999 }}>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'login' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
              onClick={() => setMode('login')}
            >
              Log in
            </button>
            <button
              type="button"
              className={`btn btn-sm ${mode === 'signup' ? 'btn-primary' : 'btn-ghost'}`}
              style={{ flex: 1 }}
              onClick={() => setMode('signup')}
            >
              Sign up
            </button>
          </div>

          <form className="stack-sm" onSubmit={handleSubmit}>
            {mode === 'signup' ? (
              <>
                <div>
                  <label className="field-label">Full name</label>
                  <input
                    className="input"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Jordan Lee"
                  />
                </div>
                <div>
                  <label className="field-label">Major / Department</label>
                  <input
                    className="input"
                    value={major}
                    onChange={(e) => setMajor(e.target.value)}
                    placeholder="e.g. Design, CS, Economics"
                  />
                </div>
              </>
            ) : null}

            <div>
              <label className="field-label">Campus email</label>
              <input
                className="input"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@campus.edu"
              />
            </div>

            <div>
              <label className="field-label">Password</label>
              <input
                className="input"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {error ? <div className="alert-banner alert-danger text-sm">{error}</div> : null}

            <button type="submit" className="btn btn-twist btn-lg" disabled={submitting} style={{ marginTop: 6 }}>
              {submitting ? 'Please wait…' : mode === 'login' ? 'Continue' : 'Join as Student'}
              <ArrowRight size={16} />
            </button>
          </form>

          {mode === 'login' && demoAccounts.length > 0 ? (
            <div className="stack-sm" style={{ marginTop: 10 }}>
              <div className="text-xs muted" style={{ fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                One-Click Demo Personas (Password: password123)
              </div>
              {demoAccounts.map((acc) => (
                <button
                  type="button"
                  key={acc.email}
                  className="demo-account-btn"
                  onClick={() => quickLogin(acc)}
                  disabled={submitting}
                >
                  <span className="avatar" style={{ background: acc.avatar_color }}>
                    {acc.avatar_initials}
                  </span>
                  <div style={{ flex: 1 }}>
                    <div className="row" style={{ gap: 6 }}>
                      <strong className="text-sm">{acc.full_name}</strong>
                      <span className={`chip ${acc.role === 'organizer' ? 'chip-dark' : 'chip-brand'}`}>
                        {acc.role}
                      </span>
                    </div>
                    <div className="text-xs muted">{acc.demo_story || acc.email}</div>
                  </div>
                  <ArrowRight size={15} color="#5a5768" />
                </button>
              ))}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
