import { useCallback, useRef, useState } from 'react';
import Button from "../design/Button";
import useClickOutside from '../../utils/useClickOutside';
import { JOB_STATUSES } from '../../utils/jobs';

const DISPLAY_OPTIONS = ['All', ...JOB_STATUSES];

function DisplayType({ displayType, setDisplayType }) {
  const [showDropdown, setShowDropdown] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setShowDropdown(false), []);
  useClickOutside(ref, close, showDropdown);

  const handleDisplayTypeChange = (type) => {
    setDisplayType(type);
    setShowDropdown(false);
  };

  return (
    <div className="relative" ref={ref}>
      <Button onClick={() => setShowDropdown(!showDropdown)} aria-expanded={showDropdown}>
        Display Type: {displayType}
      </Button>
      {showDropdown && (
        <ul className="absolute mt-2 w-40 bg-[#640d14] text-white border border-gray-300 rounded-md shadow-lg z-10">
          {DISPLAY_OPTIONS.map((option) => (
            <li
              key={option}
              onClick={() => handleDisplayTypeChange(option)}
              className="px-4 py-2 hover:bg-gray-200 hover:text-black cursor-pointer"
            >
              {option}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default DisplayType;
