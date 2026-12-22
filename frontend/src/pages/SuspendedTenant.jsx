import { useId } from 'react';
import { useBranding } from '../context/BrandingContext';
import './SuspendedTenant.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function WarningIllustrationIcon() {
  return (
    <svg
      className="suspended-card__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

/**
 * 403 Access Denied page displayed when a tenant workspace is suspended or inactive.
 */
export function SuspendedTenant({
  companyName = '',
  supportEmail = '',
  primaryColor,
  onContactSupport,
  onBackToLogin,
  className = '',
}) {
  const titleId = useId();
  const messageId = useId();
  const branding = useBranding();

  const trimmedCompanyName =
    (typeof companyName === 'string' && companyName.trim()) ||
    branding?.companyName ||
    '';

  const trimmedSupportEmail =
    typeof supportEmail === 'string' ? supportEmail.trim() : '';

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const handleContactSupport = () => {
    if (typeof onContactSupport === 'function') {
      onContactSupport(trimmedSupportEmail);
      return;
    }
    if (trimmedSupportEmail) {
      window.location.href = `mailto:${encodeURIComponent(trimmedSupportEmail)}`;
    }
  };

  const handleBackToLogin = () => {
    if (typeof onBackToLogin === 'function') {
      onBackToLogin();
    }
  };

  return (
    <main
      className={`suspended-page ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
    >
      <section
        className="suspended-card"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <div className="suspended-card__illustration" aria-hidden="true">
          <div className="suspended-card__icon-ring">
            <WarningIllustrationIcon />
          </div>
        </div>

        <div className="suspended-card__meta">
          <span className="suspended-card__status-code">
            403 Access Denied
          </span>
          {trimmedCompanyName && (
            <span
              className="suspended-card__company"
              title={trimmedCompanyName}
            >
              {trimmedCompanyName}
            </span>
          )}
        </div>

        <h1 id={titleId} className="suspended-card__title">
          Tenant Suspended
        </h1>

        <p id={messageId} className="suspended-card__message">
          Your organization&apos;s workspace is currently suspended. Please
          contact your administrator or support team.
        </p>

        {trimmedSupportEmail && (
          <p className="suspended-card__support">
            Support Email:{' '}
            <a
              href={`mailto:${trimmedSupportEmail}`}
              className="suspended-card__support-link"
            >
              {trimmedSupportEmail}
            </a>
          </p>
        )}

        <div className="suspended-card__actions">
          <button
            type="button"
            className="suspended-card__button suspended-card__button--primary"
            onClick={handleContactSupport}
          >
            Contact Support
          </button>
          <button
            type="button"
            className="suspended-card__button suspended-card__button--secondary"
            onClick={handleBackToLogin}
          >
            Back to Login
          </button>
        </div>
      </section>
    </main>
  );
}

export default SuspendedTenant;

