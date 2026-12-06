// Cold-email templates for recruiters / hiring managers.
// Each template returns plain text so it pastes cleanly into Gmail, Outlook or LinkedIn.

export const TEMPLATES = {
  backend: {
    label: 'Backend (Java / Node.js)',
    defaultRole: 'Backend Engineer',
    subjectTag: 'Java & Node.js',
    followUpPitch: (exp) =>
      `As a quick reminder, I'm a backend engineer with ${exp} of experience in Java (Spring Boot) and Node.js, most recently building Kafka-based event-driven systems and multi-tenant access control.`,
    intro: (exp) =>
      `I'm a backend-focused software engineer with ${exp} of experience building production services in Java (Spring Boot) and Node.js, with hands-on work in Apache Kafka, Redis, Elasticsearch and SQL/NoSQL databases.`,
    highlights: [
      'Designed an event-driven architecture at Indpro with Apache Kafka, Redis and WebSockets. It decoupled notifications and audit logging, and it powers real-time messaging, live analytics dashboards and an Elasticsearch-ranked job feed.',
      'Re-engineered authorisation and multi-tenant data isolation for a job portal backend. I moved every REST controller to a unified permission-based access model and closed cross-tenant data leaks, backed by 3,750+ lines of permission tests.',
      'Built LLM-powered product features in production, including AI CV parsing with career-gap detection.',
      'Built WheelShift Pro, a Spring Boot, MySQL, Kafka and Redis platform with fine-grained RBAC, a templated notification system and an AI lead-scoring service.',
    ],
  },

  frontend: {
    label: 'Frontend (React / Next.js)',
    defaultRole: 'Frontend Engineer',
    subjectTag: 'React & Next.js',
    followUpPitch: (exp) =>
      `As a quick reminder, I'm a frontend engineer with ${exp} of experience in React, Next.js and TypeScript, most recently building a large banking frontend with TanStack Query and Zustand.`,
    intro: (exp) =>
      `I'm a frontend-focused engineer with ${exp} of experience building production web apps in React, Next.js and TypeScript. My focus is scalable architecture, reusable component systems and performance.`,
    highlights: [
      'Built the TRACE banking platform frontend at Zethic Technologies on a feature-based architecture, with large dynamic forms, reusable custom hooks and role-based route guards.',
      'Introduced TanStack Query and Zustand and built a shared component library (shimmer loaders, timelines, dynamic inputs), which reduced code redundancy by 40% and sped up feature delivery by 25%.',
      'Owned delivery of the AI coaching platform end to end, building the member app, an admin content studio and a 30-day programme engine.',
      "Migrated freelance clients' legacy static sites to React, cutting load times by 40% and improving SEO.",
      'Built Stack Circle, a Next.js + TypeScript discussion platform with threaded comments, real-time notifications and a reputation system.',
    ],
  },

  fullstack: {
    label: 'Full Stack',
    defaultRole: 'Full Stack Engineer',
    subjectTag: 'Full Stack (React, Java, Node.js)',
    followUpPitch: (exp) =>
      `As a quick reminder, I'm a full stack engineer with ${exp} of experience across React/Next.js and Java/Node.js, most recently owning delivery of an AI coaching platform end to end.`,
    intro: (exp) =>
      `I'm a full stack engineer with ${exp} of experience shipping products end to end, from React and Next.js frontends to Java (Spring Boot) and Node.js services backed by Kafka, Redis and SQL/NoSQL databases.`,
    highlights: [
      'Owned delivery of the AI coaching platform end to end, building the member app, an admin content studio and a 30-day programme engine.',
      'Designed an event-driven backend with Apache Kafka, Redis and WebSockets that powers real-time messaging, live analytics dashboards and an Elasticsearch-ranked job feed.',
      'Built LLM-powered features across two platforms, including AI CV parsing with career-gap detection and a voice and text AI coach with crisis guardrails.',
      'Built the Edge admin dashboard on the MERN stack at E1 Consulting, integrating Workday APIs to sync employee data and automate workflows, and optimized SQL queries to cut API response times by 12%.',
    ],
  },
};

const isImmediate = (notice) => /immediate/i.test(notice || '');

const noticeSentence = (notice) => {
  if (!notice?.trim()) return '';
  return isImmediate(notice)
    ? "I'm available to join immediately."
    : `My notice period is ${notice.trim()}.`;
};

const noticeShort = (notice) => {
  if (!notice?.trim()) return '';
  return isImmediate(notice) ? 'Immediate Joiner' : `${notice.trim()} Notice`;
};

const firstName = (name) => (name || '').trim().split(/\s+/)[0] || '';

const buildSignature = (profile, includeLinks) => [
  'Best regards,',
  profile.name,
  profile.phone?.trim(),
  includeLinks && profile.linkedin?.trim() ? `LinkedIn: ${profile.linkedin.trim()}` : '',
  includeLinks && profile.github?.trim() ? `GitHub: ${profile.github.trim()}` : '',
].filter(Boolean).join('\n');

// '2026-12-04' -> '4 December 2026'
const longDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return '';
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

export const generateEmail = ({
  template = 'fullstack',
  position,
  company,
  jobLink,
  recruiterName,
  profile,
  mentionResume = true,
  includeLinks = true,
}) => {
  const t = TEMPLATES[template] || TEMPLATES.fullstack;
  const role = position?.trim() || t.defaultRole;
  const org = company?.trim();
  const exp = profile.experience?.trim() || '2+ years';
  const greetingName = firstName(recruiterName);

  // Subject
  const subjectParts = [
    `Application for ${role}${org ? ` at ${org}` : ''}`,
    `${exp} ${t.subjectTag}`,
    noticeShort(profile.noticePeriod),
  ].filter(Boolean);
  const subject = subjectParts.join(' | ');

  // Body
  const roleRef = `the ${role} role${org ? ` at ${org}` : ''}`;
  const opening = jobLink?.trim()
    ? `I came across ${roleRef} (${jobLink.trim()}) and I'd like to be considered for it.`
    : `I'm reaching out to express my interest in ${roleRef}.`;

  const logistics = [
    noticeSentence(profile.noticePeriod),
    mentionResume ? "I've attached my resume for your reference." : '',
    profile.portfolio?.trim() ? `You can see more of my work at ${profile.portfolio.trim()}.` : '',
  ].filter(Boolean).join(' ');

  const signature = buildSignature(profile, includeLinks);

  const body = [
    `Hi ${greetingName || 'Hiring Team'},`,
    `${opening} ${t.intro(exp)}`,
    'A few highlights from my recent work:',
    t.highlights.map((h) => `• ${h}`).join('\n'),
    logistics,
    "Would you be open to a short call this week to discuss the role? I'm happy to work around your schedule.",
    signature,
  ].filter(Boolean).join('\n\n');

  return { subject, body };
};

// A short nudge for an application that has gone quiet.
export const generateFollowUpEmail = ({
  template = 'fullstack',
  position,
  company,
  jobLink,
  recruiterName,
  appliedOn,
  profile,
  includeLinks = true,
}) => {
  const t = TEMPLATES[template] || TEMPLATES.fullstack;
  const role = position?.trim() || t.defaultRole;
  const org = company?.trim();
  const exp = profile.experience?.trim() || '2+ years';
  const greetingName = firstName(recruiterName);
  const applied = longDate(appliedOn);

  const subject = `Following up on my application for ${role}${org ? ` at ${org}` : ''}`;

  const roleRef = `the ${role} role${org ? ` at ${org}` : ''}`;
  const link = jobLink?.trim() ? ` (${jobLink.trim()})` : '';
  const opening = applied
    ? `I hope you're doing well. I applied for ${roleRef}${link} on ${applied} and wanted to check in on where things stand.`
    : `I hope you're doing well. I recently applied for ${roleRef}${link} and wanted to check in on where things stand.`;

  const body = [
    `Hi ${greetingName || 'Hiring Team'},`,
    opening,
    `${t.followUpPitch(exp)} I'm still very interested in the role and confident I could contribute quickly.`,
    [noticeSentence(profile.noticePeriod), "I'm happy to share anything else you need or to jump on a short call."].filter(Boolean).join(' '),
    'Thank you for your time, and I look forward to hearing from you.',
    buildSignature(profile, includeLinks),
  ].join('\n\n');

  return { subject, body };
};

// ---------- Referral requests ----------
// Sent to someone who works at the company (not the recruiter), asking them to refer you.

const roleReference = ({ role, org, jobLink, jobId }) => {
  const extras = [jobLink?.trim(), jobId?.trim() && `Job ID: ${jobId.trim()}`].filter(Boolean);
  return `the ${role} role${org ? ` at ${org}` : ''}${extras.length ? ` (${extras.join(', ')})` : ''}`;
};

// Turns "We studied together at KLE" into an opener; falls back to a polite cold opener.
const referralOpener = (relationship, org) => {
  const text = relationship?.trim().replace(/[.!]+$/, '');
  if (text) return `${text.charAt(0).toUpperCase()}${text.slice(1)}, so I hope you don't mind me reaching out.`;
  return `I came across your profile and saw that you work at ${org || 'the company'}, so I hope you don't mind me reaching out.`;
};

export const generateReferralEmail = ({
  template = 'fullstack',
  position,
  company,
  jobLink,
  jobId,
  recruiterName,
  relationship,
  profile,
  mentionResume = true,
  includeLinks = true,
}) => {
  const t = TEMPLATES[template] || TEMPLATES.fullstack;
  const role = position?.trim() || t.defaultRole;
  const org = company?.trim();
  const exp = profile.experience?.trim() || '2+ years';
  const greetingName = firstName(recruiterName);

  const subject = `Referral request: ${role}${org ? ` at ${org}` : ''}${jobId?.trim() ? ` (Job ID: ${jobId.trim()})` : ''}`;

  const logistics = [
    noticeSentence(profile.noticePeriod),
    mentionResume
      ? "I've attached my resume, and I'm happy to send anything else the referral form needs, or a short summary you can paste in."
      : "I'm happy to send my resume and anything else the referral form needs, or a short summary you can paste in.",
    profile.portfolio?.trim() ? `You can see more of my work at ${profile.portfolio.trim()}.` : '',
  ].filter(Boolean).join(' ');

  const body = [
    `Hi ${greetingName || 'there'},`,
    `${referralOpener(relationship, org)} I'm applying for ${roleReference({ role, org, jobLink, jobId })} and would be very grateful if you'd consider referring me.`,
    `${t.intro(exp)} A few things relevant to the role:`,
    t.highlights.slice(0, 3).map((h) => `• ${h}`).join('\n'),
    logistics,
    "I completely understand if it isn't possible. Either way, thank you for your time.",
    buildSignature(profile, includeLinks),
  ].join('\n\n');

  return { subject, body };
};

// A gentle nudge to a contact who hasn't replied to a referral request.
export const generateReferralFollowUpEmail = ({
  template = 'fullstack',
  position,
  company,
  jobLink,
  jobId,
  recruiterName,
  profile,
  includeLinks = true,
}) => {
  const t = TEMPLATES[template] || TEMPLATES.fullstack;
  const role = position?.trim() || t.defaultRole;
  const org = company?.trim();
  const exp = profile.experience?.trim() || '2+ years';
  const greetingName = firstName(recruiterName);

  const subject = `Following up: referral for ${role}${org ? ` at ${org}` : ''}`;

  const body = [
    `Hi ${greetingName || 'there'},`,
    `I wanted to gently follow up on my earlier message about a referral for ${roleReference({ role, org, jobLink, jobId })}. I know you're busy, so no worries if now isn't a good time.`,
    `${t.followUpPitch(exp)} If it helps, I can resend my resume or write a short summary you can paste straight into the referral form.`,
    'Thanks again for considering it.',
    buildSignature(profile, includeLinks),
  ].join('\n\n');

  return { subject, body };
};

// Pick a sensible default template from a tracked job's position and key skills.
export const suggestTemplate = (job) => {
  if (!job) return 'fullstack';
  const text = `${job.position || ''} ${(job.keySkills || []).join(' ')}`.toLowerCase();
  if (/full[\s-]?stack|mern|mean/.test(text)) return 'fullstack';

  const frontend = /react|next|front[\s-]?end|\bui\b|angular|vue|tailwind|typescript/.test(text);
  const backend = /java|spring|node|back[\s-]?end|kafka|microservice|express|api|sql/.test(text);

  if (frontend && !backend) return 'frontend';
  if (backend && !frontend) return 'backend';
  return 'fullstack';
};
