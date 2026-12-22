import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import Modal from './design/Modal';
import { JOB_STATUSES, STATUS_STYLES } from '../utils/jobs';

const CTC_RANGES = [
  { name: '0–8', max: 8 },
  { name: '9–20', max: 20 },
  { name: '21–30', max: 30 },
  { name: '31+', max: Infinity },
];

const tooltipStyle = {
  contentStyle: { borderRadius: 8, border: '1px solid #e4e4e7', boxShadow: '0 4px 12px rgb(0 0 0 / 0.08)', fontSize: 12 },
  cursor: { fill: '#f4f4f5' },
};

const ChartCard = ({ title, subtitle, children }) => (
  <section className="rounded-xl border border-zinc-200 p-4 sm:p-5">
    <h3 className="text-sm font-semibold text-zinc-900">{title}</h3>
    {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
    <div className="mt-4">{children}</div>
  </section>
);

const Charts = ({ data, onClose }) => {
  const statusData = ['', ...JOB_STATUSES]
    .map(status => ({ status, name: status || 'No status', value: data.filter(job => (job.status || '') === status).length }))
    .filter(entry => entry.value > 0);

  const ctcData = CTC_RANGES.map(range => ({ name: range.name, value: 0 }));
  data.forEach(job => {
    const salary = parseFloat(job.salary);
    if (Number.isNaN(salary)) return;
    ctcData[CTC_RANGES.findIndex(range => salary <= range.max)].value += 1;
  });

  const unlisted = data.length - ctcData.reduce((sum, range) => sum + range.value, 0);

  return (
    <Modal title="Insights" description={`Across ${data.length} application${data.length === 1 ? '' : 's'}`} size="xl" onClose={onClose}>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <ChartCard title="By status">
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="h-52 w-full sm:w-1/2">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={statusData} dataKey="value" nameKey="name" innerRadius="58%" outerRadius="90%" paddingAngle={2} stroke="none">
                    {statusData.map(entry => <Cell key={entry.status} fill={STATUS_STYLES[entry.status].chart} />)}
                  </Pie>
                  <Tooltip {...tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="w-full space-y-2 sm:w-1/2">
              {statusData.map(entry => (
                <li key={entry.status} className="flex items-center gap-2 text-sm">
                  <span className={`h-2.5 w-2.5 rounded-full ${STATUS_STYLES[entry.status].dot}`} />
                  <span className="flex-1 text-zinc-600">{entry.name}</span>
                  <span className="font-medium tabular-nums text-zinc-900">{entry.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </ChartCard>

        <ChartCard title="By CTC" subtitle={`Lakhs per annum${unlisted ? ` · ${unlisted} not listed` : ''}`}>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ctcData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                <CartesianGrid vertical={false} stroke="#f4f4f5" />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#71717a' }} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: '#71717a' }} />
                <Tooltip {...tooltipStyle} />
                <Bar dataKey="value" name="Applications" fill="#18181b" radius={[4, 4, 0, 0]} maxBarSize={48} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </Modal>
  );
};

export default Charts;
