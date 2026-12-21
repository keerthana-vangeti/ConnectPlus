import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Gamepad2,
  Plus,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react';
import { apiRequest, formatDateShort } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import ImageDropzone from '../components/ImageDropzone';

export default function OrganizerPage() {
  const { user, showToast } = useAuth();
  const [overview, setOverview] = useState(null);
  const [selectedId, setSelectedId] = useState('');
  const [summary, setSummary] = useState(null);
  const [attendees, setAttendees] = useState([]);
  const [aiSummary, setAiSummary] = useState(null);
  const [feedbackList, setFeedbackList] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Concert');
  const [venue, setVenue] = useState('');
  const [feeType, setFeeType] = useState('free');
  const [sponsorsText, setSponsorsText] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [tagsText, setTagsText] = useState('Live Music, Indie Rock');
  const [bannerUrl, setBannerUrl] = useState('');

  const [gameTitle, setGameTitle] = useState('');
  const [gameInstructions, setGameInstructions] = useState('');

  const loadOverview = async (keepId) => {
    try {
      const ov = await apiRequest('/organizer/overview');
      setOverview(ov);
      const nextId = keepId || selectedId || ov.events?.[0]?.id || '';
      setSelectedId(nextId);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadEventStats = async (eventId) => {
    if (!eventId) return;
    try {
      const [sumData, attData, aiData, fbData] = await Promise.all([
        apiRequest(`/events/${eventId}/attendance-summary`),
        apiRequest(`/events/${eventId}/attendees`),
        apiRequest(`/events/${eventId}/feedback/summary`),
        apiRequest(`/events/${eventId}/feedback`),
      ]);
      setSummary(sumData);
      setAttendees(attData.attendees || []);
      setAiSummary(aiData);
      setFeedbackList(fbData || []);
    } catch (err) {
      showToast(err.message);
    }
  };

  useEffect(() => {
    loadOverview();
  }, [user?.id]);

  useEffect(() => {
    if (selectedId) loadEventStats(selectedId);
  }, [selectedId]);

  const handleAutoMatchAll = async () => {
    if (!selectedId) return;
    try {
      const res = await apiRequest(`/events/${selectedId}/auto-match-all`, { method: 'POST' });
      showToast(`Matched ${res.matched_count} solo attendee(s) into squads!`);
      await loadOverview(selectedId);
      await loadEventStats(selectedId);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleToggleCheckIn = async (attendee) => {
    try {
      await apiRequest(`/events/${selectedId}/check-in`, {
        method: 'POST',
        body: { user_id: attendee.user_id, checked_in: !attendee.checked_in },
      });
      showToast(!attendee.checked_in ? `${attendee.full_name} checked in!` : 'Check-in undone');
      await loadEventStats(selectedId);
      await loadOverview(selectedId);
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreateGame = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/events/${selectedId}/games`, {
        method: 'POST',
        body: { title: gameTitle, instructions: gameInstructions, timing_label: 'Pre-Show' },
      });
      setGameTitle('');
      setGameInstructions('');
      showToast('Icebreaker game added!');
    } catch (err) {
      showToast(err.message);
    }
  };

  const handleCreateEvent = async (e) => {
    e.preventDefault();
    try {
      const created = await apiRequest('/events', {
        method: 'POST',
        body: {
          title,
          category,
          venue,
          fee_type: feeType,
          sponsors: sponsorsText.split(',').map((s) => s.trim()).filter(Boolean),
          description,
          starts_at: new Date(startsAt).toISOString(),
          ends_at: new Date(endsAt).toISOString(),
          capacity: 120,
          tags: tagsText.split(',').map((s) => s.trim()).filter(Boolean),
          ...(bannerUrl ? { banner_url: bannerUrl } : {}),
        },
      });
      setShowCreateModal(false);
      setTitle('');
      setVenue('');
      setFeeType('free');
      setSponsorsText('');
      setStartsAt('');
      setEndsAt('');
      setDescription('');
      setBannerUrl('');
      showToast('Event published!');
      await loadOverview(created.event.id);
    } catch (err) {
      showToast(err.message);
    }
  };

  if (loading) return <div className="loading-screen">Loading Belonging Health Dashboard…</div>;

  if (user?.role !== 'organizer' && user?.role !== 'admin') {
    return (
      <div className="container">
        <div className="card" style={{ maxWidth: 500, margin: '40px auto', textAlign: 'center' }}>
          <h2>Organizer Access Required</h2>
          <p className="muted text-sm" style={{ marginTop: 8 }}>
            Use the <strong>Organizer View</strong> button in the navbar to switch to Priya Menon.
          </p>
        </div>
      </div>
    );
  }

  const totals = overview?.totals || {};

  return (
    <div className="container stack">
      <div className="row-between">
        <div>
          <span className="chip chip-brand" style={{ marginBottom: 8 }}>
            <Sparkles size={12} /> Organizer Belonging Health
          </span>
          <h1 style={{ fontSize: '2rem' }}>Attendance Rescue & Insights</h1>
        </div>
        <a className="btn btn-secondary" href="#attendance-check-in">Attendance check-in ↓</a>
        <button type="button" className="btn btn-primary" onClick={() => setShowCreateModal(true)}>
          <Plus size={16} /> Create Event
        </button>
      </div>

      {/* KPIs */}
      <div className="stats-grid">
        <div className="stat-tile">
          <div className="stat-value">{totals.total_registered || 0}</div>
          <div className="stat-label">Total registrations</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value" style={{ color: 'var(--brand)' }}>{totals.total_squads || 0}</div>
          <div className="stat-label">Active squads formed</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value" style={{ color: totals.total_solo_unmatched > 0 ? 'var(--amber)' : 'var(--emerald)' }}>
            {totals.total_solo_unmatched || 0}
          </div>
          <div className="stat-label">Solo-risk (unmatched)</div>
        </div>
        <div className="stat-tile">
          <div className="stat-value" style={{ color: 'var(--emerald)' }}>{totals.total_checked_in || 0}</div>
          <div className="stat-label">Verified check-ins</div>
        </div>
      </div>

      {/* Event Selector */}
      <div className="filter-chips">
        {(overview?.events || []).map((evt) => (
          <button
            key={evt.id}
            type="button"
            className={`filter-pill ${selectedId === evt.id ? 'active' : ''}`}
            onClick={() => setSelectedId(evt.id)}
          >
            {evt.title} {evt.solo_unmatched > 0 ? `(${evt.solo_unmatched} solo risk)` : ''}
          </button>
        ))}
      </div>

      {/* Solo-Risk Rescue Alert */}
      {summary ? (
        <div className={`alert-banner ${summary.counts.solo_unmatched > 0 ? 'alert-amber' : 'alert-emerald'}`}>
          <span className="row">
            {summary.counts.solo_unmatched > 0 ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
            <div>
              <strong>{summary.solo_risk_alert}</strong>
              <div className="text-xs">
                Belonging Health: {summary.belonging_health_pct}% of solo registrants are in a squad ·{' '}
                {summary.counts.awaiting_check_in} awaiting check-in (never labeled “no-show”)
              </div>
            </div>
          </span>
          {summary.counts.solo_unmatched > 0 ? (
            <button type="button" className="btn btn-twist btn-sm" onClick={handleAutoMatchAll}>
              <Sparkles size={14} /> Auto-Match All Solo Students
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="two-col">
        {/* Check-in Table */}
        <section className="card" id="attendance-check-in" style={{ scrollMarginTop: 90 }}>
          <div className="row-between" style={{ marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.18rem' }} className="row">
              <Users size={18} /> Attendee Check-In ({attendees.length})
            </h2>
            <span className="text-xs muted">Organizer-only verified action</span>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Mode</th>
                  <th>Intention</th>
                  <th>Squad</th>
                  <th>Check-In</th>
                </tr>
              </thead>
              <tbody>
                {attendees.map((a) => (
                  <tr key={a.user_id}>
                    <td>
                      <div className="row" style={{ gap: 8 }}>
                        <span className="avatar avatar-sm" style={{ background: a.avatar_color }}>
                          {a.avatar_initials}
                        </span>
                        <div>
                          <div style={{ fontWeight: 600 }}>{a.full_name}</div>
                          <div className="text-xs muted">{a.major}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="chip">{a.attendance_mode}</span></td>
                    <td><span className="chip">{a.intention}</span></td>
                    <td>
                      {a.squad_code ? (
                        <span className="chip chip-brand mono">{a.squad_code}</span>
                      ) : (
                        <span className="chip chip-amber">Unmatched</span>
                      )}
                    </td>
                    <td>
                      <button
                        type="button"
                        className={`btn btn-sm ${a.checked_in ? 'btn-emerald' : 'btn-secondary'}`}
                        onClick={() => handleToggleCheckIn(a)}
                      >
                        {a.checked_in ? 'Checked In ✓' : 'Check In'}
                      </button>
                    </td>
                  </tr>
                ))}
                {attendees.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="muted" style={{ textAlign: 'center', padding: 24 }}>
                      No registrations yet for this event.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        {/* AI Feedback Summarizer + Networking Game */}
        <div className="stack">
          <section className="card">
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: '1.15rem' }} className="row">
                <Bot size={18} color="#6D28D9" /> AI Feedback Summarizer
              </h2>
              <span className="chip chip-brand text-xs">
                {aiSummary?.source || 'server-side'}
              </span>
            </div>

            {aiSummary ? (
              <div className="stack-sm">
                <div className="card" style={{ background: 'var(--bg)', padding: 14 }}>
                  <strong className="text-sm">{aiSummary.headline}</strong>
                  <p className="muted text-xs" style={{ marginTop: 6, lineHeight: 1.5 }}>
                    {aiSummary.summary}
                  </p>
                </div>
                {aiSummary.themes?.length > 0 ? (
                  <div className="row" style={{ gap: 6 }}>
                    {aiSummary.themes.map((t) => (
                      <span key={t.theme} className="chip">
                        {t.theme} ({t.mentions})
                      </span>
                    ))}
                  </div>
                ) : null}
                {aiSummary.recommended_actions?.length > 0 ? (
                  <div>
                    <div className="text-xs" style={{ fontWeight: 700, marginBottom: 6 }}>
                      Recommended organizer actions:
                    </div>
                    <ul style={{ margin: 0, paddingLeft: 18, fontSize: '0.8rem', color: 'var(--ink-muted)' }}>
                      {aiSummary.recommended_actions.map((act) => (
                        <li key={act} style={{ marginBottom: 4 }}>{act}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            ) : null}
          </section>

          <section className="card">
            <div className="row-between" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: '1.15rem' }} className="row">
                <Star size={17} color="#f59e0b" fill="#f59e0b" /> Student Feedback ({feedbackList.length})
              </h2>
              {aiSummary?.avg_rating ? (
                <span className="chip chip-amber text-xs">{aiSummary.avg_rating} / 5 avg</span>
              ) : null}
            </div>
            {feedbackList.length > 0 ? (
              <div className="stack-sm">
                {feedbackList.map((f) => (
                  <div key={f.id} className="feedback-item">
                    <div className="row-between" style={{ marginBottom: 4 }}>
                      <div className="row" style={{ gap: 8 }}>
                        <span className="avatar avatar-sm" style={{ background: f.author_color || '#6D28D9' }}>
                          {f.author_initials || 'CP'}
                        </span>
                        <strong className="text-xs">{f.author_name}</strong>
                      </div>
                      <span className="chip chip-amber text-xs">
                        <Star size={11} fill="currentColor" /> {f.rating}/5 · Belonging {f.belonging_score ?? f.rating}/5
                      </span>
                    </div>
                    <p className="text-xs muted" style={{ lineHeight: 1.45 }}>“{f.comment}”</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted text-xs">No student feedback submitted yet for this event.</p>
            )}
          </section>

          <section className="card">
            <h3 style={{ fontSize: '1.05rem', marginBottom: 10 }} className="row">
              <Gamepad2 size={16} /> Add Icebreaker Game
            </h3>
            <form onSubmit={handleCreateGame} className="stack-sm">
              <input
                className="input"
                required
                placeholder="e.g. Two Truths & A Concert Memory"
                value={gameTitle}
                onChange={(e) => setGameTitle(e.target.value)}
              />
              <textarea
                className="textarea"
                rows={2}
                required
                placeholder="Short instructions for squads…"
                value={gameInstructions}
                onChange={(e) => setGameInstructions(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">
                Publish Icebreaker
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Create Event Modal */}
      {showCreateModal ? (
        <div className="modal-backdrop" onClick={() => setShowCreateModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 16 }}>
              <h2>Create Campus Event</h2>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowCreateModal(false)}>
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateEvent} className="stack-sm">
              <div>
                <label className="field-label">Event title</label>
                <input className="input" required value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div className="row">
                <div style={{ flex: 1 }}>
                  <label className="field-label">Category</label>
                  <select className="select" value={category} onChange={(e) => setCategory(e.target.value)}>
                    {['Concert', 'Music', 'Film & Arts', 'Tech', 'Social', 'Photography'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div style={{ flex: 1 }}>
                  <label className="field-label">Venue</label>
                  <input className="input" required value={venue} onChange={(e) => setVenue(e.target.value)} />
                </div>
              </div>
              <div className="row">
                <div style={{ flex: 1 }}>
                  <label className="field-label">Starts at</label>
                  <input className="input" type="datetime-local" required value={startsAt} onChange={(e) => setStartsAt(e.target.value)} />
                </div>
                <div style={{ flex: 1 }}>
                  <label className="field-label">Ends at</label>
                  <input className="input" type="datetime-local" required value={endsAt} onChange={(e) => setEndsAt(e.target.value)} />
                </div>
              </div>
              <div className="row">
                <div style={{ flex: 1 }}>
                  <label className="field-label" htmlFor="event-fee">Entry fee</label>
                  <select id="event-fee" className="select" value={feeType} onChange={(e) => setFeeType(e.target.value)}>
                    <option value="free">Free</option><option value="paid">Paid</option>
                  </select>
                </div>
                <div style={{ flex: 2 }}>
                  <label className="field-label" htmlFor="event-sponsors">Sponsors (comma-separated)</label>
                  <input id="event-sponsors" className="input" value={sponsorsText} onChange={(e) => setSponsorsText(e.target.value)} placeholder="Optional" />
                </div>
              </div>
              <div>
                <label className="field-label">Tags (comma-separated)</label>
                <input className="input" value={tagsText} onChange={(e) => setTagsText(e.target.value)} />
              </div>
              <ImageDropzone
                value={bannerUrl}
                onChange={setBannerUrl}
                label="Event cover photo (optional)"
                hint="Upload a banner from your device — PNG, JPG, WebP"
                compact
              />
              <div>
                <label className="field-label">Description</label>
                <textarea className="textarea" rows={3} required value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <button type="submit" className="btn btn-twist btn-lg" style={{ marginTop: 6 }}>
                Publish Event
              </button>
            </form>
          </div>
        </div>
      ) : null}

      <div className="text-xs muted">
        Logged in as {user.full_name} ({formatDateShort(new Date().toISOString())})
      </div>
    </div>
  );
}
