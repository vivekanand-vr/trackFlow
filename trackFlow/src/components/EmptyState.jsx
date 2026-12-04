import { FiInbox } from "react-icons/fi";

const EmptyState = ({ icon: Icon = FiInbox, title, message, action, className = '' }) => (
  <div className={`flex flex-col items-center justify-center px-6 py-16 text-center ${className}`}>
    <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-zinc-200 bg-white shadow-sm">
      <Icon className="h-5 w-5 text-zinc-500" />
    </div>
    <h2 className="text-sm font-semibold text-zinc-900">{title}</h2>
    {message && <p className="mt-1 max-w-sm text-sm text-zinc-500">{message}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

export default EmptyState;
