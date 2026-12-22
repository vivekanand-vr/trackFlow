// Email profiles, in two layers:
//   • sender: who you are (name, links, experience, notice period). One per user.
//   • pitch profiles: ways of presenting yourself for a kind of role (intro, highlights, summary).
// Both live in this browser's localStorage and travel with Export / Import.
// Each pitch profile can also have a resume file, stored separately (see resumes.js).

import { v4 as uuidv4 } from 'uuid';
import { parseResumes } from './resumes';

const SENDER_KEY = 'senderProfile';
const PITCHES_KEY = 'pitchProfiles';
const LEGACY_SENDER_KEY = 'emailProfile';

export const PROFILE_FILE_TYPE = 'trackflow-profiles';
export const EXPERIENCE_TOKEN = '{experience}';
export const MAX_HIGHLIGHTS = 5;

export const NOTICE_PERIOD_OPTIONS = ['Immediate joiner', '15 days', '30 days', '60 days', '90 days'];

export const EMPTY_SENDER = {
  name: '',
  phone: '',
  linkedin: '',
  github: '',
  portfolio: '',
  experience: '',
  noticePeriod: '30 days',
};

// ---------- Starters ----------
// Neutral starting points for a new pitch profile. [Bracketed] text is a placeholder the
// drafter warns about, so nobody sends an email with "[your result]" in it by accident.

const STARTERS = {
  blank: {
    label: 'Blank',
    name: 'New profile',
    defaultRole: 'Software Engineer',
    subjectTag: '',
    intro: `I'm a [role] with ${EXPERIENCE_TOKEN} of experience in [your main skills].`,
    highlights: ['[Something you built or improved], [the measurable result]'],
    summary: `I'm a [role] with ${EXPERIENCE_TOKEN} of experience in [your main skills], most recently [your latest notable work].`,
    keywords: [],
  },
  backend: {
    label: 'Backend',
    name: 'Backend',
    defaultRole: 'Backend Engineer',
    subjectTag: 'Backend',
    intro: `I'm a backend-focused software engineer with ${EXPERIENCE_TOKEN} of experience building production services in [languages and frameworks], with hands-on work in [databases, queues, caching].`,
    highlights: [
      '[A service or system you designed], [what it enabled or the scale it handles]',
      '[A performance, reliability or security improvement], [the measurable result]',
      '[A side project or open-source work], [its stack and what it does]',
    ],
    summary: `I'm a backend engineer with ${EXPERIENCE_TOKEN} of experience in [main stack], most recently [your latest notable work].`,
    keywords: ['backend', 'api', 'java', 'spring', 'node', 'python', 'go', 'sql', 'microservices'],
  },
  frontend: {
    label: 'Frontend',
    name: 'Frontend',
    defaultRole: 'Frontend Engineer',
    subjectTag: 'Frontend',
    intro: `I'm a frontend-focused engineer with ${EXPERIENCE_TOKEN} of experience building production web apps in [frameworks]. My focus is [architecture, design systems, performance, accessibility].`,
    highlights: [
      '[A product or feature you built], [its users or impact]',
      '[A component library, architecture or tooling change], [the measurable result]',
      '[A performance or UX improvement], [for example "cut load times by 40%"]',
    ],
    summary: `I'm a frontend engineer with ${EXPERIENCE_TOKEN} of experience in [frameworks], most recently [your latest notable work].`,
    keywords: ['frontend', 'react', 'next', 'vue', 'angular', 'typescript', 'ui', 'css'],
  },
  fullstack: {
    label: 'Full Stack',
    name: 'Full Stack',
    defaultRole: 'Full Stack Engineer',
    subjectTag: 'Full Stack',
    intro: `I'm a full stack engineer with ${EXPERIENCE_TOKEN} of experience shipping products end to end, from [frontend stack] to [backend stack].`,
    highlights: [
      '[A product you owned end to end], [its scope or users]',
      '[A backend system you built], [what it enabled]',
      '[A frontend or UX improvement], [the measurable result]',
    ],
    summary: `I'm a full stack engineer with ${EXPERIENCE_TOKEN} of experience across [frontend] and [backend], most recently [your latest notable work].`,
    keywords: ['full stack', 'fullstack', 'mern', 'react', 'node'],
  },
};

export const STARTER_OPTIONS = Object.entries(STARTERS).map(([value, s]) => ({ value, label: s.label }));

// normalizePitch copies only the profile fields, so the starter's `label` is dropped.
export const createPitch = (starter = 'blank') => {
  const s = STARTERS[starter] || STARTERS.blank;
  return normalizePitch({ ...s, id: uuidv4(), highlights: [...s.highlights], keywords: [...s.keywords] });
};

// ---------- Normalising ----------

const asString = (value) => (typeof value === 'string' ? value : '');
const asStringList = (value) => (Array.isArray(value) ? value.filter(v => typeof v === 'string') : []);

export const normalizeSender = (sender = {}) => {
  const result = { ...EMPTY_SENDER };
  Object.keys(EMPTY_SENDER).forEach(key => {
    if (typeof sender[key] === 'string') result[key] = sender[key];
  });
  return result;
};

export const normalizePitch = (pitch = {}) => ({
  id: asString(pitch.id) || uuidv4(),
  name: asString(pitch.name) || 'Untitled profile',
  defaultRole: asString(pitch.defaultRole),
  subjectTag: asString(pitch.subjectTag),
  intro: asString(pitch.intro),
  highlights: asStringList(pitch.highlights).slice(0, MAX_HIGHLIGHTS),
  summary: asString(pitch.summary),
  keywords: asStringList(pitch.keywords),
});

// ---------- Storage ----------

const readJson = (key) => {
  try {
    return JSON.parse(localStorage.getItem(key) || 'null');
  } catch {
    return null;
  }
};

export const loadSender = () => {
  const saved = readJson(SENDER_KEY);
  if (saved) return normalizeSender(saved);
  // Earlier versions kept the signature under 'emailProfile'.
  const legacy = readJson(LEGACY_SENDER_KEY);
  return normalizeSender(legacy || {});
};

export const loadPitches = () => {
  const saved = readJson(PITCHES_KEY);
  return Array.isArray(saved) ? saved.map(normalizePitch) : [];
};

export const saveSender = (sender) => localStorage.setItem(SENDER_KEY, JSON.stringify(sender));
export const savePitches = (pitches) => localStorage.setItem(PITCHES_KEY, JSON.stringify(pitches));

// ---------- Setup state ----------

export const isSenderReady = (sender) => sender.name.trim() !== '';

export const PLACEHOLDER_PATTERN = /\[[^\]\n]{2,}\]/;

export const hasPlaceholders = (pitch) =>
  [pitch.intro, pitch.summary, ...pitch.highlights].some(text => PLACEHOLDER_PATTERN.test(text));

// ---------- Matching ----------

// Pick the pitch profile whose keywords best match a job's position and key skills.
// Falls back to the first profile.
export const suggestPitch = (job, pitches) => {
  if (pitches.length === 0) return null;
  if (!job) return pitches[0];
  const text = ` ${job.position || ''} ${(job.keySkills || []).join(' ')} `.toLowerCase();
  let best = pitches[0];
  let bestScore = 0;
  pitches.forEach(pitch => {
    const score = pitch.keywords.filter(k => k.trim() && text.includes(k.trim().toLowerCase())).length;
    if (score > bestScore) {
      best = pitch;
      bestScore = score;
    }
  });
  return best;
};

// ---------- Files ----------

export const buildProfileFile = (sender, pitches, resumes) => ({
  type: PROFILE_FILE_TYPE,
  version: 1,
  sender,
  pitchProfiles: pitches,
  resumes,
});

// Read the profile parts of any TrackFlow file (a profiles file or a full export).
// Returns null when the file has none.
export const extractProfiles = (data) => {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
  const hasSender = data.sender && typeof data.sender === 'object';
  const hasPitches = Array.isArray(data.pitchProfiles);
  if (!hasSender && !hasPitches) return null;
  const pitchProfiles = hasPitches ? data.pitchProfiles.map(normalizePitch) : [];
  return {
    sender: hasSender ? normalizeSender(data.sender) : null,
    pitchProfiles,
    resumes: parseResumes(data.resumes, pitchProfiles),
  };
};

// Imported profiles replace existing ones with the same id; others are kept.
export const mergePitches = (existing, imported) => {
  const ids = new Set(imported.map(p => p.id));
  return [...existing.filter(p => !ids.has(p.id)), ...imported];
};
