import { useState } from 'react';
import { BiMath, BiTask } from "react-icons/bi";
import { FaUserTie, FaLaptopCode, FaUsers } from "react-icons/fa";
import { MdManageAccounts } from "react-icons/md";
import { FiPlus, FiTrash2, FiGitCommit } from "react-icons/fi";
import Modal from './design/Modal';
import Button from './design/Button';
import Select from './design/Select';
import { inputClass } from './design/styles';
import { formatDate } from '../utils/jobs';

const STAGE_TYPES = {
  aptitude: { label: 'Aptitude Test', icon: BiMath },
  online_assessment: { label: 'Online Assessment', icon: FaLaptopCode },
  assignment: { label: 'Practical Assignment', icon: BiTask },
  interview: { label: 'Interview', icon: FaUserTie },
  managerial_interview: { label: 'Managerial Interview', icon: MdManageAccounts },
  hr_round: { label: 'HR Interview', icon: FaUsers },
};

const STAGE_STATUSES = {
  pending: { label: 'Pending', icon: 'bg-zinc-100 text-zinc-500 ring-zinc-200', pill: 'bg-zinc-100 text-zinc-700' },
  scheduled: { label: 'Scheduled', icon: 'bg-violet-50 text-violet-600 ring-violet-200', pill: 'bg-violet-50 text-violet-700' },
  completed: { label: 'Completed', icon: 'bg-emerald-50 text-emerald-600 ring-emerald-200', pill: 'bg-emerald-50 text-emerald-700' },
  failed: { label: 'Failed', icon: 'bg-rose-50 text-rose-600 ring-rose-200', pill: 'bg-rose-50 text-rose-700' },
};

const HiringStagesModal = ({ stages, onClose }) => (
  <Modal title="Hiring stages" description={`${stages.length} ${stages.length === 1 ? 'stage' : 'stages'}`} size="sm" onClose={onClose}>
    {stages.length === 0 ? (
      <p className="py-6 text-center text-sm text-zinc-500">No hiring stages added yet.</p>
    ) : (
      <ol>
        {stages.map((stage, index) => {
          const Icon = (STAGE_TYPES[stage.type] || STAGE_TYPES.interview).icon;
          const status = STAGE_STATUSES[stage.status] || STAGE_STATUSES.pending;
          return (
            <li key={index} className="flex gap-3">
              {/* Icon column with a connector that stretches to the next stage */}
              <div className="flex flex-col items-center">
                <div className={`flex h-9 w-9 items-center justify-center rounded-full ring-1 ${status.icon}`}>
                  <Icon className="h-4 w-4" />
                </div>
                {index < stages.length - 1 && <div className="my-1 min-h-[1.25rem] w-px flex-1 bg-zinc-200" />}
              </div>
              <div className="flex flex-1 items-start justify-between gap-3 pb-5">
                <div>
                  <p className="text-sm font-medium text-zinc-900">{STAGE_TYPES[stage.type]?.label || 'Stage'}</p>
                  <p className="text-xs text-zinc-500">Stage {index + 1} · {formatDate(stage.date)}</p>
                </div>
                <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${status.pill}`}>{status.label}</span>
              </div>
            </li>
          );
        })}
      </ol>
    )}
  </Modal>
);

const HiringStageForm = ({ stages, maxStages = 6, onChange, onAddStage, onRemoveStage }) => {
  const handleStageChange = (index, field, value) => {
    const updatedStages = [...stages];
    updatedStages[index] = { ...updatedStages[index], [field]: value };
    onChange(updatedStages);
  };

  return (
    <div className="space-y-2">
      {stages.map((stage, index) => (
        <div key={index} className="flex items-start gap-2 rounded-lg border border-zinc-200 bg-zinc-50 p-3">
          <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-3">
            <Select
              value={stage.type}
              onChange={(e) => handleStageChange(index, 'type', e.target.value)}
              aria-label={`Stage ${index + 1} type`}
            >
              <option value="">Stage type</option>
              {Object.entries(STAGE_TYPES).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
            <Select
              value={stage.status}
              onChange={(e) => handleStageChange(index, 'status', e.target.value)}
              aria-label={`Stage ${index + 1} status`}
            >
              <option value="">Status</option>
              {Object.entries(STAGE_STATUSES).map(([value, { label }]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
            <input
              type="date"
              value={stage.date}
              onChange={(e) => handleStageChange(index, 'date', e.target.value)}
              className={inputClass}
              aria-label={`Stage ${index + 1} date`}
            />
          </div>
          <Button variant="ghost" size="icon" onClick={() => onRemoveStage(index)} aria-label={`Remove stage ${index + 1}`} className="mt-0.5 hover:text-red-600">
            <FiTrash2 className="h-4 w-4" />
          </Button>
        </div>
      ))}

      {stages.length < maxStages && (
        <Button size="sm" onClick={onAddStage}>
          <FiPlus className="h-4 w-4" /> Add stage
        </Button>
      )}
    </div>
  );
};

// compact drops the word "stages" for narrow spots like board cards.
const HiringStagesCell = ({ stages, compact = false }) => {
  const [showModal, setShowModal] = useState(false);
  const done = stages.filter(stage => stage.status === 'completed').length;

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-1 text-sm tabular-nums text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
        title={`${done} of ${stages.length} hiring stages completed`}
        aria-label="View hiring stages"
      >
        <FiGitCommit className="h-4 w-4 shrink-0" />
        {stages.length === 0 ? (compact ? '0' : 'No stages') : `${done}/${stages.length}${compact ? '' : ' stages'}`}
      </button>
      {showModal && <HiringStagesModal stages={stages} onClose={() => setShowModal(false)} />}
    </>
  );
};

export { HiringStagesCell, HiringStageForm };
