
import "../../styles/MobileCommon.css";

function MobilePageHeader({
  title,
  subtitle,
  onBack,
  action,
}) {
  return (
    <div className="mobile-page-header">
      <div className="mobile-page-header-main">
        {onBack && (
          <button
            type="button"
            className="mobile-page-back"
            onClick={onBack}
            aria-label="Go back"
          >
            <span aria-hidden="true">‹</span>
          </button>
        )}

        <div className="mobile-page-heading">
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>

      {action && (
        <div className="mobile-page-header-action">
          {action}
        </div>
      )}
    </div>
  );
}

export default MobilePageHeader;
