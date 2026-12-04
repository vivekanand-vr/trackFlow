import { FiChevronDown } from 'react-icons/fi';
import { inputClass } from './styles';

// Native <select> (keeps keyboard and mobile pickers) with the browser arrow
// replaced by the same chevron the Dropdown component uses.
const Select = ({ className = '', children, ...props }) => (
  <div className={`relative ${className}`}>
    <select {...props} className={`${inputClass} cursor-pointer appearance-none truncate pr-9`}>
      {children}
    </select>
    <FiChevronDown
      aria-hidden="true"
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
    />
  </div>
);

export default Select;
