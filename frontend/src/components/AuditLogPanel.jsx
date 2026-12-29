import { useId, useMemo, useState } from 'react';
import { useBranding } from '../context/BrandingContext';
import { EmptyState } from './EmptyState';
import '../styles/statusBadge.css';
import './AuditLogPanel.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

const ACTION_FILTERS = ['All', 'Create', 'Update', 'Delete', 'Login', 'Logout'];

const ACTION_STYLE_MAP = {
  create: 'create',
  update: 'update',
  delete: 'delete',
  login: 'login',
  logout: 'logout',
};

const STATUS_STYLE_MAP = {
  active: 'active',
  success: 'active',
  succeeded: 'active',
  ok: 'active',
  allowed: 'active',
  completed: 'completed',
  pending: 'pending',
  warning: 'pending',
  'in progress': 'pending',
  suspended: 'suspended',
  failed: 'suspended',
  failure: 'suspended',
  error: 'suspended',
  denied: 'suspended',
  blocked: 'suspended',
  archived: 'archived',
  info: 'archived',
};

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function getLogUserName(log) {
  const value = log?.userName ?? log?.user ?? log?.actorName ?? log?.actor;
  return typeof value === 'string' && value.trim() ? value.trim() : 'Unknown User';
}

function getLogUserRole(log) {
  const value = log?.userRole ?? log?.role;
  return typeof value === 'string' && value.trim() ? value.trim() : 'Member';
}

function getLogAction(log) {
  const raw = typeof log?.action === 'string' ? log.action.trim() : '';
  if (!raw) {
    return { key: 'update', label: 'Update' };
  }
  const normalized = raw.toLowerCase();
  const formattedLabel =
    raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  return {
    key: ACTION_STYLE_MAP[normalized] || 'update',
    label: formattedLabel,
  };
}

function getLogResourceName(log) {
  const value = log?.resourceName ?? log?.resource ?? log?.target;
  return typeof value === 'string' && value.trim() ? value.trim() : '—';
}

function getLogStatus(log) {
  const raw = typeof log?.status === 'string' ? log.status.trim() : '';
  if (!raw) {
    return { badgeVariant: 'active', label: 'Success' };
  }
  const key = raw.toLowerCase();
  return {
    badgeVariant: STATUS_STYLE_MAP[key] || 'archived',
    label: raw,
  };
}

function formatTimestamp(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return {
      display: new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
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
          hour: '2-digit',
          minute: '2-digit',
        }).format(parsed),
        dateTime: raw,
      };
    }
    return { display: raw, dateTime: undefined };
  }

  return { display: '—', dateTime: undefined };
}

function SearchIcon() {
  return (
    <svg
      className="audit-log-panel__search-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="11" cy="11" r="8" />
      <path d="m21 21-4.3-4.3" />
    </svg>
  );
}

function ClearIcon() {
  return (
    <svg
      className="audit-log-panel__clear-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M18 6 6 18" />
      <path d="m6 6 12 12" />
    </svg>
  );
}

function AuditHistoryIcon() {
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
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

function RefreshIcon() {
  return (
    <svg
      className="empty-state__action-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
      <path d="M3 3v5h5" />
      <path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16" />
      <path d="M16 16h5v5" />
    </svg>
  );
}

function AuditLoadingPlaceholder({ count = 4 }) {
  const numericCount = Number(count);
  const rowCount = Number.isFinite(numericCount)
    ? Math.max(1, Math.min(12, Math.floor(numericCount)))
    : 4;

  return (
    <div
      className="audit-log-panel__loading"
      role="status"
      aria-busy="true"
      aria-live="polite"
      aria-label="Loading audit logs..."
    >
      <span className="audit-log-panel__sr-only">Loading audit logs...</span>

      <div className="audit-log-panel__skeleton-table" aria-hidden="true">
        {Array.from({ length: rowCount }, (_, index) => (
          <div key={index} className="audit-log-panel__skeleton-row">
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--user" />
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--role" />
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--badge" />
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--resource" />
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--time" />
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--badge" />
          </div>
        ))}
      </div>

      <div className="audit-log-panel__skeleton-cards" aria-hidden="true">
        {Array.from({ length: rowCount }, (_, index) => (
          <div key={index} className="audit-log-panel__skeleton-card">
            <div className="audit-log-panel__skeleton-card-top">
              <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--user" />
              <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--badge" />
            </div>
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--resource" />
            <span className="audit-log-panel__skeleton-block audit-log-panel__skeleton-block--time" />
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * Reusable admin dashboard panel for displaying, filtering, and searching
 * multi-tenant audit log events with responsive table and mobile card views.
 */
export function AuditLogPanel({
  logs = [],
  loading = false,
  primaryColor,
  onRefresh,
  heading = 'Audit Logs',
  subtitle = 'Review recent security, authentication, and record activity across your tenant.',
  skeletonCount = 4,
  className = '',
}) {
  const titleId = useId();
  const searchInputId = useId();
  const branding = useBranding();

  const [selectedAction, setSelectedAction] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const safeLogs = useMemo(() => (Array.isArray(logs) ? logs : []), [logs]);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredLogs = useMemo(() => {
    return safeLogs.filter((log) => {
      const actionInfo = getLogAction(log);
      if (
        selectedAction !== 'All' &&
        actionInfo.label.toLowerCase() !== selectedAction.toLowerCase()
      ) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const userName = getLogUserName(log).toLowerCase();
      const resourceName = getLogResourceName(log).toLowerCase();
      return (
        userName.includes(normalizedQuery) ||
        resourceName.includes(normalizedQuery)
      );
    });
  }, [normalizedQuery, safeLogs, selectedAction]);

  const hasActiveFilters =
    selectedAction !== 'All' || normalizedQuery.length > 0;

  const handleResetFilters = () => {
    setSelectedAction('All');
    setSearchQuery('');
  };

  return (
    <section
      className={`audit-log-panel ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      aria-labelledby={titleId}
    >
      <header className="audit-log-panel__header">
        <div className="audit-log-panel__heading">
          <h2 id={titleId} className="audit-log-panel__title">
            {heading}
          </h2>
          {subtitle ? (
            <p className="audit-log-panel__subtitle">{subtitle}</p>
          ) : null}
        </div>

        <span
          className="audit-log-panel__count"
          aria-live="polite"
          aria-atomic="true"
        >
          {loading
            ? 'Loading events...'
            : hasActiveFilters
              ? `${filteredLogs.length} of ${safeLogs.length} events`
              : `${safeLogs.length} ${safeLogs.length === 1 ? 'event' : 'events'}`}
        </span>
      </header>

      <div className="audit-log-panel__controls">
        <div className="audit-log-panel__search-wrap">
          <label htmlFor={searchInputId} className="audit-log-panel__sr-only">
            Search audit logs by user name or resource
          </label>
          <SearchIcon />
          <input
            id={searchInputId}
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search by user or resource..."
            disabled={loading}
            className="audit-log-panel__search-input"
          />
          {searchQuery ? (
            <button
              type="button"
              className="audit-log-panel__search-clear"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search query"
            >
              <ClearIcon />
            </button>
          ) : null}
        </div>

        <div
          className="audit-log-panel__filters"
          role="group"
          aria-label="Filter logs by action type"
        >
          {ACTION_FILTERS.map((actionOption) => {
            const isSelected = selectedAction === actionOption;
            return (
              <button
                key={actionOption}
                type="button"
                disabled={loading}
                aria-pressed={isSelected}
                onClick={() => setSelectedAction(actionOption)}
                className={`audit-log-panel__filter-btn ${
                  isSelected ? 'audit-log-panel__filter-btn--active' : ''
                }`.trim()}
              >
                {actionOption}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <AuditLoadingPlaceholder count={skeletonCount} />
      ) : safeLogs.length === 0 ? (
        <div
          className="audit-log-panel__empty"
          role="region"
          aria-label="Empty audit logs state"
        >
          <EmptyState
            title="No Audit Logs Found"
            description="No user activity has been recorded yet."
            showAction={false}
            primaryColor={resolvedPrimaryColor}
            icon={<AuditHistoryIcon />}
            className="audit-log-panel__empty-card"
          >
            {typeof onRefresh === 'function' ? (
              <button
                type="button"
                className="empty-state__action audit-log-panel__refresh-btn"
                onClick={onRefresh}
                aria-label="Refresh audit logs"
              >
                <RefreshIcon />
                <span>Refresh</span>
              </button>
            ) : null}
          </EmptyState>
        </div>
      ) : filteredLogs.length === 0 ? (
        <div
          className="audit-log-panel__empty"
          role="region"
          aria-label="No matching audit logs state"
        >
          <EmptyState
            title="No Matching Audit Logs"
            description="No audit entries match your current action filter or search query."
            actionLabel="Reset Filters"
            onAction={handleResetFilters}
            showAction={true}
            primaryColor={resolvedPrimaryColor}
            icon={<AuditHistoryIcon />}
            className="audit-log-panel__empty-card"
          />
        </div>
      ) : (
        <>
          <div className="audit-log-panel__table-wrap">
            <table className="audit-log-panel__table">
              <thead>
                <tr>
                  <th scope="col">User</th>
                  <th scope="col">Role</th>
                  <th scope="col">Action</th>
                  <th scope="col">Resource</th>
                  <th scope="col">Timestamp</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log, index) => {
                  const userName = getLogUserName(log);
                  const userRole = getLogUserRole(log);
                  const { key: actionKey, label: actionLabel } = getLogAction(log);
                  const resourceName = getLogResourceName(log);
                  const { display: timestampDisplay, dateTime } = formatTimestamp(
                    log?.timestamp ?? log?.createdAt ?? log?.date
                  );
                  const { badgeVariant, label: statusLabel } = getLogStatus(log);
                  const rowKey = log?.id ?? `${userName}-${resourceName}-${index}`;

                  return (
                    <tr key={rowKey}>
                      <td className="audit-log-panel__cell-user">{userName}</td>
                      <td>
                        <span className="audit-log-panel__role">{userRole}</span>
                      </td>
                      <td>
                        <span
                          className={`audit-log-panel__action audit-log-panel__action--${actionKey}`}
                        >
                          {actionLabel}
                        </span>
                      </td>
                      <td className="audit-log-panel__cell-resource">
                        {resourceName}
                      </td>
                      <td className="audit-log-panel__cell-time">
                        {dateTime ? (
                          <time dateTime={dateTime}>{timestampDisplay}</time>
                        ) : (
                          timestampDisplay
                        )}
                      </td>
                      <td>
                        <span
                          className={`status-badge status-badge--${badgeVariant} badge--sm`}
                        >
                          <span
                            className="status-badge__dot"
                            aria-hidden="true"
                          />
                          <span>{statusLabel}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <ul className="audit-log-panel__card-list" aria-label={heading}>
            {filteredLogs.map((log, index) => {
              const userName = getLogUserName(log);
              const userRole = getLogUserRole(log);
              const { key: actionKey, label: actionLabel } = getLogAction(log);
              const resourceName = getLogResourceName(log);
              const { display: timestampDisplay, dateTime } = formatTimestamp(
                log?.timestamp ?? log?.createdAt ?? log?.date
              );
              const { badgeVariant, label: statusLabel } = getLogStatus(log);
              const itemKey = log?.id ?? `${userName}-${resourceName}-${index}`;

              return (
                <li key={itemKey} className="audit-log-panel__card-item">
                  <article className="audit-log-card">
                    <div className="audit-log-card__top">
                      <div className="audit-log-card__actor">
                        <span className="audit-log-card__user">{userName}</span>
                        <span className="audit-log-panel__role">{userRole}</span>
                      </div>

                      <span
                        className={`status-badge status-badge--${badgeVariant} badge--sm`}
                      >
                        <span
                          className="status-badge__dot"
                          aria-hidden="true"
                        />
                        <span>{statusLabel}</span>
                      </span>
                    </div>

                    <div className="audit-log-card__badges">
                      <span
                        className={`audit-log-panel__action audit-log-panel__action--${actionKey}`}
                      >
                        {actionLabel}
                      </span>
                      <span className="audit-log-card__resource">
                        {resourceName}
                      </span>
                    </div>

                    <dl className="audit-log-card__meta">
                      <div className="audit-log-card__meta-item">
                        <dt>Timestamp</dt>
                        <dd>
                          {dateTime ? (
                            <time dateTime={dateTime}>{timestampDisplay}</time>
                          ) : (
                            timestampDisplay
                          )}
                        </dd>
                      </div>
                    </dl>
                  </article>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}

export default AuditLogPanel;
