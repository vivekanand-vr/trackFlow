import Modal from '../design/Modal';

const NotesModal = ({ title = 'Note', notes, onClose }) => (
  <Modal title={title} size="sm" onClose={onClose}>
    <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-zinc-700">{notes}</p>
  </Modal>
);

export default NotesModal;
