import { useCallback, useMemo, useState } from 'react';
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

function validateField(name, value) {
  switch (name) {
    case 'subdomain':
      return value.trim() ? '' : 'Company subdomain is required.';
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

function validateForm(values) {
  const nextErrors = {};
  for (const field of LOGIN_FIELDS) {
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
  authError = '',
  primaryColor,
  companyName,
  title = 'Sign in to your workspace',
  subtitle = 'Enter your company subdomain and credentials to continue.',
  submitLabel = 'Login',
  loadingLabel = 'Signing in...',
  forgotPasswordHref = '',
  forgotPasswordLabel = 'Forgot password?',
  idPrefix = 'login',
  className = '',
  children,
}) {
  const branding = useBranding();
  const [formData, setFormData] = useState({
    subdomain: initialSubdomain,
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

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
    () => Object.keys(validateForm(formData)).length === 0,
    [formData]
  );

  const togglePasswordVisibility = useCallback(() => {
    setShowPassword((prev) => !prev);
  }, []);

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

  const handleSubmit = useCallback(
    async (event) => {
      event.preventDefault();
      if (isSubmitting) {
        return;
      }

      const validationErrors = validateForm(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      setSubmitError('');
      setIsSubmitting(true);

      try {
        if (typeof onLogin === 'function') {
          const result = await onLogin(formData.email.trim(), formData.password);
          if (result && result.success === false) {
            setSubmitError(
              result.message || result.error || 'Login failed. Please try again.'
            );
          }
        } else if (typeof onSubmit === 'function') {
          await onSubmit(formData);
        }
      } catch (error) {
        const message =
          error?.response?.data?.message ||
          error?.message ||
          'Login failed. Please try again.';
        setSubmitError(message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [formData, isSubmitting, onLogin, onSubmit]
  );

  const displayedError =
    (typeof authError === 'string' && authError.trim()) || submitError;

  return (
    <div className={`login-page ${className}`.trim()} style={themeStyle}>
      <section
        className="login-card"
        aria-labelledby={title ? `${idPrefix}-title` : undefined}
      >
        {(resolvedCompanyName || title || subtitle) && (
          <header className="login-card__header">
            {resolvedCompanyName && (
              <p className="login-card__company-title">{resolvedCompanyName}</p>
            )}
            {title && (
              <h2 id={`${idPrefix}-title`} className="login-card__title">
                {title}
              </h2>
            )}
            {subtitle && <p className="login-card__subtitle">{subtitle}</p>}
          </header>
        )}

        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="login-form__fields">
            {LOGIN_FIELDS.map((field) => {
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
            {isSubmitting ? loadingLabel : submitLabel}
          </button>

          {(forgotPasswordHref || children) && (
            <div className="login-form__footer">
              {forgotPasswordHref && (
                <a href={forgotPasswordHref} className="login-form__link">
                  {forgotPasswordLabel}
                </a>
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

