import { useCallback, useEffect, useId, useRef, useState } from 'react';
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

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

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

function getFocusableElements(container) {
  if (!container) {
    return [];
  }
  return Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR)).filter(
    (element) =>
      !element.hasAttribute('disabled') &&
      element.getAttribute('aria-hidden') !== 'true' &&
      element.offsetParent !== null
  );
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

function TrashIcon() {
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
      <path d="M3 6h18" />
      <path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2" />
      <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
    </svg>
  );
}

function DangerAlertIcon() {
  return (
    <svg
      className="record-delete-dialog__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <path d="M12 9v4" />
      <path d="M12 17h.01" />
    </svg>
  );
}

function DeleteConfirmDialog({
  recordTitle,
  resolvedPrimaryColor,
  onConfirm,
  onCancel,
}) {
  const titleId = useId();
  const messageId = useId();

  const dialogRef = useRef(null);
  const cancelButtonRef = useRef(null);
  const backdropMouseDownRef = useRef(false);

  useEffect(() => {
    const previousActiveElement = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    const previousPaddingRight = document.body.style.paddingRight;

    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }

    cancelButtonRef.current?.focus();

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
        return;
      }

      if (event.key !== 'Tab' || !dialogRef.current) {
        return;
      }

      const focusable = getFocusableElements(dialogRef.current);
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey) {
        if (
          document.activeElement === first ||
          !dialogRef.current.contains(document.activeElement)
        ) {
          event.preventDefault();
          last.focus();
        }
      } else if (
        document.activeElement === last ||
        !dialogRef.current.contains(document.activeElement)
      ) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
      document.body.style.paddingRight = previousPaddingRight;
      if (
        previousActiveElement &&
        typeof previousActiveElement.focus === 'function'
      ) {
        previousActiveElement.focus();
      }
    };
  }, [onCancel]);

  const handleBackdropMouseDown = (event) => {
    backdropMouseDownRef.current = event.target === event.currentTarget;
  };

  const handleBackdropClick = (event) => {
    if (backdropMouseDownRef.current && event.target === event.currentTarget) {
      onCancel();
    }
    backdropMouseDownRef.current = false;
  };

  return (
    <div
      className="record-delete-dialog__backdrop"
      style={{ '--primary-color': resolvedPrimaryColor }}
      onMouseDown={handleBackdropMouseDown}
      onClick={handleBackdropClick}
    >
      <div
        ref={dialogRef}
        className="record-delete-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={messageId}
      >
        <div className="record-delete-dialog__header">
          <div className="record-delete-dialog__icon-badge" aria-hidden="true">
            <DangerAlertIcon />
          </div>
          <div className="record-delete-dialog__copy">
            <h3 id={titleId} className="record-delete-dialog__title">
              Delete Record
            </h3>
            <p id={messageId} className="record-delete-dialog__message">
              Are you sure you want to delete this record?
            </p>
            {recordTitle ? (
              <p className="record-delete-dialog__target">{recordTitle}</p>
            ) : null}
          </div>
        </div>

        <footer className="record-delete-dialog__footer">
          <button
            ref={cancelButtonRef}
            type="button"
            className="record-delete-dialog__button record-delete-dialog__button--cancel"
            onClick={onCancel}
          >
            Cancel
          </button>
          <button
            type="button"
            className="record-delete-dialog__button record-delete-dialog__button--confirm"
            onClick={onConfirm}
          >
            Delete
          </button>
        </footer>
      </div>
    </div>
  );
}

/**
 * Reusable responsive record list displaying multi-tenant records with status badges,
 * priority tags, RBAC-controlled delete confirmation, loading skeleton support, and empty state fallback.
 */
export function RecordList({
  records = [],
  onView,
  onEdit,
  onDelete,
  onCreate,
  userRole = 'member',
  primaryColor,
  loading = false,
  skeletonCount = 3,
  ariaLabel = 'Records list',
  className = '',
}) {
  const branding = useBranding();
  const [pendingDelete, setPendingDelete] = useState(null);

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const isAdmin = userRole === 'admin';
  const safeRecords = Array.isArray(records) ? records : [];

  const handleCloseConfirm = useCallback(() => {
    setPendingDelete(null);
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (!pendingDelete) {
      return;
    }
    const targetId = pendingDelete.id;
    setPendingDelete(null);
    if (typeof onDelete === 'function') {
      onDelete(targetId);
    }
  }, [onDelete, pendingDelete]);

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
          const recordId = record?.id ?? itemKey;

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

                <footer
                  className={`record-card__footer ${
                    isAdmin ? 'record-card__footer--with-delete' : ''
                  }`.trim()}
                >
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
                  {isAdmin ? (
                    <button
                      type="button"
                      className="record-card__button record-card__button--delete"
                      onClick={() =>
                        setPendingDelete({
                          id: recordId,
                          title: recordTitle,
                        })
                      }
                      aria-label={`Delete ${recordTitle}`}
                    >
                      <TrashIcon />
                      <span>Delete</span>
                    </button>
                  ) : null}
                </footer>
              </article>
            </li>
          );
        })}
      </ul>

      {isAdmin && pendingDelete ? (
        <DeleteConfirmDialog
          recordTitle={pendingDelete.title}
          resolvedPrimaryColor={resolvedPrimaryColor}
          onConfirm={handleConfirmDelete}
          onCancel={handleCloseConfirm}
        />
      ) : null}
    </section>
  );
}

export default RecordList;
