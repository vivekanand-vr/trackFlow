// Sender profile used by the email drafter.
// Public links live here as defaults; anything private (phone, etc.) is entered
// in the drafter UI and persisted only in this browser's localStorage.

const STORAGE_KEY = 'emailProfile';

export const DEFAULT_PROFILE = {
  name: 'Vivekanand Vernekar',
  experience: '2+ years',
  noticePeriod: '30 days',
  portfolio: 'https://vivekanand-vr.netlify.app',
  linkedin: 'https://www.linkedin.com/in/vivekanand-vernekar',
  github: 'https://github.com/vivekanand-vr',
  phone: '',
};

export const NOTICE_PERIOD_OPTIONS = [
  'Immediate joiner',
  '15 days',
  '30 days',
  '60 days',
  '90 days',
];

export const loadProfile = () => {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...DEFAULT_PROFILE, ...saved };
  } catch {
    return { ...DEFAULT_PROFILE };
  }
};

export const saveProfile = (profile) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
};
