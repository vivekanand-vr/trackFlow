import { FiDownload } from 'react-icons/fi';
import Modal from '../design/Modal';
import Button from '../design/Button';

// Backup reminder: shown on load when the data hasn't been exported recently.
const NotificationModal = ({ daysSinceExport, onExport, onClose }) => (
  <Modal
    title="Back up your applications"
    size="sm"
    onClose={onClose}
    footer={
      <>
        <Button onClick={onClose}>Remind me later</Button>
        <Button variant="primary" onClick={onExport}>
          <FiDownload className="h-4 w-4" /> Export now
        </Button>
      </>
    }
  >
    <p className="text-sm leading-relaxed text-zinc-600">
      {daysSinceExport === null
        ? "You haven't exported your applications yet."
        : `Your last export was ${daysSinceExport} days ago.`}
      {' '}Your data lives only in this browser, so clearing the browser cache will erase it.
    </p>
  </Modal>
);

export default NotificationModal;
