import { useEffect } from 'react';
import { FiAlertTriangle } from 'react-icons/fi';
import Button from './design/Button';

// Shown above everything, popups included, while changes can't be saved to the browser.
const SaveFailedBanner = ({ onExport }) => {
  useEffect(() => {
    const warn = (e) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, []);

  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-[60] flex h-14 items-center justify-center gap-3 bg-red-600 px-4 text-xs text-white sm:text-sm">
      <FiAlertTriangle className="h-4 w-4 shrink-0" />
      <span><strong>Your latest changes aren&apos;t saved.</strong> Browser storage is full or blocked. Export before closing this tab.</span>
      <Button size="sm" onClick={onExport}>Export</Button>
    </div>
  );
};

export default SaveFailedBanner;
