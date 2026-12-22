import { useState } from 'react';
import { FiTrash2 } from 'react-icons/fi';
import Button from './design/Button';
import ConfirmModal from './modals/ConfirmModal';
import { formatDate, toLocalISO } from '../utils/jobs';

const describe = (entry) =>
  `${entry.recipient === 'referral' ? 'Referral' : 'Recruiter'} ${entry.type === 'followup' ? 'follow-up' : 'application'}`;

// The emails marked as sent for one application, newest first.
const EmailLog = ({ entries, onRemove }) => {
  const [toRemove, setToRemove] = useState(null);
  if (entries.length === 0) return null;

  return (
    <div>
      <span className="mb-1.5 block text-sm font-medium text-zinc-700">Sent emails</span>
      <ul className="divide-y divide-zinc-100 rounded-lg border border-zinc-200">
        {[...entries].reverse().map(entry => (
          <li key={entry.id} className="flex items-center gap-2 px-3 py-2">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-zinc-900">
                <span className="font-medium">{describe(entry)}</span>
                <span className="text-zinc-500"> · {formatDate(toLocalISO(entry.sentAt))}</span>
              </p>
              <p className="break-words text-xs text-zinc-500">
                {[entry.to && `To ${entry.to}`, `${entry.pitchName} profile`, entry.resumeName || 'No resume'].filter(Boolean).join(' · ')}
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={() => setToRemove(entry)} title="Remove from log" aria-label="Remove from log" className="hover:!text-red-600">
              <FiTrash2 className="h-4 w-4" />
            </Button>
          </li>
        ))}
      </ul>

      {toRemove && (
        <ConfirmModal
          title="Remove from sent emails?"
          message={`The ${describe(toRemove).toLowerCase()} email from ${formatDate(toLocalISO(toRemove.sentAt))} will be removed from this log. Its follow-up reminder may come back.`}
          actions={[{ label: 'Remove', variant: 'danger', onClick: () => { onRemove(toRemove.id); setToRemove(null); } }]}
          onCancel={() => setToRemove(null)}
        />
      )}
    </div>
  );
};

export default EmailLog;
