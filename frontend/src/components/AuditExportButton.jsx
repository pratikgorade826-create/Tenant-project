import { useCallback } from 'react';
import { useBranding } from '../context/BrandingContext';
import './AuditExportButton.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

const VALID_EXPORT_FORMATS = new Set(['csv', 'json']);

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function normalizeExportFormat(exportFormat) {
  if (typeof exportFormat === 'string') {
    const normalized = exportFormat.trim().toLowerCase();
    if (VALID_EXPORT_FORMATS.has(normalized)) {
      return normalized;
    }
  }
  return 'csv';
}

function ExportDownloadIcon() {
  return (
    <svg
      className="audit-export-btn__icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

/**
 * Reusable accessible export button for downloading audit logs in CSV or JSON format.
 */
export function AuditExportButton({
  onExport,
  loading = false,
  disabled = false,
  exportFormat = 'csv',
  onFormatChange,
  primaryColor,
  label = 'Export Audit Logs',
  loadingLabel = 'Exporting...',
  className = '',
}) {
  const branding = useBranding();

  const resolvedFormat = normalizeExportFormat(exportFormat);
  const formatBadgeLabel = resolvedFormat.toUpperCase();
  const isDisabled = Boolean(disabled || loading);

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const handleClick = useCallback(() => {
    if (isDisabled) {
      return;
    }
    if (typeof onExport === 'function') {
      onExport(resolvedFormat);
    }
  }, [isDisabled, onExport, resolvedFormat]);

  const handleSelectChange = useCallback(
    (event) => {
      if (typeof onFormatChange === 'function') {
        onFormatChange(normalizeExportFormat(event.target.value));
      }
    },
    [onFormatChange]
  );

  const buttonText = loading ? loadingLabel : label;
  const accessibleLabel = loading
    ? `${loadingLabel} (${formatBadgeLabel})`
    : `${label} as ${formatBadgeLabel}`;

  const buttonNode = (
    <button
      type="button"
      disabled={isDisabled}
      onClick={handleClick}
      aria-busy={Boolean(loading)}
      aria-label={accessibleLabel}
      style={
        typeof onFormatChange === 'function'
          ? undefined
          : { '--primary-color': resolvedPrimaryColor }
      }
      className={`audit-export-btn ${
        loading ? 'audit-export-btn--loading' : ''
      } ${typeof onFormatChange === 'function' ? '' : className}`.trim()}
    >
      {loading ? (
        <span className="audit-export-btn__spinner" aria-hidden="true" />
      ) : (
        <ExportDownloadIcon />
      )}

      <span className="audit-export-btn__label">{buttonText}</span>

      <span className="audit-export-btn__format" aria-hidden="true">
        {formatBadgeLabel}
      </span>
    </button>
  );

  if (typeof onFormatChange === 'function') {
    return (
      <div
        className={`audit-export-control ${className}`.trim()}
        style={{ '--primary-color': resolvedPrimaryColor }}
      >
        <select
          value={resolvedFormat}
          onChange={handleSelectChange}
          disabled={isDisabled}
          aria-label="Export format"
          className="audit-export-control__select"
        >
          <option value="csv">CSV</option>
          <option value="json">JSON</option>
        </select>
        {buttonNode}
      </div>
    );
  }

  return buttonNode;
}

export default AuditExportButton;
