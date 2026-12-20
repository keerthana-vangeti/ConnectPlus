import { z } from 'zod';
import { store, uid } from '../services/store.js';
import {
  autoMatchAllSoloUnmatched,
  awardBadge,
  computeGroupCompatibility,
  ensureRegistration,
  generateSquadCode,
  runSoloMatchForUser,
} from '../services/matchingService.js';
import { AppError } from '../middleware/errorHandler.js';

export const createGroupSchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().max(240).optional(),
  max_capacity: z.coerce.number().int().min(2).max(12).default(5),
  vibe_tags: z.array(z.string().trim().max(30)).max(5).optional(),
  meetup_spot: z.string().trim().max(120).optional(),
  meetup_note: z.string().trim().max(200).optional(),
});

export const soloMatchSchema = z.object({
  arrival_style: z.enum(['early_bird', 'on_time', 'chill_late']),
  social_energy: z.enum(['high_hype', 'down_to_chat', 'quiet_observer']),
  meetup_pref: z.enum(['grab_food', 'meet_at_gate', 'find_inside']),
  preferred_size: z.enum(['duo', 'squad']).default('squad'),
});

export const meetupUpdateSchema = z.object({
  meetup_spot: z.string().trim().min(2).max(120),
  meetup_time: z.string().optional(),
  meetup_note: z.string().trim().max(240).optional(),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1).max(1000),
});

function isMemberOrOrganizer(group, user) {
  if (!user) return false;
  const member = store.findOne(
    'group_members',
    (m) => m.group_id === group.id && m.user_id === user.id
  );
  if (member) return true;
  const event = store.findById('events', group.event_id);
  return event && (event.organizer_id === user.id || user.role === 'admin');
}

export function listGroups(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  const prefs = req.user
    ? store.findOne(
        'solo_match_preferences',
        (p) => p.event_id === event.id && p.user_id === req.user.id
      )
    : null;

  const groups = store
    .filter('groups', (g) => g.event_id === event.id)
    .map((g) => {
      const members = store.filter('group_members', (m) => m.group_id === g.id);
      return {
        ...g,
        member_count: members.length,
        seats_left: Math.max(0, g.max_capacity - members.length),
        is_member: req.user ? members.some((m) => m.user_id === req.user.id) : false,
        ...computeGroupCompatibility(req.user, prefs, g),
      };
    });

  res.json({ success: true, data: groups });
}

export function createGroup(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');

  ensureRegistration(event.id, req.user.id, 'solo');
  const code = generateSquadCode();
  const meetupTime = new Date(new Date(event.starts_at).getTime() - 30 * 60 * 1000).toISOString();

  const group = store.insert('groups', {
    id: uid(),
    event_id: event.id,
    name: req.validated.name,
    description: req.validated.description || 'Open squad — solo attendees welcome!',
    created_by: req.user.id,
    max_capacity: req.validated.max_capacity,
    vibe_tags: req.validated.vibe_tags?.length ? req.validated.vibe_tags : (event.tags || []).slice(0, 3),
    arrival_style: 'on_time',
    social_energy: 'down_to_chat',
    meetup_pref: 'meet_at_gate',
    squad_code: code,
    meetup_spot: req.validated.meetup_spot || event.default_meetup_spot || `${event.venue} Entrance`,
    meetup_time: meetupTime,
    meetup_note: req.validated.meetup_note || `Look for squad code ${code}!`,
    is_auto_formed: false,
    created_at: new Date().toISOString(),
  });

  store.insert('group_members', {
    group_id: group.id,
    user_id: req.user.id,
    joined_at: new Date().toISOString(),
  });

  store.insert('messages', {
    group_id: group.id,
    sender_id: null,
    body: `Welcome to ${group.name} (Squad ${code})! ${event.default_icebreaker || 'Say hi and share your excitement for the event!'}`,
    is_system_icebreaker: true,
    created_at: new Date().toISOString(),
  });

  awardBadge(
    req.user.id,
    'squad_starter',
    'Squad Starter',
    'Created an event squad with a Meetup Pin.'
  );

  res.status(201).json({ success: true, data: group });
}

export function soloMatch(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  const result = runSoloMatchForUser(event, req.user, req.validated);
  res.json({ success: true, data: result });
}

export function autoMatchAll(req, res) {
  const event = store.findById('events', req.params.id);
  if (!event) throw new AppError(404, 'EVENT_NOT_FOUND', 'Event not found');
  if (event.organizer_id !== req.user.id && req.user.role !== 'admin') {
    throw new AppError(403, 'FORBIDDEN', 'Organizer access required');
  }
  const result = autoMatchAllSoloUnmatched(event);
  res.json({ success: true, data: result });
}

export function getGroupDetail(req, res) {
  const group = store.findById('groups', req.params.groupId);
  if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Squad not found');

  if (!isMemberOrOrganizer(group, req.user)) {
    throw new AppError(
      403,
      'NOT_GROUP_MEMBER',
      'Join this squad first to view its Meetup Pin and private group chat.'
    );
  }

  const event = store.findById('events', group.event_id);
  const membersRaw = store.filter('group_members', (m) => m.group_id === group.id);
  const members = membersRaw
    .map((m) => {
      const p = store.findById('profiles', m.user_id);
      const reg = store.findOne(
        'registrations',
        (r) => r.event_id === group.event_id && r.user_id === m.user_id
      );
      if (!p) return null;
      return {
        id: p.id,
        full_name: p.full_name,
        avatar_initials: p.avatar_initials,
        avatar_color: p.avatar_color,
        major: p.major,
        year: p.year,
        interests: p.interests || [],
        intention: reg?.intention || 'not_set',
        checked_in: Boolean(reg?.checked_in_at),
        joined_at: m.joined_at,
      };
    })
    .filter(Boolean);

  const nextEvent = event?.next_suggested_event_id
    ? store.findById('events', event.next_suggested_event_id)
    : null;

  res.json({
    success: true,
    data: {
      ...group,
      event: event
        ? {
            id: event.id,
            title: event.title,
            venue: event.venue,
            starts_at: event.starts_at,
            ends_at: event.ends_at,
            category: event.category,
            is_post_event: event.is_post_event,
          }
        : null,
      member_count: members.length,
      seats_left: Math.max(0, group.max_capacity - members.length),
      members,
      keep_crew_next_event: nextEvent
        ? {
            id: nextEvent.id,
            title: nextEvent.title,
            starts_at: nextEvent.starts_at,
            venue: nextEvent.venue,
            category: nextEvent.category,
          }
        : null,
    },
  });
}

export function joinGroup(req, res) {
  const group = store.findById('groups', req.params.groupId);
  if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Squad not found');

  const already = store.findOne(
    'group_members',
    (m) => m.group_id === group.id && m.user_id === req.user.id
  );
  if (already) {
    return res.json({ success: true, data: { group_id: group.id, already_member: true } });
  }

  const currentCount = store.filter('group_members', (m) => m.group_id === group.id).length;
  if (currentCount >= group.max_capacity) {
    throw new AppError(409, 'GROUP_FULL', 'This squad just filled up — try Solo-to-Squad matching!');
  }

  ensureRegistration(group.event_id, req.user.id, 'solo');

  store.insert('group_members', {
    group_id: group.id,
    user_id: req.user.id,
    joined_at: new Date().toISOString(),
  });

  store.insert('messages', {
    group_id: group.id,
    sender_id: null,
    body: `${req.user.full_name.split(' ')[0]} joined ${group.name}! Drop a quick hello or update your Live Pulse.`,
    is_system_icebreaker: true,
    created_at: new Date().toISOString(),
  });

  awardBadge(
    req.user.id,
    'solo_brave',
    'Solo Brave',
    'Joined an event squad to experience campus nights together.'
  );

  res.status(201).json({
    success: true,
    data: { group_id: group.id, already_member: false, member_count: currentCount + 1 },
  });
}

export function leaveGroup(req, res) {
  const group = store.findById('groups', req.params.groupId);
  if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Squad not found');
  store.removeWhere(
    'group_members',
    (m) => m.group_id === group.id && m.user_id === req.user.id
  );
  res.json({ success: true, data: { left: true } });
}

export function updateMeetupPin(req, res) {
  const group = store.findById('groups', req.params.groupId);
  if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Squad not found');
  if (!isMemberOrOrganizer(group, req.user)) {
    throw new AppError(403, 'NOT_GROUP_MEMBER', 'Only squad members can update the Meetup Pin');
  }
  const updated = store.updateById('groups', group.id, {
    meetup_spot: req.validated.meetup_spot,
    ...(req.validated.meetup_time ? { meetup_time: req.validated.meetup_time } : {}),
    ...(req.validated.meetup_note !== undefined ? { meetup_note: req.validated.meetup_note } : {}),
  });

  store.insert('messages', {
    group_id: group.id,
    sender_id: null,
    body: `Meetup Pin updated by ${req.user.full_name.split(' ')[0]}: ${updated.meetup_spot}${updated.meetup_note ? ` — "${updated.meetup_note}"` : ''}`,
    is_system_icebreaker: true,
    created_at: new Date().toISOString(),
  });

  res.json({ success: true, data: updated });
}

export function listMessages(req, res) {
  const group = store.findById('groups', req.params.groupId);
  if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Squad not found');
  if (!isMemberOrOrganizer(group, req.user)) {
    throw new AppError(403, 'NOT_GROUP_MEMBER', 'Members-only squad chat');
  }
  const messages = store
    .filter('messages', (m) => m.group_id === group.id)
    .sort((a, b) => new Date(a.created_at) - new Date(b.created_at))
    .map((m) => {
      const sender = m.sender_id ? store.findById('profiles', m.sender_id) : null;
      return {
        ...m,
        sender_name: m.is_system_icebreaker ? 'Connect+ Icebreaker' : sender?.full_name || 'Student',
        sender_initials: m.is_system_icebreaker ? 'C+' : sender?.avatar_initials || 'CP',
        sender_color: m.is_system_icebreaker ? '#6D28D9' : sender?.avatar_color || '#4F46E5',
      };
    });

  res.json({ success: true, data: messages });
}

export function sendMessage(req, res) {
  const group = store.findById('groups', req.params.groupId);
  if (!group) throw new AppError(404, 'GROUP_NOT_FOUND', 'Squad not found');
  if (!isMemberOrOrganizer(group, req.user)) {
    throw new AppError(403, 'NOT_GROUP_MEMBER', 'Members-only squad chat');
  }
  const msg = store.insert('messages', {
    id: uid(),
    group_id: group.id,
    sender_id: req.user.id,
    body: req.validated.body,
    is_system_icebreaker: false,
    created_at: new Date().toISOString(),
  });
  res.status(201).json({
    success: true,
    data: {
      ...msg,
      sender_name: req.user.full_name,
      sender_initials: req.user.avatar_initials,
      sender_color: req.user.avatar_color,
    },
  });
}
