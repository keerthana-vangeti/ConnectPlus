import { animateOrbit } from './orbit-motion.js';
const API = window.ConnectPlusAPI;
const $ = (id) => document.getElementById(id);
const covers = [
  ['linear-gradient(150deg,#fb568d,#b31b72 60%,#721154)', '#fff'],
  ['linear-gradient(150deg,#ffad45,#ef542f 65%,#b62f38)', '#26142a'],
  ['linear-gradient(150deg,#75b9ff,#4057d8 65%,#282b83)', '#fff'],
  ['linear-gradient(150deg,#8ee3bd,#209f85 65%,#146b64)', '#182d34'],
  ['linear-gradient(150deg,#f5d6e9,#d8a7e9 65%,#aa7fd2)', '#321b47'],
  ['linear-gradient(150deg,#f9e578,#e9a82d 65%,#ca6d23)', '#302019'],
  ['linear-gradient(150deg,#685a85,#30283e 65%,#181126)', '#fff']
];
let events = [], filtered = [], mode = 'orbit', stop = () => {}, paused = false;
const initialDate = new URLSearchParams(location.search).get('date') || '';
$('dateFilter').value = /^\d{4}-\d{2}-\d{2}$/.test(initialDate) ? initialDate : '';
const user = API.getUser();
$('orgLink').hidden = !user || !['organizer','admin'].includes(user.role);
function dateValue(value) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}
function day(value) { const d = dateValue(value); return d ? API.dateKey(d) : ''; }
function dateLabel(value) {
  const d = dateValue(value);
  return d ? d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'}) : 'To be announced';
}
function card(event, i) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'or-card';
  const [cover, ink] = covers[i % covers.length];
  button.style.setProperty('--cover',cover);
  button.style.setProperty('--cover-ink',ink);
  button.setAttribute('aria-label','View details for ' + (event.title || 'event'));
  const category = document.createElement('small');
  category.textContent = event.category || 'Campus event';
  const title = document.createElement('strong');
  title.textContent = event.title || 'Untitled event';
  const date = document.createElement('small');
  date.textContent = dateLabel(event.starts_at);
  button.append(category,title,date);
  button.onclick = () => showDetail(event,button);
  return button;
}
function showDetail(event, trigger) {
  $('detailCategory').textContent = event.category || 'Campus event';
  $('detailTitle').textContent = event.title || 'Untitled event';
  const rows = [
    ['Date',dateLabel(event.starts_at)],
    ['Time', API.formatTime(event.starts_at) + (event.ends_at ? ' – ' + (day(event.ends_at) !== day(event.starts_at) ? dateLabel(event.ends_at) + ', ' : '') + API.formatTime(event.ends_at) : '')],
    ['Location',event.venue || 'To be announced'],
    ['Sponsors',event.sponsors?.length ? event.sponsors.join(', ') : 'None listed'],
    ['Fee',event.fee_type === 'free' ? 'Free' : event.fee_type === 'paid' ? 'Paid' : 'Not specified']
  ];
  $('detailRows').replaceChildren();
  rows.forEach(([label,value]) => {
    const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
    dt.textContent = label; dd.textContent = value; row.append(dt,dd); $('detailRows').append(row);
  });
  $('detailDescription').textContent = event.description || '';
  $('detailLink').href = 'discovery.html?date=' + encodeURIComponent(day(event.starts_at)) + '&event=' + encodeURIComponent(event.id);
  const dialog = $('detailDialog');
  dialog.onclose = () => { if (trigger.isConnected) trigger.focus(); };
  dialog.showModal();
}
function render() {
  stop();
  const date = $('dateFilter').value, query = $('queryFilter').value.trim().toLowerCase();
  filtered = events.filter((e) => (!date || day(e.starts_at) === date) &&
    (!query || [e.title,e.venue,e.category,...(e.sponsors || [])].join(' ').toLowerCase().includes(query)));
  $('orbitCards').replaceChildren();
  $('gridCards').replaceChildren();
  $('orbitStage').dataset.mode = mode;
  $('orbitMode').setAttribute('aria-pressed',String(mode === 'orbit'));
  $('gridMode').setAttribute('aria-pressed',String(mode === 'grid'));
  $('gridCards').hidden = mode !== 'grid';
  $('orbitCards').hidden = mode !== 'orbit';
  $('pause').hidden = mode !== 'orbit';
  $('count').textContent = filtered.length + ' event' + (filtered.length === 1 ? '' : 's') + (mode === 'orbit' && filtered.length > 12 ? ' · Grid shows all' : '');
  $('orbitMessage').textContent = filtered.length ? '' : 'No matching events. Try all dates.';
  const nodes = (mode === 'orbit' ? filtered.slice(0, 12) : filtered).map(card);
  (mode === 'orbit' ? $('orbitCards') : $('gridCards')).append(...nodes);
  stop = mode === 'orbit' ? animateOrbit($('orbitStage'),nodes) : () => {};
  if (paused && mode === 'orbit') $('orbitStage').dataset.paused = 'true';
  else delete $('orbitStage').dataset.paused;
}
$('orbitMode').onclick = () => { mode = 'orbit'; render(); };
$('gridMode').onclick = () => { mode = 'grid'; render(); $('gridCards').scrollIntoView({behavior:'smooth'}); };
$('browse').onclick = () => {
  mode = 'grid'; render(); $('gridCards').scrollIntoView({behavior:'smooth'});
};
$('closeDetail').onclick = () => $('detailDialog').close();
$('dateFilter').onchange = render;
$('queryFilter').oninput = render;
$('allDates').onclick = () => { $('dateFilter').value = ''; render(); };
$('pause').onclick = () => {
  paused = !paused;
  $('pause').setAttribute('aria-pressed',String(paused));
  $('pause').textContent = paused ? 'Resume motion' : 'Pause motion';
  $('orbitStage').dataset.paused = String(paused);
};
try {
  const data = await API.request('/events');
  if (!Array.isArray(data)) throw new Error('Unexpected event response');
  events = data;
  render();
} catch (err) {
  $('orbitMessage').textContent = 'Could not load events. ' + err.message + ' ';
  const retry = document.createElement('button');
  retry.type = 'button'; retry.className = 'or-close'; retry.textContent = 'Retry';
  retry.onclick = () => location.reload(); $('orbitMessage').append(retry);
  $('count').textContent = 'Events unavailable';
}
