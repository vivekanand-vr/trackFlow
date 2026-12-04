import { useState } from 'react';
import { HiringStagesCell } from './HiringStages';
import { FaRegStickyNote } from "react-icons/fa";
import { RiAddLargeLine } from "react-icons/ri";
import NotesModal from './modals/NotesModal';
import JobCard, { FollowUpBadge, JobActions, JobLink } from './JobCard';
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

const JobList = ({ jobs, onDelete, onUpdate, onDraftEmail }) => {
  const [selectedNotes, setSelectedNotes] = useState(null);
  const actions = { onDraftEmail, onUpdate, onDelete };

  return (
    <>
      {/* Phones and small tablets: stacked cards */}
      <div className="md:hidden flex flex-col gap-3">
        {jobs.map(job => <JobCard key={job.id} job={job} {...actions} />)}
      </div>

      {/* Larger screens: full table */}
      <div className="hidden md:block overflow-x-auto rounded-md">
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
                <td className="p-2.5">
                  <span className="inline-flex items-center gap-1.5">
                    {job.position} <JobLink href={job.jobLink} />
                  </span>
                </td>
                <td className="p-2.5 whitespace-nowrap">{job.salary} LPA</td>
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
                  <div className="flex flex-col items-start gap-1">
                    {job.status}
                    <FollowUpBadge job={job} />
                  </div>
                </td>
                <td className="p-2.5 whitespace-nowrap">{formatDate(job.date)}</td>
                <td className="p-2.5">{job.location}</td>
                <td className="p-2.5">
                  <RecruiterCell name={job.recruiterName} contact={job.recruiterContact} />
                </td>
                <td className="p-2.5">
                  <JobActions job={job} {...actions} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selectedNotes !== null && (
        <NotesModal notes={selectedNotes} onClose={() => setSelectedNotes(null)} />
      )}
    </>
  );
};

export default JobList;
