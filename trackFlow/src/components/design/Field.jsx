const Field = ({ label, hint, required, className = '', children }) => (
  <label className={`block ${className}`}>
    <span className="mb-1.5 block text-sm font-medium text-zinc-700">
      {label}
      {required && <span className="ml-0.5 text-zinc-400">*</span>}
    </span>
    {children}
    {hint && <span className="mt-1 block text-xs text-zinc-500">{hint}</span>}
  </label>
);

export default Field;
