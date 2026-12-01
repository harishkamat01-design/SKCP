
import "../../styles/MobileCommon.css";

function MobileSearchBar({
  value = "",
  onChange,
  placeholder = "Search...",
  onClear,
}) {
  const handleClear = () => {
    onChange?.("");
    onClear?.();
  };

  return (
    <div className="mobile-search-bar">
      <span
        className="mobile-search-icon"
        aria-hidden="true"
      >
        ⌕
      </span>

      <input
        type="search"
        value={value}
        onChange={(event) => onChange?.(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />

      {value && (
        <button
          type="button"
          className="mobile-search-clear"
          onClick={handleClear}
          aria-label="Clear search"
        >
          ×
        </button>
      )}
    </div>
  );
}

export default MobileSearchBar;
