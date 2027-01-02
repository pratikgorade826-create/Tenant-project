import { useBranding } from '../context/BrandingContext';
import './SummaryCards.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

const DEFAULT_MOCK_VALUES = {
  totalRecords: 148,
  activeUsers: 42,
  auditEvents: 316,
  pendingItems: 9,
};

const DEFAULT_MOCK_TRENDS = {
  totalRecords: { direction: 'up', percentage: 12.4, label: 'from last month' },
  activeUsers: { direction: 'up', percentage: 6.8, label: 'from last month' },
  auditEvents: { direction: 'up', percentage: 18.2, label: 'from last month' },
  pendingItems: { direction: 'down', percentage: 4.5, label: 'from last month' },
};

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function formatMetricValue(rawValue, fallbackValue) {
  const source =
    rawValue && typeof rawValue === 'object' ? rawValue.value : rawValue;
  const numeric = Number(source ?? fallbackValue);
  const safeNumber = Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
  return new Intl.NumberFormat('en-US').format(safeNumber);
}

function resolveTrend(rawValue, explicitTrend, defaultTrend) {
  if (explicitTrend === null) {
    return null;
  }

  const candidate =
    explicitTrend ||
    (rawValue && typeof rawValue === 'object' ? rawValue.trend : undefined) ||
    defaultTrend;

  if (!candidate) {
    return null;
  }

  if (typeof candidate === 'number' && Number.isFinite(candidate)) {
    return {
      direction: candidate < 0 ? 'down' : 'up',
      percentage: Math.abs(candidate),
      label: 'from last month',
    };
  }

  if (typeof candidate === 'object') {
    const pct = Number(candidate.percentage ?? candidate.value);
    if (!Number.isFinite(pct)) {
      return null;
    }
    const direction =
      candidate.direction === 'down' || pct < 0 ? 'down' : 'up';
    return {
      direction,
      percentage: Math.abs(pct),
      label:
        typeof candidate.label === 'string' && candidate.label.trim()
          ? candidate.label.trim()
          : 'from last month',
    };
  }

  return null;
}

function RecordsIcon() {
  return (
    <svg
      className="summary-card__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6" />
      <path d="M16 13H8" />
      <path d="M16 17H8" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg
      className="summary-card__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function AuditShieldIcon() {
  return (
    <svg
      className="summary-card__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function PendingClockIcon() {
  return (
    <svg
      className="summary-card__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="12" cy="12" r="10" />
      <polyline points="12 6 12 12 16 14" />
    </svg>
  );
}

/**
 * Reusable responsive summary statistics grid showing key tenant metrics.
 */
export function SummaryCards({
  totalRecords = DEFAULT_MOCK_VALUES.totalRecords,
  activeUsers = DEFAULT_MOCK_VALUES.activeUsers,
  auditEvents = DEFAULT_MOCK_VALUES.auditEvents,
  pendingItems = DEFAULT_MOCK_VALUES.pendingItems,
  trends = DEFAULT_MOCK_TRENDS,
  primaryColor,
  ariaLabel = 'Dashboard summary metrics',
  className = '',
}) {
  const branding = useBranding();

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const cards = [
    {
      key: 'totalRecords',
      title: 'Total Records',
      value: formatMetricValue(totalRecords, DEFAULT_MOCK_VALUES.totalRecords),
      trend: resolveTrend(
        totalRecords,
        trends === null ? null : trends?.totalRecords,
        DEFAULT_MOCK_TRENDS.totalRecords
      ),
      Icon: RecordsIcon,
    },
    {
      key: 'activeUsers',
      title: 'Active Users',
      value: formatMetricValue(activeUsers, DEFAULT_MOCK_VALUES.activeUsers),
      trend: resolveTrend(
        activeUsers,
        trends === null ? null : trends?.activeUsers,
        DEFAULT_MOCK_TRENDS.activeUsers
      ),
      Icon: UsersIcon,
    },
    {
      key: 'auditEvents',
      title: 'Audit Events',
      value: formatMetricValue(auditEvents, DEFAULT_MOCK_VALUES.auditEvents),
      trend: resolveTrend(
        auditEvents,
        trends === null ? null : trends?.auditEvents,
        DEFAULT_MOCK_TRENDS.auditEvents
      ),
      Icon: AuditShieldIcon,
    },
    {
      key: 'pendingItems',
      title: 'Pending Items',
      value: formatMetricValue(pendingItems, DEFAULT_MOCK_VALUES.pendingItems),
      trend: resolveTrend(
        pendingItems,
        trends === null ? null : trends?.pendingItems,
        DEFAULT_MOCK_TRENDS.pendingItems
      ),
      Icon: PendingClockIcon,
    },
  ];

  return (
    <section
      className={`summary-cards ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      aria-label={ariaLabel}
    >
      <ul className="summary-cards__grid">
        {cards.map((card) => {
          const CardIcon = card.Icon;
          const isPositive = card.trend?.direction !== 'down';
          const trendSymbol = isPositive ? '▲' : '▼';
          const trendDirectionWord = isPositive ? 'Increased' : 'Decreased';

          return (
            <li key={card.key} className="summary-cards__item">
              <article
                className="summary-card"
                aria-label={`${card.title}: ${card.value}`}
              >
                <div className="summary-card__top">
                  <h3 className="summary-card__title">{card.title}</h3>
                  <span className="summary-card__icon-wrap" aria-hidden="true">
                    <CardIcon />
                  </span>
                </div>

                <p className="summary-card__value">{card.value}</p>

                {card.trend ? (
                  <p className="summary-card__trend-row">
                    <span
                      className={`summary-card__trend ${
                        isPositive
                          ? 'summary-card__trend--up'
                          : 'summary-card__trend--down'
                      }`}
                      aria-label={`${trendDirectionWord} by ${card.trend.percentage}% ${card.trend.label}`}
                    >
                      <span aria-hidden="true">{trendSymbol}</span>
                      <span>{card.trend.percentage}%</span>
                    </span>
                    <span className="summary-card__trend-label">
                      {card.trend.label}
                    </span>
                  </p>
                ) : null}
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export default SummaryCards;
