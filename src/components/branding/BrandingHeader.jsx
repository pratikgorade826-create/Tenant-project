import React from 'react';
import CompanyLogo from './CompanyLogo';
import './BrandingHeader.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';

/**
 * Reusable SaaS branding header displaying the tenant logo, company name,
 * optional subtitle, and tenant-specific primary color accent.
 */
export function BrandingHeader({
  companyName = '',
  logoUrl = '',
  primaryColor = DEFAULT_PRIMARY_COLOR,
  subtitle = '',
  className = '',
  children,
}) {
  const trimmedName = typeof companyName === 'string' ? companyName.trim() : '';
  const trimmedSubtitle = typeof subtitle === 'string' ? subtitle.trim() : '';
  const resolvedPrimaryColor =
    typeof primaryColor === 'string' && primaryColor.trim()
      ? primaryColor.trim()
      : DEFAULT_PRIMARY_COLOR;

  const headerStyle = {
    '--branding-primary-color': resolvedPrimaryColor,
    '--company-logo-bg': resolvedPrimaryColor,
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

