import { useState } from 'react';
import { HiringStagesCell } from './HiringStages';
import { FaRegStickyNote } from "react-icons/fa";
import { FiEdit, FiMail } from "react-icons/fi";
import { RiDeleteBin6Line, RiAddLargeLine } from "react-icons/ri";
import { LuFolderSearch } from "react-icons/lu";
import NotesModal from './modals/NotesModal';
import Button from './design/Button';
import { formatDate } from '../utils/jobs';

const STATUS_STYLES = {
  Interviewing: 'bg-yellow-100',
  Offered: 'bg-green-200',
  Rejected: 'bg-red-100',
  Scheduled: 'bg-blue-100',
};

const RecruiterCell = ({ name, contact }) => {
  const isEmail = contact.includes('@');
  return (
    <div className="flex flex-col">
      {name && <span>{name}</span>}
      {contact && (
        isEmail
          ? <a href={`mailto:${contact}`} className="text-sm text-blue-600 hover:underline break-all">{contact}</a>
          : <span className="text-sm text-gray-600">{contact}</span>
      )}
    </div>
  );
};

const JobList = ({ jobs, filter = 'All', onAdd, onDelete, onUpdate, onDraftEmail }) => {
  const [selectedNotes, setSelectedNotes] = useState(null);

  // Empty State UI when there are no job applications
  if (jobs.length === 0) {
    const isFiltered = filter !== 'All';
    return (
      <div className='flex flex-col items-center justify-center min-h-[600px] gap-6 bg-white/95 p-10 rounded-md shadow-md'>
        <div className='flex flex-col items-center gap-4'>
          <LuFolderSearch size={40} className='text-black'/>
          <h2 className='text-center text-2xl font-poppins'>
            {isFiltered
              ? `No applications with status "${filter}".`
              : 'No job applications found. Start adding your applications now!'}
          </h2>
        </div>

        {!isFiltered && <Button onClick={onAdd}>Add Application</Button>}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-md">
      <table className="min-w-full">
        <thead className='font-poppins'>
          <tr className="bg-black text-white text-left">
          <th className="p-2">COMPANY</th>
          <th className="p-2">POSITION</th>
          <th className="p-2">CTC</th>
          <th className="p-2">HIRING STAGES</th>
          <th className="p-2">NOTE</th>
          <th className="p-2">KEY SKILLS</th>
          <th className="p-2">STATUS</th>
          <th className="p-2">DATE</th>
          <th className="p-2">LOCATION</th>
          <th className="p-2">RECRUITER CONTACT</th>
          <th className="p-2">ACTION</th>
          </tr>
        </thead>
        <tbody>
          {jobs.map((job) => (
            <tr key={job.id} className="bg-white hover:bg-blue-100 transition-colors duration-200">
              <td className="p-2.5">{job.company}</td>
              <td className="p-2.5">{job.position}</td>
              <td className="p-2.5">{job.salary} LPA</td>
              <td className="p-2.5">
                <HiringStagesCell stages={job.hiringStages} />
              </td>
              <td className="p-2.5 pl-5">
                {job.notes ? (
                  <button onClick={() => setSelectedNotes(job.notes)} className="text-blue-500" title="View note">
                    <FaRegStickyNote />
                  </button>
                ) : (
                  <button onClick={() => onUpdate(job)} className="text-blue-500" title="Add note">
                    <RiAddLargeLine />
                  </button>
                )}
              </td>
              <td className="p-2.5">
                <div className="flex flex-wrap gap-2 max-w-xs">
                  {job.keySkills.map((skill) => (
                    <span key={skill} className="px-2 py-1 bg-rose-200 rounded-md text-sm whitespace-nowrap">
                      {skill}
                    </span>
                  ))}
                </div>
              </td>
              <td className={`p-2.5 ${STATUS_STYLES[job.status] || ''}`}>
                {job.status}
              </td>
              <td className="p-2.5 whitespace-nowrap">{formatDate(job.date)}</td>
              <td className="p-2.5">{job.location}</td>
              <td className="p-2.5">
                <RecruiterCell name={job.recruiterName} contact={job.recruiterContact} />
              </td>
              <td className="p-2.5 whitespace-nowrap">
                <button onClick={() => onDraftEmail(job)} className="text-gray-800" title="Draft email"> <FiMail /> </button>
                <button onClick={() => onUpdate(job)} className="ml-4 text-blue-600" title="Edit"> <FiEdit /> </button>
                <button onClick={() => onDelete(job)} className="ml-4 text-red-600" title="Delete"> <RiDeleteBin6Line /> </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {selectedNotes !== null && (
        <NotesModal notes={selectedNotes} onClose={() => setSelectedNotes(null)} />
      )}
    </div>
  );
};

export default JobList;
