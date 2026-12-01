
import { categories } from "./MobileHome";
import "../styles/MobileHome.css";

export { categories };

function MobilePortalHome({
  onSelectCategory,
  userProfile,
  isDark,
  setIsDark,
  onLogout,
  currentLang = "en",
}) {
  const isKannada = currentLang === "kn";

  const text = {
    heading: isKannada ? "ವ್ಯವಹಾರ ವಿಭಾಗಗಳು" : "Business Categories",
    subheading: isKannada
      ? "ಮಾಡ್ಯೂಲ್‌ಗಳನ್ನು ನೋಡಲು ಒಂದು ವಿಭಾಗವನ್ನು ಆಯ್ಕೆಮಾಡಿ."
      : "Select a category to view its modules.",
    user: isKannada ? "ಬಳಕೆದಾರರ ವಿವರ" : "User Profile",
    role: isKannada ? "ಬಳಕೆದಾರ" : "User",
    darkMode: isKannada ? "ಡಾರ್ಕ್ ಮೋಡ್" : "Dark Mode",
    lightMode: isKannada ? "ಲೈಟ್ ಮೋಡ್" : "Light Mode",
    logout: isKannada ? "ನಿರ್ಗಮಿಸಿ" : "Logout",
    quality: isKannada ? "ಗುಣಮಟ್ಟವೇ ಮೊದಲ ಆದ್ಯತೆ" : "Quality first",
    business: isKannada ? "SKCP · ವ್ಯವಹಾರ ಕೇಂದ್ರ" : "SKCP · Business Center",
    footer: isKannada
      ? "ಪ್ರತಿಯೊಂದು ಬ್ಲಾಕ್ ಮುಖ್ಯ"
      : "Every block matters",
    switchToLight: isKannada
      ? "ಲೈಟ್ ಮೋಡ್‌ಗೆ ಬದಲಾಯಿಸಿ"
      : "Switch to light mode",
    switchToDark: isKannada
      ? "ಡಾರ್ಕ್ ಮೋಡ್‌ಗೆ ಬದಲಾಯಿಸಿ"
      : "Switch to dark mode",
  };

  return (
    <div className="mobile-home">
      <section className="mobile-home-section">
        <div className="mobile-home-section-heading">
          <h2>{text.heading}</h2>
          <p>{text.subheading}</p>
        </div>

        <div className="mobile-category-grid">
          {categories.map((category) => (
            <button
              key={category.id}
              type="button"
              className={`mobile-category-card ${category.className}`}
              onClick={() => onSelectCategory?.(category.id)}
            >
              <span className="mobile-category-number">
                {category.number}
              </span>

              <span className="mobile-category-copy">
                <strong>
                  {isKannada ? category.titleKn : category.title}
                </strong>
                <span>
                  {isKannada
                    ? category.descriptionKn
                    : category.description}
                </span>
              </span>

              <span
                className="mobile-category-chevron"
                aria-hidden="true"
              >
                ›
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* USER PROFILE */}
      <section className="mobile-home-user-panel">
        <div className="mobile-home-user-identity">
          <img
            className="mobile-home-user-photo"
            src={userProfile?.image || "/assets/skcp-logo.png"}
            alt={userProfile?.name || "SKCP User"}
          />

          <div className="mobile-home-user-details">
            <strong className="mobile-home-user-name">
              {userProfile?.name || "SKCP User"}
            </strong>

            <span className="mobile-home-user-designation">
              {userProfile?.designation || "SKCP Team"}
            </span>
          </div>
        </div>

        <div className="mobile-home-user-actions">
          <span className="mobile-home-user-role">
            {isKannada
              ? userProfile?.roleLabel === "Admin"
                ? "ನಿರ್ವಾಹಕರು"
                : userProfile?.roleLabel || text.role
              : userProfile?.roleLabel || text.role}
          </span>

          <button
            type="button"
            className="mobile-home-theme-toggle"
            onClick={() => setIsDark((current) => !current)}
            aria-label={isDark ? text.switchToLight : text.switchToDark}
            title={isDark ? text.switchToLight : text.switchToDark}
            aria-pressed={isDark}
          >
            <span aria-hidden="true">{isDark ? "☀" : "☾"}</span>
            {isDark ? text.lightMode : text.darkMode}
          </button>

          <button
            type="button"
            className="mobile-home-user-logout"
            onClick={onLogout}
          >
            {text.logout}
          </button>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="mobile-home-footer">
        <span className="footer-left">{text.quality}</span>
        <span className="footer-center">{text.business}</span>
        <span className="footer-right">{text.footer}</span>
      </footer>
    </div>
  );
}

export default MobilePortalHome;
