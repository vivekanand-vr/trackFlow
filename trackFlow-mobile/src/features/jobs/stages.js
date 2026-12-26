import { STAGE_LABELS } from '../../utils/calendar';

const icons = {
  aptitude: 'mci:calculator-variant-outline',
  online_assessment: 'mci:laptop',
  assignment: 'mci:clipboard-check-outline',
  interview: 'mci:account-tie-outline',
  managerial_interview: 'mci:account-star-outline',
  hr_round: 'mci:account-group-outline',
};

export const stageIcon = (type) => icons[type] || icons.interview;
export const STAGE_TYPE_OPTIONS = Object.entries(STAGE_LABELS).map(([value, label]) => ({ value, label, icon: icons[value] }));

export const STAGE_STATUSES = {
  pending: { label: 'Pending', tone: 'zinc' },
  scheduled: { label: 'Scheduled', tone: 'violet' },
  completed: { label: 'Completed', tone: 'emerald' },
  failed: { label: 'Failed', tone: 'rose' },
};
