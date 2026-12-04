import { useEffect } from 'react';

const VARIANTS = {
  primary: 'bg-[#640d14] text-white hover:bg-[#3E0000]',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  secondary: 'bg-white text-gray-800 border border-gray-300 hover:bg-gray-100',
};

// actions: [{ label, onClick, variant: 'primary' | 'danger' | 'secondary' }]
const ConfirmModal = ({ title, message, actions, onCancel }) => {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 px-4" onMouseDown={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full font-poppins"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-gray-900 mb-2">{title}</h2>
        <div className="text-sm text-gray-700 mb-6">{message}</div>
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onCancel} className={`px-4 py-2 rounded-md text-sm font-semibold ${VARIANTS.secondary}`}>
            Cancel
          </button>
          {actions.map(({ label, onClick, variant = 'primary' }) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              className={`px-4 py-2 rounded-md text-sm font-semibold ${VARIANTS[variant]}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
