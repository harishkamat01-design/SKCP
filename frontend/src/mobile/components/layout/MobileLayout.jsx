import MobileHeader from "./MobileHeader";
import MobileNavigation from "./MobileNavigation";
import "./../../styles/MobileLayout.css";

function MobileLayout({
  title,
  subtitle,
  action,
  children,
  navigationItems = [],
  activeNavigation,
  onNavigate,
  showNavigation = true,
  isHome = false,
  userProfile,
  currentLang = "en",
  setCurrentLang,
  onLogout,
  isDark,
  setIsDark,
}) {
  return (
    <div className="mobile-layout">
      <MobileHeader
        title={title}
        subtitle={subtitle}
        action={action}
        isHome={isHome}
        userProfile={userProfile}
        currentLang={currentLang}
        setCurrentLang={setCurrentLang}
        onLogout={onLogout}
        isDark={isDark}
        setIsDark={setIsDark}

      />

      <main className="mobile-layout-content">
        {children}
      </main>

      {showNavigation && navigationItems.length > 0 && (
        <MobileNavigation
          items={navigationItems}
          activeItem={activeNavigation}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

export default MobileLayout;