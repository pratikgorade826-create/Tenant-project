import React, { useEffect, useState } from 'react';
import './CompanyLogo.css';

const VALID_SIZES = new Set(['small', 'medium', 'large']);

/**
 * Extracts a single uppercase initial from the company name for the fallback avatar.
 */
function getCompanyInitial(companyName) {
  if (typeof companyName !== 'string') {
    return '?';
  }
  const trimmed = companyName.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
}

/**
 * Reusable company logo component for multi-tenant branding.
 * Displays the tenant logo image when available and falls back to a circular
 * initial placeholder when the URL is missing or fails to load.
 */
export function CompanyLogo({
  logoUrl = '',
  companyName = '',
  size = 'medium',
  className = '',
}) {
  const [hasImageError, setHasImageError] = useState(false);

  const normalizedUrl = typeof logoUrl === 'string' ? logoUrl.trim() : '';
  const trimmedName = typeof companyName === 'string' ? companyName.trim() : '';
  const resolvedSize = VALID_SIZES.has(size) ? size : 'medium';
  const altText = trimmedName ? `${trimmedName} logo` : 'Company logo';

  useEffect(() => {
    setHasImageError(false);
  }, [normalizedUrl]);

  const showImage = Boolean(normalizedUrl) && !hasImageError;

  return (
    <div
      className={`company-logo company-logo--${resolvedSize} ${className}`.trim()}
    >
      {showImage ? (
        <img
          src={normalizedUrl}
          alt={altText}
          className="company-logo__image"
          onError={() => setHasImageError(true)}
        />
      ) : (
        <span
          className="company-logo__placeholder"
          role="img"
          aria-label={altText}
        >
          {getCompanyInitial(trimmedName)}
        </span>
      )}
    </div>
  );
}

export default CompanyLogo;

