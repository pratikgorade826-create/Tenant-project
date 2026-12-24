import { useBranding } from '../context/BrandingContext';
import CompanyLogo from './branding/CompanyLogo';
import './Navbar.css';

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

function UserAvatarIcon() {
  return (
    <svg
      className="navbar__avatar-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 20c0-3.314 3.582-6 8-6s8 2.686 8 6" />
    </svg>
  );
}

/**
 * Reusable top navigation bar for the multi-tenant SaaS dashboard.
 * Displays company logo and name on the left, and a tenant badge and
 * placeholder user profile avatar on the right.
 */
function Navbar({
  companyName = '',
  logoUrl = '',
  tenantName = '',
  primaryColor,
  userEmail = '',
  onLogout,
}) {
  const branding = useBranding();

  const resolvedCompanyName =
    (typeof companyName === 'string' && companyName.trim()) ||
    branding?.companyName ||
    'Workspace';

  const resolvedLogoUrl =
    (typeof logoUrl === 'string' && logoUrl.trim()) ||
    branding?.logoUrl ||
    '';

  const resolvedTenantName =
    (typeof tenantName === 'string' && tenantName.trim()) ||
    resolvedCompanyName;

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const navbarStyle = {
    '--primary-color': resolvedPrimaryColor,
    '--navbar-primary-color': resolvedPrimaryColor,
    '--company-logo-bg': resolvedPrimaryColor,
  };

  return (
    <header className="navbar" style={navbarStyle}>
      <nav className="navbar__nav" aria-label="Top navigation">
        <div className="navbar__brand">
          <CompanyLogo
            logoUrl={resolvedLogoUrl}
            companyName={resolvedCompanyName}
            size="small"
          />
          <span className="navbar__company-name" title={resolvedCompanyName}>
            {resolvedCompanyName}
          </span>
        </div>

        <div className="navbar__actions">
          <span
            className="navbar__tenant-badge"
            title={resolvedTenantName}
            aria-label={`Current tenant: ${resolvedTenantName}`}
          >
            {resolvedTenantName}
          </span>

          <button
            type="button"
            className="navbar__avatar"
            aria-label={userEmail ? `Signed in as ${userEmail}` : 'User profile'}
            title={userEmail || 'User profile'}
          >
            <UserAvatarIcon />
          </button>

          {typeof onLogout === 'function' && (
            <button
              type="button"
              className="navbar__logout"
              onClick={onLogout}
            >
              Logout
            </button>
          )}
        </div>
      </nav>
    </header>
  );
}

export default Navbar;

