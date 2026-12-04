import { useCallback, useRef, useState } from 'react';
import Button from "../design/Button";
import useClickOutside from '../../utils/useClickOutside';

const SORT_OPTIONS = [
  { value: 'Most Recent', label: 'Most Recent' },
  { value: 'Least Recent', label: 'Least Recent' },
  { value: 'CTC Highest First', label: 'CTC - High to Low' },
  { value: 'CTC Lowest First', label: 'CTC - Low to High' },
];

function SortJobs({ onSort }) {
  const [showSort, setShowSort] = useState(false);
  const ref = useRef(null);
  const close = useCallback(() => setShowSort(false), []);
  useClickOutside(ref, close, showSort);

  const handleSort = (type) => {
    onSort(type);
    setShowSort(false);
  };

  return (
    <div className="relative" ref={ref}>
      <Button onClick={() => setShowSort(!showSort)} aria-expanded={showSort}>
        Sort By
      </Button>
      {showSort && (
        <ul className="absolute -right-28 mt-2 w-52 bg-[#640d14] text-white border border-gray-300 rounded-md shadow-lg z-10">
          {SORT_OPTIONS.map(({ value, label }) => (
            <li
              key={value}
              onClick={() => handleSort(value)}
              className="px-4 py-2 hover:bg-gray-200 hover:text-black cursor-pointer"
            >
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default SortJobs;
