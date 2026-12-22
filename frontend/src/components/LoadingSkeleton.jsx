import { useBranding } from '../context/BrandingContext';
import './LoadingSkeleton.css';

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

function SkeletonCard() {
  return (
    <div className="loading-skeleton-card" aria-hidden="true">
      <div className="loading-skeleton-card__header">
        <span className="loading-skeleton__block loading-skeleton-card__title" />
        <span className="loading-skeleton__block loading-skeleton-card__badge" />
      </div>

      <div className="loading-skeleton-card__description">
        <span className="loading-skeleton__block loading-skeleton-card__line" />
        <span className="loading-skeleton__block loading-skeleton-card__line loading-skeleton-card__line--short" />
      </div>

      <div className="loading-skeleton-card__meta">
        <div className="loading-skeleton-card__meta-item">
          <span className="loading-skeleton__block loading-skeleton-card__meta-label" />
          <span className="loading-skeleton__block loading-skeleton-card__meta-value" />
        </div>
        <div className="loading-skeleton-card__meta-item">
          <span className="loading-skeleton__block loading-skeleton-card__meta-label" />
          <span className="loading-skeleton__block loading-skeleton-card__meta-value" />
        </div>
      </div>

      <div className="loading-skeleton-card__footer">
        <span className="loading-skeleton__block loading-skeleton-card__button" />
      </div>
    </div>
  );
}

/**
 * Reusable animated skeleton placeholder mimicking WorkspaceCard while dashboard data loads.
 */
export function LoadingSkeleton({
  count = 3,
  asGrid = true,
  primaryColor,
  label = 'Loading workspaces...',
  className = '',
}) {
  const branding = useBranding();
  const numericCount = Number(count);
  const resolvedCount = Number.isFinite(numericCount)
    ? Math.max(1, Math.min(24, Math.floor(numericCount)))
    : 3;

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const containerClass = asGrid
    ? `loading-skeleton-grid ${className}`.trim()
    : `loading-skeleton-contents ${className}`.trim();

  return (
    <div
      className={containerClass}
      style={{ '--primary-color': resolvedPrimaryColor }}
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label={label}
    >
      <span className="loading-skeleton__sr-only">{label}</span>
      {Array.from({ length: resolvedCount }, (_, index) => (
        <SkeletonCard key={index} />
      ))}
    </div>
  );
}

export default LoadingSkeleton;
