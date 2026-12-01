
import { useEffect } from "react";
import "../../styles/MobileCommon.css";

function MobileToast({
    message = "",
    type = "success",
    onClose,
}) {
    useEffect(() => {
        if (!message) return undefined;

        const timer = setTimeout(() => {
            onClose?.();
        }, 3500);

        return () => clearTimeout(timer);
    }, [message, onClose]);

    if (!message) return null;

    return (
        <div
            className={`mobile-toast mobile-toast-${type}`}
            role="status"
            aria-live="polite"
        >
            <span className="mobile-toast-icon" aria-hidden="true">
                {type === "success" ? "✓" : "!"}
            </span>

            <span className="mobile-toast-message">{message}</span>

            <button
                type="button"
                className="mobile-toast-close"
                onClick={onClose}
                aria-label="Dismiss notification"
            >
                ×
            </button>
        </div>
    );
}

export default MobileToast;
