import { useId } from 'react';
import { useBranding } from '../context/BrandingContext';
import './EmptyState.css';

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

function DefaultWorkspaceIllustration() {
  return (
    <svg
      className="empty-state__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="3" y="4" width="18" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 18v3" />
      <path d="M9 11h6" />
      <path d="M12 8v6" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      className="empty-state__action-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

/**
 * Reusable accessible empty state displayed when no workspaces or projects exist.
 */
export function EmptyState({
  title = 'No Workspaces Yet',
  description = 'Get started by creating your first workspace to organize projects, track tasks, and collaborate with your team.',
  actionLabel = 'Create Workspace',
  onAction,
  showAction = true,
  icon,
  primaryColor,
  className = '',
  children,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const branding = useBranding();

  const resolvedTitle =
    (typeof title === 'string' && title.trim()) || 'No Workspaces Yet';
  const resolvedDescription =
    typeof description === 'string' ? description.trim() : '';
  const resolvedActionLabel =
    (typeof actionLabel === 'string' && actionLabel.trim()) ||
    'Create Workspace';

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const handleAction = () => {
    if (typeof onAction === 'function') {
      onAction();
    }
  };

  return (
    <section
      className={`empty-state ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      aria-labelledby={titleId}
      aria-describedby={resolvedDescription ? descriptionId : undefined}
    >
      <div className="empty-state__illustration" aria-hidden="true">
        {icon || <DefaultWorkspaceIllustration />}
      </div>

      <h2 id={titleId} className="empty-state__title">
        {resolvedTitle}
      </h2>

      {resolvedDescription && (
        <p id={descriptionId} className="empty-state__description">
          {resolvedDescription}
        </p>
      )}

      {(showAction || children) && (
        <div className="empty-state__actions">
          {showAction && (
            <button
              type="button"
              className="empty-state__action"
              onClick={handleAction}
              aria-label={resolvedActionLabel}
            >
              <PlusIcon />
              <span>{resolvedActionLabel}</span>
            </button>
          )}
          {children}
        </div>
      )}
    </section>
  );
}

export default EmptyState;
