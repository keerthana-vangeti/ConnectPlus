import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  CalendarPlus,
  CheckCircle2,
  MapPin,
  Sparkles,
} from 'lucide-react';
import { apiRequest, formatDateTime, getIcsUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export default function SchedulePage() {
  const { showToast } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/calendar/schedule')
      .then(setData)
      .catch((err) => showToast(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading-screen">Loading your schedule…</div>;

  const events = data?.events || [];
  const overlaps = data?.overlaps || [];
  const reminders = data?.reminders || [];

  return (
    <div className="container stack">
      <div className="row-between">
        <div>
          <h1 style={{ fontSize: '2rem' }}>Schedule & Smart Reminders</h1>
          <p className="muted text-sm" style={{ marginTop: 4 }}>
            Track registered events, Meetup Pin countdowns, overlaps, and 1-click calendar exports.
          </p>
        </div>
        <span className={`chip ${data?.google_calendar_configured ? 'chip-emerald' : 'chip-brand'}`}>
          <Calendar size={13} />
          {data?.google_calendar_configured ? 'Google Calendar Connected' : '1-Click .ics Export Active'}
        </span>
      </div>

      {overlaps.length > 0 ? (
        <div className="alert-banner alert-amber">
          <span className="row">
            <AlertTriangle size={18} />
            <strong>Schedule overlap detected:</strong>
            {overlaps.map((o) => o.message).join(' · ')}
          </span>
          <span className="text-xs">Update your Live Pulse so your squad knows.</span>
        </div>
      ) : null}

      {reminders.length > 0 ? (
        <section className="card">
          <h2 style={{ fontSize: '1.12rem', marginBottom: 12 }} className="row">
            <Bell size={17} color="#6D28D9" /> Smart Pre-Event Reminders
          </h2>
          <div className="stack-sm">
            {reminders.map((r) => (
              <div
                key={r.event_id}
                className={`alert-banner ${r.priority === 'action' ? 'alert-amber' : 'alert-emerald'}`}
              >
                <span className="text-sm">{r.message}</span>
                <Link to={`/events/${r.event_id}`} className="btn btn-secondary btn-sm">
                  Open <ArrowRight size={13} />
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null}

      <section className="card">
        <h2 style={{ fontSize: '1.2rem', marginBottom: 14 }}>Your Registered Events ({events.length})</h2>
        {events.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36 }}>
            <p className="muted">You haven’t registered for any events yet.</p>
            <Link to="/" className="btn btn-twist btn-sm" style={{ marginTop: 14 }}>
              <Sparkles size={14} /> Discover Events
            </Link>
          </div>
        ) : (
          <div className="stack-sm">
            {events.map((evt) => (
              <div
                key={evt.event_id}
                className="card"
                style={{ background: 'var(--bg)', padding: 16 }}
              >
                <div className="row-between">
                  <div>
                    <div className="row" style={{ gap: 8 }}>
                      <Link to={`/events/${evt.event_id}`}>
                        <strong>{evt.title}</strong>
                      </Link>
                      <span className="chip">{evt.category}</span>
                      {evt.checked_in ? (
                        <span className="chip chip-emerald">
                          <CheckCircle2 size={12} /> Checked in
                        </span>
                      ) : evt.is_post_event ? (
                        <span className="chip chip-dark">Completed</span>
                      ) : null}
                    </div>
                    <div className="row text-xs muted" style={{ marginTop: 6, gap: 14 }}>
                      <span>{formatDateTime(evt.starts_at)}</span>
                      <span className="row" style={{ gap: 4 }}>
                        <MapPin size={12} /> {evt.venue}
                      </span>
                    </div>
                  </div>

                  <div className="row">
                    {evt.squad ? (
                      <Link to={`/groups/${evt.squad.id}`} className="btn btn-emerald btn-sm">
                        {evt.squad.name} ({evt.squad.squad_code})
                      </Link>
                    ) : !evt.is_post_event ? (
                      <Link to={`/events/${evt.event_id}`} className="btn btn-twist btn-sm">
                        Match Squad
                      </Link>
                    ) : null}
                    <a href={getIcsUrl(evt.event_id)} className="btn btn-secondary btn-sm">
                      <CalendarPlus size={14} /> .ics
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
