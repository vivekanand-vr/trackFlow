import { useEffect } from 'react';
import { IoClose } from 'react-icons/io5';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { JOB_STATUSES } from '../utils/jobs';

// Colors for charts
const COLORS = ['#00876c','#6aaa96','#aecdc2','#afbeb9','#f0b8b8','#e67f83','#d43d51'];

const CTC_RANGES = [
  { name: '1-8 LPA', max: 8 },
  { name: '9-20 LPA', max: 20 },
  { name: '21-30 LPA', max: 30 },
  { name: '31+ LPA', max: Infinity },
];

const Charts = ({ data, onClose }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  // Job status distribution; empty statuses are left out so labels don't overlap.
  const jobStatusData = JOB_STATUSES
    .map(status => ({ name: status, value: data.filter(job => job.status === status).length }))
    .filter(entry => entry.value > 0);

  // CTC distribution, always in range order.
  const ctcData = CTC_RANGES.map(range => ({ name: range.name, value: 0 }));
  data.forEach(job => {
    const salary = parseFloat(job.salary);
    if (Number.isNaN(salary)) return;
    ctcData[CTC_RANGES.findIndex(range => salary <= range.max)].value += 1;
  });

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 overflow-y-auto z-50 py-10 px-4" onMouseDown={onClose}>
      <div className='bg-gray-800 p-6 md:p-10 rounded-lg max-w-6xl mx-auto' onMouseDown={(e) => e.stopPropagation()}>
        <div className='flex flex-row relative'>
          <h1 className='flex-1 text-center text-5xl font-poppins tracking-wider text-white font-bold mb-10'>
            Stats
          </h1>
          <button onClick={onClose} className="text-white absolute right-0" aria-label="Close"><IoClose size={28} /></button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 w-full">
          {/* Pie Chart for Job Status */}
          <div className="bg-white border-2 border-black p-6 rounded">
            <h3 className="text-xl font-semibold text-center font-poppins">Job Status</h3>
            {jobStatusData.length === 0 ? (
              <p className="h-[300px] flex items-center justify-center text-gray-500 text-sm">No statuses set yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={jobStatusData}
                    cx="50%"
                    cy="50%"
                    outerRadius={100}
                    dataKey="value"
                    label={(entry) => entry.name}
                  >
                    {jobStatusData.map((entry) => (
                      <Cell key={entry.name} fill={COLORS[JOB_STATUSES.indexOf(entry.name) % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          {/* Bar Chart for CTC */}
          <div className="bg-white border-2 border-black p-6 rounded">
            <h3 className="text-xl font-semibold mb-4 text-center font-poppins">CTC Distribution</h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={ctcData}>
                <CartesianGrid strokeDasharray="4 4" />
                <XAxis dataKey="name" />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" name="Applications" fill="#00308F" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Charts;
