import { useEffect } from 'react';

// Calls onOutside when the user clicks outside ref's element or presses Escape.
export default function useClickOutside(ref, onOutside, active = true) {
  useEffect(() => {
    if (!active) return undefined;

    const handlePointer = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onOutside();
    };
    const handleKey = (e) => {
      if (e.key === 'Escape') onOutside();
    };

    document.addEventListener('mousedown', handlePointer);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handlePointer);
      document.removeEventListener('keydown', handleKey);
    };
  }, [ref, onOutside, active]);
}
