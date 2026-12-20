import { store, uid } from './store.js';

const ARRIVAL_LABELS = {
  early_bird: 'Early Bird',
  on_time: 'Right On Time',
  chill_late: 'Chill & Late',
};

const ENERGY_LABELS = {
  high_hype: 'Here for the Hype',
  down_to_chat: 'Down to Chat',
  quiet_observer: 'Quiet Observer',
};

const MEETUP_LABELS = {
  grab_food: 'Grab Food First',
  meet_at_gate: 'Meet at the Gate',
  find_inside: 'Find Inside',
};

export function generateSquadCode() {
  const num = Math.floor(100 + Math.random() * 899);
  return `CP-${num}`;
}

export function awardBadge(userId, badgeKey, badgeLabel, badgeDescription) {
  const existing = store.findOne(
    'user_badges',
    (b) => b.user_id === userId && b.badge_key === badgeKey
  );
  if (existing) return existing;
  return store.insert('user_badges', {
    user_id: userId,
    badge_key: badgeKey,
    badge_label: badgeLabel,
    badge_description: badgeDescription,
    earned_at: new Date().toISOString(),
  });
}

export function computeEventMatchScore(user, event) {
  if (!user || !Array.isArray(user.interests) || user.interests.length === 0) {
    return { score: 78, shared_tags: (event.tags || []).slice(0, 2) };
  }
  const userSet = new Set(user.interests.map((t) => t.toLowerCase()));
  const eventTags = event.tags || [];
  const shared = eventTags.filter((t) => userSet.has(t.toLowerCase()));
  const ratio = eventTags.length ? shared.length / eventTags.length : 0;
  const score = Math.min(99, Math.round(62 + ratio * 36));
  return { score, shared_tags: shared };
}

export function computeVibeBreakdown(event, currentUser) {
  const regs = store.filter('registrations', (r) => r.event_id === event.id);
  const prefs = store.filter('solo_match_preferences', (p) => p.event_id === event.id);
  const groups = store.filter('groups', (g) => g.event_id === event.id);

  const soloCount = regs.filter((r) => r.attendance_mode === 'solo').length;
  const matchedUserIds = new Set();
  for (const g of groups) {
    for (const m of store.filter('group_members', (gm) => gm.group_id === g.id)) {
      matchedUserIds.add(m.user_id);
    }
  }
  const unmatchedSoloCount = regs.filter(
    (r) => r.attendance_mode === 'solo' && !matchedUserIds.has(r.user_id)
  ).length;

  const userInterests = new Set((currentUser?.interests || []).map((t) => t.toLowerCase()));
  const sharedInterestAttendees = regs.filter((r) => {
    if (currentUser && r.user_id === currentUser.id) return false;
    const p = store.findById('profiles', r.user_id);
    if (!p) return false;
    return (p.interests || []).some((i) => userInterests.has(i.toLowerCase()));
  }).length;

  const arrivalCounts = { early_bird: 0, on_time: 0, chill_late: 0 };
  const energyCounts = { high_hype: 0, down_to_chat: 0, quiet_observer: 0 };
  for (const pref of prefs) {
    if (arrivalCounts[pref.arrival_style] !== undefined) arrivalCounts[pref.arrival_style] += 1;
    if (energyCounts[pref.social_energy] !== undefined) energyCounts[pref.social_energy] += 1;
  }

  const openSquads = groups.filter((g) => {
    const count = store.filter('group_members', (m) => m.group_id === g.id).length;
    return count < g.max_capacity;
  }).length;

  return {
    total_registered: regs.length,
    solo_count: soloCount,
    unmatched_solo_count: unmatchedSoloCount,
    shared_interest_count: sharedInterestAttendees,
    open_squads: openSquads,
    total_squads: groups.length,
    arrival_breakdown: arrivalCounts,
    energy_breakdown: energyCounts,
    vibe_labels: {
      arrival: ARRIVAL_LABELS,
      energy: ENERGY_LABELS,
      meetup: MEETUP_LABELS,
    },
  };
}

export function computeGroupCompatibility(user, prefs, group) {
  const members = store.filter('group_members', (m) => m.group_id === group.id);
  const memberProfiles = members
    .map((m) => store.findById('profiles', m.user_id))
    .filter(Boolean);

  let score = 60;
  const reasons = [];

  if (prefs) {
    if (group.arrival_style === prefs.arrival_style) {
      score += 14;
      reasons.push(`Same arrival: ${ARRIVAL_LABELS[prefs.arrival_style]}`);
    }
    if (group.social_energy === prefs.social_energy) {
      score += 14;
      reasons.push(`Same energy: ${ENERGY_LABELS[prefs.social_energy]}`);
    }
    if (group.meetup_pref === prefs.meetup_pref) {
      score += 6;
      reasons.push(`Meetup: ${MEETUP_LABELS[prefs.meetup_pref]}`);
    }
  }

  const userInterests = new Set((user?.interests || []).map((i) => i.toLowerCase()));
  const sharedSet = new Set();
  for (const tag of group.vibe_tags || []) {
    if (userInterests.has(tag.toLowerCase())) sharedSet.add(tag);
  }
  for (const mp of memberProfiles) {
    if (user && mp.id === user.id) continue;
    for (const i of mp.interests || []) {
      if (userInterests.has(i.toLowerCase())) sharedSet.add(i);
    }
  }
  const sharedTags = Array.from(sharedSet).slice(0, 4);
  score += Math.min(18, sharedTags.length * 6);
  if (sharedTags.length > 0) {
    reasons.push(`Shared interests: ${sharedTags.join(', ')}`);
  }

  return {
    compatibility_score: Math.min(99, score),
    shared_tags: sharedTags,
    reasons,
  };
}

export function suggestSquadName(event, prefs) {
  const prefixMap = {
    early_bird: 'Front-Row',
    on_time: 'Right-On-Time',
    chill_late: 'Midnight',
  };
  const suffixMap = {
    high_hype: 'Hype Crew',
    down_to_chat: 'Vibing Squad',
    quiet_observer: 'Chill Circle',
  };
  const prefix = prefixMap[prefs.arrival_style] || 'Campus';
  const suffix = suffixMap[prefs.social_energy] || 'Squad';
  const tag = (event.tags && event.tags[0]) || event.category || 'Events';
  return `${prefix} ${tag} ${suffix}`;
}

export function ensureRegistration(eventId, userId, mode = 'solo') {
  let reg = store.findOne(
    'registrations',
    (r) => r.event_id === eventId && r.user_id === userId
  );
  if (!reg) {
    reg = store.insert('registrations', {
      event_id: eventId,
      user_id: userId,
      attendance_mode: mode,
      intention: 'will_attend',
      checked_in_at: null,
      checked_in_by: null,
      created_at: new Date().toISOString(),
    });
  } else if (reg.attendance_mode !== mode) {
    reg = store.updateById('registrations', reg.id, { attendance_mode: mode });
  }
  return reg;
}

export function saveSoloPreferences(eventId, userId, prefs) {
  const existing = store.findOne(
    'solo_match_preferences',
    (p) => p.event_id === eventId && p.user_id === userId
  );
  if (existing) {
    return store.updateById('solo_match_preferences', existing.id, {
      arrival_style: prefs.arrival_style,
      social_energy: prefs.social_energy,
      meetup_pref: prefs.meetup_pref,
      preferred_size: prefs.preferred_size || 'squad',
    });
  }
  return store.insert('solo_match_preferences', {
    event_id: eventId,
    user_id: userId,
    arrival_style: prefs.arrival_style,
    social_energy: prefs.social_energy,
    meetup_pref: prefs.meetup_pref,
    preferred_size: prefs.preferred_size || 'squad',
    created_at: new Date().toISOString(),
  });
}

export function runSoloMatchForUser(event, user, prefs) {
  ensureRegistration(event.id, user.id, 'solo');
  saveSoloPreferences(event.id, user.id, prefs);
  const wantDuo = prefs.preferred_size === 'duo';

  // If user is already in a squad for this event, return it cleanly
  const eventGroups = store.filter('groups', (g) => g.event_id === event.id);
  for (const g of eventGroups) {
    const isMember = store.findOne(
      'group_members',
      (gm) => gm.group_id === g.id && gm.user_id === user.id
    );
    if (isMember) {
      const compat = computeGroupCompatibility(user, prefs, g);
      return {
        matched_mode: 'existing_member',
        rerouted_from_full: false,
        group: g,
        ...compat,
      };
    }
  }

  let fullMatchingFound = false;

  // Score all squads for this event, tracking whether a compatible duo/squad was already full (Warm Reroute!)
  const candidates = eventGroups
    .map((g) => {
      const count = store.filter('group_members', (m) => m.group_id === g.id).length;
      const compat = computeGroupCompatibility(user, prefs, g);
      if (count >= g.max_capacity) {
        if (compat.compatibility_score >= 70) fullMatchingFound = true;
        return null;
      }
      if (wantDuo && g.max_capacity > 2) {
        return { group: g, memberCount: count, ...compat, compatibility_score: compat.compatibility_score - 8 };
      }
      return { group: g, memberCount: count, ...compat };
    })
    .filter(Boolean)
    .sort((a, b) => b.compatibility_score - a.compatibility_score || a.memberCount - b.memberCount);

  if (candidates.length > 0 && candidates[0].compatibility_score >= 70) {
    const best = candidates[0];
    store.insert('group_members', {
      group_id: best.group.id,
      user_id: user.id,
      joined_at: new Date().toISOString(),
    });
    store.insert('messages', {
      group_id: best.group.id,
      sender_id: null,
      body: `${user.full_name.split(' ')[0]} joined via Solo-to-Squad (${best.compatibility_score}% vibe match)! Say hi and confirm if you're meeting at ${best.group.meetup_spot || event.default_meetup_spot}.`,
      is_system_icebreaker: true,
      created_at: new Date().toISOString(),
    });
    awardBadge(
      user.id,
      'solo_brave',
      'Solo Brave',
      'Turned going alone into joining a compatible event squad.'
    );
    return {
      matched_mode: fullMatchingFound ? 'warm_rerouted' : 'joined_existing_squad',
      rerouted_from_full: fullMatchingFound,
      group: best.group,
      compatibility_score: best.compatibility_score,
      shared_tags: best.shared_tags,
      reasons: fullMatchingFound
        ? ['Earlier matching duo/squad was already full — auto-rerouted to best open match', ...best.reasons]
        : best.reasons,
    };
  }

  // Otherwise form a fresh Duo (max 2) or Squad (max 5) automatically with Meetup Pin & First Icebreaker
  const meetupDate = new Date(new Date(event.starts_at).getTime() - 30 * 60 * 1000).toISOString();
  const code = generateSquadCode();
  const newGroup = store.insert('groups', {
    id: uid(),
    event_id: event.id,
    name: wantDuo ? `1:1 Buddy Duo · ${(event.tags && event.tags[0]) || event.category}` : suggestSquadName(event, prefs),
    description: wantDuo
      ? `1:1 Buddy Duo (${ARRIVAL_LABELS[prefs.arrival_style]} · ${ENERGY_LABELS[prefs.social_energy]}) — locks automatically at 2/2 so nobody gets left hanging.`
      : `Auto-formed for ${ARRIVAL_LABELS[prefs.arrival_style]} · ${ENERGY_LABELS[prefs.social_energy]} solo attendees.`,
    created_by: user.id,
    max_capacity: wantDuo ? 2 : 5,
    vibe_tags: (user.interests || event.tags || []).slice(0, 3),
    arrival_style: prefs.arrival_style,
    social_energy: prefs.social_energy,
    meetup_pref: prefs.meetup_pref,
    squad_code: code,
    meetup_spot: event.default_meetup_spot || `${event.venue} Main Entrance`,
    meetup_time: meetupDate,
    meetup_note: `Look for squad code ${code} · ${MEETUP_LABELS[prefs.meetup_pref]}`,
    is_auto_formed: true,
    created_at: new Date().toISOString(),
  });

  store.insert('group_members', {
    group_id: newGroup.id,
    user_id: user.id,
    joined_at: new Date().toISOString(),
  });

  store.insert('messages', {
    group_id: newGroup.id,
    sender_id: null,
    body: `Welcome to ${newGroup.name} (Squad ${code})! ${event.default_icebreaker || 'Introduce yourself with one word for your vibe tonight!'}`,
    is_system_icebreaker: true,
    created_at: new Date().toISOString(),
  });

  awardBadge(
    user.id,
    'squad_starter',
    'Squad Starter',
    'Anchored a fresh event squad with an automatic Meetup Pin.'
  );

  return {
    matched_mode: 'created_new_squad',
    group: newGroup,
    compatibility_score: 96,
    shared_tags: newGroup.vibe_tags,
    reasons: [
      `Style: ${ARRIVAL_LABELS[prefs.arrival_style]}`,
      `Energy: ${ENERGY_LABELS[prefs.social_energy]}`,
      'Fresh squad opened for matching solo attendees',
    ],
  };
}

export function autoMatchAllSoloUnmatched(event) {
  const regs = store.filter(
    'registrations',
    (r) => r.event_id === event.id && r.attendance_mode === 'solo'
  );
  const eventGroups = store.filter('groups', (g) => g.event_id === event.id);
  const memberIds = new Set();
  for (const g of eventGroups) {
    for (const m of store.filter('group_members', (gm) => gm.group_id === g.id)) {
      memberIds.add(m.user_id);
    }
  }

  const unmatched = regs.filter((r) => !memberIds.has(r.user_id));
  const results = [];

  for (const reg of unmatched) {
    const user = store.findById('profiles', reg.user_id);
    if (!user) continue;
    const savedPref = store.findOne(
      'solo_match_preferences',
      (p) => p.event_id === event.id && p.user_id === user.id
    );
    const prefs = savedPref || {
      arrival_style: 'on_time',
      social_energy: 'down_to_chat',
      meetup_pref: 'meet_at_gate',
    };
    const match = runSoloMatchForUser(event, user, prefs);
    results.push({
      user_id: user.id,
      full_name: user.full_name,
      squad_id: match.group.id,
      squad_name: match.group.name,
      squad_code: match.group.squad_code,
      matched_mode: match.matched_mode,
      compatibility_score: match.compatibility_score,
    });
  }

  return {
    matched_count: results.length,
    results,
  };
}

export { ARRIVAL_LABELS, ENERGY_LABELS, MEETUP_LABELS };
