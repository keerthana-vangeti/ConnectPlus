import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Award, CheckCircle2, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { apiRequest, formatDateShort } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function PassportPage() {
  const { showToast } = useAuth();
  const [passport, setPassport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/profiles/passport')
      .then(setPassport)
      .catch((err) => showToast(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen">Opening your Connect+ Passport…</div>;
  if (!passport) return null;

  const { user, stats, badges, people_met, event_stamps } = passport;

  return (
    <div className="container stack">
      {/* Identity Card */}
      <motion.section
        className="passport-card"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="row-between" style={{ marginBottom: 24 }}>
          <div className="row" style={{ gap: 16 }}>
            <span
              className="avatar avatar-lg"
              style={{ background: user.avatar_color, width: 64, height: 64, fontSize: '1.35rem', border: '2px solid rgba(255,255,255,0.3)' }}
            >
              {user.avatar_initials}
            </span>
            <div>
              <div className="row" style={{ gap: 8 }}>
                <h1 style={{ fontSize: '1.9rem' }}>{user.full_name}</h1>
                {user.is_college_verified ? (
                  <span className="chip chip-glass">
                    <ShieldCheck size={13} /> Verified Campus
                  </span>
                ) : null}
              </div>
              <p style={{ opacity: 0.8, marginTop: 4, fontSize: '0.92rem' }}>
                {user.major} · {user.year}
              </p>
            </div>
          </div>

          <div style={{ textAlign: 'right' }}>
            <div className="text-xs mono" style={{ opacity: 0.72, letterSpacing: '0.08em' }}>
              CONNECT+ PASSPORT LEVEL
            </div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700, marginTop: 4 }}>
              {stats.belonging_level}
            </div>
          </div>
        </div>

        <p style={{ opacity: 0.88, maxWidth: 640, fontSize: '0.94rem', marginBottom: 20 }}>
          {user.bio}
        </p>

        <div className="row" style={{ gap: 8 }}>
          {(user.interests || []).map((tag) => (
            <span key={tag} className="chip chip-glass">{tag}</span>
          ))}
        </div>
      </motion.section>

      {/* Stats */}
      <div className="stats-grid">
        <div className="stat-tile">
          <div className="stat-value" style={{ color: 'var(--brand)' }}>{stats.solo_events}</div>
          <div className="stat-label">Solo nights turned social</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{stats.squads_joined}</div>
          <div className="stat-label">Squads joined</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value" style={{ color: 'var(--emerald)' }}>{stats.people_met}</div>
          <div className="stat-label">New students met</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value">{stats.events_checked_in}</div>
          <div className="stat-label">Verified check-in stamps</div>
        </div>
      </div>

      <div className="two-col">
        {/* Badges */}
        <section className="card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }} className="row">
            <Award size={18} color="#6D28D9" /> Belonging Badges ({badges.length})
          </h2>
          {badges.length === 0 ? (
            <div className="card" style={{ background: 'var(--bg)', textAlign: 'center', padding: 28 }}>
              <Sparkles size={24} color="#6D28D9" style={{ marginBottom: 8 }} />
              <p className="text-sm" style={{ fontWeight: 600 }}>Your first stamp is one tap away</p>
              <p className="muted text-xs" style={{ marginTop: 4 }}>
                Use Solo-to-Squad matching on Neon Nights to earn <strong>Solo Brave</strong>.
              </p>
              <Link to="/" className="btn btn-twist btn-sm" style={{ marginTop: 14 }}>
                Find a Squad
              </Link>
            </div>
          ) : (
            <div className="stack-sm">
              {badges.map((b) => (
                <div key={b.id} className="card" style={{ background: 'var(--bg)', padding: 14 }}>
                  <div className="row-between">
                    <span className="chip chip-brand">
                      <Sparkles size={12} /> {b.badge_label}
                    </span>
                    <span className="text-xs muted">{formatDateShort(b.earned_at)}</span>
                  </div>
                  <p className="muted text-xs" style={{ marginTop: 6 }}>{b.badge_description}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* People You Met */}
        <section className="card">
          <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }} className="row">
            <Users size={18} color="#059669" /> People You Met ({people_met.length})
          </h2>
          {people_met.length === 0 ? (
            <p className="muted text-sm">Join an event squad to connect with fellow students.</p>
          ) : (
            <div className="stack-sm">
              {people_met.map((p) => (
                <div key={p.id} className="row" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
                  <span className="avatar" style={{ background: p.avatar_color }}>
                    {p.avatar_initials}
                  </span>
                  <div style={{ flex: 1 }}>
                    <strong className="text-sm">{p.full_name}</strong>
                    <div className="text-xs muted">{p.major} · {p.year}</div>
                  </div>
                  <span className="chip text-xs">{p.squad_name}</span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Event Stamp Log */}
      <section className="card">
        <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Event Stamp Log</h2>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Event</th>
                <th>Date</th>
                <th>Mode</th>
                <th>Squad</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {event_stamps.map((s) => (
                <tr key={s.event_id}>
                  <td>
                    <Link to={`/events/${s.event_id}`} style={{ fontWeight: 600 }}>
                      {s.title}
                    </Link>
                  </td>
                  <td className="text-xs muted">{formatDateShort(s.starts_at)}</td>
                  <td><span className="chip">{s.attendance_mode}</span></td>
                  <td>
                    {s.squad_code ? (
                      <span className="chip chip-dark mono">{s.squad_code}</span>
                    ) : (
                      <span className="text-xs muted">Unmatched</span>
                    )}
                  </td>
                  <td>
                    {s.checked_in ? (
                      <span className="chip chip-emerald">
                        <CheckCircle2 size={12} /> Stamped
                      </span>
                    ) : (
                      <span className="chip">{s.intention}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
