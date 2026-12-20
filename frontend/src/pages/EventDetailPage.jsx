import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarPlus,
  Camera,
  CheckCircle2,
  Gamepad2,
  MapPin,
  MessageSquare,
  Plus,
  Sparkles,
  Star,
  Users,
} from 'lucide-react';
import { apiRequest, formatDateShort, formatDateTime, formatTime, getIcsUrl } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import SoloMatchModal from '../components/SoloMatchModal';
import ImageDropzone from '../components/ImageDropzone';

const INTENTION_OPTIONS = [
  { id: 'will_attend', label: 'Going' },
  { id: 'running_late', label: 'Running late' },
  { id: 'unsure', label: 'Unsure' },
  { id: 'unable_to_attend', label: "Can't make it" },
];

export default function EventDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useAuth();

  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [matchOpen, setMatchOpen] = useState(false);
  const [showCreateSquad, setShowCreateSquad] = useState(false);
  const [newSquadName, setNewSquadName] = useState('');
  const [newSquadSpot, setNewSquadSpot] = useState('');
  const [newSquadCap, setNewSquadCap] = useState(5);

  const [rating, setRating] = useState(5);
  const [belongingScore, setBelongingScore] = useState(5);
  const [comment, setComment] = useState('');
  const [memoryUrl, setMemoryUrl] = useState('');
  const [memoryCaption, setMemoryCaption] = useState('');

  const load = async () => {
    try {
      const data = await apiRequest(`/events/${id}`);
      setEvent(data);
      setNewSquadSpot(data.default_meetup_spot || '');
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [id]);

  const handleRegister = async (mode) => {
    try {
      await apiRequest(`/events/${id}/register`, {
        method: 'POST',
        body: { attendance_mode: mode },
      });
      showToast(mode === 'solo' ? 'Registered solo — ready to match your squad!' : 'Registered with friends!');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleIntention = async (intention) => {
    try {
      await apiRequest(`/events/${id}/attendance`, {
        method: 'PATCH',
        body: { intention },
      });
      showToast('Live Squad Pulse updated');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleJoinSquad = async (groupId) => {
    try {
      await apiRequest(`/groups/${groupId}/join`, { method: 'POST' });
      showToast('Joined squad!');
      navigate(`/groups/${groupId}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreateSquad = async (e) => {
    e.preventDefault();
    try {
      const grp = await apiRequest(`/events/${id}/groups`, {
        method: 'POST',
        body: {
          name: newSquadName,
          meetup_spot: newSquadSpot,
          max_capacity: Number(newSquadCap),
        },
      });
      showToast(`Created squad ${grp.squad_code}!`);
      setShowCreateSquad(false);
      setNewSquadName('');
      navigate(`/groups/${grp.id}`);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleJoinGame = async (gameId) => {
    try {
      await apiRequest(`/games/${gameId}/join`, { method: 'POST', body: {} });
      showToast('Joined icebreaker!');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleFeedback = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/events/${id}/feedback`, {
        method: 'POST',
        body: { rating, belonging_score: belongingScore, comment },
      });
      setComment('');
      showToast('Thanks — your belonging reflection was saved!');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleMemory = async (e) => {
    e.preventDefault();
    if (!memoryUrl) {
      showToast('Please choose an image file first.');
      return;
    }
    try {
      await apiRequest(`/events/${id}/memories`, {
        method: 'POST',
        body: { photo_url: memoryUrl, caption: memoryCaption },
      });
      setMemoryUrl('');
      setMemoryCaption('');
      showToast('Added to Memory Capsule!');
      load();
    } catch (err) {
      showToast(err.message);
    }
  };

  if (loading) return <div className="loading-screen">Loading event…</div>;
  if (!event) return <div className="container card">Event not found.</div>;

  const vibe = event.vibe_summary || {};

  return (
    <div className="container">
      <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}>
        <ArrowLeft size={15} /> Back to Discover
      </Link>

      {/* Hero */}
      <section className="detail-hero">
        <div className="detail-hero-bg" style={{ backgroundImage: `url(${event.banner_url})` }} />
        <div className="detail-hero-overlay" />

        <div className="row" style={{ marginBottom: 14 }}>
          <span className="chip chip-glass">{event.category}</span>
          <span className="chip chip-glass">{event.match_score}% match for you</span>
          {event.is_post_event ? <span className="chip chip-dark">Post-Event Capsule</span> : null}
        </div>

        <h1 style={{ fontSize: 'clamp(1.9rem, 3.5vw, 2.7rem)', lineHeight: 1.08 }}>{event.title}</h1>
        <p style={{ marginTop: 10, maxWidth: 680, opacity: 0.9, fontSize: '1rem', lineHeight: 1.55 }}>
          {event.description}
        </p>

        <div className="row" style={{ marginTop: 18, fontSize: '0.88rem', opacity: 0.92, gap: 18 }}>
          <span className="row" style={{ gap: 6 }}>
            <Calendar size={16} /> {formatDateTime(event.starts_at)} – {formatTime(event.ends_at)}
          </span>
          <span className="row" style={{ gap: 6 }}>
            <MapPin size={16} /> {event.venue}
          </span>
          <span className="row" style={{ gap: 6 }}>
            <Users size={16} /> {vibe.total_registered || 0} / {event.capacity} registered
          </span>
        </div>

        <div className="row" style={{ marginTop: 22 }}>
          {!event.is_post_event ? (
            <>
              <button type="button" className="btn btn-twist btn-lg" onClick={() => setMatchOpen(true)}>
                <Sparkles size={17} /> {event.my_group ? 'View / Rematch Squad' : "I'm Going Solo — Match Me"}
              </button>
              {event.my_group ? (
                <Link to={`/groups/${event.my_group.id}`} className="btn btn-emerald btn-lg">
                  <MessageSquare size={16} /> Open {event.my_group.name}
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn chip-glass btn-lg"
                  style={{ borderRadius: 999 }}
                  onClick={() => handleRegister(event.my_registration ? 'with_friends' : 'solo')}
                >
                  {event.my_registration ? 'Registered ✓' : 'Register Solo'}
                </button>
              )}
              <a
                href={getIcsUrl(event.id)}
                className="btn chip-glass btn-sm"
                style={{ borderRadius: 999, padding: '11px 16px' }}
              >
                <CalendarPlus size={15} /> Add .ics Calendar
              </a>
            </>
          ) : null}
        </div>
      </section>

      <div className="two-col">
        {/* LEFT COLUMN */}
        <div className="stack">
          {/* Same Vibe, No Names Yet */}
          <section className="card">
            <div className="row-between" style={{ marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.2rem' }}>Same Vibe, No Names Yet</h2>
              <span className="chip chip-brand">Privacy-First Preview</span>
            </div>
            <p className="muted text-sm" style={{ marginBottom: 16 }}>
              See who matches your energy before putting your name out there. Full squad profiles
              unlock once you join a squad.
            </p>
            <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(3, minmax(0, 1fr))' }}>
              <div className="stat-tile" style={{ background: 'var(--bg)' }}>
                <div className="stat-value" style={{ color: 'var(--brand)' }}>{vibe.solo_count || 0}</div>
                <div className="stat-label">Going solo</div>
              </div>
              <div className="stat-tile" style={{ background: 'var(--bg)' }}>
                <div className="stat-value">{vibe.shared_interest_count || 0}</div>
                <div className="stat-label">Share your interests</div>
              </div>
              <div className="stat-tile" style={{ background: 'var(--bg)' }}>
                <div className="stat-value" style={{ color: 'var(--emerald)' }}>{vibe.open_squads || 0}</div>
                <div className="stat-label">Open squads</div>
              </div>
            </div>
          </section>

          {/* Squads */}
          <section className="card">
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.2rem' }}>Event Squads ({event.groups.length})</h2>
                <p className="muted text-xs" style={{ marginTop: 2 }}>
                  Event-scoped groups only — no 1:1 DMs. Atomic seat capacity prevents overbooking.
                </p>
              </div>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setShowCreateSquad((v) => !v)}
              >
                <Plus size={14} /> Create Squad
              </button>
            </div>

            {showCreateSquad ? (
              <form
                onSubmit={handleCreateSquad}
                className="card"
                style={{ background: 'var(--bg)', marginBottom: 16 }}
              >
                <div className="stack-sm">
                  <div>
                    <label className="field-label">Squad name</label>
                    <input
                      className="input"
                      required
                      placeholder="e.g. Front-Row Synth Fans"
                      value={newSquadName}
                      onChange={(e) => setNewSquadName(e.target.value)}
                    />
                  </div>
                  <div className="row" style={{ alignItems: 'flex-end' }}>
                    <div style={{ flex: 2 }}>
                      <label className="field-label">Meetup Pin spot</label>
                      <input
                        className="input"
                        value={newSquadSpot}
                        onChange={(e) => setNewSquadSpot(e.target.value)}
                      />
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="field-label">Max size</label>
                      <input
                        className="input"
                        type="number"
                        min={2}
                        max={12}
                        value={newSquadCap}
                        onChange={(e) => setNewSquadCap(e.target.value)}
                      />
                    </div>
                  </div>
                  <button type="submit" className="btn btn-primary btn-sm">
                    Create Squad & Auto-Post Icebreaker
                  </button>
                </div>
              </form>
            ) : null}

            <div className="stack-sm">
              {event.groups.map((grp) => {
                const pct = Math.round((grp.member_count / grp.max_capacity) * 100);
                return (
                  <div
                    key={grp.id}
                    className="card"
                    style={{ background: 'var(--bg)', padding: 16 }}
                  >
                    <div className="row-between">
                      <div className="row" style={{ gap: 8 }}>
                        <strong>{grp.name}</strong>
                        <span className="chip chip-dark mono" style={{ fontSize: '0.7rem' }}>
                          {grp.squad_code}
                        </span>
                        <span className="chip chip-brand" style={{ fontSize: '0.7rem' }}>
                          {grp.compatibility_score}% vibe match
                        </span>
                      </div>
                      <span className="text-xs muted" style={{ fontWeight: 600 }}>
                        {grp.member_count}/{grp.max_capacity} seats
                      </span>
                    </div>

                    <p className="muted text-sm" style={{ marginTop: 6 }}>{grp.description}</p>

                    <div className="row text-xs muted" style={{ marginTop: 8 }}>
                      <MapPin size={13} /> Meetup Pin: <strong>{grp.meetup_spot}</strong>
                    </div>

                    <div className="progress-track" style={{ marginTop: 10 }}>
                      <div className="progress-fill" style={{ width: `${pct}%` }} />
                    </div>

                    <div className="row-between" style={{ marginTop: 12 }}>
                      <div className="avatar-stack">
                        {(grp.members_preview || []).map((m) => (
                          <span
                            key={m.id}
                            className="avatar avatar-sm"
                            style={{ background: m.avatar_color }}
                            title={m.full_name}
                          >
                            {m.avatar_initials}
                          </span>
                        ))}
                      </div>

                      {grp.is_member ? (
                        <Link to={`/groups/${grp.id}`} className="btn btn-emerald btn-sm">
                          Open Squad Chat <ArrowRight size={14} />
                        </Link>
                      ) : grp.seats_left > 0 ? (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleJoinSquad(grp.id)}
                        >
                          Join ({grp.seats_left} left)
                        </button>
                      ) : (
                        <span className="chip chip-danger">Full</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Memory Capsule */}
          <section className="card">
            <div className="row-between" style={{ marginBottom: 14 }}>
              <h2 style={{ fontSize: '1.2rem' }} className="row">
                <Camera size={18} /> Memory Capsule ({event.memories.length})
              </h2>
            </div>

            {event.memories.length > 0 ? (
              <div className="memory-grid" style={{ marginBottom: 16 }}>
                {event.memories.map((m) => (
                  <div key={m.id} className="memory-card">
                    <img src={m.photo_url} alt={m.caption || 'Event memory'} />
                    <div style={{ padding: 10 }}>
                      <div className="text-xs" style={{ fontWeight: 600 }}>{m.author_name}</div>
                      <p className="muted text-xs" style={{ marginTop: 3 }}>{m.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted text-sm" style={{ marginBottom: 14 }}>
                Drop the first candid snapshot from this event!
              </p>
            )}

            <form onSubmit={handleMemory} className="stack-sm">
              <ImageDropzone
                value={memoryUrl}
                onChange={setMemoryUrl}
                label="Attach photo from your files"
                hint="Click to browse or drag & drop PNG, JPG, WebP, or GIF"
              />
              <div className="row" style={{ alignItems: 'flex-end' }}>
                <div style={{ flex: 1 }}>
                  <label className="field-label">Caption</label>
                  <input
                    className="input"
                    placeholder="Best moment of the night…"
                    value={memoryCaption}
                    onChange={(e) => setMemoryCaption(e.target.value)}
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={!memoryUrl}>
                  Post Memory
                </button>
              </div>
            </form>
          </section>

          {/* Student Reviews & Ratings */}
          <section className="card">
            <div className="row-between" style={{ marginBottom: 14 }}>
              <div>
                <h2 style={{ fontSize: '1.2rem' }} className="row">
                  <Star size={18} color="#f59e0b" fill="#f59e0b" /> Student Reflections & Ratings
                </h2>
                <p className="muted text-xs" style={{ marginTop: 2 }}>
                  Real demo feedback showing how solo attendees felt before and after matching.
                </p>
              </div>
              {event.rating_summary?.avg_rating ? (
                <div className="row" style={{ gap: 8 }}>
                  <span className="chip chip-amber">
                    <Star size={12} fill="currentColor" /> {event.rating_summary.avg_rating} / 5 rating
                  </span>
                  <span className="chip chip-brand">
                    {event.rating_summary.avg_belonging_score} / 5 belonging
                  </span>
                </div>
              ) : null}
            </div>

            {event.feedback?.length > 0 ? (
              <div className="stack-sm">
                {event.feedback.map((f) => (
                  <div key={f.id} className="feedback-item">
                    <div className="row-between" style={{ marginBottom: 6 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <span
                          className="avatar avatar-sm"
                          style={{ background: f.author_color || '#6D28D9' }}
                        >
                          {f.author_initials || 'CP'}
                        </span>
                        <div>
                          <div className="text-sm" style={{ fontWeight: 700 }}>{f.author_name}</div>
                          <div className="text-xs muted">{formatDateShort(f.created_at)}</div>
                        </div>
                      </div>
                      <div className="row" style={{ gap: 6 }}>
                        <span className="chip chip-amber text-xs">
                          <Star size={11} fill="currentColor" /> {f.rating}/5
                        </span>
                        <span className="chip chip-brand text-xs">
                          Belonging {f.belonging_score ?? f.rating}/5
                        </span>
                      </div>
                    </div>
                    <p className="text-sm" style={{ color: 'var(--ink)', lineHeight: 1.5 }}>
                      “{f.comment}”
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted text-sm">Be the first student to share how this event felt!</p>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN */}
        <div className="stack">
          {/* Live Attendance Pulse */}
          {event.my_registration ? (
            <section className="card">
              <div className="row-between" style={{ marginBottom: 8 }}>
                <h3 style={{ fontSize: '1.05rem' }}>Your Live Attendance Pulse</h3>
                <span className="chip chip-emerald">
                  <CheckCircle2 size={12} /> Registered ({event.my_registration.attendance_mode})
                </span>
              </div>
              <p className="muted text-xs" style={{ marginBottom: 12 }}>
                Let your squad know what to expect. Unchecked-in attendees are never labeled “no-shows.”
              </p>
              <div className="row" style={{ gap: 6 }}>
                {INTENTION_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    className={`filter-pill ${
                      event.my_registration.intention === opt.id ? 'active' : ''
                    }`}
                    onClick={() => handleIntention(opt.id)}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </section>
          ) : null}

          {/* Keep the Crew Together */}
          {event.next_suggested_event ? (
            <section className="card" style={{ background: 'var(--brand-soft)', borderColor: 'rgba(109,40,217,0.22)' }}>
              <span className="chip chip-brand" style={{ marginBottom: 8 }}>
                <Sparkles size={12} /> Keep the Crew Together
              </span>
              <h3 style={{ fontSize: '1.08rem' }}>Next up for your vibe:</h3>
              <p style={{ fontWeight: 700, marginTop: 6 }}>{event.next_suggested_event.title}</p>
              <p className="muted text-xs" style={{ marginTop: 3 }}>
                {formatDateTime(event.next_suggested_event.starts_at)} · {event.next_suggested_event.venue}
              </p>
              <Link
                to={`/events/${event.next_suggested_event.id}`}
                className="btn btn-primary btn-sm"
                style={{ marginTop: 12 }}
              >
                Explore Next Event <ArrowRight size={14} />
              </Link>
            </section>
          ) : null}

          {/* Sessions */}
          <section className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Schedule & Sessions</h3>
            {event.session_overlaps?.length > 0 ? (
              <div className="alert-banner alert-amber text-xs" style={{ marginBottom: 12 }}>
                <span className="row">
                  <AlertTriangle size={14} /> {event.session_overlaps[0].message}
                </span>
              </div>
            ) : null}
            <div className="stack-sm">
              {event.sessions.length > 0 ? (
                event.sessions.map((s) => (
                  <div key={s.id} style={{ paddingBottom: 10, borderBottom: '1px solid var(--line)' }}>
                    <strong className="text-sm">{s.title}</strong>
                    <div className="text-xs muted" style={{ marginTop: 2 }}>
                      {formatTime(s.starts_at)} – {formatTime(s.ends_at)} · {s.room}
                    </div>
                  </div>
                ))
              ) : (
                <p className="muted text-sm">Single main session at {event.venue}.</p>
              )}
            </div>
          </section>

          {/* Networking Icebreakers */}
          {event.games.length > 0 ? (
            <section className="card">
              <h3 style={{ fontSize: '1.05rem', marginBottom: 12 }} className="row">
                <Gamepad2 size={16} /> Organizer Icebreakers
              </h3>
              <div className="stack-sm">
                {event.games.map((g) => (
                  <div key={g.id} className="card" style={{ background: 'var(--bg)', padding: 14 }}>
                    <div className="row-between">
                      <strong className="text-sm">{g.title}</strong>
                      <span className="chip text-xs">{g.timing_label}</span>
                    </div>
                    <p className="muted text-xs" style={{ marginTop: 5, lineHeight: 1.45 }}>
                      {g.instructions}
                    </p>
                    <div className="row-between" style={{ marginTop: 10 }}>
                      <span className="text-xs muted">{g.participant_count} joined</span>
                      <button
                        type="button"
                        className={`btn btn-sm ${g.joined_by_me ? 'btn-emerald' : 'btn-secondary'}`}
                        onClick={() => handleJoinGame(g.id)}
                      >
                        {g.joined_by_me ? 'In! ✓' : 'Count Me In'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {/* Post-Event Feedback */}
          <section className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: 8 }}>Feedback & Belonging Score</h3>
            <p className="muted text-xs" style={{ marginBottom: 12 }}>
              Feeds the organizer’s AI Feedback Summarizer.
            </p>
            <form onSubmit={handleFeedback} className="stack-sm">
              <div className="row">
                <div style={{ flex: 1 }}>
                  <label className="field-label">Event rating (1–5)</label>
                  <select className="select" value={rating} onChange={(e) => setRating(Number(e.target.value))}>
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} / 5</option>
                    ))}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label className="field-label">Belonging (1–5)</label>
                  <select
                    className="select"
                    value={belongingScore}
                    onChange={(e) => setBelongingScore(Number(e.target.value))}
                  >
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>{n} / 5</option>
                    ))}
                  </select>
                </div>
              </div>
              <textarea
                className="textarea"
                rows={3}
                required
                placeholder="Did your squad make it easier to show up and meet people?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Submit Reflection
              </button>
            </form>
          </section>
        </div>
      </div>

      <SoloMatchModal
        event={event}
        open={matchOpen}
        onClose={() => setMatchOpen(false)}
        onMatched={(grp) => {
          showToast(`Matched into ${grp.name} (${grp.squad_code})!`);
          navigate(`/groups/${grp.id}`);
        }}
      />
    </div>
  );
}
