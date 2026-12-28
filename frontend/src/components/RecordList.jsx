import { useBranding } from '../context/BrandingContext';
import { EmptyState } from './EmptyState';
import { LoadingSkeleton } from './LoadingSkeleton';
import '../styles/statusBadge.css';
import './RecordList.css';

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

const PRIORITY_MAP = {
  low: { key: 'low', label: 'Low' },
  medium: { key: 'medium', label: 'Medium' },
  high: { key: 'high', label: 'High' },
  critical: { key: 'critical', label: 'Critical' },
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

function resolvePriority(priority) {
  if (typeof priority === 'string') {
    const key = priority.trim().toLowerCase();
    if (PRIORITY_MAP[key]) {
      return PRIORITY_MAP[key];
    }
  }
  return PRIORITY_MAP.medium;
}

function formatCreatedDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return {
      display: new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(value),
      dateTime: value.toISOString(),
    };
  }

  if (typeof value === 'string' && value.trim()) {
    const raw = value.trim();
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

  return { display: '—', dateTime: undefined };
}

function RecordEmptyIcon() {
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
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M9 13h6" />
      <path d="M9 17h4" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg
      className="record-card__action-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EditIcon() {
  return (
    <svg
      className="record-card__action-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

/**
 * Reusable responsive record list displaying multi-tenant records with status badges,
 * priority tags, loading skeleton support, and empty state fallback.
 */
export function RecordList({
  records = [],
  onView,
  onEdit,
  onCreate,
  primaryColor,
  loading = false,
  skeletonCount = 3,
  ariaLabel = 'Records list',
  className = '',
}) {
  const branding = useBranding();

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const safeRecords = Array.isArray(records) ? records : [];

  if (loading) {
    return (
      <section
        className={`record-list ${className}`.trim()}
        style={{ '--primary-color': resolvedPrimaryColor }}
        aria-label={ariaLabel}
      >
        <LoadingSkeleton
          count={skeletonCount}
          primaryColor={resolvedPrimaryColor}
          label="Loading records..."
        />
      </section>
    );
  }

  if (safeRecords.length === 0) {
    return (
      <section
        className={`record-list ${className}`.trim()}
        style={{ '--primary-color': resolvedPrimaryColor }}
        aria-label={ariaLabel}
      >
        <EmptyState
          title="No Records Found"
          description="There are no records to display yet. Create your first record to start tracking items here."
          actionLabel="Create Record"
          onAction={onCreate}
          showAction={typeof onCreate === 'function'}
          primaryColor={resolvedPrimaryColor}
          icon={<RecordEmptyIcon />}
        />
      </section>
    );
  }

  return (
    <section
      className={`record-list ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      aria-label={ariaLabel}
    >
      <ul className="record-list__grid">
        {safeRecords.map((record, index) => {
          const recordTitle =
            (typeof record?.title === 'string' && record.title.trim()) ||
            (typeof record?.name === 'string' && record.name.trim()) ||
            'Untitled Record';
          const category =
            (typeof record?.category === 'string' && record.category.trim()) ||
            'General';
          const { key: statusKey, label: statusLabel } = resolveStatus(
            record?.status
          );
          const { key: priorityKey, label: priorityLabel } = resolvePriority(
            record?.priority
          );
          const { display: createdDate, dateTime } = formatCreatedDate(
            record?.createdDate ?? record?.createdAt ?? record?.date
          );
          const itemKey = record?.id ?? `${recordTitle}-${index}`;

          return (
            <li key={itemKey} className="record-list__item">
              <article
                className="record-card"
                aria-label={`Record: ${recordTitle}`}
              >
                <header className="record-card__header">
                  <div className="record-card__heading">
                    <span className="record-card__category">{category}</span>
                    <h3 className="record-card__title">{recordTitle}</h3>
                  </div>
                </header>

                <div className="record-card__badges badge-group">
                  <span
                    className={`status-badge status-badge--${statusKey} badge--sm`}
                    aria-label={`Status: ${statusLabel}`}
                  >
                    <span className="status-badge__dot" aria-hidden="true" />
                    <span>{statusLabel}</span>
                  </span>

                  <span
                    className={`priority-tag priority-tag--${priorityKey} badge--sm`}
                    aria-label={`Priority: ${priorityLabel}`}
                  >
                    <span className="priority-tag__dot" aria-hidden="true" />
                    <span>{priorityLabel} Priority</span>
                  </span>
                </div>

                <dl className="record-card__meta">
                  <div className="record-card__meta-item">
                    <dt className="record-card__meta-label">Category</dt>
                    <dd className="record-card__meta-value">{category}</dd>
                  </div>
                  <div className="record-card__meta-item">
                    <dt className="record-card__meta-label">Created Date</dt>
                    <dd className="record-card__meta-value">
                      {dateTime ? (
                        <time dateTime={dateTime}>{createdDate}</time>
                      ) : (
                        createdDate
                      )}
                    </dd>
                  </div>
                </dl>

                <footer className="record-card__footer">
                  <button
                    type="button"
                    className="record-card__button record-card__button--view"
                    onClick={() => {
                      if (typeof onView === 'function') {
                        onView(record);
                      }
                    }}
                    aria-label={`View ${recordTitle}`}
                  >
                    <EyeIcon />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    className="record-card__button record-card__button--edit"
                    onClick={() => {
                      if (typeof onEdit === 'function') {
                        onEdit(record);
                      }
                    }}
                    aria-label={`Edit ${recordTitle}`}
                  >
                    <EditIcon />
                    <span>Edit</span>
                  </button>
                </footer>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default RecordList;
