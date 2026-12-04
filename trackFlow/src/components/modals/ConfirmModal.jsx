import Modal from '../design/Modal';
import Button from '../design/Button';

// actions: [{ label, onClick, variant: 'primary' | 'danger' | 'secondary' }]
const ConfirmModal = ({ title, message, actions, onCancel }) => (
  <Modal
    title={title}
    size="sm"
    onClose={onCancel}
    footer={
      <>
        <Button onClick={onCancel}>Cancel</Button>
        {actions.map(({ label, onClick, variant = 'primary' }) => (
          <Button key={label} variant={variant} onClick={onClick}>{label}</Button>
        ))}
      </>
    }
  >
    <div className="text-sm leading-relaxed text-zinc-600">{message}</div>
  </Modal>
);

export default ConfirmModal;
