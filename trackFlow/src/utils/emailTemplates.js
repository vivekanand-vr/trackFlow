// Email templates for recruiters and referral contacts.
//
// The wording here is the same for everyone. What's personal comes from two places:
//   • sender: your name, links, experience and notice period (Profile → Your details)
//   • pitch: the intro, highlights and summary for a kind of role (Profile → Pitch profiles)
// Every template returns plain text so it pastes cleanly into Gmail, Outlook or LinkedIn.

import { EXPERIENCE_TOKEN } from './profiles';

// Missing details become [bracketed] placeholders, which the drafter warns about before sending.
const MISSING_EXPERIENCE = '[years of experience]';
const MISSING_NAME = '[Your name]';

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

const experienceOf = (sender) => sender.experience?.trim() || MISSING_EXPERIENCE;

// Replace {experience} in a pitch's text with the sender's experience.
const fill = (text, sender) => (text || '').split(EXPERIENCE_TOKEN).join(experienceOf(sender)).trim();

// "As a quick reminder, I'm a backend engineer…" from the pitch summary.
const reminderLine = (pitch, sender) => {
  const summary = fill(pitch.summary, sender);
  if (!summary) return '';
  const keepCase = /^I\b|^I'/.test(summary);
  return `As a quick reminder, ${keepCase ? summary : summary.charAt(0).toLowerCase() + summary.slice(1)}`;
};

const bulletList = (items) => items.filter(h => h.trim()).map((h) => `• ${h.trim()}`).join('\n');

const buildSignature = (sender, includeLinks) => [
  'Best regards,',
  sender.name?.trim() || MISSING_NAME,
  sender.phone?.trim(),
  includeLinks && sender.linkedin?.trim() ? `LinkedIn: ${sender.linkedin.trim()}` : '',
  includeLinks && sender.github?.trim() ? `GitHub: ${sender.github.trim()}` : '',
].filter(Boolean).join('\n');

const portfolioSentence = (sender) =>
  sender.portfolio?.trim() ? `You can see more of my work at ${sender.portfolio.trim()}.` : '';

// '2026-12-04' -> '4 December 2026'
const longDate = (value) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!match) return '';
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
};

const roleOf = (position, pitch) => position?.trim() || pitch.defaultRole?.trim() || '[job title]';

// ---------- Recruiter emails ----------

export const generateEmail = ({
  pitch,
  sender,
  position,
  company,
  jobLink,
  recruiterName,
  mentionResume = true,
  includeLinks = true,
}) => {
  const role = roleOf(position, pitch);
  const org = company?.trim();
  const greetingName = firstName(recruiterName);

  // Subject
  const experienceTag = sender.experience?.trim()
    ? `${sender.experience.trim()} ${pitch.subjectTag?.trim() || 'experience'}`
    : pitch.subjectTag?.trim();
  const subject = [
    `Application for ${role}${org ? ` at ${org}` : ''}`,
    experienceTag,
    noticeShort(sender.noticePeriod),
  ].filter(Boolean).join(' | ');

  // Body
  const roleRef = `the ${role} role${org ? ` at ${org}` : ''}`;
  const opening = jobLink?.trim()
    ? `I came across ${roleRef} (${jobLink.trim()}) and I'd like to be considered for it.`
    : `I'm reaching out to express my interest in ${roleRef}.`;

  const logistics = [
    noticeSentence(sender.noticePeriod),
    mentionResume ? "I've attached my resume for your reference." : '',
    portfolioSentence(sender),
  ].filter(Boolean).join(' ');

  const highlights = bulletList(pitch.highlights);

  const body = [
    `Hi ${greetingName || 'Hiring Team'},`,
    [opening, fill(pitch.intro, sender)].filter(Boolean).join(' '),
    highlights && 'A few highlights from my recent work:',
    highlights,
    logistics,
    "Would you be open to a short call this week to discuss the role? I'm happy to work around your schedule.",
    buildSignature(sender, includeLinks),
  ].filter(Boolean).join('\n\n');

  return { subject, body };
};

// A short nudge for an application that has gone quiet.
export const generateFollowUpEmail = ({
  pitch,
  sender,
  position,
  company,
  jobLink,
  recruiterName,
  appliedOn,
  includeLinks = true,
}) => {
  const role = roleOf(position, pitch);
  const org = company?.trim();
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
    [reminderLine(pitch, sender), "I'm still very interested in the role and confident I could contribute quickly."].filter(Boolean).join(' '),
    [noticeSentence(sender.noticePeriod), "I'm happy to share anything else you need or to jump on a short call."].filter(Boolean).join(' '),
    'Thank you for your time, and I look forward to hearing from you.',
    buildSignature(sender, includeLinks),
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
  pitch,
  sender,
  position,
  company,
  jobLink,
  jobId,
  recruiterName,
  relationship,
  mentionResume = true,
  includeLinks = true,
}) => {
  const role = roleOf(position, pitch);
  const org = company?.trim();
  const greetingName = firstName(recruiterName);

  const subject = `Referral request: ${role}${org ? ` at ${org}` : ''}${jobId?.trim() ? ` (Job ID: ${jobId.trim()})` : ''}`;

  const logistics = [
    noticeSentence(sender.noticePeriod),
    mentionResume
      ? "I've attached my resume, and I'm happy to send anything else the referral form needs, or a short summary you can paste in."
      : "I'm happy to send my resume and anything else the referral form needs, or a short summary you can paste in.",
    portfolioSentence(sender),
  ].filter(Boolean).join(' ');

  // Referral requests stay short: the top three highlights only.
  const highlights = bulletList(pitch.highlights.slice(0, 3));
  const intro = fill(pitch.intro, sender);

  const body = [
    `Hi ${greetingName || 'there'},`,
    `${referralOpener(relationship, org)} I'm applying for ${roleReference({ role, org, jobLink, jobId })} and would be very grateful if you'd consider referring me.`,
    highlights ? [intro, 'A few things relevant to the role:'].filter(Boolean).join(' ') : intro,
    highlights,
    logistics,
    "I completely understand if it isn't possible. Either way, thank you for your time.",
    buildSignature(sender, includeLinks),
  ].filter(Boolean).join('\n\n');

  return { subject, body };
};

// A gentle nudge to a contact who hasn't replied to a referral request.
export const generateReferralFollowUpEmail = ({
  pitch,
  sender,
  position,
  company,
  jobLink,
  jobId,
  recruiterName,
  includeLinks = true,
}) => {
  const role = roleOf(position, pitch);
  const org = company?.trim();
  const greetingName = firstName(recruiterName);

  const subject = `Following up: referral for ${role}${org ? ` at ${org}` : ''}`;

  const body = [
    `Hi ${greetingName || 'there'},`,
    `I wanted to gently follow up on my earlier message about a referral for ${roleReference({ role, org, jobLink, jobId })}. I know you're busy, so no worries if now isn't a good time.`,
    [reminderLine(pitch, sender), 'If it helps, I can resend my resume or write a short summary you can paste straight into the referral form.'].filter(Boolean).join(' '),
    'Thanks again for considering it.',
    buildSignature(sender, includeLinks),
  ].join('\n\n');

  return { subject, body };
};

// One generator per recipient × email type.
export const GENERATORS = {
  recruiter: { application: generateEmail, followup: generateFollowUpEmail },
  referral: { application: generateReferralEmail, followup: generateReferralFollowUpEmail },
};
