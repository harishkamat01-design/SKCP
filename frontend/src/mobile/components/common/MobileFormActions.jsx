
import "../../styles/MobileCommon.css";

function MobileFormActions({
  onCancel,
  onSubmit,
  submitLabel = "Save",
  cancelLabel = "Cancel",
  loading = false,
  disabled = false,
}) {
  return (
    <div className="mobile-form-actions">
      <button
        type="button"
        className="mobile-form-cancel"
        onClick={onCancel}
        disabled={loading}
      >
        {cancelLabel}
      </button>

      <button
        type="button"
        className="mobile-form-submit"
        onClick={onSubmit}
        disabled={loading || disabled}
      >
        {loading ? "Please wait..." : submitLabel}
      </button>
    </div>
  );
}

export default MobileFormActions;
