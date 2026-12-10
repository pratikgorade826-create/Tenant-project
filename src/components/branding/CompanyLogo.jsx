import React from 'react';
import './CompanyLogo.css';

/**
 * Reusable company logo component for the branding module.
 */
export function CompanyLogo({
  src = '',
  alt = 'Company Logo',
  companyName = 'Company',
  className = '',
}) {
  return (
    <div className={`company-logo ${className}`.trim()}>
      {src ? (
        <img src={src} alt={alt} className="company-logo__image" />
      ) : (
        <span className="company-logo__placeholder">{companyName}</span>
      )}
    </div>
  );
}

export default CompanyLogo;

