import { useCallback, useRef, useState } from 'react';
import { FiCheck, FiChevronDown } from 'react-icons/fi';
import useClickOutside from '../../utils/useClickOutside';

// Single-select menu button. options: [{ value, label, dot? }]
const Dropdown = ({ label, icon: Icon, value, options, onChange, align = 'left' }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  useClickOutside(ref, close, open);

  const selected = options.find(option => option.value === value);
  const isDefault = value === options[0]?.value;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-label={`${label}: ${selected?.label}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-lg border px-3 text-sm font-medium shadow-sm transition-colors
          focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2 ${
          isDefault ? 'border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50' : 'border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-700'
        }`}
      >
        {Icon && <Icon className="h-4 w-4 opacity-70" />}
        <span className={`hidden sm:inline ${isDefault ? 'text-zinc-500' : 'text-zinc-300'}`}>{label}</span>
        <span>{selected?.label}</span>
        <FiChevronDown className={`h-4 w-4 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <ul
          role="listbox"
          className={`absolute top-full z-30 mt-1.5 w-56 max-w-[calc(100vw-2rem)] overflow-hidden rounded-lg border border-zinc-200 bg-white py-1 shadow-lg ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map(option => (
            <li key={option.value} role="option" aria-selected={option.value === value}>
              <button
                type="button"
                onClick={() => { onChange(option.value); close(); }}
                className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100"
              >
                {option.dot && <span className={`h-2 w-2 rounded-full ${option.dot}`} />}
                <span className="flex-1">{option.label}</span>
                {option.value === value && <FiCheck className="h-4 w-4 text-zinc-900" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default Dropdown;
