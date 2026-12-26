import { useColorScheme } from 'react-native';

// Ink on paper: the interface is monochrome, and colour is kept for statuses and warnings.
const light = {
  bg: '#FAFAFA', card: '#FFFFFF', field: '#FFFFFF', sunken: '#F4F4F5',
  ink: '#18181B', body: '#3F3F46', muted: '#71717A', faint: '#A1A1AA',
  border: '#E4E4E7', hairline: '#F0F0F2',
  primary: '#18181B', onPrimary: '#FFFFFF',
  danger: '#DC2626', onDanger: '#FFFFFF', backdrop: 'rgba(9,9,11,0.45)',
  toast: '#18181B', onToast: '#FAFAFA',
};
const dark = {
  bg: '#0C0C0E', card: '#17171A', field: '#17171A', sunken: '#222226',
  ink: '#FAFAFA', body: '#D4D4D8', muted: '#A1A1AA', faint: '#7C7C86',
  border: '#2C2C31', hairline: '#232327',
  primary: '#FAFAFA', onPrimary: '#18181B',
  danger: '#EF4444', onDanger: '#FFFFFF', backdrop: 'rgba(0,0,0,0.65)',
  toast: '#FAFAFA', onToast: '#18181B',
};

// Tones pair a soft background with readable text. `solid` is for dots, bars and charts, and
// `strong` for large coloured numbers on a plain card.
const tone = (solid, lightBg, lightFg, darkBg, darkFg, strong = lightFg) => ({
  light: { solid, bg: lightBg, fg: lightFg, strong }, dark: { solid, bg: darkBg, fg: darkFg, strong: solid },
});
const teal = tone('#14B8A6', '#F0FDFA', '#0F766E', '#10302D', '#5EEAD4');
const sky = tone('#0EA5E9', '#F0F9FF', '#0369A1', '#0E2B3D', '#7DD3FC');
const zinc = tone('#A1A1AA', '#F4F4F5', '#52525B', '#27272B', '#D4D4D8');
const violet = tone('#8B5CF6', '#F5F3FF', '#6D28D9', '#2A2147', '#C4B5FD');
const amber = tone('#F59E0B', '#FFFBEB', '#92400E', '#33260C', '#FCD34D', '#D97706');
const emerald = tone('#10B981', '#ECFDF5', '#047857', '#0F2E25', '#6EE7B7', '#059669');
const rose = tone('#F43F5E', '#FFF1F2', '#BE123C', '#3A1520', '#FDA4AF');
const slate = {
  light: { solid: '#52525B', bg: '#E4E4E7', fg: '#3F3F46' }, dark: { solid: '#71717A', bg: '#303036', fg: '#D4D4D8' },
};
const none = {
  light: { solid: '#D4D4D8', bg: '#FAFAFA', fg: '#71717A' }, dark: { solid: '#52525B', bg: '#1E1E21', fg: '#A1A1AA' },
};
const orange = tone('#F97316', '#FFF7ED', '#C2410C', '#38200F', '#FDBA74', '#EA580C');
const red = tone('#EF4444', '#FEF2F2', '#B91C1C', '#3A1717', '#FCA5A5');

// One colour per status, used by badges, board columns and charts.
export const STATUS_TONES = {
  Saved: teal, Applied: sky, Pending: zinc, Scheduled: violet, Interviewing: amber,
  Offered: emerald, Rejected: rose, Withdrawn: slate, '': none,
};
const TONES = { teal, sky, zinc, violet, amber, emerald, rose, orange, red };

export const useTheme = () => {
  const isDark = useColorScheme() === 'dark';
  const mode = isDark ? 'dark' : 'light';
  return {
    dark: isDark,
    c: isDark ? dark : light,
    tone: (name) => TONES[name][mode],
    statusTone: (status) => (STATUS_TONES[status] || STATUS_TONES[''])[mode],
  };
};
