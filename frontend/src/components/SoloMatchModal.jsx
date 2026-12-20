import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, MapPin, Sparkles, Users, X } from 'lucide-react';
import { apiRequest } from '../lib/api';

const ARRIVAL_OPTIONS = [
  { id: 'early_bird', title: 'Early Bird', desc: 'Front-row spots & pre-show vibe' },
  { id: 'on_time', title: 'Right on Time', desc: 'Walk in right as doors open' },
  { id: 'chill_late', title: 'Chill & Late', desc: 'Easy slide-in after opener' },
];

const ENERGY_OPTIONS = [
  { id: 'high_hype', title: 'Here for Hype', desc: 'Sing loud, jump, big energy' },
  { id: 'down_to_chat', title: 'Down to Chat', desc: 'Friendly convo between sets' },
  { id: 'quiet_observer', title: 'Quiet Observer', desc: 'Good company, zero pressure' },
];

const MEETUP_OPTIONS = [
  { id: 'grab_food', title: 'Grab Food First', desc: 'Quick coffee or bite nearby' },
  { id: 'meet_at_gate', title: 'Meet at the Gate', desc: 'Walk inside together' },
  { id: 'find_inside', title: 'Find Inside', desc: 'Link up at the squad pin' },
];

const SIZE_OPTIONS = [
  { id: 'duo', title: '1:1 Buddy (Duo)', desc: 'Just 1 compatible partner (2/2)' },
  { id: 'squad', title: 'Mini Squad (3–5)', desc: 'Small group, zero pressure' },
];

export default function SoloMatchModal({ event, open, onClose, onMatched }) {
  const [arrivalStyle, setArrivalStyle] = useState('early_bird');
  const [socialEnergy, setSocialEnergy] = useState('down_to_chat');
  const [meetupPref, setMeetupPref] = useState('meet_at_gate');
  const [preferredSize, setPreferredSize] = useState('squad');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  if (!open) return null;

  const handleMatch = async () => {
    setSubmitting(true);
    setError('');
    try {
      const data = await apiRequest(`/events/${event.id}/solo-match`, {
        method: 'POST',
        body: {
          arrival_style: arrivalStyle,
          social_energy: socialEnergy,
          meetup_pref: meetupPref,
          preferred_size: preferredSize,
        },
      });
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const resetAndClose = () => {
    setResult(null);
    setError('');
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="modal-backdrop" onClick={resetAndClose}>
        <motion.div
          className="modal-card"
          initial={{ opacity: 0, y: 18, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.22 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="row-between" style={{ marginBottom: 16 }}>
            <span className="chip chip-brand">
              <Sparkles size={13} /> Solo-to-Squad Matcher
            </span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={resetAndClose}>
              <X size={18} />
            </button>
          </div>

          {!result ? (
            <div className="stack">
              <div>
                <h2 style={{ fontSize: '1.55rem' }}>Going solo? Let’s find your crew.</h2>
                <p className="muted text-sm" style={{ marginTop: 6 }}>
                  3 quick taps for <strong>{event.title}</strong>. We pair you with 3–5 compatible
                  solo students and drop a Meetup Pin + First Icebreaker immediately.
                </p>
              </div>

              <div>
                <span className="field-label">1. Arrival style</span>
                <div className="vibe-option-grid">
                  {ARRIVAL_OPTIONS.map((o) => (
                    <button
                      type="button"
                      key={o.id}
                      className={`vibe-option ${arrivalStyle === o.id ? 'selected' : ''}`}
                      onClick={() => setArrivalStyle(o.id)}
                    >
                      <strong>{o.title}</strong>
                      <span>{o.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="field-label">2. Social energy</span>
                <div className="vibe-option-grid">
                  {ENERGY_OPTIONS.map((o) => (
                    <button
                      type="button"
                      key={o.id}
                      className={`vibe-option ${socialEnergy === o.id ? 'selected' : ''}`}
                      onClick={() => setSocialEnergy(o.id)}
                    >
                      <strong>{o.title}</strong>
                      <span>{o.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="field-label">3. Pre-event meetup</span>
                <div className="vibe-option-grid">
                  {MEETUP_OPTIONS.map((o) => (
                    <button
                      type="button"
                      key={o.id}
                      className={`vibe-option ${meetupPref === o.id ? 'selected' : ''}`}
                      onClick={() => setMeetupPref(o.id)}
                    >
                      <strong>{o.title}</strong>
                      <span>{o.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="field-label">4. Group comfort size</span>
                <div className="vibe-option-grid" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                  {SIZE_OPTIONS.map((o) => (
                    <button
                      type="button"
                      key={o.id}
                      className={`vibe-option ${preferredSize === o.id ? 'selected' : ''}`}
                      onClick={() => setPreferredSize(o.id)}
                    >
                      <strong>{o.title}</strong>
                      <span>{o.desc}</span>
                    </button>
                  ))}
                </div>
              </div>

              {error ? <div className="alert-banner alert-danger text-sm">{error}</div> : null}

              <button
                type="button"
                className="btn btn-twist btn-lg"
                onClick={handleMatch}
                disabled={submitting}
              >
                <Sparkles size={17} /> {submitting ? 'Matching your vibe…' : 'Match My Squad Now'}
              </button>
            </div>
          ) : (
            <motion.div
              className="stack"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
            >
              <div className="alert-banner alert-emerald">
                <span className="row">
                  <CheckCircle2 size={20} />
                  <strong>
                    {result.matched_mode === 'created_new_squad'
                      ? 'Fresh match opened for your vibe!'
                      : result.matched_mode === 'warm_rerouted'
                        ? 'Warm-rerouted to the best open match!'
                        : result.matched_mode === 'existing_member'
                          ? 'You are already in this squad!'
                          : 'You matched with a compatible squad!'}
                  </strong>
                </span>
                <span className="chip chip-emerald">{result.compatibility_score}% match</span>
              </div>

              <div className="card" style={{ background: 'var(--bg)' }}>
                <div className="row-between">
                  <h3 style={{ fontSize: '1.35rem' }}>{result.group.name}</h3>
                  <span className="chip chip-dark mono">{result.group.squad_code}</span>
                </div>
                <p className="muted text-sm" style={{ marginTop: 6 }}>
                  {result.group.description}
                </p>

                <div className="stack-sm" style={{ marginTop: 14 }}>
                  <div className="row text-sm">
                    <MapPin size={15} color="#6D28D9" />
                    <strong>Meetup Pin:</strong> {result.group.meetup_spot}
                  </div>
                  <div className="row text-sm">
                    <Users size={15} color="#6D28D9" />
                    <span>{(result.reasons || []).join(' · ')}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="btn btn-twist btn-lg"
                onClick={() => {
                  const grp = result.group;
                  resetAndClose();
                  onMatched(grp);
                }}
              >
                Open Squad Chat & First Icebreaker
              </button>
            </motion.div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
