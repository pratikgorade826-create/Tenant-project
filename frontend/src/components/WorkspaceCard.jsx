import { useId } from 'react';
import { useBranding } from '../context/BrandingContext';
import '../styles/statusBadge.css';
import './WorkspaceCard.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

const STATUS_MAP = {
  active: { key: 'active', label: 'Active' },
  pending: { key: 'pending', label: 'Pending' },
  suspended: { key: 'suspended', label: 'Suspended' },
  archived: { key: 'archived', label: 'Archived' },
  completed: { key: 'completed', label: 'Completed' },
};

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function resolveStatus(status) {
  if (typeof status === 'string') {
    const key = status.trim().toLowerCase();
    if (STATUS_MAP[key]) {
      return STATUS_MAP[key];
    }
  }
  return STATUS_MAP.active;
}

function formatItemCount(itemCount) {
  const numeric = Number(itemCount);
  const count = Number.isFinite(numeric) ? Math.max(0, Math.floor(numeric)) : 0;
  return `${count} ${count === 1 ? 'item' : 'items'}`;
}

function formatLastUpdated(lastUpdated) {
  if (lastUpdated instanceof Date && !Number.isNaN(lastUpdated.getTime())) {
    return {
      display: new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(lastUpdated),
      dateTime: lastUpdated.toISOString(),
    };
  }

  if (typeof lastUpdated === 'string' && lastUpdated.trim()) {
    const raw = lastUpdated.trim();
    const parsed = new Date(raw);
    if (!Number.isNaN(parsed.getTime()) && /^\d{4}-\d{2}-\d{2}/.test(raw)) {
      return {
        display: new Intl.DateTimeFormat('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }).format(parsed),
        dateTime: raw,
      };
    }
    return { display: raw, dateTime: undefined };
  }

  return { display: 'Recently updated', dateTime: undefined };
}

function ArrowRightIcon() {
  return (
    <svg
      className="workspace-card__action-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M5 12h14" />
      <path d="m12 5 7 7-7 7" />
    </svg>
  );
}

/**
 * Reusable SaaS dashboard card representing a tenant workspace or project.
 */
export function WorkspaceCard({
  title = 'Untitled Workspace',
  description = '',
  status = 'Active',
  itemCount = 0,
  lastUpdated = '',
  primaryColor,
  onOpen,
  className = '',
}) {
  const titleId = useId();
  const branding = useBranding();

  const resolvedTitle =
    (typeof title === 'string' && title.trim()) || 'Untitled Workspace';
  const resolvedDescription =
    typeof description === 'string' ? description.trim() : '';
  const { key: statusKey, label: statusLabel } = resolveStatus(status);
  const formattedItems = formatItemCount(itemCount);
  const { display: formattedDate, dateTime } = formatLastUpdated(lastUpdated);

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const cardStyle = {
    '--primary-color': resolvedPrimaryColor,
  };

  const handleOpen = () => {
    if (typeof onOpen === 'function') {
      onOpen();
    }
  };

  return (
    <article
      className={`workspace-card ${className}`.trim()}
      style={cardStyle}
      aria-labelledby={titleId}
    >
      <header className="workspace-card__header">
        <h3 id={titleId} className="workspace-card__title" title={resolvedTitle}>
          {resolvedTitle}
        </h3>
        <span
          className={`status-badge status-badge--${statusKey} workspace-card__status workspace-card__status--${statusKey}`}
          aria-label={`Workspace status: ${statusLabel}`}
        >
          <span
            className="status-badge__dot workspace-card__status-dot"
            aria-hidden="true"
          />
          {statusLabel}
        </span>
      </header>

      <p className="workspace-card__description">
        {resolvedDescription || 'No description provided for this workspace.'}
      </p>

      <dl className="workspace-card__meta" aria-label="Workspace details">
        <div className="workspace-card__meta-item">
          <dt className="workspace-card__meta-label">Items</dt>
          <dd className="workspace-card__meta-value">{formattedItems}</dd>
        </div>
        <div className="workspace-card__meta-item">
          <dt className="workspace-card__meta-label">Last updated</dt>
          <dd className="workspace-card__meta-value">
            {dateTime ? (
              <time dateTime={dateTime}>{formattedDate}</time>
            ) : (
              formattedDate
            )}
          </dd>
        </div>
      </dl>

      <footer className="workspace-card__footer">
        <button
          type="button"
          className="workspace-card__action"
          onClick={handleOpen}
          aria-label={`Open ${resolvedTitle} workspace`}
        >
          <span>Open Workspace</span>
          <ArrowRightIcon />
        </button>
      </footer>
    </article>
  );
}

export default WorkspaceCard;

