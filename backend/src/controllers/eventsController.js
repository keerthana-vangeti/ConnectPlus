import { z } from 'zod';
import { store, uid } from '../services/store.js';
import { withEventDetails } from '../services/eventDetails.js';
import { computeEventMatchScore, computeVibeBreakdown, computeGroupCompatibility, awardBadge } from '../services/matchingService.js';
import { detectOverlaps } from '../services/calendarService.js';
import { AppError } from '../middleware/errorHandler.js';

export const createEventSchema = z.object({
  title: z.string().trim().min(3).max(100),
  tagline: z.string().trim().max(160).optional(),
  description: z.string().trim().min(10).max(1200),
  category: z.string().trim().min(2).max(40),
  venue: z.string().trim().min(2).max(120),
  fee_type: z.enum(['free', 'paid']).default('free'),
  sponsors: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  starts_at: z.string().min(10),
  ends_at: z.string().min(10),
  capacity: z.coerce.number().int().min(5).max(5000).default(100),
  tags: z.array(z.string().trim().max(30)).max(8).default([]),
  default_meetup_spot: z.string().trim().max(120).optional(),
  default_icebreaker: z.string().trim().max(240).optional(),
  banner_url: z
    .string()
    .trim()
    .max(7_000_000)
    .refine(
      (val) =>
        !val ||
        /^https?:\/\//i.test(val) ||
        /^data:image\/(png|jpe?g|webp|gif);base64,/i.test(val),
      'Banner must be an uploaded image file or valid URL'
    )
    .optional(),
  sessions: z
    .array(
      z.object({
        title: z.string().trim().min(2).max(100),
        room: z.string().trim().max(80).optional(),
        starts_at: z.string().min(10),
        ends_at: z.string().min(10),
      })
    )
    .optional(),
});

export const sessionSchema = z.object({
  title: z.string().trim().min(2).max(100),
  room: z.string().trim().max(80).optional(),
  starts_at: z.string().min(10),
  ends_at: z.string().min(10),
});

export const registerSchema = z.object({
  attendance_mode: z.enum(['solo', 'with_friends']).default('solo'),
});

export const intentionSchema = z.object({
  intention: z.enum(['will_attend', 'running_late', 'unable_to_attend', 'unsure']),
});

export const checkInSchema = z.object({
  user_id: z.string().min(1),
  checked_in: z.boolean().default(true),
});

function formatEventCard(event, currentUser) {
  const { score, shared_tags } = computeEventMatchScore(currentUser, event);
  const vibe = computeVibeBreakdown(event, currentUser);
  const reg = currentUser
    ? store.findOne('registrations', (r) => r.event_id === event.id && r.user_id === currentUser.id)
    : null;
  const userGroup = currentUser
    ? store
        .filter('groups', (g) => g.event_id === event.id)
        .find((g) =>
          store.findOne('group_members', (m) => m.group_id === g.id && m.user_id === currentUser.id)
        )
    : null;

  const feedbackRows = store.filter('feedback', (f) => f.event_id === event.id);
  const avgRating = feedbackRows.length
    ? Number(
        (feedbackRows.reduce((s, f) => s + Number(f.rating || 0), 0) / feedbackRows.length).toFixed(1)
      )
    : null;

  return {
    ...withEventDetails(event),
    match_score: score,
    shared_tags,
    vibe_summary: vibe,
    avg_rating: avgRating,
    feedback_count: feedbackRows.length,
    my_registration: reg || null,
    my_group: userGroup
      ? { id: userGroup.id, name: userGroup.name, squad_code: userGroup.squad_code }
      : null,
  };
}

export function listEvents(req, res) {
  const { q = '', category = '', include_past = 'true' } = req.query;
  const query = String(q).trim().toLowerCase();
  const cat = String(category).trim().toLowerCase();

  let events = store.all('events').filter((e) => e.status !== 'cancelled');
  if (include_past === 'false') {
    events = events.filter((e) => !e.is_post_event);
  }
  if (query) {
    events = events.filter(
      (e) =>
        e.title.toLowerCase().includes(query) ||
        e.venue.toLowerCase().includes(query) ||
        (e.tagline || '').toLowerCase().includes(query) ||
        (e.tags || []).some((t) => t.toLowerCase().includes(query))
    );
  }
  if (cat && cat !== 'all') {
    events = events.filter((e) => e.category.toLowerCase() === cat);
  }

  const enriched = events
    .map((e) => formatEventCard(e, req.user))
    .sort((a, b) => {
      if (a.is_twist_featured !== b.is_twist_featured) return a.is_twist_featured ? -1 : 1;
      if (a.is_post_event !== b.is_post_event) return a.is_post_event ? 1 : -1;
      return b.match_score - a.match_score;
    });

  res.json({ success: true, data: enriched });
}

export function getEventDetail(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

  const card = formatEventCard(event, req.user);
  const sessions = store
    .filter('event_sessions', (s) => s.event_id === event.id)
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at));
  const sessionOverlaps = detectOverlaps(
    sessions.map((s) => ({ ...s, title: s.title }))
  );

  const savedPrefs = req.user
    ? store.findOne(
        'solo_match_preferences',
        (p) => p.event_id === event.id && p.user_id === req.user.id
      )
    : null;

  const groups = store
    .filter('groups', (g) => g.event_id === event.id)
    .map((g) => {
      const members = store.filter('group_members', (m) => m.group_id === g.id);
      const memberProfiles = members
        .map((m) => store.findById('profiles', m.user_id))
        .filter(Boolean)
        .map((p) => ({
          id: p.id,
          full_name: p.full_name,
          avatar_initials: p.avatar_initials,
          avatar_color: p.avatar_color,
          major: p.major,
          year: p.year,
        }));
      const isMember = req.user ? members.some((m) => m.user_id === req.user.id) : false;
      const compat = computeGroupCompatibility(req.user, savedPrefs, g);
      return {
        ...g,
        member_count: members.length,
        seats_left: Math.max(0, g.max_capacity - members.length),
        is_member: isMember,
        members_preview: memberProfiles,
        ...compat,
      };
    });

  const games = store.filter('networking_games', (gm) => gm.event_id === event.id).map((gm) => {
    const participants = store.filter('game_participation', (p) => p.game_id === gm.id);
    return {
      ...gm,
      participant_count: participants.length,
      joined_by_me: req.user ? participants.some((p) => p.user_id === req.user.id) : false,
    };
  });

    const memories = store.filter('event_media', (m) => m.event_id === event.id).map((m) => {
    const author = store.findById('profiles', m.uploaded_by);
    return {
      ...m,
      author_name: author?.full_name || 'Student',
      author_initials: author?.avatar_initials || 'CP',
      author_color: author?.avatar_color || '#6D28D9',
    };
  });

  const feedbackList = store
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

  const avgRating = feedbackList.length
    ? Number(
        (feedbackList.reduce((sum, f) => sum + Number(f.rating || 0), 0) / feedbackList.length).toFixed(1)
      )
    : null;
  const belongingRows = feedbackList.filter((f) => f.belonging_score != null);
  const avgBelonging = belongingRows.length
    ? Number(
        (
          belongingRows.reduce((sum, f) => sum + Number(f.belonging_score), 0) /
          belongingRows.length
        ).toFixed(1)
      )
    : null;

  const nextEvent = event.next_suggested_event_id
    ? store.findById('events', event.next_suggested_event_id)
    : null;

  const organizer = store.findById('profiles', event.organizer_id);

  res.json({
    success: true,
    data: {
      ...card,
      organizer: organizer
        ? { id: organizer.id, full_name: organizer.full_name, role: organizer.role }
        : null,
      sessions,
      session_overlaps: sessionOverlaps,
      groups,
      games,
      memories,
      feedback: feedbackList,
      rating_summary: {
        count: feedbackList.length,
        avg_rating: avgRating,
        avg_belonging_score: avgBelonging,
      },
      next_suggested_event: nextEvent
        ? { id: nextEvent.id, title: nextEvent.title, starts_at: nextEvent.starts_at, venue: nextEvent.venue, category: nextEvent.category }
        : null,
    },
  });
}

export function createEvent(req, res) {
  const payload = req.validated;
  if (!Number.isFinite(Date.parse(payload.starts_at)) || !Number.isFinite(Date.parse(payload.ends_at)) || new Date(payload.ends_at) <= new Date(payload.starts_at)) {
    throw new AppError(400, 'INVALID_DATES', 'End time must be after start time');
  }

  const event = store.insert('events', {
    id: uid(),
    organizer_id: req.user.id,
    title: payload.title,
    tagline: payload.tagline || payload.description.slice(0, 120),
    description: payload.description,
    category: payload.category,
    venue: payload.venue,
    fee_type: payload.fee_type,
    sponsors: payload.sponsors,
    starts_at: new Date(payload.starts_at).toISOString(),
    ends_at: new Date(payload.ends_at).toISOString(),
    capacity: payload.capacity,
    accent_gradient: 'linear-gradient(135deg, #1e1b4b 0%, #4338ca 50%, #ec4899 100%)',
    banner_url:
      payload.banner_url ||
      'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1200&q=80',
    tags: payload.tags.length ? payload.tags : [payload.category],
    default_meetup_spot: payload.default_meetup_spot || `${payload.venue} Main Entrance`,
    default_icebreaker: payload.default_icebreaker || `What are you most excited for at ${payload.title}?`,
    is_twist_featured: false,
    is_post_event: false,
    next_suggested_event_id: null,
    status: 'published',
    created_at: new Date().toISOString(),
  });

  const createdSessions = [];
  if (Array.isArray(payload.sessions)) {
    for (const s of payload.sessions) {
      createdSessions.push(
        store.insert('event_sessions', {
          id: uid(),
          event_id: event.id,
          title: s.title,
          room: s.room || payload.venue,
          starts_at: new Date(s.starts_at).toISOString(),
          ends_at: new Date(s.ends_at).toISOString(),
        })
      );
    }
  }

  res.status(201).json({
    success: true,
    data: {
      event,
      sessions: createdSessions,
      session_overlaps: detectOverlaps(createdSessions),
    },
  });
}

export function addSession(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Only the event organizer can add sessions');
  }
  const { title, room, starts_at, ends_at } = req.validated;
  if (new Date(ends_at) <= new Date(starts_at)) {
    throw new AppError(400, 'INVALID_DATES', 'Session end must be after start');
  }
  const session = store.insert('event_sessions', {
    id: uid(),
    event_id: event.id,
    title,
    room: room || event.venue,
    starts_at: new Date(starts_at).toISOString(),
    ends_at: new Date(ends_at).toISOString(),
  });
  const allSessions = store.filter('event_sessions', (s) => s.event_id === event.id);
  res.status(201).json({
    success: true,
    data: { session, overlaps: detectOverlaps(allSessions) },
  });
}

export function listEventAttendees(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  const isOwner = event.organizer_id === req.user.id || req.user.role === 'admin';
  const myReg = store.findOne(
    'registrations',
    (r) => r.event_id === event.id && r.user_id === req.user.id
  );
  if (!isOwner && !myReg) {
    // Privacy: Same Vibe, No Names Yet until registered!
    return res.json({
      success: true,
      data: {
        privacy_mode: 'anonymous_until_registered',
        vibe_summary: computeVibeBreakdown(event, req.user),
        attendees: [],
      },
    });
  }

  const eventGroups = store.filter('groups', (g) => g.event_id === event.id);
  const regs = store.filter('registrations', (r) => r.event_id === event.id);
  const attendees = regs.map((r) => {
    const p = store.findById('profiles', r.user_id);
    const squad = eventGroups.find((g) =>
      store.findOne('group_members', (m) => m.group_id === g.id && m.user_id === r.user_id)
    );
    return {
      user_id: r.user_id,
      full_name: p?.full_name || 'Student',
      avatar_initials: p?.avatar_initials || 'CP',
      avatar_color: p?.avatar_color || '#6D28D9',
      major: p?.major || '',
      year: p?.year || '',
      interests: p?.interests || [],
      attendance_mode: r.attendance_mode,
      intention: r.intention,
      checked_in: Boolean(r.checked_in_at),
      checked_in_at: r.checked_in_at,
      squad_id: squad?.id || null,
      squad_name: squad?.name || null,
      squad_code: squad?.squad_code || null,
    };
  });

  res.json({
    success: true,
    data: {
      privacy_mode: 'full',
      vibe_summary: computeVibeBreakdown(event, req.user),
      attendees,
    },
  });
}

export function registerForEvent(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

  const existing = store.findOne(
    'registrations',
    (r) => r.event_id === event.id && r.user_id === req.user.id
  );
  if (existing) {
    const updated = store.updateById('registrations', existing.id, {
      attendance_mode: req.validated.attendance_mode,
    });
    return res.json({ success: true, data: updated });
  }

  const count = store.filter('registrations', (r) => r.event_id === event.id).length;
  if (count >= event.capacity) {
    throw new AppError(409, 'EVENT_FULL', 'This event has reached full capacity');
  }

  const reg = store.insert('registrations', {
    id: uid(),
    event_id: event.id,
    user_id: req.user.id,
    attendance_mode: req.validated.attendance_mode,
    intention: 'will_attend',
    checked_in_at: null,
    checked_in_by: null,
    created_at: new Date().toISOString(),
  });

  res.status(201).json({ success: true, data: reg });
}

export function cancelRegistration(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  store.removeWhere(
    'registrations',
    (r) => r.event_id === event.id && r.user_id === req.user.id
  );
  const eventGroups = store.filter('groups', (g) => g.event_id === event.id);
  for (const g of eventGroups) {
    store.removeWhere(
      'group_members',
      (m) => m.group_id === g.id && m.user_id === req.user.id
    );
  }
  res.json({ success: true, data: { cancelled: true } });
}

export function updateIntention(req, res) {
  const reg = store.findOne(
    'registrations',
    (r) => r.event_id === req.params.id && r.user_id === req.user.id
  );
  if (!reg) {
    throw new AppError(404, 'NOT_REGISTERED', 'Register for this event before updating attendance pulse');
  }
  const updated = store.updateById('registrations', reg.id, {
    intention: req.validated.intention,
    updated_at: new Date().toISOString(),
  });
  res.json({ success: true, data: updated });
}

export function checkInAttendee(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Only the event organizer can check attendees in');
  }

  const reg = store.findOne(
    'registrations',
    (r) => r.event_id === event.id && r.user_id === req.validated.user_id
  );
  if (!reg) {
    throw new AppError(404, 'NOT_REGISTERED', 'Student is not registered for this event');
  }

  const updated = store.updateById('registrations', reg.id, {
    checked_in_at: req.validated.checked_in ? new Date().toISOString() : null,
    checked_in_by: req.validated.checked_in ? req.user.id : null,
  });

  if (req.validated.checked_in && reg.attendance_mode === 'solo') {
    awardBadge(
      reg.user_id,
      'solo_brave',
      'Solo Brave',
      'Checked in solo and showed up for the experience!'
    );
  }

  res.json({ success: true, data: updated });
}

export function getAttendanceSummary(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Organizer access required');
  }

  const regs = store.filter('registrations', (r) => r.event_id === event.id);
  const vibe = computeVibeBreakdown(event, null);
  const counts = {
    registered: regs.length,
    checked_in: regs.filter((r) => Boolean(r.checked_in_at)).length,
    awaiting_check_in: regs.filter((r) => !r.checked_in_at).length, // Never labeled "no-show"!
    will_attend: regs.filter((r) => r.intention === 'will_attend').length,
    running_late: regs.filter((r) => r.intention === 'running_late').length,
    unable_to_attend: regs.filter((r) => r.intention === 'unable_to_attend').length,
    unsure: regs.filter((r) => r.intention === 'unsure').length,
    not_set: regs.filter((r) => r.intention === 'not_set').length,
    solo_total: vibe.solo_count,
    solo_unmatched: vibe.unmatched_solo_count,
    squad_count: vibe.total_squads,
  };

  res.json({
    success: true,
    data: {
      event_id: event.id,
      event_title: event.title,
      counts,
      belonging_health_pct:
        vibe.solo_count === 0
          ? 100
          : Math.round(((vibe.solo_count - vibe.unmatched_solo_count) / vibe.solo_count) * 100),
      solo_risk_alert:
        vibe.unmatched_solo_count > 0
          ? `${vibe.unmatched_solo_count} solo attendee${vibe.unmatched_solo_count === 1 ? '' : 's'} still unmatched — higher drop-off risk.`
          : 'All solo attendees are matched into squads!',
    },
  });
}

export function getOrganizerOverview(req, res) {
  const owned =
    req.user.role === 'admin'
      ? store.all('events')
      : store.filter('events', (e) => e.organizer_id === req.user.id);

  const items = owned.map((evt) => {
    const regs = store.filter('registrations', (r) => r.event_id === evt.id);
    const vibe = computeVibeBreakdown(evt, null);
    const feedback = store.filter('feedback', (f) => f.event_id === evt.id);
    const avgBelonging = feedback.length
      ? Number(
          (
            feedback.reduce((sum, f) => sum + (f.belonging_score || f.rating || 0), 0) /
            feedback.length
          ).toFixed(1)
        )
      : null;
    return {
      id: evt.id,
      title: evt.title,
      category: evt.category,
      venue: evt.venue,
      starts_at: evt.starts_at,
      status: evt.status,
      is_post_event: evt.is_post_event,
      registered: regs.length,
      checked_in: regs.filter((r) => Boolean(r.checked_in_at)).length,
      solo_count: vibe.solo_count,
      solo_unmatched: vibe.unmatched_solo_count,
      squad_count: vibe.total_squads,
      feedback_count: feedback.length,
      avg_belonging: avgBelonging,
      belonging_health_pct:
        vibe.solo_count === 0
          ? 100
          : Math.round(((vibe.solo_count - vibe.unmatched_solo_count) / vibe.solo_count) * 100),
    };
  });

  const totals = {
    total_events: items.length,
    total_registered: items.reduce((s, i) => s + i.registered, 0),
    total_solo_unmatched: items.reduce((s, i) => s + i.solo_unmatched, 0),
    total_squads: items.reduce((s, i) => s + i.squad_count, 0),
    total_checked_in: items.reduce((s, i) => s + i.checked_in, 0),
  };

  res.json({ success: true, data: { totals, events: items } });
}
