import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, formatTime } from '../lib/api';
import { animateOrbit } from '../lib/orbitMotion';
import '../styles/orbit-room.css';

function day(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}
function dateLabel(value) {
  return day(value) ? new Date(value).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'}) : 'To be announced';
}
const covers = [
  ['linear-gradient(150deg,#fb568d,#b31b72 60%,#721154)', '#fff'],
  ['linear-gradient(150deg,#ffad45,#ef542f 65%,#b62f38)', '#26142a'],
  ['linear-gradient(150deg,#75b9ff,#4057d8 65%,#282b83)', '#fff'],
  ['linear-gradient(150deg,#8ee3bd,#209f85 65%,#146b64)', '#182d34'],
  ['linear-gradient(150deg,#f5d6e9,#d8a7e9 65%,#aa7fd2)', '#321b47'],
  ['linear-gradient(150deg,#f9e578,#e9a82d 65%,#ca6d23)', '#302019'],
];

export default function EventsRoomPage() {
  const [events,setEvents] = useState([]);
  const [mode,setMode] = useState('orbit');
  const [date,setDate] = useState('');
  const [query,setQuery] = useState('');
  const [paused,setPaused] = useState(false);
  const [selected,setSelected] = useState(null);
  const [error,setError] = useState('');
  const [loading,setLoading] = useState(true);
  const [attempt,setAttempt] = useState(0);
  const stage = useRef(null), dialog = useRef(null), grid = useRef(null);
  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    apiRequest('/events').then((data) => {
      if (!Array.isArray(data)) throw new Error('Unexpected event response');
      if (active) setEvents(data);
    }).catch((e) => { if (active) setError(e.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  },[attempt]);
  const visible = useMemo(() => events.filter((e) => (!date || day(e.starts_at) === date) &&
    (!query.trim() || [e.title,e.venue,e.category,...(e.sponsors || [])].join(' ').toLowerCase().includes(query.trim().toLowerCase()))),[events,date,query]);
  useEffect(() => {
    if (mode !== 'orbit' || !stage.current) return;
    return animateOrbit(stage.current,[...stage.current.querySelectorAll('.or-card')]);
  },[mode,visible]);
  useEffect(() => {
    if (selected && !dialog.current.open) dialog.current.showModal();
  },[selected]);
  function browse() {
    setMode('grid');
    requestAnimationFrame(() => grid.current?.scrollIntoView({behavior:'smooth'}));
  }
  function card(e,i) {
    const [cover,ink] = covers[i % covers.length];
    return <button key={e.id} type="button" className="or-card" style={{'--cover':cover,'--cover-ink':ink}}
      aria-label={'View details for ' + e.title} onClick={() => setSelected(e)}>
      <small>{e.category || 'Campus event'}</small><strong>{e.title}</strong><small>{dateLabel(e.starts_at)}</small>
    </button>;
  }
  const rows = selected ? [
    ['Date',dateLabel(selected.starts_at)],
    ['Time',selected.starts_at ? formatTime(selected.starts_at) + (selected.ends_at ? ' – ' + (day(selected.ends_at) !== day(selected.starts_at) ? dateLabel(selected.ends_at) + ', ' : '') + formatTime(selected.ends_at) : '') : 'To be announced'],
    ['Location',selected.venue || 'To be announced'],
    ['Sponsors',selected.sponsors?.length ? selected.sponsors.join(', ') : 'None listed'],
    ['Fee',selected.fee_type === 'free' ? 'Free entry' : '₹149'],
  ] : [];
  return <div className="orbit-room">
    <section className="or-stage" ref={stage} data-mode={mode} data-paused={String(paused)} aria-label="Event journal">
      <div className="or-center"><div className="or-kicker">Connect+ campus edition</div>
        <h1>The Event <span>Journal</span></h1><p>Explore beyond your circle.</p>
        <button type="button" className="or-action" onClick={browse}>View event details →</button>
      </div>
      {mode === 'orbit' && visible.slice(0,12).map(card)}
      {!loading && !error && !visible.length && <p className="or-message">No matching events.</p>}
      {loading && <p className="or-message">Loading events…</p>}
      {error && <div className="or-message" role="alert">Could not load events. <button className="or-close" onClick={() => setAttempt(n=>n+1)}>Retry</button></div>}
      <div className="or-controls" aria-label="Journal view">
        <button type="button" aria-pressed={mode==='orbit'} onClick={() => setMode('orbit')}>Orbit</button>
        <button type="button" aria-pressed={mode==='grid'} onClick={browse}>Grid</button>
      </div>
    </section>
    <section className="or-toolbar" aria-label="Filter events">
      <Link className="or-close" to="/">Discover &amp; Memories</Link>
      <Link className="or-close" to="/schedule">Calendar</Link>
      <label>Event date<input type="date" value={date} onChange={e=>setDate(e.target.value)} /></label>
      <label>Search events<input type="search" placeholder="Name or location" value={query} onChange={e=>setQuery(e.target.value)} /></label>
      <button type="button" onClick={()=>setDate('')}>All dates</button>
      {mode==='orbit' && <button type="button" aria-pressed={paused} onClick={()=>setPaused(!paused)}>{paused ? 'Resume motion' : 'Pause motion'}</button>}
      <span className="or-status" role="status">{visible.length} events{mode === 'orbit' && visible.length > 12 ? ' · Grid shows all' : ''}</span>
    </section>
    {mode==='grid' && <section ref={grid} className="or-grid" aria-label="Event grid">{visible.map(card)}</section>}
    <dialog className="or-dialog" ref={dialog} onClose={()=>setSelected(null)} aria-label="Event details">
      {selected && <><button className="or-close" type="button" onClick={()=>dialog.current.close()}>Close</button>
        <div className="or-kicker">{selected.category}</div><h2>{selected.title}</h2>
        <dl>{rows.map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <p>{selected.description}</p><Link className="or-action" to={'/events/'+encodeURIComponent(selected.id)} onClick={()=>dialog.current.close()}>Open event →</Link>
        <Link className="or-close" to="/" onClick={()=>dialog.current.close()}>Discover &amp; Memories</Link>
        <Link className="or-close" to="/schedule" onClick={()=>dialog.current.close()}>Calendar</Link>
      </>}
    </dialog>
  </div>;
}
