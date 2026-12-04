import { useState } from 'react';
import { IoCloseCircleOutline } from "react-icons/io5";
import { BiMath, BiTask } from "react-icons/bi";
import { BsCheckCircleFill, BsXCircleFill, BsClockFill } from "react-icons/bs";
import { FaUserTie, FaLaptopCode, FaUsers } from "react-icons/fa";
import { MdOutlineTimeline, MdManageAccounts } from "react-icons/md";
import { RiAddLine, RiDeleteBin6Line } from "react-icons/ri";
import { formatDate } from '../utils/jobs';

// Stage type options and their corresponding icons
const STAGE_TYPES = {
  'aptitude': { label: 'Aptitude Test', icon: BiMath },
  'online_assessment': { label: 'Online Assessment', icon: FaLaptopCode },
  'assignment': { label: 'Practical Assignment', icon: BiTask },
  'interview': { label: 'Interview', icon: FaUserTie },
  'managerial_interview': { label: 'Managerial Interview', icon: MdManageAccounts },
  'hr_round': { label: 'HR Interview', icon: FaUsers }
};

const STATUS_COLORS = {
  completed: 'text-green-500',
  failed: 'text-red-500',
  pending: 'text-yellow-500',
  scheduled: 'text-blue-500',
};

const StageIcon = ({ type, status }) => {
  const Icon = (STAGE_TYPES[type] || STAGE_TYPES.interview).icon;
  return (
    <div className={`flex items-center justify-center w-10 h-10 rounded-full bg-gray-100 ${STATUS_COLORS[status] || 'text-gray-400'}`}>
      <Icon className="w-5 h-5" />
    </div>
  );
};

const StageStatus = ({ status }) => {
  switch (status) {
    case 'completed': return <BsCheckCircleFill className="w-5 h-5 text-green-500" title="Completed" />;
    case 'failed': return <BsXCircleFill className="w-5 h-5 text-red-500" title="Failed" />;
    case 'pending': return <BsClockFill className="w-5 h-5 text-yellow-500" title="Pending" />;
    case 'scheduled': return <BsClockFill className="w-5 h-5 text-blue-500" title="Scheduled" />;
    default: return null;
  }
};

const HiringStagesModal = ({ stages, onClose }) => (
  <div className="fixed inset-0 bg-black bg-opacity-80 flex justify-center items-center z-50 px-4" onMouseDown={onClose}>
    <div
      className="relative p-6 border w-full max-w-lg shadow-lg rounded-md bg-white"
      onMouseDown={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        className="absolute top-3 right-3 text-2xl text-gray-500 hover:text-gray-700"
        onClick={onClose}
        aria-label="Close"
      >
        <IoCloseCircleOutline />
      </button>

      <h3 className="text-xl font-medium text-gray-900 mt-3 mb-6">Hiring Stages Progress</h3>

      {stages.length === 0 ? (
        <p className="text-sm text-gray-500">No hiring stages added yet.</p>
      ) : (
        <ol>
          {stages.map((stage, index) => (
            <li key={index} className="flex gap-4">
              {/* Icon column with a connector that stretches to the next stage */}
              <div className="flex flex-col items-center">
                <StageIcon type={stage.type} status={stage.status} />
                {index < stages.length - 1 && <div className="w-0.5 flex-1 min-h-[1.5rem] bg-gray-200 my-1" />}
              </div>
              <div className="flex-1 flex items-start justify-between gap-4 pb-6">
                <div>
                  <h4 className="text-lg font-medium text-gray-900">
                    Stage {index + 1}: {STAGE_TYPES[stage.type]?.label || 'Stage'}
                  </h4>
                  <p className="text-sm text-gray-500">{formatDate(stage.date)}</p>
                </div>
                <div className="pt-1.5"><StageStatus status={stage.status} /></div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  </div>
);

const HiringStageForm = ({ stages, maxStages = 6, onChange, onAddStage, onRemoveStage }) => {
  const handleStageChange = (index, field, value) => {
    const updatedStages = [...stages];
    updatedStages[index] = { ...updatedStages[index], [field]: value };
    onChange(updatedStages);
  };

  return (
    <div className="space-y-4 mb-4">
      {stages.map((stage, index) => (
        <div key={index} className="flex items-start space-x-4 p-4 border rounded-lg bg-slate-200">

          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 ml-1">
                Stage {index + 1} Type
              </label>
              <select
                value={stage.type}
                onChange={(e) => handleStageChange(index, 'type', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Type</option>
                {Object.entries(STAGE_TYPES).map(([value, { label }]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 ml-1">Status</label>
              <select
                value={stage.status}
                onChange={(e) => handleStageChange(index, 'status', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Select Status</option>
                <option value="pending">Pending</option>
                <option value="scheduled">Scheduled</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1 ml-1">Date</label>
              <input
                type="date"
                value={stage.date}
                onChange={(e) => handleStageChange(index, 'date', e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => onRemoveStage(index)}
            className="mt-8 text-red-500 hover:text-red-700"
            aria-label={`Remove stage ${index + 1}`}
          >
            <RiDeleteBin6Line className="w-5 h-5" />
          </button>
        </div>
      ))}

      {stages.length < maxStages && (
        <button
          type="button"
          onClick={onAddStage}
          className="flex items-center space-x-2 ml-2 rounded-lg border border-black p-2 text-blue-700"
        >
          <RiAddLine className="w-5 h-5" />
          <span>Add Stage</span>
        </button>
      )}
    </div>
  );
};

const HiringStagesCell = ({ stages }) => {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className="flex items-center space-x-2 p-1"
      >
        <MdOutlineTimeline className="w-5 h-5 text-blue-500" />
        <span className="text-sm text-gray-600">
          {stages.length} {stages.length === 1 ? 'Stage' : 'Stages'}
        </span>
      </button>

      {showModal && (
        <HiringStagesModal
          stages={stages}
          onClose={() => setShowModal(false)}
        />
      )}
    </>
  );
};

export { HiringStagesCell, HiringStageForm };
