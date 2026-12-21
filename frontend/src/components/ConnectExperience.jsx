import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

export function ConnectIntro() {
  const [visible, setVisible] = useState(() => {
    try { return !window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
    catch { return false; }
  });
  const close = () => {
    try { sessionStorage.setItem('connect-intro-seen', '1'); } catch {}
    setVisible(false);
  };
  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(() => {
      try { sessionStorage.setItem('connect-intro-seen', '1'); } catch {}
      setVisible(false);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [visible]);
  if (!visible) return null;
  return (
    <div className="cp-intro" aria-label="Connect+ introduction">
      <div className="cp-intro-logo" aria-hidden="true"><span className="cp-intro-word">Connect</span><span className="cp-intro-plus"><svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs><linearGradient id="cp-plus-color" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ffb5e1"/><stop offset="1" stop-color="#b693ff"/></linearGradient></defs><path fill="url(#cp-plus-color)" d="M25 8a7 7 0 0 1 14 0v17h17a7 7 0 0 1 0 14H39v17a7 7 0 0 1-14 0V39H8a7 7 0 0 1 0-14h17z"/></svg></span></div>
      <button type="button" className="cp-intro-skip" onClick={close}>Skip intro</button>
    </div>
  );
}

export function ConnectFooter({ red = false }) {
  return (
    <footer className={red ? "cp-footer cp-footer-red" : "cp-footer"}>
      <div className="cp-footer-grid">
        <section className="cp-footer-lead">
          <h2>Find your next vibe.</h2>
          <p>Explore events, meet people with shared interests, and keep your campus moments close.</p>
          <Link className="cp-footer-cta" to="/events-room">Explore Events Room <span aria-hidden="true">→</span></Link>
        </section>
        <section><h3>Explore</h3><div className="cp-footer-links">
          <Link to="/">Discover</Link><Link to="/events-room">Events Room</Link><Link to="/schedule">Schedule</Link>
        </div></section>
        <section><h3>Your space</h3><div className="cp-footer-links">
          <Link to="/passport">Connect+ Passport</Link><Link to="/organizer">Organizer dashboard</Link>
        </div></section>
      </div>
      <div className="cp-footer-word" aria-hidden="true">Connect+</div>
      <div className="cp-footer-bottom"><span>Connect+ Campus Social</span><span>Discover · Meet · Belong</span></div>
    </footer>
  );
}

