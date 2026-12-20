import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Calendar, MapPin, Search, Sparkles, Star, Users } from 'lucide-react';
import { apiRequest, formatDateTime } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import SoloMatchModal from '../components/SoloMatchModal';

const CATEGORIES = ['All', 'Concert', 'Music', 'Film & Arts', 'Tech', 'Social', 'Photography'];

export default function DiscoverPage() {
  const { user, showToast } = useAuth();
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [matchEvent, setMatchEvent] = useState(null);

  const loadEvents = async () => {
    try {
      const data = await apiRequest('/events');
      setEvents(data || []);
    } catch (err) {
      showToast(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, [user?.id]);

  const featuredTwist = useMemo(
    () => events.find((e) => e.is_twist_featured) || events[0],
    [events]
  );

  const filtered = useMemo(() => {
    return events.filter((e) => {
      const catOk = category === 'All' || e.category.toLowerCase() === category.toLowerCase();
      const q = query.trim().toLowerCase();
      const qOk =
        !q ||
        e.title.toLowerCase().includes(q) ||
        e.venue.toLowerCase().includes(q) ||
        (e.tags || []).some((t) => t.toLowerCase().includes(q));
      return catOk && qOk;
    });
  }, [events, query, category]);

  if (loading) {
    return <div className="loading-screen">Loading campus events…</div>;
  }

  return (
    <div className="container">
      {/* HERO: Directly features THE TWIST */}
      {featuredTwist ? (
        <motion.section
          className="hero-twist"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <div
            className="hero-twist-bg"
            style={{ backgroundImage: `url(${featuredTwist.banner_url})` }}
          />
          <div className="hero-twist-overlay" />

          <div className="hero-twist-content">
            <div className="row">
              <span className="chip chip-glass">
                <Sparkles size={13} /> Featured Concert · Solo-Friendly
              </span>
              <span className="chip chip-glass">{featuredTwist.match_score}% Match for you</span>
            </div>

            <div>
              <h1 className="hero-title">{featuredTwist.title}</h1>
              <p style={{ marginTop: 12, fontSize: '1.02rem', opacity: 0.88, maxWidth: 520, lineHeight: 1.55 }}>
                {featuredTwist.tagline}
              </p>
              <div className="row" style={{ marginTop: 16, fontSize: '0.86rem', opacity: 0.9 }}>
                <span className="row" style={{ gap: 5 }}>
                  <Calendar size={15} /> {formatDateTime(featuredTwist.starts_at)}
                </span>
                <span className="row" style={{ gap: 5 }}>
                  <MapPin size={15} /> {featuredTwist.venue}
                </span>
              </div>
            </div>

            <div className="row">
              <button
                type="button"
                className="btn btn-twist btn-lg"
                onClick={() => setMatchEvent(featuredTwist)}
              >
                <Sparkles size={17} /> I’m Going Solo — Match Me
              </button>
              <Link to={`/events/${featuredTwist.id}`} className="btn chip-glass btn-lg" style={{ borderRadius: 999 }}>
                Explore Event <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div className="hero-twist-side">
            <div className="hero-glass-panel">
              <div className="text-xs" style={{ textTransform: 'uppercase', letterSpacing: '0.07em', opacity: 0.78, fontWeight: 700 }}>
                Same Vibe, No Names Yet
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700 }}>
                    {featuredTwist.vibe_summary?.solo_count || 0}
                  </div>
                  <div className="text-xs" style={{ opacity: 0.8 }}>going solo</div>
                </div>
                <div>
                  <div style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', fontWeight: 700 }}>
                    {featuredTwist.vibe_summary?.shared_interest_count || 0}
                  </div>
                  <div className="text-xs" style={{ opacity: 0.8 }}>share your vibe</div>
                </div>
              </div>
              <div className="text-sm" style={{ opacity: 0.88 }}>
                <Users size={14} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {featuredTwist.vibe_summary?.open_squads || 0} open squads with Meetup Pins ready
              </div>
              {featuredTwist.my_group ? (
                <Link
                  to={`/groups/${featuredTwist.my_group.id}`}
                  className="btn btn-emerald btn-sm"
                  style={{ width: '100%' }}
                >
                  Open {featuredTwist.my_group.name} ({featuredTwist.my_group.squad_code})
                </Link>
              ) : (
                <div className="text-xs" style={{ opacity: 0.76 }}>
                  3 taps → instant squad + auto-posted icebreaker + Meetup Pin.
                </div>
              )}
            </div>
          </div>
        </motion.section>
      ) : null}

      {/* Filters */}
      <div className="filter-bar">
        <div className="search-wrap">
          <Search size={16} />
          <input
            className="input search-input"
            placeholder="Search concerts, tags, venues…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="filter-chips">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              className={`filter-pill ${category === c ? 'active' : ''}`}
              onClick={() => setCategory(c)}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {/* Personalized Event Grid */}
      <motion.section layout className="events-grid">
        {filtered.map((evt, idx) => (
          <motion.article
            key={evt.id}
            layout
            className="card card-hover event-card"
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            whileHover={{ y: -5 }}
            transition={{ delay: idx * 0.045, type: 'spring', stiffness: 260, damping: 24 }}
          >
            <Link to={`/events/${evt.id}`}>
              <div
                className="event-card-media"
                style={{
                  backgroundImage: `url(${evt.banner_url})`,
                }}
              >
                <div className="row-between">
                  <span className="chip chip-glass">{evt.category}</span>
                  <div className="row" style={{ gap: 6 }}>
                    {evt.avg_rating ? (
                      <span className="chip chip-glass" style={{ gap: 3 }}>
                        <Star size={11} fill="#fbbf24" color="#fbbf24" /> {evt.avg_rating}
                      </span>
                    ) : null}
                    {evt.is_post_event ? (
                      <span className="chip chip-dark">Memories Live</span>
                    ) : (
                      <span className="chip chip-emerald">{evt.match_score}% match</span>
                    )}
                  </div>
                </div>
                {evt.my_group ? (
                  <span className="chip chip-dark" style={{ alignSelf: 'flex-start' }}>
                    In squad {evt.my_group.squad_code}
                  </span>
                ) : null}
              </div>
            </Link>

            <div className="event-card-body">
              <Link to={`/events/${evt.id}`}>
                <h3 style={{ fontSize: '1.16rem' }}>{evt.title}</h3>
              </Link>
              <p className="muted text-sm" style={{ lineHeight: 1.45 }}>
                {evt.tagline}
              </p>

              <div className="event-meta">
                <span className="event-meta-row">
                  <Calendar size={14} /> {formatDateTime(evt.starts_at)}
                </span>
                <span className="event-meta-row">
                  <MapPin size={14} /> {evt.venue}
                </span>
              </div>

              <div className="row" style={{ gap: 6 }}>
                {(evt.tags || []).slice(0, 3).map((tag) => (
                  <span key={tag} className="chip" style={{ fontSize: '0.72rem' }}>
                    {tag}
                  </span>
                ))}
              </div>

              <div className="event-social-proof">
                <span style={{ color: 'var(--brand)' }}>
                  {evt.vibe_summary?.solo_count || 0} solo · {evt.feedback_count || 0} reviews
                </span>
                <Link to={`/events/${evt.id}`} className="row" style={{ gap: 4 }}>
                  {evt.is_post_event ? 'View memories' : 'Join'} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </motion.article>
        ))}
      </motion.section>

      {filtered.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', marginTop: 20, padding: 40 }}>
          <h3>No matching events found</h3>
          <p className="muted text-sm" style={{ marginTop: 6 }}>
            Try another keyword or reset your category filter.
          </p>
        </div>
      ) : null}

      <SoloMatchModal
        event={matchEvent}
        open={Boolean(matchEvent)}
        onClose={() => setMatchEvent(null)}
        onMatched={(grp) => {
          showToast(`Matched into ${grp.name} (${grp.squad_code})!`);
          navigate(`/groups/${grp.id}`);
        }}
      />
    </div>
  );
}
