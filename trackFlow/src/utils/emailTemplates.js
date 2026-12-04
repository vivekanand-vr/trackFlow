// Cold-email templates for recruiters / hiring managers.
// Each template returns plain text so it pastes cleanly into Gmail, Outlook or LinkedIn.

export const TEMPLATES = {
  backend: {
    label: 'Backend (Java / Node.js)',
    defaultRole: 'Backend Engineer',
    subjectTag: 'Java & Node.js',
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

  const signature = [
    'Best regards,',
    profile.name,
    profile.phone?.trim(),
    includeLinks && profile.linkedin?.trim() ? `LinkedIn: ${profile.linkedin.trim()}` : '',
    includeLinks && profile.github?.trim() ? `GitHub: ${profile.github.trim()}` : '',
  ].filter(Boolean).join('\n');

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
