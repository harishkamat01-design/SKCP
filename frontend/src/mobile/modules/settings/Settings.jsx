
import { useEffect, useState } from "react";
import "./Settings.css";

function Settings({
  isDark: appIsDark,
  setIsDark: setAppIsDark,
} = {}) {
  const [localIsDark, setLocalIsDark] = useState(
    () => document.documentElement.getAttribute("data-theme") === "dark"
  );

  const isDark =
    typeof appIsDark === "boolean" ? appIsDark : localIsDark;

  const updateIsDark =
    typeof setAppIsDark === "function"
      ? setAppIsDark
      : setLocalIsDark;

  const [profileSaved, setProfileSaved] = useState(false);
  const [pricingSaved, setPricingSaved] = useState(false);

  const [alertPreferences, setAlertPreferences] = useState({
    lowStock: true,
    overdueDispatch: true,
    paymentOverdue: true,
    productionSummary: false,
  });

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      isDark ? "dark" : "light"
    );
  }, [isDark]);

  const showProfileSaved = () => {
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2500);
  };

  const showPricingSaved = () => {
    setPricingSaved(true);
    window.setTimeout(() => setPricingSaved(false), 2500);
  };

  const toggleAlert = (key) => {
    setAlertPreferences((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  const renderToggle = (checked, onClick, label) => (
    <button
      type="button"
      className={`msettings-toggle ${checked ? "is-on" : ""}`}
      onClick={onClick}
      aria-pressed={checked}
      aria-label={label}
    >
      {checked ? "ON" : "OFF"}
    </button>
  );

  return (
    <div className="page skcp-mobile-settings">
      {/* SETTINGS HEADER */}
      <section className="msettings-header">
        <div className="msettings-eyebrow">
          SKCP APPLICATION
        </div>

        <h2>Settings</h2>

        <p>
          Manage company, pricing, tax, and application preferences.
        </p>
      </section>

      {/* COMPANY PROFILE */}
      <section className="msettings-card">
        <div className="msettings-card-heading">
          <h2>Company Profile</h2>
          <p>Company information and contact details</p>
        </div>

        <div className="msettings-form-grid">
          <div className="msettings-field">
            <label htmlFor="msettings-company-name">
              Company Name
            </label>

            <input
              id="msettings-company-name"
              type="text"
              value="Shree Kundodari Cement Products"
              readOnly
            />
          </div>

          <div className="msettings-field">
            <label htmlFor="msettings-gstin">
              GSTIN
            </label>

            <input
              id="msettings-gstin"
              type="text"
              placeholder="Enter GSTIN"
            />
          </div>

          <div className="msettings-field">
            <label htmlFor="msettings-phone">
              Phone
            </label>

            <input
              id="msettings-phone"
              type="text"
              value="+91 94485 37722"
              readOnly
            />
          </div>

          <div className="msettings-field">
            <label htmlFor="msettings-email">
              Email
            </label>

            <input
              id="msettings-email"
              type="email"
              value="harish.kamat01@gmail.com"
              readOnly
            />
          </div>

          <div className="msettings-field msettings-field-full">
            <label htmlFor="msettings-address">
              Address
            </label>

            <textarea
              id="msettings-address"
              value="Halkar Road, Kumta, Uttara Kannada — 581343, Karnataka, India"
              readOnly
              rows={2}
            />
          </div>
        </div>

        <div className="msettings-button-row">
          <button
            type="button"
            className="msettings-save-button"
            onClick={showProfileSaved}
          >
            Save
          </button>
        </div>

        {profileSaved && (
          <div className="msettings-feedback" role="status">
            Demo only: company profile has not been saved.
          </div>
        )}
      </section>

      {/* PRICING AND TAX */}
      <section className="msettings-card">
        <div className="msettings-card-heading">
          <h2>Pricing &amp; Tax</h2>
          <p>Default pricing and payment preferences</p>
        </div>

        <div className="msettings-pricing-fields">
          <div className="msettings-field">
            <label htmlFor="msettings-gst-rate">
              GST Rate
            </label>

            <select
              id="msettings-gst-rate"
              defaultValue="18%"
            >
              <option value="18%">18%</option>
              <option value="12%">12%</option>
              <option value="5%">5%</option>
            </select>
          </div>

          <div className="msettings-field">
            <label htmlFor="msettings-payment-terms">
              Default Payment Terms
            </label>

            <select
              id="msettings-payment-terms"
              defaultValue="Advance"
            >
              <option value="Advance">Advance</option>
              <option value="50-50">50-50</option>
              <option value="Net 30">Net 30</option>
            </select>
          </div>

          <div className="msettings-field">
            <label htmlFor="msettings-min-quantity">
              Minimum Order Quantity
            </label>

            <input
              id="msettings-min-quantity"
              type="number"
              min="1"
              defaultValue="100"
            />
          </div>

          <div className="msettings-field">
            <label htmlFor="msettings-upi">
              UPI ID
            </label>

            <input
              id="msettings-upi"
              type="text"
              placeholder="Enter UPI ID"
            />
          </div>
        </div>

        <div className="msettings-button-row">
          <button
            type="button"
            className="msettings-save-button"
            onClick={showPricingSaved}
          >
            Save
          </button>
        </div>

        {pricingSaved && (
          <div className="msettings-feedback" role="status">
            Demo only: pricing preferences have not been saved.
          </div>
        )}
      </section>

      {/* ALERT PREFERENCES */}
      <section className="msettings-card">
        <div className="msettings-card-heading">
          <h2>Alert Preferences</h2>
          <p>Choose which business alerts you want enabled</p>
        </div>

        <div className="msettings-preferences">
          <div className="msettings-row">
            <div className="msettings-row-content">
              <div className="msettings-row-label">
                Low cement stock alert
              </div>

              <div className="msettings-row-description">
                Notify when below 300 bags
              </div>
            </div>

            {renderToggle(
              alertPreferences.lowStock,
              () => toggleAlert("lowStock"),
              "Toggle low cement stock alert"
            )}
          </div>

          <div className="msettings-row">
            <div className="msettings-row-content">
              <div className="msettings-row-label">
                Overdue dispatch alert
              </div>

              <div className="msettings-row-description">
                Notify after 1 day delay
              </div>
            </div>

            {renderToggle(
              alertPreferences.overdueDispatch,
              () => toggleAlert("overdueDispatch"),
              "Toggle overdue dispatch alert"
            )}
          </div>

          <div className="msettings-row">
            <div className="msettings-row-content">
              <div className="msettings-row-label">
                Payment overdue reminder
              </div>

              <div className="msettings-row-description">
                Auto-alert after 30 days
              </div>
            </div>

            {renderToggle(
              alertPreferences.paymentOverdue,
              () => toggleAlert("paymentOverdue"),
              "Toggle payment overdue reminder"
            )}
          </div>

          <div className="msettings-row">
            <div className="msettings-row-content">
              <div className="msettings-row-label">
                Daily production summary email
              </div>

              <div className="msettings-row-description">
                Intended for 6 PM daily; sending is not implemented.
              </div>
            </div>

            {renderToggle(
              alertPreferences.productionSummary,
              () => toggleAlert("productionSummary"),
              "Toggle daily production summary"
            )}
          </div>

          <div className="msettings-row">
            <div className="msettings-row-content">
              <div className="msettings-row-label">
                Dark mode
              </div>

              <div className="msettings-row-description">
                Switch application appearance
              </div>
            </div>

            {renderToggle(
              isDark,
              () => updateIsDark((previous) => !previous),
              "Toggle dark mode"
            )}
          </div>
        </div>
      </section>

      <div className="msettings-footer">
        SKCP · Application Settings
      </div>
    </div>
  );
}

export default Settings;
