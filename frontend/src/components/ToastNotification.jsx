import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useBranding } from '../context/BrandingContext';
import './ToastNotification.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const DEFAULT_DURATION_MS = 3000;

const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

const VALID_TYPES = new Set(['success', 'error', 'warning', 'info']);

function resolveThemeColor(color) {
  if (typeof color === 'string' && color.trim()) {
    const normalized = color.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  return '';
}

function resolveType(type) {
  if (typeof type === 'string') {
    const normalized = type.trim().toLowerCase();
    if (VALID_TYPES.has(normalized)) {
      return normalized;
    }
  }
  return 'info';
}

function resolveDuration(duration) {
  const numeric = Number(duration);
  if (Number.isFinite(numeric) && numeric >= 0) {
    return numeric;
  }
  return DEFAULT_DURATION_MS;
}

function ToastTypeIcon({ type }) {
  switch (type) {
    case 'success':
      return (
        <svg
          className="toast-notification__icon"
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
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case 'error':
      return (
        <svg
          className="toast-notification__icon"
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
          <path d="m15 9-6 6" />
          <path d="m9 9 6 6" />
        </svg>
      );
    case 'warning':
      return (
        <svg
          className="toast-notification__icon"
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
    case 'info':
    default:
      return (
        <svg
          className="toast-notification__icon"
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
          <path d="M12 16v-4" />
          <path d="M12 8h.01" />
        </svg>
      );
  }
}

function ToastItem({
  type,
  title,
  message,
  duration,
  onClose,
  resolvedPrimaryColor,
  className = '',
}) {
  const titleId = useId();
  const messageId = useId();
  const [isPaused, setIsPaused] = useState(false);

  const resolvedDuration = resolveDuration(duration);
  const remainingMsRef = useRef(resolvedDuration);
  const startedAtRef = useRef(0);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    remainingMsRef.current = resolvedDuration;
  }, [resolvedDuration]);

  useEffect(() => {
    if (resolvedDuration <= 0 || isPaused) {
      return undefined;
    }

    const delay = remainingMsRef.current;
    if (delay <= 0) {
      return undefined;
    }

    startedAtRef.current = Date.now();
    const timerId = window.setTimeout(() => {
      remainingMsRef.current = 0;
      if (typeof onCloseRef.current === 'function') {
        onCloseRef.current();
      }
    }, delay);

    return () => {
      window.clearTimeout(timerId);
      if (startedAtRef.current > 0) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingMsRef.current = Math.max(0, remainingMsRef.current - elapsed);
        startedAtRef.current = 0;
      }
    };
  }, [isPaused, resolvedDuration]);

  const handleClose = useCallback(() => {
    if (typeof onClose === 'function') {
      onClose();
    }
  }, [onClose]);

  const resolvedType = resolveType(type);
  const resolvedTitle = typeof title === 'string' ? title.trim() : '';
  const resolvedMessage = typeof message === 'string' ? message.trim() : '';

  return (
    <div
      className={`toast-notification toast-notification--${resolvedType} ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      role="alert"
      aria-live="polite"
      aria-atomic="true"
      aria-labelledby={resolvedTitle ? titleId : undefined}
      aria-describedby={resolvedMessage ? messageId : undefined}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="toast-notification__icon-wrap" aria-hidden="true">
        <ToastTypeIcon type={resolvedType} />
      </div>

      <div className="toast-notification__content">
        {resolvedTitle ? (
          <p id={titleId} className="toast-notification__title">
            {resolvedTitle}
          </p>
        ) : null}
        {resolvedMessage ? (
          <p id={messageId} className="toast-notification__message">
            {resolvedMessage}
          </p>
        ) : null}
      </div>

      <button
        type="button"
        className="toast-notification__close"
        onClick={handleClose}
        aria-label={
          resolvedTitle ? `Close ${resolvedTitle} notification` : 'Close notification'
        }
      >
        <span aria-hidden="true">&times;</span>
      </button>
    </div>
  );
}

/**
 * Fixed top-right stack container for rendering multiple toast notifications.
 */
export function ToastContainer({
  notifications,
  onClose,
  primaryColor,
  className = '',
  children,
}) {
  const branding = useBranding();
  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const list = Array.isArray(notifications) ? notifications : null;

  return (
    <div
      className={`toast-viewport ${className}`.trim()}
      style={{ '--primary-color': resolvedPrimaryColor }}
      aria-label="Notifications"
    >
      {list
        ? list.map((item, index) => {
            const visible = item?.isVisible ?? true;
            if (!visible) return null;
            const itemKey = item?.id ?? `toast-${index}`;
            return (
              <ToastItem
                key={itemKey}
                type={item?.type}
                title={item?.title}
                message={item?.message}
                duration={item?.duration ?? DEFAULT_DURATION_MS}
                resolvedPrimaryColor={resolvedPrimaryColor}
                onClose={() => {
                  if (typeof item?.onClose === 'function') {
                    item.onClose(item.id);
                  } else if (typeof onClose === 'function') {
                    onClose(item.id);
                  }
                }}
              />
            );
          })
        : children}
    </div>
  );
}

/**
 * Reusable accessible toast notification with auto-dismiss, hover-to-pause,
 * manual close action, and single or stacked multi-toast rendering.
 */
export function ToastNotification({
  isVisible = false,
  type = 'info',
  title = '',
  message = '',
  duration = DEFAULT_DURATION_MS,
  onClose,
  notifications,
  inContainer = false,
  primaryColor,
  className = '',
}) {
  const branding = useBranding();

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  if (Array.isArray(notifications)) {
    const visibleToasts = notifications.filter(
      (item) => (item?.isVisible ?? true) === true
    );
    if (visibleToasts.length === 0) {
      return null;
    }
    return (
      <ToastContainer
        notifications={visibleToasts}
        onClose={onClose}
        primaryColor={resolvedPrimaryColor}
        className={className}
      />
    );
  }

  if (!isVisible) {
    return null;
  }

  const itemKey = `${resolveType(type)}-${title}-${message}-${duration}`;

  const toastElement = (
    <ToastItem
      key={itemKey}
      type={type}
      title={title}
      message={message}
      duration={duration}
      onClose={onClose}
      resolvedPrimaryColor={resolvedPrimaryColor}
      className={className}
    />
  );

  if (inContainer) {
    return toastElement;
  }

  return (
    <div
      className="toast-viewport"
      style={{ '--primary-color': resolvedPrimaryColor }}
    >
      {toastElement}
    </div>
  );
}

export default ToastNotification;
