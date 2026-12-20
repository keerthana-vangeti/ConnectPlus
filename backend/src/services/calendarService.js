import { config } from '../config/env.js';

function formatIcsDate(iso) {
  return new Date(iso)
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');
}

function escapeIcs(text = '') {
  return String(text)
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildEventIcs(event, squad = null) {
  const uid = `${event.id}@connect-plus.app`;
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Connect+//Campus Events//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${formatIcsDate(new Date().toISOString())}`,
    `DTSTART:${formatIcsDate(event.starts_at)}`,
    `DTEND:${formatIcsDate(event.ends_at)}`,
    `SUMMARY:${escapeIcs(event.title)}${squad ? ` (${escapeIcs(squad.squad_code)})` : ''}`,
    `LOCATION:${escapeIcs(squad?.meetup_spot ? `${event.venue} — Meetup: ${squad.meetup_spot}` : event.venue)}`,
    `DESCRIPTION:${escapeIcs(
      `${event.tagline || event.description}${squad ? `\nSquad: ${squad.name} (${squad.squad_code})\nNote: ${squad.meetup_note || ''}` : ''}`
    )}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT30M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Head to ${escapeIcs(squad?.meetup_spot || event.venue)}!`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function detectOverlaps(eventsList) {
  const sorted = [...eventsList].sort(
    (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
  );
  const overlaps = [];
  for (let i = 0; i < sorted.length; i += 1) {
    for (let j = i + 1; j < sorted.length; j += 1) {
      const a = sorted[i];
      const b = sorted[j];
      const aEnd = new Date(a.ends_at).getTime();
      const bStart = new Date(b.starts_at).getTime();
      if (bStart < aEnd) {
        overlaps.push({
          event_a_id: a.id,
          event_a_title: a.title,
          event_b_id: b.id,
          event_b_title: b.title,
          message: `"${a.title}" overlaps with "${b.title}"`,
        });
      }
    }
  }
  return overlaps;
}

export function isGoogleCalendarConfigured() {
  return Boolean(config.googleClientId && config.googleClientSecret);
}
