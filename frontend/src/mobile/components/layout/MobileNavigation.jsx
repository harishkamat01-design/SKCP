import "../../styles/MobileNavigation.css";
function MobileNavigation({
  items = [],
  activeItem,
  onNavigate,
}) {
  return (
    <nav className="mobile-navigation" aria-label="Mobile navigation">
      {items.map((item) => {
        const isActive = activeItem === item.id;

        return (
          <button
            key={item.id}
            type="button"
            className={`mobile-navigation-item ${
              isActive ? "active" : ""
            }`}
            onClick={() => onNavigate?.(item.id)}
            aria-current={isActive ? "page" : undefined}
          >
            <span className="mobile-navigation-icon" aria-hidden="true">
              {item.icon}
            </span>

            <span className="mobile-navigation-label">
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
}

export default MobileNavigation;

