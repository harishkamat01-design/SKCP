
import "../../styles/MobileHeader.css";

function MobileHeader({
  title = "SKCP",
  subtitle = "Business Management",
  action = null,
  isHome = false,
  currentLang = "en",
  setCurrentLang,
  isDark,
  setIsDark,
}) {
  const themeToggle = (
    <button
      type="button"
      className="mobile-theme-toggle"
      onClick={() => setIsDark((current) => !current)}
      aria-label={
        isDark ? "Switch to light mode" : "Switch to dark mode"
      }
      title={
        isDark ? "Switch to light mode" : "Switch to dark mode"
      }
      aria-pressed={isDark}
    >
      <span aria-hidden="true">{isDark ? "☀" : "☾"}</span>
      {isDark ? "Light Mode" : "Dark Mode"}
    </button>
  );

  if (isHome) {
    return (
      <header className="mobile-header mobile-header--home">
        <div className="mobile-header-home-brand">
          <div className="mobile-home-logo">
            <img src="/assets/skcp-logo.png" alt="SKCP Logo" />
          </div>

          <div className="mobile-home-brand-info">
            <strong className="mobile-home-brand-name">
              SHREE KUNDODARI CEMENT PRODUCTS
            </strong>

            <div className="mobile-home-brand-controls">
              <span className="mobile-home-portal-label">
                Admin Portal
              </span>

              <div
                className="mobile-home-language"
                aria-label="Language selection"
              >
                <button
                  type="button"
                  className={`mobile-home-language-button ${
                    currentLang === "en" ? "active" : ""
                  }`}
                  onClick={() => setCurrentLang?.("en")}
                  aria-pressed={currentLang === "en"}
                  aria-label="Select English"
                >
                  English
                </button>

                <span aria-hidden="true">|</span>

                <button
                  type="button"
                  className={`mobile-home-language-button ${
                    currentLang === "kn" ? "active" : ""
                  }`}
                  onClick={() => setCurrentLang?.("kn")}
                  aria-pressed={currentLang === "kn"}
                  aria-label="ಕನ್ನಡ ಆಯ್ಕೆಮಾಡಿ"
                >
                  ಕನ್ನಡ
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="mobile-header">
      <div className="mobile-header-brand">
        <div className="mobile-header-logo">
          <img src="/assets/skcp-logo.png" alt="SKCP Logo" />
        </div>

        <div className="mobile-header-brand-info">
          <span className="mobile-header-brand-name">
            SHREE KUNDODARI
          </span>

          <span className="mobile-header-brand-subtitle">
            CEMENT PRODUCTS
          </span>
        </div>
      </div>

      <div className="mobile-header-page">
        <div className="mobile-header-page-info">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </div>

        <div className="mobile-header-action">
          {action}
          {themeToggle}
        </div>
      </div>
    </header>
  );
}

export default MobileHeader;
