
import "../../styles/MobileCommon.css";

function MobileConfirmDialog({
  open = false,
  title = "Confirm action",
  message = "Are you sure you want to continue?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  onCancel,
  loading = false,
  danger = false,
}) {
  if (!open) {
    return null;
  }

  return (
    <div
      className="mobile-dialog-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !loading) {
          onCancel?.();
        }
      }}
    >
      <section
        className="mobile-confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="mobile-dialog-title"
        aria-describedby="mobile-dialog-message"
      >
        <div className="mobile-dialog-icon" aria-hidden="true">
          {danger ? "!" : "?"}
        </div>

        <h3 id="mobile-dialog-title">{title}</h3>

        <p id="mobile-dialog-message">{message}</p>

        <div className="mobile-dialog-actions">
          <button
            type="button"
            className="mobile-dialog-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            className={`mobile-dialog-confirm ${
              danger ? "danger" : ""
            }`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Please wait..." : confirmLabel}
          </button>
        </div>
      </section>
    </div>
  );
}

export default MobileConfirmDialog;
