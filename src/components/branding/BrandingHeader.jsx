import CompanyLogo from './CompanyLogo';
import './BrandingHeader.css';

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

/**
 * Reusable SaaS branding header displaying the tenant logo, company name,
 * optional subtitle, and tenant-specific primary color accent.
 */
export function BrandingHeader({
  companyName = '',
  logoUrl = '',
  primaryColor,
  subtitle = '',
  className = '',
  children,
}) {
  const trimmedName = typeof companyName === 'string' ? companyName.trim() : '';
  const trimmedSubtitle = typeof subtitle === 'string' ? subtitle.trim() : '';
  const resolvedColorProp = resolveThemeColor(primaryColor);

  const headerStyle = {
    ...(resolvedColorProp ? { '--primary-color': resolvedColorProp } : {}),
    '--company-logo-bg': `var(--primary-color, ${DEFAULT_PRIMARY_COLOR})`,
  };

  return (
    <header
      className={`branding-header ${className}`.trim()}
      style={headerStyle}
    >
      <div className="branding-header__brand">
        <CompanyLogo
          logoUrl={logoUrl}
          companyName={trimmedName}
          size="medium"
        />
        <div className="branding-header__text">
          {trimmedName && (
            <h1 className="branding-header__title">{trimmedName}</h1>
          )}
          {trimmedSubtitle && (
            <p className="branding-header__subtitle">{trimmedSubtitle}</p>
          )}
        </div>
      </div>
      {children && <div className="branding-header__actions">{children}</div>}
    </header>
  );
}

export default BrandingHeader;

