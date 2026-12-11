import { useState } from 'react';
import './LoginForm.css';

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

/**
 * Reusable controlled login form input section for multi-tenant authentication.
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

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (typeof onSubmit === 'function') {
      onSubmit(formData);
    }
  };

  return (
    <form
      className={`login-form ${className}`.trim()}
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="login-form__fields">
        {LOGIN_FIELDS.map((field) => {
          const fieldId = `${idPrefix}-${field.name}`;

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
                className="login-form__input"
              />
            </div>
          );
        })}
      </div>

      <button type="submit" className="login-form__submit">
        {submitLabel}
      </button>
    </form>
  );
}

export default LoginForm;

