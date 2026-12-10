import React from 'react';
import CompanyLogo from './CompanyLogo';
import './BrandingHeader.css';

/**
 * Reusable branding header component combining the company logo and brand text.
 */
export function BrandingHeader({
  title = 'Brand Name',
  subtitle = '',
  logoSrc = '',
  logoAlt = 'Company Logo',
  className = '',
  children,
}) {
  return (
    <header className={`branding-header ${className}`.trim()}>
      <div className="branding-header__brand">
        <CompanyLogo src={logoSrc} alt={logoAlt} companyName={title} />
        <div className="branding-header__text">
          {title && <h1 className="branding-header__title">{title}</h1>}
          {subtitle && (
            <p className="branding-header__subtitle">{subtitle}</p>
          )}
        </div>
      </div>
      {children && <div className="branding-header__actions">{children}</div>}
    </header>
  );
}

export default BrandingHeader;

