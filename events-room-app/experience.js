(function () {
  const footer = document.createElement('footer');
  footer.className = 'cp-footer';
  footer.innerHTML = '<div class="cp-footer-grid">' +
    '<section class="cp-footer-lead"><h2>Find your next vibe.</h2><p>Explore events, meet people with shared interests, and keep your campus moments close.</p><a class="cp-footer-cta" href="events-room.html">Explore Events Room <span aria-hidden="true">→</span></a></section>' +
    '<section><h3>Explore</h3><div class="cp-footer-links"><a href="calendar.html">Calendar</a><a href="events-room.html">Events Room</a><a href="discovery.html">Discover events</a></div></section>' +
    '<section><h3>Your space</h3><div class="cp-footer-links"><a href="organizer.html">Organizer dashboard</a><a href="index.html">Sign in</a></div></section></div>' +
    '<div class="cp-footer-word" aria-hidden="true">Connect+</div><div class="cp-footer-bottom"><span>Connect+ Campus Social</span><span>Discover · Meet · Belong</span></div>';
  document.body.append(footer);
})();
