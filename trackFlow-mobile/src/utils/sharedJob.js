// Turning what another app shares into a new application. Always finds the link; the company and
// position only when the wording leaves no doubt, because a wrong guess is worse than a blank.

const URL_PATTERN = /https?:\/\/\S+/i;
const BRACKETED_URL = /[([<"']?https?:\/\/\S+/i;
const MAX = { company: 40, position: 45, location: 50, notes: 300 }; // the form's own limits

const tidy = (text) => (text || '').replace(/\s+/g, ' ').trim();

// The site's name at the end of a page title: "… | LinkedIn"
const withoutSite = (title) => title.replace(/\s*[|–—]\s*[^|–—]+$/, '').trim();

const readTitle = (title) => {
  // LinkedIn's page titles: "Razorpay hiring Frontend Engineer in Bengaluru, India"
  const hiring = /^(.+?) (?:is )?hiring (?:an? )?(.+?)(?: in (.+))?$/i.exec(title);
  if (hiring && !/^(we|i|now|they|who|anyone)\b/i.test(hiring[1])) return { company: hiring[1], position: hiring[2], location: (hiring[3] || '').split(',')[0] }; // just the city
  // LinkedIn's app: "Check out this job at Razorpay:"
  const shared = /\bjob at (.+?)\s*[:.!-]*$/i.exec(title);
  if (shared) return { company: shared[1] };
  // "Frontend Engineer at Razorpay"
  const role = /^([^:.!?]+?) at ([^:.!?]+?)$/i.exec(title);
  if (role) return { position: role[1], company: role[2] };
  return null;
};

// Parts of a link that only say where it was shared from.
const TRACKING = /^(utm_\w+|trk\w*|tracking_?id|ref_?id|ref|src|source|fbclid|gclid|lipi|eBP|midToken|midSig|otpToken)=/i;

const canonical = (link) => {
  const [, host, path, query = ''] = /^https?:\/\/(?:www\.|m\.)?([^/?#]+)([^?#]*)(?:\?([^#]*))?/i.exec((link || '').trim()) || [];
  if (!host) return null;
  const params = query.split('&').filter(part => part && !TRACKING.test(part)).sort();
  return [host.toLowerCase(), path.replace(/\/+$/, ''), ...params].join('|');
};

// The application that already has this link, however either was shared.
export const findByLink = (jobs, link) => {
  const wanted = canonical(link);
  return wanted === null ? undefined : jobs.find(job => canonical(job.jobLink) === wanted);
};

// { subject, text } -> the fields that could be filled in, or null if there was nothing to use.
export const parseSharedJob = ({ subject, text }) => {
  const link = URL_PATTERN.exec(text || '')?.[0].replace(/[)\]}>"'.,;!]+$/, '') || '';
  const message = tidy((text || '').replace(BRACKETED_URL, ' '));
  const title = tidy(subject);
  if (!link && !message && !title) return null;

  const found = [title, message].filter(Boolean).map(candidate => readTitle(withoutSite(candidate)) || readTitle(candidate)).find(Boolean);
  const fits = found && Object.entries(found).every(([field, value]) => field === 'location' || value.length <= MAX[field]);
  return {
    status: 'Saved',
    jobLink: link,
    ...(fits
      ? { ...found, ...(found.location && { location: found.location.slice(0, MAX.location) }) }
      // Keep the wording, so it can be copied into the right fields.
      : { notes: [...new Set([title, message])].filter(Boolean).join('\n').slice(0, MAX.notes) }),
  };
};
