import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { fileURLToPath } from 'node:url';
import { AsyncLocalStorage } from 'node:async_hooks';
import { config } from '../config/env.js';

function localStorePath() {
  return path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../data/store.json');
}

export function uid() {
  return crypto.randomUUID();
}

function isoOffset(daysFromNow, hour = 18, minute = 30) {
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

function ensureCalendarSamplesV1(data) {
  if (data.seed_versions?.includes('calendar-samples-v1')) return false;
  const organizer = '11111111-1111-4111-8111-111111111199';
  const samples = [
    {
      id: '22222222-2222-4222-8222-222222222207', title: 'Canvas & Chai Workshop',
      tagline: 'Paint, sip chai and meet the artists around you.',
      description: 'A beginner-friendly painting session with shared supplies and a relaxed exhibition at the end.',
      category: 'Art', venue: 'Creative Studio 101', starts_at: isoOffset(12, 16, 0), ends_at: isoOffset(12, 18, 0),
      fee_type: 'free', sponsors: ['Art Collective'], capacity: 45, tags: ['Art', 'Design'],
      accent_gradient: 'linear-gradient(135deg, #831843, #db2777, #f9a8d4)',
      default_meetup_spot: 'Creative Studio entrance', default_icebreaker: 'What would you paint today?',
    },
    {
      id: '22222222-2222-4222-8222-222222222208', title: 'City Lights Quiz Night',
      tagline: 'Trivia, team rounds and a little friendly competition.',
      description: 'Join a welcoming team quiz covering films, music, technology and general knowledge.',
      category: 'Quiz', venue: 'Community Hall', starts_at: isoOffset(15, 18, 0), ends_at: isoOffset(15, 20, 0),
      fee_type: 'paid', sponsors: ['Quiz Society'], capacity: 90, tags: ['Trivia', 'Social'],
      accent_gradient: 'linear-gradient(135deg, #1e1b4b, #4f46e5, #38bdf8)',
      default_meetup_spot: 'Community Hall foyer', default_icebreaker: 'Which trivia category is your strongest?',
    },
  ];
  data.events ??= [];
  for (const event of samples) {
    if (!data.events.some((existing) => existing.id === event.id)) {
      data.events.push({ organizer_id: organizer, status: 'published', is_post_event: false, created_at: new Date().toISOString(), ...event });
    }
  }
  data.seed_versions = [...(data.seed_versions || []), 'calendar-samples-v1'];
  return true;
}

export function ensureCalendarSamples(data) {
  const addedV1 = ensureCalendarSamplesV1(data);
  if (data.seed_versions?.includes('calendar-samples-v2')) return addedV1;
  const organizer = '11111111-1111-4111-8111-111111111199';
  const samples = [
    {
      id: '22222222-2222-4222-8222-222222222209', title: 'Soundwave Open Mic',
      tagline: 'An evening of acoustic sets and original poetry.',
      description: 'Share a song, read a poem or enjoy performances from local student artists.',
      category: 'Music', venue: 'Student Centre Stage', starts_at: isoOffset(18, 17, 30), ends_at: isoOffset(18, 20, 0),
      fee_type: 'free', sponsors: ['Music Society'], capacity: 70, tags: ['Music', 'Poetry'],
      accent_gradient: 'linear-gradient(135deg, #0f766e, #14b8a6, #99f6e4)',
      default_meetup_spot: 'Student Centre foyer', default_icebreaker: 'What song would you perform?',
    },
    {
      id: '22222222-2222-4222-8222-222222222210', title: 'Future Founders Meetup',
      tagline: 'Pitch ideas and meet aspiring founders.',
      description: 'A friendly meetup featuring short startup pitches, feedback and networking.',
      category: 'Workshop', venue: 'Innovation Lab', starts_at: isoOffset(21, 16, 0), ends_at: isoOffset(21, 18, 30),
      fee_type: 'paid', sponsors: ['Entrepreneurship Cell'], capacity: 50, tags: ['Startup', 'Networking'],
      accent_gradient: 'linear-gradient(135deg, #1e3a8a, #2563eb, #93c5fd)',
      default_meetup_spot: 'Innovation Lab entrance', default_icebreaker: 'What problem would your startup solve?',
    },
    {
      id: '22222222-2222-4222-8222-222222222211', title: 'Sunrise Sports Social',
      tagline: 'Easy outdoor games and a fresh start.',
      description: 'Try casual badminton and team games followed by a relaxed breakfast meetup.',
      category: 'Sports', venue: 'East Sports Grounds', starts_at: isoOffset(25, 7, 0), ends_at: isoOffset(25, 9, 0),
      fee_type: 'free', sponsors: ['Sports Club'], capacity: 60, tags: ['Sports', 'Outdoors'],
      accent_gradient: 'linear-gradient(135deg, #9a3412, #f97316, #fdba74)',
      default_meetup_spot: 'East Grounds gate', default_icebreaker: 'Which outdoor game do you enjoy?',
    },
  ];
  data.events ??= [];
  for (const event of samples) {
    if (!data.events.some((existing) => existing.id === event.id)) {
      data.events.push({ organizer_id: organizer, status: 'published', is_post_event: false, created_at: new Date().toISOString(), ...event });
    }
  }
  data.seed_versions = [...(data.seed_versions || []), 'calendar-samples-v2'];
  return true;
}

export function buildSeedData() {
  const demoHash = bcrypt.hashSync(config.demoPassword, 8);

  const ids = {
    aarav: '11111111-1111-4111-8111-111111111101',
    maya: '11111111-1111-4111-8111-111111111102',
    zoe: '11111111-1111-4111-8111-111111111103',
    rohan: '11111111-1111-4111-8111-111111111104',
    ananya: '11111111-1111-4111-8111-111111111105',
    dev: '11111111-1111-4111-8111-111111111106',
    kabir: '11111111-1111-4111-8111-111111111107',
    leila: '11111111-1111-4111-8111-111111111108',
    priyaOrg: '11111111-1111-4111-8111-111111111199',

    evtConcert: '22222222-2222-4222-8222-222222222201',
    evtRooftop: '22222222-2222-4222-8222-222222222202',
    evtFilm: '22222222-2222-4222-8222-222222222203',
    evtHack: '22222222-2222-4222-8222-222222222204',
    evtFood: '22222222-2222-4222-8222-222222222205',
    evtPolaroid: '22222222-2222-4222-8222-222222222206',

    grpIndieEarly: '33333333-3333-4333-8333-333333333301',
    grpChillBack: '33333333-3333-4333-8333-333333333302',
    grpRooftopCrew: '33333333-3333-4333-8333-333333333303',
    grpPolaroidCrew: '33333333-3333-4333-8333-333333333304',
  };

  return {
    college_domains: [
      { id: uid(), domain: 'campus.edu', campus_name: 'Connect+ Demo University', is_active: true },
      { id: uid(), domain: 'student.campus.edu', campus_name: 'Connect+ Student Mail', is_active: true },
      { id: uid(), domain: 'uni.edu', campus_name: 'Partner Campus University', is_active: true },
    ],
    profiles: [
      {
        id: ids.aarav,
        email: 'aarav@campus.edu',
        password_hash: demoHash,
        full_name: 'Aarav Sharma',
        avatar_initials: 'AS',
        avatar_color: '#6D28D9',
        role: 'student',
        is_college_verified: true,
        major: 'Computer Science',
        year: '2nd Year',
        bio: 'New to campus gigs. Loves indie rock, synth pop, and late-night street photography.',
        interests: ['Indie Rock', 'Live Music', 'Photography', 'Design', 'Coffee'],
        demo_story: 'Solo attendee — test Solo-to-Squad matching on Neon Nights!',
        created_at: isoOffset(-30, 10, 0),
      },
      {
        id: ids.maya,
        email: 'maya@campus.edu',
        password_hash: demoHash,
        full_name: 'Maya Krishnan',
        avatar_initials: 'MK',
        avatar_color: '#DB2777',
        role: 'student',
        is_college_verified: true,
        major: 'Visual Design',
        year: '3rd Year',
        bio: 'Went solo to my first campus walk — left with a whole crew. Always down for rooftop sets.',
        interests: ['Indie Rock', 'Live Music', 'Photography', 'Film', 'Art'],
        demo_story: 'Connected student — explore Connect+ Passport & squad chat.',
        created_at: isoOffset(-60, 12, 0),
      },
      {
        id: ids.zoe,
        email: 'zoe@campus.edu',
        password_hash: demoHash,
        full_name: 'Zoe Fernandez',
        avatar_initials: 'ZF',
        avatar_color: '#0891B2',
        role: 'student',
        is_college_verified: true,
        major: 'Media Studies',
        year: '2nd Year',
        bio: 'Front-row energy & iced lattes before every set.',
        interests: ['Indie Rock', 'Live Music', 'Film', 'Street Food'],
        created_at: isoOffset(-40, 9, 0),
      },
      {
        id: ids.rohan,
        email: 'rohan@campus.edu',
        password_hash: demoHash,
        full_name: 'Rohan Nair',
        avatar_initials: 'RN',
        avatar_color: '#EA580C',
        role: 'student',
        is_college_verified: true,
        major: 'Electrical Eng.',
        year: '1st Year',
        bio: 'First semester here, trying to say yes to more campus nights.',
        interests: ['Live Music', 'Tech', 'Coffee', 'Street Food'],
        created_at: isoOffset(-15, 11, 0),
      },
      {
        id: ids.ananya,
        email: 'ananya@campus.edu',
        password_hash: demoHash,
        full_name: 'Ananya Verma',
        avatar_initials: 'AV',
        avatar_color: '#059669',
        role: 'student',
        is_college_verified: true,
        major: 'Psychology',
        year: '3rd Year',
        bio: 'Quiet observer at first, unstoppable chatterbox once the playlist hits.',
        interests: ['Photography', 'Film', 'Acoustic', 'Art'],
        created_at: isoOffset(-50, 15, 0),
      },
      {
        id: ids.dev,
        email: 'dev@campus.edu',
        password_hash: demoHash,
        full_name: 'Dev Patel',
        avatar_initials: 'DP',
        avatar_color: '#4F46E5',
        role: 'student',
        is_college_verified: true,
        major: 'Architecture',
        year: '2nd Year',
        bio: 'Sketching venues, collecting Polaroids, hunting the best momos on campus.',
        interests: ['Design', 'Photography', 'Street Food', 'Tech'],
        created_at: isoOffset(-22, 16, 0),
      },
      {
        id: ids.kabir,
        email: 'kabir@campus.edu',
        password_hash: demoHash,
        full_name: 'Kabir Mehta',
        avatar_initials: 'KM',
        avatar_color: '#CA8A04',
        role: 'student',
        is_college_verified: true,
        major: 'Economics',
        year: '1st Year',
        bio: 'Came solo for the indie headliner, hoping to find people who sing every lyric.',
        interests: ['Indie Rock', 'Live Music', 'Acoustic', 'Sports'],
        created_at: isoOffset(-12, 14, 0),
      },
      {
        id: ids.leila,
        email: 'leila@campus.edu',
        password_hash: demoHash,
        full_name: 'Leila Hassan',
        avatar_initials: 'LH',
        avatar_color: '#9333EA',
        role: 'student',
        is_college_verified: true,
        major: 'Data Science',
        year: '4th Year',
        bio: 'Hackathons by day, rooftop concerts by night.',
        interests: ['Tech', 'Live Music', 'Coffee', 'Film'],
        created_at: isoOffset(-70, 10, 0),
      },
      {
        id: ids.priyaOrg,
        email: 'priya.org@campus.edu',
        password_hash: demoHash,
        full_name: 'Priya Menon',
        avatar_initials: 'PM',
        avatar_color: '#111827',
        role: 'organizer',
        is_college_verified: true,
        major: 'Campus Events Lead',
        year: 'Student Union',
        bio: 'Leading Connect+ programming so nobody skips a great night alone.',
        interests: ['Live Music', 'Design', 'Community'],
        demo_story: 'Organizer — view Belonging Health, Solo-Risk Alerts & AI Summary.',
        created_at: isoOffset(-90, 9, 0),
      },
    ],
    events: [
      {
        id: ids.evtConcert,
        organizer_id: ids.priyaOrg,
        title: 'Neon Nights Live Concert',
        tagline: 'Three student indie bands under open skies — zero reason to skip it solo.',
        description:
          'Our flagship semester concert featuring The Glass Pigeons, Velvet Static, and DJ Mirai. Whether you already have a crew or you are walking in alone, our Solo-to-Squad matcher pairs you with 3–5 compatible students before the doors even open.',
        category: 'Concert',
        venue: 'Open Air Amphitheatre',
        starts_at: isoOffset(2, 19, 0),
        ends_at: isoOffset(2, 22, 30),
        capacity: 180,
        accent_gradient: 'linear-gradient(135deg, #2e1065 0%, #6d28d9 45%, #ec4899 100%)',
        banner_url: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1200&q=80',
        tags: ['Indie Rock', 'Live Music', 'Photography', 'Design'],
        default_meetup_spot: 'Main Gate Fountain (Purple Banner)',
        default_icebreaker: 'Concert Warm-up: Drop the one song you are dying to hear live tonight!',
        is_twist_featured: true,
        is_post_event: false,
        next_suggested_event_id: ids.evtRooftop,
        status: 'published',
        created_at: isoOffset(-10, 12, 0),
      },
      {
        id: ids.evtRooftop,
        organizer_id: ids.priyaOrg,
        title: 'Acoustic Rooftop Jam',
        tagline: 'Fairy lights, unplugged guitars, and hot cocoa on Terrace B.',
        description:
          'An intimate sunset acoustic circle curated especially for returning squads and first-time solo attendees. Open mic slots happen in the second half.',
        category: 'Music',
        venue: 'Student Center Terrace B',
        starts_at: isoOffset(5, 18, 0),
        ends_at: isoOffset(5, 20, 30),
        capacity: 65,
        accent_gradient: 'linear-gradient(135deg, #0f172a 0%, #3730a3 55%, #f59e0b 100%)',
        banner_url: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1200&q=80',
        tags: ['Acoustic', 'Live Music', 'Coffee', 'Indie Rock'],
        default_meetup_spot: 'East Elevator Lobby, 4th Floor',
        default_icebreaker: 'Which artist would be your dream tiny rooftop set?',
        is_twist_featured: false,
        is_post_event: false,
        next_suggested_event_id: ids.evtFilm,
        status: 'published',
        created_at: isoOffset(-8, 12, 0),
      },
      {
        id: ids.evtFilm,
        organizer_id: ids.priyaOrg,
        title: 'Indie Film Under the Stars',
        tagline: 'Blankets on the quad, curated short films, and post-credits chai chat.',
        description:
          'Two festival-favorite indie shorts followed by a chill audience talkback. Ideal low-pressure night if you prefer quiet observers over loud crowds.',
        category: 'Film & Arts',
        venue: 'South Quad Lawn',
        starts_at: isoOffset(5, 19, 30),
        ends_at: isoOffset(5, 22, 0),
        capacity: 110,
        accent_gradient: 'linear-gradient(135deg, #0c4a6e 0%, #0284c7 55%, #38bdf8 100%)',
        banner_url: 'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=1200&q=80',
        tags: ['Film', 'Art', 'Photography', 'Coffee'],
        default_meetup_spot: 'Popcorn Stall by the Pine Tree',
        default_icebreaker: 'Hot take time: What is a comfort movie you can rewatch endlessly?',
        is_twist_featured: false,
        is_post_event: false,
        next_suggested_event_id: ids.evtFood,
        status: 'published',
        created_at: isoOffset(-6, 12, 0),
      },
      {
        id: ids.evtHack,
        organizer_id: ids.priyaOrg,
        title: 'Midnight Hack & Chai Sprint',
        tagline: 'Build something weird in 6 hours — solo builders auto-matched into teams.',
        description:
          'Don’t have a hackathon team? Our Solo-to-Squad matcher forms balanced designer + developer squads 24 hours before kickoff.',
        category: 'Tech',
        venue: 'Innovation Lab 204',
        starts_at: isoOffset(8, 17, 0),
        ends_at: isoOffset(8, 23, 0),
        capacity: 80,
        accent_gradient: 'linear-gradient(135deg, #064e3b 0%, #059669 50%, #34d399 100%)',
        banner_url: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80',
        tags: ['Tech', 'Design', 'Coffee'],
        default_meetup_spot: 'Lab 204 Whiteboards',
        default_icebreaker: 'What is one tiny campus annoyance you would automate overnight?',
        is_twist_featured: false,
        is_post_event: false,
        next_suggested_event_id: ids.evtFood,
        status: 'published',
        created_at: isoOffset(-5, 12, 0),
      },
      {
        id: ids.evtFood,
        organizer_id: ids.priyaOrg,
        title: 'Campus Street Food Crawl',
        tagline: 'Five hidden-gem stalls, one walking squad, zero awkward silence.',
        description:
          'A guided taste walk around the student district ending with kulhad chai. Groups of 5 share tasting platters so everyone tries everything.',
        category: 'Social',
        venue: 'West Gate Arch',
        starts_at: isoOffset(10, 17, 30),
        ends_at: isoOffset(10, 20, 0),
        capacity: 50,
        accent_gradient: 'linear-gradient(135deg, #7c2d12 0%, #ea580c 55%, #fbbf24 100%)',
        banner_url: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=1200&q=80',
        tags: ['Street Food', 'Coffee', 'Live Music'],
        default_meetup_spot: 'West Gate Arch Steps',
        default_icebreaker: 'Sweet or spicy first stop — vote now!',
        is_twist_featured: false,
        is_post_event: false,
        next_suggested_event_id: ids.evtConcert,
        status: 'published',
        created_at: isoOffset(-4, 12, 0),
      },
      {
        id: ids.evtPolaroid,
        organizer_id: ids.priyaOrg,
        title: 'Polaroid Walk: Golden Hour',
        tagline: 'Completed walk — browse squad memories and keep the crew together.',
        description:
          'A sunset campus photo walk where 18 solo students paired into 4 squads and left with printed snapshots and new friends.',
        category: 'Photography',
        venue: 'Botanical Courtyard',
        starts_at: isoOffset(-4, 17, 0),
        ends_at: isoOffset(-4, 19, 0),
        capacity: 40,
        accent_gradient: 'linear-gradient(135deg, #4c1d95 0%, #be185d 55%, #fb923c 100%)',
        banner_url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1200&q=80',
        tags: ['Photography', 'Art', 'Design', 'Indie Rock'],
        default_meetup_spot: 'Courtyard Sundial',
        default_icebreaker: 'What is the coolest shadow or texture you spotted on campus today?',
        is_twist_featured: false,
        is_post_event: true,
        next_suggested_event_id: ids.evtConcert,
        status: 'completed',
        created_at: isoOffset(-18, 12, 0),
      },
    ],
    event_sessions: [
      { id: uid(), event_id: ids.evtConcert, title: 'Gates & Squad Meetup', room: 'Main Gate Fountain', starts_at: isoOffset(2, 18, 30), ends_at: isoOffset(2, 19, 0) },
      { id: uid(), event_id: ids.evtConcert, title: 'Opener: The Glass Pigeons', room: 'Main Stage', starts_at: isoOffset(2, 19, 0), ends_at: isoOffset(2, 20, 0) },
      { id: uid(), event_id: ids.evtConcert, title: 'Headliner: Velvet Static', room: 'Main Stage', starts_at: isoOffset(2, 20, 15), ends_at: isoOffset(2, 21, 30) },
      { id: uid(), event_id: ids.evtConcert, title: 'DJ Mirai Closing Set', room: 'Lawn Deck', starts_at: isoOffset(2, 21, 30), ends_at: isoOffset(2, 22, 30) },
      { id: uid(), event_id: ids.evtRooftop, title: 'Acoustic Circle & Hot Cocoa', room: 'Terrace B', starts_at: isoOffset(5, 18, 0), ends_at: isoOffset(5, 19, 15) },
      { id: uid(), event_id: ids.evtRooftop, title: 'Open Mic Slots', room: 'Terrace B', starts_at: isoOffset(5, 19, 15), ends_at: isoOffset(5, 20, 30) },
      { id: uid(), event_id: ids.evtFilm, title: 'Short Film Screening', room: 'South Quad', starts_at: isoOffset(5, 19, 30), ends_at: isoOffset(5, 21, 15) },
      { id: uid(), event_id: ids.evtPolaroid, title: 'Golden Hour Photo Walk', room: 'Botanical Courtyard', starts_at: isoOffset(-4, 17, 0), ends_at: isoOffset(-4, 19, 0) },
    ],
    registrations: [
      // Neon Nights Concert — vibrant solo crowd!
      { id: uid(), event_id: ids.evtConcert, user_id: ids.maya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-3, 14, 0) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.zoe, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-3, 15, 0) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.kabir, attendance_mode: 'solo', intention: 'running_late', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-2, 11, 0) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.ananya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-2, 12, 0) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.rohan, attendance_mode: 'solo', intention: 'unsure', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-1, 18, 0) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.dev, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-1, 19, 0) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.leila, attendance_mode: 'with_friends', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-1, 20, 0) },

      // Acoustic Rooftop
      { id: uid(), event_id: ids.evtRooftop, user_id: ids.maya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-2, 10, 0) },
      { id: uid(), event_id: ids.evtRooftop, user_id: ids.ananya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-2, 11, 0) },
      { id: uid(), event_id: ids.evtRooftop, user_id: ids.kabir, attendance_mode: 'solo', intention: 'unsure', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-1, 12, 0) },

      // Film (creates an intentional overlap warning for Maya with Rooftop!)
      { id: uid(), event_id: ids.evtFilm, user_id: ids.maya, attendance_mode: 'solo', intention: 'unsure', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-1, 10, 0) },
      { id: uid(), event_id: ids.evtFilm, user_id: ids.ananya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: null, checked_in_by: null, created_at: isoOffset(-1, 14, 0) },

      // Completed Polaroid Walk (history & Passport stamps!)
      { id: uid(), event_id: ids.evtPolaroid, user_id: ids.maya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: isoOffset(-4, 17, 12), checked_in_by: ids.priyaOrg, created_at: isoOffset(-8, 10, 0) },
      { id: uid(), event_id: ids.evtPolaroid, user_id: ids.zoe, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: isoOffset(-4, 17, 15), checked_in_by: ids.priyaOrg, created_at: isoOffset(-8, 11, 0) },
      { id: uid(), event_id: ids.evtPolaroid, user_id: ids.dev, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: isoOffset(-4, 17, 20), checked_in_by: ids.priyaOrg, created_at: isoOffset(-7, 13, 0) },
      { id: uid(), event_id: ids.evtPolaroid, user_id: ids.ananya, attendance_mode: 'solo', intention: 'will_attend', checked_in_at: isoOffset(-4, 17, 18), checked_in_by: ids.priyaOrg, created_at: isoOffset(-7, 14, 0) },
    ],
    solo_match_preferences: [
      { id: uid(), event_id: ids.evtConcert, user_id: ids.maya, arrival_style: 'early_bird', social_energy: 'down_to_chat', meetup_pref: 'meet_at_gate', created_at: isoOffset(-3, 14, 5) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.zoe, arrival_style: 'early_bird', social_energy: 'high_hype', meetup_pref: 'grab_food', created_at: isoOffset(-3, 15, 5) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.kabir, arrival_style: 'on_time', social_energy: 'high_hype', meetup_pref: 'meet_at_gate', created_at: isoOffset(-2, 11, 5) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.ananya, arrival_style: 'on_time', social_energy: 'quiet_observer', meetup_pref: 'find_inside', created_at: isoOffset(-2, 12, 5) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.rohan, arrival_style: 'on_time', social_energy: 'down_to_chat', meetup_pref: 'meet_at_gate', created_at: isoOffset(-1, 18, 5) },
      { id: uid(), event_id: ids.evtConcert, user_id: ids.dev, arrival_style: 'chill_late', social_energy: 'quiet_observer', meetup_pref: 'find_inside', created_at: isoOffset(-1, 19, 5) },
    ],
    groups: [
      {
        id: ids.grpIndieEarly,
        event_id: ids.evtConcert,
        name: 'Indie Early Birds',
        description: 'Meeting before doors open for good lawn spots, iced coffee, and Velvet Static singalongs.',
        created_by: ids.maya,
        max_capacity: 5,
        vibe_tags: ['Indie Rock', 'Live Music', 'Photography'],
        arrival_style: 'early_bird',
        social_energy: 'down_to_chat',
        meetup_pref: 'meet_at_gate',
        squad_code: 'CP-482',
        meetup_spot: 'Main Gate Fountain (Purple Banner)',
        meetup_time: isoOffset(2, 18, 30),
        meetup_note: 'I will hold a lavender tote bag next to the fountain steps!',
        is_auto_formed: true,
        created_at: isoOffset(-3, 14, 10),
      },
      {
        id: ids.grpChillBack,
        event_id: ids.evtConcert,
        name: 'Chill Lawn Observers',
        description: 'Low-pressure crew hanging near the mid-lawn lights. No forced small talk required.',
        created_by: ids.ananya,
        max_capacity: 5,
        vibe_tags: ['Photography', 'Film', 'Design'],
        arrival_style: 'on_time',
        social_energy: 'quiet_observer',
        meetup_pref: 'find_inside',
        squad_code: 'CP-219',
        meetup_spot: 'Mid-Lawn Fairy Light Pole #3',
        meetup_time: isoOffset(2, 18, 50),
        meetup_note: 'Easy spot to slide in even if you arrive a bit late.',
        is_auto_formed: true,
        created_at: isoOffset(-2, 12, 15),
      },
      {
        id: ids.grpRooftopCrew,
        event_id: ids.evtRooftop,
        name: 'Golden Hour Acoustics',
        description: 'Reuniting after Polaroid Walk — new solo attendees totally welcome!',
        created_by: ids.maya,
        max_capacity: 6,
        vibe_tags: ['Acoustic', 'Coffee', 'Indie Rock'],
        arrival_style: 'early_bird',
        social_energy: 'down_to_chat',
        meetup_pref: 'meet_at_gate',
        squad_code: 'CP-305',
        meetup_spot: 'East Elevator Lobby, 4th Floor',
        meetup_time: isoOffset(5, 17, 50),
        meetup_note: 'Grabbing extra hot cocoa cups near the stairs.',
        is_auto_formed: false,
        created_at: isoOffset(-2, 10, 15),
      },
      {
        id: ids.grpPolaroidCrew,
        event_id: ids.evtPolaroid,
        name: 'Sunset Film Crew',
        description: 'Our golden-hour walk squad. Drop your favorite scans & plan the next night!',
        created_by: ids.maya,
        max_capacity: 6,
        vibe_tags: ['Photography', 'Art', 'Design'],
        arrival_style: 'early_bird',
        social_energy: 'down_to_chat',
        meetup_pref: 'meet_at_gate',
        squad_code: 'CP-108',
        meetup_spot: 'Courtyard Sundial',
        meetup_time: isoOffset(-4, 16, 50),
        meetup_note: 'Event complete — use Keep the Crew Together for Neon Nights!',
        is_auto_formed: true,
        created_at: isoOffset(-7, 10, 0),
      },
    ],
    group_members: [
      { id: uid(), group_id: ids.grpIndieEarly, user_id: ids.maya, joined_at: isoOffset(-3, 14, 10) },
      { id: uid(), group_id: ids.grpIndieEarly, user_id: ids.zoe, joined_at: isoOffset(-3, 15, 12) },
      { id: uid(), group_id: ids.grpIndieEarly, user_id: ids.kabir, joined_at: isoOffset(-2, 11, 20) },

      { id: uid(), group_id: ids.grpChillBack, user_id: ids.ananya, joined_at: isoOffset(-2, 12, 15) },
      { id: uid(), group_id: ids.grpChillBack, user_id: ids.dev, joined_at: isoOffset(-1, 19, 10) },

      { id: uid(), group_id: ids.grpRooftopCrew, user_id: ids.maya, joined_at: isoOffset(-2, 10, 15) },
      { id: uid(), group_id: ids.grpRooftopCrew, user_id: ids.ananya, joined_at: isoOffset(-2, 11, 15) },

      { id: uid(), group_id: ids.grpPolaroidCrew, user_id: ids.maya, joined_at: isoOffset(-7, 10, 0) },
      { id: uid(), group_id: ids.grpPolaroidCrew, user_id: ids.zoe, joined_at: isoOffset(-7, 10, 30) },
      { id: uid(), group_id: ids.grpPolaroidCrew, user_id: ids.dev, joined_at: isoOffset(-6, 11, 0) },
      { id: uid(), group_id: ids.grpPolaroidCrew, user_id: ids.ananya, joined_at: isoOffset(-6, 11, 20) },
    ],
    messages: [
      {
        id: uid(),
        group_id: ids.grpIndieEarly,
        sender_id: null,
        body: 'Welcome to Indie Early Birds (Squad CP-482)! Concert Warm-up: Drop the one song you are dying to hear live tonight!',
        is_system_icebreaker: true,
        created_at: isoOffset(-3, 14, 11),
      },
      {
        id: uid(),
        group_id: ids.grpIndieEarly,
        sender_id: ids.maya,
        body: 'Hey everyone! Cannot wait for Velvet Static’s closing guitar solo. Meeting at Main Gate Fountain at 6:30 PM sharp!',
        is_system_icebreaker: false,
        created_at: isoOffset(-2, 16, 0),
      },
      {
        id: uid(),
        group_id: ids.grpIndieEarly,
        sender_id: ids.zoe,
        body: 'Count me in! I can grab iced coffees from the kiosk right across the gate if anyone wants one.',
        is_system_icebreaker: false,
        created_at: isoOffset(-2, 16, 18),
      },
      {
        id: uid(),
        group_id: ids.grpIndieEarly,
        sender_id: ids.kabir,
        body: 'Might be 10 mins late from lab — I’ll flip my Squad Pulse to running late so nobody waits unnecessarily. Super glad I didn’t have to come solo!',
        is_system_icebreaker: false,
        created_at: isoOffset(-1, 20, 40),
      },
      {
        id: uid(),
        group_id: ids.grpChillBack,
        sender_id: null,
        body: 'Welcome to Chill Lawn Observers (Squad CP-219)! Concert Warm-up: Drop the one song you are dying to hear live tonight!',
        is_system_icebreaker: true,
        created_at: isoOffset(-2, 12, 16),
      },
      {
        id: uid(),
        group_id: ids.grpChillBack,
        sender_id: ids.ananya,
        body: 'Bringing my disposable camera and a small picnic mat for the fairy light spot.',
        is_system_icebreaker: false,
        created_at: isoOffset(-1, 17, 5),
      },
      {
        id: uid(),
        group_id: ids.grpPolaroidCrew,
        sender_id: null,
        body: 'Welcome to Sunset Film Crew (Squad CP-108)! What is the coolest shadow or texture you spotted on campus today?',
        is_system_icebreaker: true,
        created_at: isoOffset(-7, 10, 1),
      },
      {
        id: uid(),
        group_id: ids.grpPolaroidCrew,
        sender_id: ids.dev,
        body: 'Still can’t get over the orange light on the brick arch! Are we all jumping into Neon Nights together?',
        is_system_icebreaker: false,
        created_at: isoOffset(-3, 20, 10),
      },
    ],
    networking_games: [
      {
        id: uid(),
        event_id: ids.evtConcert,
        created_by: ids.priyaOrg,
        title: 'Find Your Song Twin',
        instructions: 'Compare your #1 song of the semester with two squadmates before The Glass Pigeons take the stage.',
        timing_label: '6:35 PM · Pre-Show',
        is_active: true,
        created_at: isoOffset(-2, 10, 0),
      },
      {
        id: uid(),
        event_id: ids.evtConcert,
        created_by: ids.priyaOrg,
        title: '1-Photo Squad Story',
        instructions: 'Snap one candid group photo under the purple banner and drop it into the Event Memory Capsule.',
        timing_label: '9:00 PM · Set Break',
        is_active: true,
        created_at: isoOffset(-2, 10, 10),
      },
      {
        id: uid(),
        event_id: ids.evtRooftop,
        created_by: ids.priyaOrg,
        title: 'Two Songs & A Memory',
        instructions: 'Share one track that sums up your week and one place you discovered on campus.',
        timing_label: '6:15 PM · Opening Circle',
        is_active: true,
        created_at: isoOffset(-1, 10, 0),
      },
    ],
    game_participation: [],
    calendar_connections: [],
    feedback: [
      {
        id: uid(),
        event_id: ids.evtPolaroid,
        user_id: ids.maya,
        rating: 5,
        belonging_score: 5,
        comment: 'I almost skipped because none of my roommates were free. The solo-to-squad match made walking in effortless — left with 3 real friends!',
        created_at: isoOffset(-3, 12, 0),
      },
      {
        id: uid(),
        event_id: ids.evtPolaroid,
        user_id: ids.zoe,
        rating: 5,
        belonging_score: 5,
        comment: 'Having a concrete meetup pin and icebreaker before arriving killed all the awkwardness. Loved the printed Polaroid swap.',
        created_at: isoOffset(-3, 13, 0),
      },
      {
        id: uid(),
        event_id: ids.evtPolaroid,
        user_id: ids.dev,
        rating: 4,
        belonging_score: 4,
        comment: 'Great vibe and pacing! Wish we had 20 more minutes of daylight and clearer signage near the sundial.',
        created_at: isoOffset(-3, 14, 0),
      },
      {
        id: uid(),
        event_id: ids.evtPolaroid,
        user_id: ids.ananya,
        rating: 5,
        belonging_score: 5,
        comment: 'As someone who usually feels shy around big campus groups, the quiet-observer vibe match felt super thoughtful and welcoming.',
        created_at: isoOffset(-3, 15, 20),
      },
      {
        id: uid(),
        event_id: ids.evtConcert,
        user_id: ids.leila,
        rating: 5,
        belonging_score: 4,
        comment: 'Excited for the lineup and squad meetup area — please keep the water station close to the lawn!',
        created_at: isoOffset(-1, 15, 0),
      },
      {
        id: uid(),
        event_id: ids.evtConcert,
        user_id: ids.maya,
        rating: 5,
        belonging_score: 5,
        comment: 'Seeing 6+ solo students already matching in the Indie Early Birds squad makes this feel way less intimidating. Meetup Pin idea is awesome.',
        created_at: isoOffset(-1, 17, 10),
      },
      {
        id: uid(),
        event_id: ids.evtConcert,
        user_id: ids.kabir,
        rating: 4,
        belonging_score: 5,
        comment: 'Love the Live Squad Pulse so I can mark "running late" instead of stressing my new squadmates out.',
        created_at: isoOffset(-1, 19, 30),
      },
      {
        id: uid(),
        event_id: ids.evtConcert,
        user_id: ids.zoe,
        rating: 5,
        belonging_score: 5,
        comment: 'The automatic song icebreaker actually got our group talking within 5 minutes — zero dead chat energy!',
        created_at: isoOffset(-1, 21, 5),
      },
      {
        id: uid(),
        event_id: ids.evtRooftop,
        user_id: ids.ananya,
        rating: 5,
        belonging_score: 5,
        comment: 'Reuniting with my Polaroid Walk crew on Terrace B felt like an actual campus community instead of a one-off event.',
        created_at: isoOffset(-1, 12, 40),
      },
      {
        id: uid(),
        event_id: ids.evtRooftop,
        user_id: ids.maya,
        rating: 4,
        belonging_score: 4,
        comment: 'Cozy vibe and hot cocoa setup sounds great — would love an extra 15 minutes for open-mic signups at the entrance.',
        created_at: isoOffset(-1, 14, 15),
      },
      {
        id: uid(),
        event_id: ids.evtFilm,
        user_id: ids.rohan,
        rating: 4,
        belonging_score: 4,
        comment: 'Clear signage near South Quad helped a lot; excited for the post-credits chai chat with other first-years.',
        created_at: isoOffset(-1, 16, 0),
      },
      {
        id: uid(),
        event_id: ids.evtHack,
        user_id: ids.dev,
        rating: 5,
        belonging_score: 5,
        comment: 'Best part is not having to scramble for a team last minute. Solo builder matching saved me from sitting this one out.',
        created_at: isoOffset(-1, 18, 25),
      },
      {
        id: uid(),
        event_id: ids.evtFood,
        user_id: ids.zoe,
        rating: 5,
        belonging_score: 5,
        comment: 'Sharing platters in a 5-person squad is genius — instant conversation starter and way more fun than grabbing dinner alone.',
        created_at: isoOffset(-1, 20, 0),
      },
    ],
    event_media: [
      {
        id: uid(),
        event_id: ids.evtPolaroid,
        group_id: ids.grpPolaroidCrew,
        uploaded_by: ids.maya,
        photo_url: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=900&q=80',
        caption: 'Four strangers walked in at 5 PM — left laughing under the fairy lights.',
        created_at: isoOffset(-4, 19, 30),
      },
      {
        id: uid(),
        event_id: ids.evtPolaroid,
        group_id: ids.grpPolaroidCrew,
        uploaded_by: ids.dev,
        photo_url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?auto=format&fit=crop&w=900&q=80',
        caption: 'Golden hour test shot before we got kicked off the courtyard bench.',
        created_at: isoOffset(-4, 19, 45),
      },
      {
        id: uid(),
        event_id: ids.evtConcert,
        group_id: ids.grpIndieEarly,
        uploaded_by: ids.priyaOrg,
        photo_url: 'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?auto=format&fit=crop&w=900&q=80',
        caption: 'Soundcheck sneak peek from last semester’s Amphitheatre night!',
        created_at: isoOffset(-2, 19, 0),
      },
    ],
    user_badges: [
      {
        id: uid(),
        user_id: ids.maya,
        badge_key: 'solo_brave',
        badge_label: 'Solo Brave',
        badge_description: 'Showed up solo and turned a stranger event into a shared memory.',
        earned_at: isoOffset(-4, 19, 10),
      },
      {
        id: uid(),
        user_id: ids.maya,
        badge_key: 'squad_starter',
        badge_label: 'Squad Starter',
        badge_description: 'Formed or anchored an event squad with a Meetup Pin.',
        earned_at: isoOffset(-3, 14, 10),
      },
      {
        id: uid(),
        user_id: ids.maya,
        badge_key: 'connector',
        badge_label: 'Connector',
        badge_description: 'Met 3+ new students across campus events.',
        earned_at: isoOffset(-4, 19, 15),
      },
      {
        id: uid(),
        user_id: ids.zoe,
        badge_key: 'solo_brave',
        badge_label: 'Solo Brave',
        badge_description: 'Showed up solo and turned a stranger event into a shared memory.',
        earned_at: isoOffset(-4, 19, 10),
      },
    ],
  };
}

class LocalJsonStore {
  constructor(data) {
    this.data = data ?? this._load();
  }

  _load() {
    try {
      if (fs.existsSync(localStorePath())) {
        const raw = fs.readFileSync(localStorePath(), 'utf-8');
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.events) && Array.isArray(parsed.profiles)) {
          if (ensureCalendarSamples(parsed)) this._save(parsed);
          return parsed;
        }
      }
    } catch (err) {
      console.warn('[store] Failed to read store.json, regenerating seed data:', err.message);
    }
    const seed = buildSeedData();
    ensureCalendarSamples(seed);
    this._save(seed);
    return seed;
  }

  _save(nextData = this.data) {
    fs.mkdirSync(path.dirname(localStorePath()), { recursive: true });
    fs.writeFileSync(localStorePath(), JSON.stringify(nextData, null, 2), 'utf-8');
  }

  persist() {
    this._save(this.data);
  }

  reset() {
    this.data = buildSeedData();
    ensureCalendarSamples(this.data);
    this.persist();
    return this.data;
  }

  all(table) {
    return this.data[table] || [];
  }

  findById(table, id) {
    return this.all(table).find((row) => row.id === id) || null;
  }

  findOne(table, predicate) {
    return this.all(table).find(predicate) || null;
  }

  filter(table, predicate) {
    return this.all(table).filter(predicate);
  }

  insert(table, record) {
    if (!this.data[table]) this.data[table] = [];
    const row = { id: record.id || uid(), ...record };
    this.data[table].push(row);
    this.persist();
    return row;
  }

  updateById(table, id, patch) {
    const list = this.all(table);
    const idx = list.findIndex((row) => row.id === id);
    if (idx === -1) return null;
    list[idx] = { ...list[idx], ...patch };
    this.persist();
    return list[idx];
  }

  removeWhere(table, predicate) {
    const list = this.all(table);
    const before = list.length;
    this.data[table] = list.filter((row) => !predicate(row));
    if (this.data[table].length !== before) {
      this.persist();
    }
    return before - this.data[table].length;
  }
}

class RequestStore extends LocalJsonStore {
  persist() {
    this.dirty = true;
  }
}

const requestStores = new AsyncLocalStorage();
let localStore;

export function createRequestStore(data) {
  return new RequestStore(data);
}

export function runWithStore(requestStore, callback) {
  return requestStores.run(requestStore, callback);
}

export const store = new Proxy({}, {
  get(_target, property) {
    const active = requestStores.getStore() ?? (localStore ??= new LocalJsonStore());
    const value = active[property];
    return typeof value === 'function' ? value.bind(active) : value;
  },
});
