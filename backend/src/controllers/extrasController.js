import { z } from 'zod';
import { store, uid } from '../services/store.js';
import { buildEventIcs, detectOverlaps, isGoogleCalendarConfigured } from '../services/calendarService.js';
import { summarizeEventFeedback } from '../services/aiService.js';
import { AppError } from '../middleware/errorHandler.js';

export const gameSchema = z.object({
  title: z.string().trim().min(3).max(80),
  instructions: z.string().trim().min(5).max(300),
  timing_label: z.string().trim().max(60).optional(),
});

export const gameJoinSchema = z.object({
  response_note: z.string().trim().max(200).optional(),
});

export const feedbackSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5),
  belonging_score: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().min(5).max(600),
});

export const memorySchema = z.object({
  photo_url: z
    .string()
    .trim()
    .min(5)
    .max(7_000_000)
    .refine(
      (val) =>
        /^https?:\/\//i.test(val) ||
        /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(val),
      'Please attach an image file (PNG, JPG, WebP, GIF) or valid image URL.'
    ),
  caption: z.string().trim().max(200).optional(),
});

export function listGames(req, res) {
  const games = store.filter('networking_games', (g) => g.event_id === req.params.id).map((g) => {
    const parts = store.filter('game_participation', (p) => p.game_id === g.id);
    return {
      ...g,
      participant_count: parts.length,
      joined_by_me: req.user ? parts.some((p) => p.user_id === req.user.id) : false,
    };
  });
  res.json({ success: true, data: games });
}

export function createGame(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Organizer access required');
  }
  const game = store.insert('networking_games', {
    id: uid(),
    event_id: event.id,
    created_by: req.user.id,
    title: req.validated.title,
    instructions: req.validated.instructions,
    timing_label: req.validated.timing_label || 'During Event',
    is_active: true,
    created_at: new Date().toISOString(),
  });
  res.status(201).json({ success: true, data: game });
}

export function joinGame(req, res) {
  const game = store.findById('networking_games', req.params.gameId);
  if (!game) throw new AppError(404, 'GAME_NOT_FOUND', 'Icebreaker not found');
  const existing = store.findOne(
    'game_participation',
    (p) => p.game_id === game.id && p.user_id === req.user.id
  );
  if (existing) {
    return res.json({ success: true, data: existing });
  }
  const part = store.insert('game_participation', {
    id: uid(),
    game_id: game.id,
    user_id: req.user.id,
    response_note: req.validated?.response_note || '',
    participated_at: new Date().toISOString(),
  });
  res.status(201).json({ success: true, data: part });
}

export function getSchedule(req, res) {
  const regs = store.filter('registrations', (r) => r.user_id === req.user.id);
  const myGroupIds = new Set(
    store.filter('group_members', (m) => m.user_id === req.user.id).map((m) => m.group_id)
  );

  const items = regs
    .map((r) => {
      const evt = store.findById('events', r.event_id);
      if (!evt) return null;
      const squad = store.findOne(
        'groups',
        (g) => g.event_id === evt.id && myGroupIds.has(g.id)
      );
      return {
        event_id: evt.id,
        title: evt.title,
        category: evt.category,
        venue: evt.venue,
        starts_at: evt.starts_at,
        ends_at: evt.ends_at,
        is_post_event: evt.is_post_event,
        attendance_mode: r.attendance_mode,
        intention: r.intention,
        checked_in: Boolean(r.checked_in_at),
        squad: squad
          ? {
              id: squad.id,
              name: squad.name,
              squad_code: squad.squad_code,
              meetup_spot: squad.meetup_spot,
              meetup_time: squad.meetup_time,
            }
          : null,
      };
    })
    .filter(Boolean)
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));

  const upcoming = items.filter((i) => !i.is_post_event);
  const overlaps = detectOverlaps(upcoming);

  const reminders = upcoming.map((i) => ({
    event_id: i.event_id,
    title: i.title,
    message: i.squad
      ? `30m before doors: meet ${i.squad.name} (${i.squad.squad_code}) at ${i.squad.meetup_spot}`
      : `Still solo for ${i.title} — run Solo-to-Squad matching so you have a crew waiting!`,
    priority: i.squad ? 'normal' : 'action',
  }));

  res.json({
    success: true,
    data: {
      events: items,
      overlaps,
      reminders,
      google_calendar_configured: isGoogleCalendarConfigured(),
    },
  });
}

export function downloadEventIcs(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  let squad = null;
  if (req.user) {
    const myGroupIds = new Set(
      store.filter('group_members', (m) => m.user_id === req.user.id).map((m) => m.group_id)
    );
    squad = store.findOne('groups', (g) => g.event_id === event.id && myGroupIds.has(g.id));
  }
  const ics = buildEventIcs(event, squad);
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${event.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics"`
  );
  res.send(ics);
}

export function googleCalendarStatus(req, res) {
  const conn = store.findOne('calendar_connections', (c) => c.user_id === req.user.id);
  res.json({
    success: true,
    data: {
      configured: isGoogleCalendarConfigured(),
      connected: Boolean(conn),
      connected_email: conn?.connected_email || null,
      fallback: 'Standard 1-click .ics download is active for all calendar apps.',
    },
  });
}

export function listFeedback(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  const rows = store
    .filter('feedback', (f) => f.event_id === event.id)
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .map((f) => {
      const author = store.findById('profiles', f.user_id);
      return {
        ...f,
        author_name: author?.full_name || 'Student',
        author_initials: author?.avatar_initials || 'CP',
        author_color: author?.avatar_color || '#6D28D9',
      };
    });
  res.json({ success: true, data: rows });
}

export function submitFeedback(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

  const existing = store.findOne(
    'feedback',
    (f) => f.event_id === event.id && f.user_id === req.user.id
  );
  if (existing) {
    const updated = store.updateById('feedback', existing.id, {
      rating: req.validated.rating,
      belonging_score: req.validated.belonging_score ?? req.validated.rating,
      comment: req.validated.comment,
    });
    return res.json({ success: true, data: updated });
  }

  const row = store.insert('feedback', {
    id: uid(),
    event_id: event.id,
    user_id: req.user.id,
    rating: req.validated.rating,
    belonging_score: req.validated.belonging_score ?? req.validated.rating,
    comment: req.validated.comment,
    created_at: new Date().toISOString(),
  });
  res.status(201).json({ success: true, data: row });
}

export async function getFeedbackSummary(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Organizer access required');
  }
  const rows = store.filter('feedback', (f) => f.event_id === event.id);
  const summary = await summarizeEventFeedback(event, rows);
  res.json({ success: true, data: summary });
}

export function listMemories(req, res) {
  const rows = store
    .filter('event_media', (m) => m.event_id === req.params.id)
    .map((m) => {
      const author = store.findById('profiles', m.uploaded_by);
      return {
        ...m,
        author_name: author?.full_name || 'Student',
        author_initials: author?.avatar_initials || 'CP',
        author_color: author?.avatar_color || '#6D28D9',
      };
    });
  res.json({ success: true, data: rows });
}

export function addMemory(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  const media = store.insert('event_media', {
    id: uid(),
    event_id: event.id,
    group_id: null,
    uploaded_by: req.user.id,
    photo_url: req.validated.photo_url,
    caption: req.validated.caption || '',
    created_at: new Date().toISOString(),
  });
  res.status(201).json({
    success: true,
    data: {
      ...media,
      author_name: req.user.full_name,
      author_initials: req.user.avatar_initials,
      author_color: req.user.avatar_color,
    },
  });
}
