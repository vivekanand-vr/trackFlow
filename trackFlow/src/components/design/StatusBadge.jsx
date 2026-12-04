import { STATUS_STYLES } from '../../utils/jobs';

const StatusBadge = ({ status }) => {
  const style = STATUS_STYLES[status] || STATUS_STYLES[''];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${style.pill}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status || 'No status'}
    </span>
  );
};

export default StatusBadge;
