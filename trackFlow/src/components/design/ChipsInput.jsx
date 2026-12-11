import { useState } from 'react';
import { FiX } from 'react-icons/fi';
import { inputClass } from './styles';

// Type a value and press Enter (or comma) to add it as a chip. `max` caps the number of chips.
const ChipsInput = ({ values, onChange, max = Infinity, placeholder = 'Type and press Enter', fullPlaceholder, ariaLabel }) => {
  const [inputValue, setInputValue] = useState('');
  const isFull = values.length >= max;

  const add = () => {
    const value = inputValue.trim().replace(/,$/, '').trim();
    if (value && !values.some(v => v.toLowerCase() === value.toLowerCase())) {
      onChange([...values, value]);
    }
    setInputValue('');
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      // Never let Enter submit a surrounding form.
      e.preventDefault();
      add();
    } else if (e.key === 'Backspace' && !inputValue && values.length) {
      onChange(values.slice(0, -1));
    }
  };

  return (
    <div className="space-y-2">
      <input
        type="text"
        disabled={isFull}
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={add}
        placeholder={isFull ? fullPlaceholder || `Maximum of ${max}` : placeholder}
        enterKeyHint="done"
        aria-label={ariaLabel}
        className={inputClass}
      />
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((value) => (
            <span key={value} className="inline-flex items-center gap-1 rounded-md bg-zinc-100 py-1 pl-2 pr-1 text-xs font-medium text-zinc-700">
              {value}
              <button
                type="button"
                aria-label={`Remove ${value}`}
                className="rounded p-0.5 text-zinc-400 hover:bg-zinc-200 hover:text-zinc-700"
                onClick={() => onChange(values.filter(v => v !== value))}
              >
                <FiX className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export default ChipsInput;
