import { useCallback, useMemo, useState } from 'react';
import './LoginForm.css';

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

/**
 * Reusable controlled login form with client-side validation for multi-tenant authentication.
 */
export function LoginForm({
  initialSubdomain = '',
  onSubmit,
  submitLabel = 'Login',
  idPrefix = 'login',
  className = '',
}) {
  const [formData, setFormData] = useState({
    subdomain: initialSubdomain,
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState({});

  const isFormValid = useMemo(
    () => Object.keys(validateForm(formData)).length === 0,
    [formData]
  );

  const handleChange = useCallback((event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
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
    (event) => {
      event.preventDefault();
      const validationErrors = validateForm(formData);
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }
      if (typeof onSubmit === 'function') {
        onSubmit(formData);
      }
    },
    [formData, onSubmit]
  );

  return (
    <form
      className={`login-form ${className}`.trim()}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="login-form__fields">
        {LOGIN_FIELDS.map((field) => {
          const fieldId = `${idPrefix}-${field.name}`;
          const errorId = `${fieldId}-error`;
          const fieldError = errors[field.name];
          const hasError = Boolean(fieldError);

          return (
            <div key={field.name} className="login-form__field">
              <label htmlFor={fieldId} className="login-form__label">
                {field.label}
              </label>
              <input
                id={fieldId}
                name={field.name}
                type={field.type}
                placeholder={field.placeholder}
                autoComplete={field.autoComplete}
                value={formData[field.name]}
                onChange={handleChange}
                onBlur={handleBlur}
                aria-invalid={hasError}
                aria-describedby={hasError ? errorId : undefined}
                className={`login-form__input ${hasError ? 'login-form__input--error' : ''
                  }`.trim()}
              />
              {hasError && (
                <p id={errorId} className="login-form__error" role="alert">
                  {fieldError}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        className="login-form__submit"
        disabled={!isFormValid}
      >
        {submitLabel}
      </button>
    </form>
  );
}

export default LoginForm;

