import BrandingHeader from '../components/branding/BrandingHeader';
import LoginForm from '../components/auth/LoginForm';
import { BrandingProvider } from '../context/BrandingContext';
import './Login.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

function resolveThemeColor(primaryColor, theme) {
  if (typeof primaryColor === 'string' && primaryColor.trim()) {
    const normalized = primaryColor.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  if (typeof theme === 'string' && theme.trim()) {
    return THEME_PRESETS[theme.trim().toLowerCase()] || DEFAULT_PRIMARY_COLOR;
  }
  return DEFAULT_PRIMARY_COLOR;
}

/**
 * Multi-tenant login page combining BrandingHeader at the top and a centered LoginForm.
 */
export function Login({
  companyName = 'Acme Corp',
  logoUrl = '',
  theme = 'blue',
  primaryColor,
  subtitle = 'Enterprise Workspace Portal',
  initialSubdomain = '',
  formTitle = 'Sign in to your workspace',
  formSubtitle = 'Enter your company subdomain and credentials to continue.',
  submitLabel = 'Login',
  forgotPasswordHref = '',
  onSubmit,
  headerActions,
  className = '',
}) {
  const resolvedPrimaryColor = resolveThemeColor(primaryColor, theme);

  return (
    <BrandingProvider
      theme={theme}
      primaryColor={resolvedPrimaryColor}
      companyName={companyName}
      logoUrl={logoUrl}
    >
      <div
        className={`login-layout ${className}`.trim()}
        style={{ '--primary-color': resolvedPrimaryColor }}
      >
        <BrandingHeader
          companyName={companyName}
          logoUrl={logoUrl}
          primaryColor={resolvedPrimaryColor}
          subtitle={subtitle}
          className="login-layout__header"
        >
          {headerActions}
        </BrandingHeader>

        <main className="login-layout__main">
          <LoginForm
            initialSubdomain={initialSubdomain}
            primaryColor={resolvedPrimaryColor}
            companyName={companyName}
            title={formTitle}
            subtitle={formSubtitle}
            submitLabel={submitLabel}
            forgotPasswordHref={forgotPasswordHref}
            onSubmit={onSubmit}
          />
        </main>
      </div>
    </BrandingProvider>
  );
}

export default Login;

