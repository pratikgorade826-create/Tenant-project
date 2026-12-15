import { useCallback, useState } from 'react';
import './CompanyLogo.css';

const VALID_SIZES = new Set(['small', 'medium', 'large']);
const UNSAFE_URL_SCHEME_REGEX = /^\s*(javascript|vbscript|data:text\/html):/i;

/**
 * Checks whether a candidate logoUrl is a non-empty, safe URL/path string.
 */
function normalizeLogoUrl(logoUrl) {
  if (typeof logoUrl !== 'string') {
    return '';
  }
  const trimmed = logoUrl.trim();
  if (!trimmed || UNSAFE_URL_SCHEME_REGEX.test(trimmed)) {
    return '';
  }
  return trimmed;
}

/**
 * Extracts a single uppercase initial from the company name, or empty string if unavailable.
 */
function getCompanyInitial(companyName) {
  if (typeof companyName !== 'string') {
    return '';
  }
  const trimmed = companyName.trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : '';
}

function DefaultCompanyIcon() {
  return (
    <svg
      className="company-logo__fallback-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 21h18" />
      <path d="M5 21V7l8-4v18" />
      <path d="M19 21V11l-6-4" />
      <path d="M9 9v.01" />
      <path d="M9 12v.01" />
      <path d="M9 15v.01" />
      <path d="M9 18v.01" />
    </svg>
  );
}

/**
 * Reusable company logo component for multi-tenant SaaS branding.
 * Displays the tenant logo image when available and falls back cleanly without
 * layout shift to a circular initial badge or default company icon.
 */
export function CompanyLogo({
  logoUrl = '',
  companyName = '',
  size = 'medium',
  className = '',
}) {
  const [failedUrl, setFailedUrl] = useState(null);

  const normalizedUrl = normalizeLogoUrl(logoUrl);
  const trimmedName = typeof companyName === 'string' ? companyName.trim() : '';
  const companyInitial = getCompanyInitial(trimmedName);
  const resolvedSize = VALID_SIZES.has(size) ? size : 'medium';
  const altText = trimmedName ? `${trimmedName} logo` : 'Company logo';

  const hasImageError = Boolean(normalizedUrl) && failedUrl === normalizedUrl;
  const showImage = Boolean(normalizedUrl) && !hasImageError;

  const handleImageError = useCallback(() => {
    setFailedUrl(normalizedUrl);
  }, [normalizedUrl]);

  return (
    <div
      className={`company-logo company-logo--${resolvedSize} ${className}`.trim()}
    >
      {showImage ? (
        <img
          key={normalizedUrl}
          src={normalizedUrl}
          alt={altText}
          className="company-logo__image"
          onError={handleImageError}
        />
      ) : (
        <span
          className="company-logo__placeholder"
          role="img"
          aria-label={altText}
        >
          {companyInitial ? (
            <span className="company-logo__initial" aria-hidden="true">
              {companyInitial}
            </span>
          ) : (
            <DefaultCompanyIcon />
          )}
        </span>
      )}
    </div>
  );
}

export default CompanyLogo;
