import { useCallback, useMemo, useState } from 'react';
import { getHostSubdomain } from '../../config/api';
import { useBranding } from '../../context/BrandingContext';
import './LoginForm.css';
import '../../styles/responsive.css';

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

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;
const MAX_NAME_LENGTH = 80;

const DEMO_ACCOUNTS = [
  {
    id: 'company-a',
    label: 'Company A',
    subdomain: 'company-a',
    email: 'admin@companya.com',
    password: 'password123',
    accent: '#2563eb',
  },
  {
    id: 'company-b',
    label: 'Company B',
    subdomain: 'company-b',
    email: 'admin@companyb.com',
    password: 'password123',
    accent: '#15803d',
  },
];

const LOGIN_FIELDS = [
  {
    name: 'subdomain',
    label: 'Company Subdomain',
    type: 'text',
    placeholder: 'your-company',
    autoComplete: 'organization',
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'you@company.com',
    autoComplete: 'email',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'Enter your password',
    autoComplete: 'current-password',
  },
];

const SIGNUP_FIELDS = [
  {
    name: 'subdomain',
    label: 'Company Subdomain',
    type: 'text',
    placeholder: 'company-a',
    autoComplete: 'organization',
  },
  {
    name: 'name',
    label: 'Full Name',
    type: 'text',
    placeholder: 'Jane Doe',
    autoComplete: 'name',
  },
  {
    name: 'email',
    label: 'Email',
    type: 'email',
    placeholder: 'you@company.com',
    autoComplete: 'email',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'At least 8 characters',
    autoComplete: 'new-password',
  },
];

function validateField(name, value) {
  switch (name) {
    case 'subdomain':
      return value.trim() ? '' : 'Company subdomain is required.';
    case 'name': {
      const trimmed = value.trim();
      if (!trimmed) {
        return 'Full name is required.';
      }
      return trimmed.length <= MAX_NAME_LENGTH
        ? ''
        : `Full name must be at most ${MAX_NAME_LENGTH} characters.`;
    }
    case 'email': {
      const trimmed = value.trim();
      if (!trimmed) {
        return 'Email is required.';
      }
      return EMAIL_REGEX.test(trimmed)
        ? ''
        : 'Please enter a valid email address.';
    }
    case 'password':
      if (!value.trim()) {
        return 'Password is required.';
      }
      return value.length >= MIN_PASSWORD_LENGTH
        ? ''
        : `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    default:
      return '';
  }
}

function validateForm(values, fields) {
  const nextErrors = {};
  for (const field of fields) {
    const error = validateField(field.name, values[field.name] ?? '');
    if (error) {
      nextErrors[field.name] = error;
    }
  }
  return nextErrors;
}

function EyeIcon() {
  return (
    <svg
      className="login-form__toggle-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg
      className="login-form__toggle-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );
}

/**
 * Reusable controlled login form wrapped in a centered, responsive card layout
 * with client-side validation and dynamic primaryColor branding for multi-tenant authentication.
 */
export function LoginForm({
  initialSubdomain = '',
  onLogin,
  onSubmit,
  onSignUp,
  onClearAuthError,
  authError = '',
  primaryColor,
  companyName,
  title = 'Sign in to your workspace',
  subtitle = 'Enter your company subdomain and credentials to continue.',
  submitLabel = 'Login',
  loadingLabel = 'Signing in...',
  forgotPasswordHref = '',
  forgotPasswordLabel = 'Forgot password?',
  showDemoAccounts = true,
  idPrefix = 'login',
  className = '',
  children,
}) {
  const branding = useBranding();
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({
    subdomain: initialSubdomain,
    name: '',
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeDemoId, setActiveDemoId] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const isSignup = mode === 'signup';
  const activeFields = isSignup ? SIGNUP_FIELDS : LOGIN_FIELDS;
  const canSignUp = typeof onSignUp === 'function';

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor) ||
    resolveThemeColor(branding?.primaryColor) ||
    DEFAULT_PRIMARY_COLOR;

  const resolvedCompanyName =
    typeof companyName === 'string' && companyName.trim()
      ? companyName.trim()
      : branding?.companyName || '';

  const themeStyle = {
    '--primary-color': resolvedPrimaryColor,
  };

  const isFormValid = useMemo(
    () => Object.keys(validateForm(formData, activeFields)).length === 0,
    [formData, activeFields]
  );

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

  const handleModeSwitch = useCallback(
    (nextMode) => {
      if (isSubmitting || nextMode === mode) {
        return;
      }
      setMode(nextMode);
      setErrors({});
      setSubmitError('');
      setActiveDemoId('');
      setShowPassword(false);
      setFormData((prev) => ({
        ...prev,
        password: '',
      }));
      if (typeof onClearAuthError === 'function') {
        onClearAuthError();
      }
    },
    [isSubmitting, mode, onClearAuthError]
  );

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setSubmitError('');
    setErrors((prev) => {
      if (!prev[name]) {
        return prev;
      }
      const next = { ...prev };
      delete next[name];
      return next;
    });
  }, []);

  const handleBlur = useCallback((event) => {
    const { name, value } = event.target;
    const fieldError = validateField(name, value);
    setErrors((prev) => {
      if (!fieldError) {
        if (!prev[name]) {
          return prev;
        }
        const next = { ...prev };
        delete next[name];
        return next;
      }
      return {
        ...prev,
        [name]: fieldError,
      };
    });
  }, []);

  const submitCredentials = useCallback(
    async (payload, submitMode = 'login') => {
      setSubmitError('');
      setIsSubmitting(true);

      try {
        if (submitMode === 'signup' && typeof onSignUp === 'function') {
          await onSignUp({
            subdomain: payload.subdomain.trim().toLowerCase(),
            name: payload.name.trim(),
            email: payload.email.trim(),
            password: payload.password,
          });
        } else if (typeof onLogin === 'function') {
          const result = await onLogin(payload.email.trim(), payload.password);
          if (result && result.success === false) {
            setSubmitError(
              result.message || result.error || 'Login failed. Please try again.'
            );
          }
        } else if (typeof onSubmit === 'function') {
          await onSubmit({
            subdomain: payload.subdomain.trim().toLowerCase(),
            email: payload.email.trim(),
            password: payload.password,
          });
        }
      } catch (error) {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          (submitMode === 'signup'
            ? 'Signup failed. Please try again.'
            : 'Login failed. Please try again.');
        setSubmitError(message);
      } finally {
        setIsSubmitting(false);
        setActiveDemoId('');
      }
    },
    [onLogin, onSignUp, onSubmit]
  );

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (isSubmitting) {
        return;
      }

      const validationErrors = validateForm(formData, activeFields);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      await submitCredentials(formData, mode);
    },
    [activeFields, formData, isSubmitting, mode, submitCredentials]
  );

  const handleDemoLogin = useCallback(
    async (account) => {
      if (isSubmitting) {
        return;
      }

      const hostSubdomain = getHostSubdomain();
      if (hostSubdomain && hostSubdomain !== account.subdomain && typeof window !== 'undefined') {
        const { protocol, port } = window.location;
        const portSuffix = port ? `:${port}` : '';
        window.location.assign(`${protocol}//${account.subdomain}.localhost${portSuffix}/login`);
        return;
      }

      const nextValues = {
        subdomain: account.subdomain,
        name: '',
        email: account.email,
        password: account.password,
      };
      setFormData(nextValues);
      setErrors({});
      setActiveDemoId(account.id);
      if (typeof onClearAuthError === 'function') {
        onClearAuthError();
      }
      await submitCredentials(nextValues, 'login');
    },
    [isSubmitting, onClearAuthError, submitCredentials]
  );

  const resolvedTitle = isSignup ? 'Create your account' : title;
  const resolvedSubtitle = isSignup
    ? 'Join an existing company workspace with your details.'
    : subtitle;
  const resolvedSubmitLabel = isSignup ? 'Create Account' : submitLabel;
  const resolvedLoadingLabel = isSignup ? 'Creating account...' : loadingLabel;

  const displayedError =
    (typeof authError === 'string' && authError.trim()) || submitError;

  return (
    <div className={`login-page ${className}`.trim()} style={themeStyle}>
      <section
        className="login-card"
        aria-labelledby={resolvedTitle ? `${idPrefix}-title` : undefined}
      >
        {(resolvedCompanyName || resolvedTitle || resolvedSubtitle) && (
          <header className="login-card__header">
            {resolvedCompanyName && (
              <p className="login-card__company-title">{resolvedCompanyName}</p>
            )}
            {resolvedTitle && (
              <h2 id={`${idPrefix}-title`} className="login-card__title">
                {resolvedTitle}
              </h2>
            )}
            {resolvedSubtitle && (
              <p className="login-card__subtitle">{resolvedSubtitle}</p>
            )}
          </header>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-form__fields">
            {activeFields.map((field) => {
              const fieldId = `${idPrefix}-${field.name}`;
              const errorId = `${fieldId}-error`;
              const fieldError = errors[field.name];
              const hasError = Boolean(fieldError);
              const isPasswordField = field.name === 'password';
              const inputType =
                isPasswordField && showPassword ? 'text' : field.type;

              return (
                <div key={field.name} className="login-form__field">
                  <label htmlFor={fieldId} className="login-form__label">
                    {field.label}
                  </label>
                  <div className="login-form__input-wrapper">
                    <input
                      id={fieldId}
                      name={field.name}
                      type={inputType}
                      placeholder={field.placeholder}
                      autoComplete={field.autoComplete}
                      value={formData[field.name]}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      aria-invalid={hasError}
                      aria-describedby={hasError ? errorId : undefined}
                      className={`login-form__input ${isPasswordField ? 'login-form__input--with-toggle' : ''
                        } ${hasError ? 'login-form__input--error' : ''}`.trim()}
                    />
                    {isPasswordField && (
                      <button
                        type="button"
                        onClick={togglePasswordVisibility}
                        className="login-form__toggle-password"
                        aria-label={
                          showPassword ? 'Hide password' : 'Show password'
                        }
                        aria-pressed={showPassword}
                        aria-controls={fieldId}
                        title={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOffIcon /> : <EyeIcon />}
                      </button>
                    )}
                  </div>
                  {hasError && (
                    <p id={errorId} className="login-form__error" role="alert">
                      {fieldError}
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          {displayedError && (
            <p className="login-form__error" role="alert">
              {displayedError}
            </p>
          )}

          <button
            type="submit"
            className="login-form__submit"
            disabled={!isFormValid || isSubmitting}
            aria-busy={isSubmitting}
          >
            {isSubmitting && !activeDemoId
              ? resolvedLoadingLabel
              : resolvedSubmitLabel}
          </button>

          {!isSignup && showDemoAccounts && (
            <div className="login-demo" aria-label="Demo accounts for quick login">
              <div className="login-demo__divider">
                <span>Demo workspaces (one-click login)</span>
              </div>
              <div className="login-demo__grid">
                {DEMO_ACCOUNTS.map((account) => {
                  const isActive = isSubmitting && activeDemoId === account.id;
                  return (
                    <button
                      key={account.id}
                      type="button"
                      className="login-demo__card"
                      style={{ '--demo-accent': account.accent }}
                      onClick={() => handleDemoLogin(account)}
                      disabled={isSubmitting}
                      aria-busy={isActive}
                    >
                      <span className="login-demo__header">
                        <span className="login-demo__dot" aria-hidden="true" />
                        <span className="login-demo__name">
                          {isActive ? 'Signing in...' : account.label}
                        </span>
                      </span>
                      <span className="login-demo__meta">{account.subdomain}</span>
                      <span className="login-demo__meta">{account.email}</span>
                      <span className="login-demo__meta">
                        Pass: {account.password}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {(canSignUp || (!isSignup && forgotPasswordHref) || children) && (
            <div className="login-form__footer">
              {!isSignup && forgotPasswordHref && (
                <a href={forgotPasswordHref} className="login-form__link">
                  {forgotPasswordLabel}
                </a>
              )}
              {canSignUp && (
                <p className="login-form__switch">
                  {isSignup ? 'Already have an account? ' : 'New here? '}
                  <button
                    type="button"
                    className="login-form__link-button"
                    onClick={() => handleModeSwitch(isSignup ? 'login' : 'signup')}
                    disabled={isSubmitting}
                  >
                    {isSignup ? 'Sign in' : 'Sign up'}
                  </button>
                </p>
              )}
              {children}
            </div>
          )}
        </form>
      </section>
    </div>
  );
}

export default LoginForm;

