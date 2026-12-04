// Backup reminder: shown on load when the data hasn't been exported recently.
const NotificationModal = ({ daysSinceExport, onExport, onClose }) => {
  const neverExported = daysSinceExport === null;

  return (
    <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-80 z-50 px-4" onMouseDown={onClose}>
      <div
        role="alertdialog"
        aria-modal="true"
        className="bg-white rounded-lg p-6 shadow-lg max-w-lg text-center font-poppins"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold mb-4">Time to back up your data</h2>
        <p className="text-gray-800">
          {neverExported
            ? "You haven't exported your applications yet."
            : `Your last export was ${daysSinceExport} days ago.`}
          {' '}Your data lives only in this browser, so clearing the browser cache will erase it.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded font-semibold border border-gray-300 text-gray-800 hover:bg-gray-100"
          >
            Remind me later
          </button>
          <button
            type="button"
            onClick={onExport}
            className="px-4 py-2 bg-maroon-600 text-white font-semibold rounded hover:bg-gray-800"
          >
            Export now
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotificationModal;
