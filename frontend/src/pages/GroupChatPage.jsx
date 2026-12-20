import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Edit3,
  MapPin,
  Send,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiRequest, formatDateTime, formatTime } from '../lib/api';
import { useAuth } from '../context/AuthContext';

const PULSE_META = {
  will_attend: { label: 'On my way', cls: 'chip-emerald' },
  running_late: { label: 'Running late', cls: 'chip-amber' },
  unsure: { label: 'Unsure', cls: 'chip' },
  unable_to_attend: { label: "Can't make it", cls: 'chip-danger' },
  not_set: { label: 'Not set', cls: 'chip' },
};

export default function GroupChatPage() {
  const { groupId } = useParams();
  const navigate = useNavigate();
  const { user, showToast } = useAuth();

  const [group, setGroup] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const [editingPin, setEditingPin] = useState(false);
  const [pinSpot, setPinSpot] = useState('');
  const [pinNote, setPinNote] = useState('');
  const bottomRef = useRef(null);

  const loadAll = async (silent = false) => {
    try {
      const [gData, mData] = await Promise.all([
        apiRequest(`/groups/${groupId}`),
        apiRequest(`/groups/${groupId}/messages`),
      ]);
      setGroup(gData);
      setMessages(mData || []);
      if (!silent) {
        setPinSpot(gData.meetup_spot || '');
        setPinNote(gData.meetup_note || '');
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    const timer = window.setInterval(() => loadAll(true), 4500);
    return () => window.clearInterval(timer);
  }, [groupId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const text = body.trim();
    if (!text) return;
    setSending(true);
    try {
      await apiRequest(`/groups/${groupId}/messages`, {
        method: 'POST',
        body: { body: text },
      });
      setBody('');
      await loadAll(true);
    } catch (err) {
      showToast(err.message);
    } finally {
      setSending(false);
    }
  };

  const handlePulse = async (intention) => {
    if (!group?.event?.id) return;
    try {
      await apiRequest(`/events/${group.event.id}/attendance`, {
        method: 'PATCH',
        body: { intention },
      });
      showToast('Live Squad Pulse updated!');
      loadAll(true);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleSavePin = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/groups/${groupId}/meetup`, {
        method: 'PATCH',
        body: { meetup_spot: pinSpot, meetup_note: pinNote },
      });
      setEditingPin(false);
      showToast('Meetup Pin updated for everyone!');
      loadAll(true);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleLeave = async () => {
    try {
      await apiRequest(`/groups/${groupId}/leave`, { method: 'POST' });
      showToast('Left squad');
      navigate(group?.event ? `/events/${group.event.id}` : '/');
    } catch (err) {
      showToast(err.message);
    }
  };

  if (loading) return <div className="loading-screen">Opening squad room…</div>;
  if (error) {
    return (
      <div className="container">
        <div className="card" style={{ maxWidth: 520, margin: '40px auto', textAlign: 'center' }}>
          <ShieldCheck size={34} color="#6D28D9" style={{ marginBottom: 10 }} />
          <h2>Members-Only Squad Room</h2>
          <p className="muted text-sm" style={{ marginTop: 8 }}>{error}</p>
          <Link to="/" className="btn btn-primary btn-sm" style={{ marginTop: 18 }}>
            Back to Events
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row-between" style={{ marginBottom: 16 }}>
        <Link to={`/events/${group.event?.id}`} className="btn btn-ghost btn-sm">
          <ArrowLeft size={15} /> Back to {group.event?.title}
        </Link>
        <div className="row">
          <span className="chip chip-emerald">
            <ShieldCheck size={13} /> Members-only squad chat
          </span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={handleLeave}>
            Leave squad
          </button>
        </div>
      </div>

      <div className="chat-layout">
        {/* LEFT RAIL: Meetup Pin + Live Squad Pulse + Members */}
        <div className="stack">
          <section className="card" style={{ background: 'linear-gradient(155deg, #1b1133 0%, #3b1d7a 100%)', color: '#fff' }}>
            <div className="row-between">
              <span className="chip chip-glass">
                <MapPin size={13} /> Meetup Pin
              </span>
              <span className="chip chip-glass mono">{group.squad_code}</span>
            </div>

            {!editingPin ? (
              <>
                <h2 style={{ fontSize: '1.25rem', marginTop: 14 }}>{group.meetup_spot}</h2>
                <div className="text-xs" style={{ opacity: 0.82, marginTop: 4 }}>
                  {group.meetup_time ? formatDateTime(group.meetup_time) : '30 mins before event'}
                </div>
                {group.meetup_note ? (
                  <p className="text-sm" style={{ marginTop: 10, opacity: 0.92, lineHeight: 1.45 }}>
                    “{group.meetup_note}”
                  </p>
                ) : null}
                <button
                  type="button"
                  className="btn chip-glass btn-sm"
                  style={{ marginTop: 14, borderRadius: 999 }}
                  onClick={() => setEditingPin(true)}
                >
                  <Edit3 size={13} /> Edit Meetup Pin
                </button>
              </>
            ) : (
              <form onSubmit={handleSavePin} className="stack-sm" style={{ marginTop: 14 }}>
                <input
                  className="input"
                  value={pinSpot}
                  onChange={(e) => setPinSpot(e.target.value)}
                  placeholder="Exact spot…"
                  required
                />
                <input
                  className="input"
                  value={pinNote}
                  onChange={(e) => setPinNote(e.target.value)}
                  placeholder="What to look for (e.g. purple bag)…"
                />
                <div className="row">
                  <button type="submit" className="btn btn-emerald btn-sm">
                    <Check size={14} /> Save Pin
                  </button>
                  <button
                    type="button"
                    className="btn chip-glass btn-sm"
                    style={{ borderRadius: 999 }}
                    onClick={() => setEditingPin(false)}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Live Squad Pulse */}
          <section className="card">
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h3 style={{ fontSize: '1.05rem' }} className="row">
                <Users size={16} /> Who’s Actually Coming?
              </h3>
              <span className="text-xs muted">{group.member_count}/{group.max_capacity}</span>
            </div>

            <div className="stack-sm">
              {group.members.map((m) => {
                const badge = PULSE_META[m.intention] || PULSE_META.not_set;
                return (
                  <div key={m.id} className="row-between" style={{ padding: '6px 0' }}>
                    <div className="row" style={{ gap: 10 }}>
                      <span className="avatar" style={{ background: m.avatar_color }}>
                        {m.avatar_initials}
                      </span>
                      <div>
                        <div className="text-sm" style={{ fontWeight: 600 }}>
                          {m.full_name}{m.id === user?.id ? ' (You)' : ''}
                        </div>
                        <div className="text-xs muted">{m.major} · {m.year}</div>
                      </div>
                    </div>
                    <span className={`chip ${badge.cls}`} style={{ fontSize: '0.7rem' }}>
                      {m.checked_in ? 'Checked in ✓' : badge.label}
                    </span>
                  </div>
                );
              })}
            </div>

            <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
              <span className="text-xs muted" style={{ fontWeight: 700, display: 'block', marginBottom: 6 }}>
                Update your Live Pulse:
              </span>
              <div className="row" style={{ gap: 6 }}>
                <button type="button" className="filter-pill" onClick={() => handlePulse('will_attend')}>
                  On my way
                </button>
                <button type="button" className="filter-pill" onClick={() => handlePulse('running_late')}>
                  Running late
                </button>
                <button type="button" className="filter-pill" onClick={() => handlePulse('unsure')}>
                  Unsure
                </button>
              </div>
            </div>
          </section>

          {group.keep_crew_next_event ? (
            <section className="card" style={{ background: 'var(--brand-soft)', borderColor: 'rgba(109,40,217,0.22)' }}>
              <span className="chip chip-brand" style={{ marginBottom: 6 }}>
                <Sparkles size={12} /> Keep the Crew Together
              </span>
              <p className="text-sm" style={{ fontWeight: 700 }}>{group.keep_crew_next_event.title}</p>
              <p className="text-xs muted" style={{ marginTop: 3 }}>
                {formatDateTime(group.keep_crew_next_event.starts_at)} · {group.keep_crew_next_event.venue}
              </p>
              <Link
                to={`/events/${group.keep_crew_next_event.id}`}
                className="btn btn-primary btn-sm"
                style={{ marginTop: 10 }}
              >
                Invite Squad Next <ArrowRight size={14} />
              </Link>
            </section>
          ) : null}
        </div>

        {/* RIGHT: Members-Only Squad Chat */}
        <section className="card chat-panel">
          <div className="chat-header row-between">
            <div>
              <h2 style={{ fontSize: '1.2rem' }}>{group.name}</h2>
              <p className="text-xs muted">{group.description}</p>
            </div>
            <span className="chip chip-brand mono">{group.squad_code}</span>
          </div>

          <div className="chat-messages">
            {messages.map((m) => {
              if (m.is_system_icebreaker) {
                return (
                  <div key={m.id} className="msg-system">
                    <Sparkles size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                    {m.body}
                  </div>
                );
              }
              const mine = m.sender_id === user?.id;
              return (
                <div key={m.id} className={`msg-row ${mine ? 'mine' : ''}`}>
                  {!mine ? (
                    <span className="avatar avatar-sm" style={{ background: m.sender_color }}>
                      {m.sender_initials}
                    </span>
                  ) : null}
                  <div>
                    <div
                      className="text-xs muted"
                      style={{ marginBottom: 3, textAlign: mine ? 'right' : 'left' }}
                    >
                      {mine ? 'You' : m.sender_name} · {formatTime(m.created_at)}
                    </div>
                    <div className="msg-bubble">{m.body}</div>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          <form className="chat-input-bar" onSubmit={handleSend}>
            <input
              className="input"
              placeholder="Say hi, pick a song, or confirm your meetup spot…"
              value={body}
              onChange={(e) => setBody(e.target.value)}
            />
            <button type="submit" className="btn btn-twist" disabled={sending || !body.trim()}>
              <Send size={16} /> Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
