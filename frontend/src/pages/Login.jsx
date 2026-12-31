import BrandingHeader from '../components/branding/BrandingHeader';
import LoginForm from '../components/auth/LoginForm';
import { BrandingProvider, useBranding } from '../context/BrandingContext';
import './Login.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

function resolveThemeColor(primaryColor, theme) {
  if (typeof primaryColor === 'string' && primaryColor.trim()) {
    const normalized = primaryColor.trim();
    return THEME_PRESETS[normalized.toLowerCase()] || normalized;
  }
  if (typeof theme === 'string' && theme.trim()) {
    return THEME_PRESETS[theme.trim().toLowerCase()] || '';
  }
  return '';
}

/**
 * Multi-tenant login page combining BrandingHeader at the top and a centered LoginForm.
 */
export function Login({
  tenant,
  companyName,
  logoUrl,
  theme,
  primaryColor,
  subtitle = 'Enterprise Workspace Portal',
  initialSubdomain,
  formTitle = 'Sign in to your workspace',
  formSubtitle = 'Enter your company subdomain and credentials to continue.',
  submitLabel = 'Login',
  forgotPasswordHref = '',
  onSubmit,
  onSignUp,
  onClearAuthError,
  authError,
  headerActions,
  className = '',
}) {
  const branding = useBranding();

  const resolvedCompanyName =
    (typeof companyName === 'string' && companyName.trim()) ||
    tenant?.companyName?.trim() ||
    branding?.companyName ||
    'Acme Corp';

  const resolvedLogoUrl =
    (typeof logoUrl === 'string' && logoUrl.trim()) ||
    tenant?.branding?.logo?.trim() ||
    tenant?.logoUrl?.trim() ||
    branding?.logoUrl ||
    '';

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor, theme) ||
    resolveThemeColor(tenant?.branding?.primaryColor, theme) ||
    resolveThemeColor(branding?.primaryColor, theme) ||
    DEFAULT_PRIMARY_COLOR;

  const resolvedInitialSubdomain =
    (typeof initialSubdomain === 'string' && initialSubdomain.trim()) ||
    tenant?.subdomain?.trim() ||
    '';

  return (
    <BrandingProvider
      theme={theme}
      primaryColor={resolvedPrimaryColor}
      companyName={resolvedCompanyName}
      logoUrl={resolvedLogoUrl}
    >
      <div
        className={`login-layout ${className}`.trim()}
        style={{ '--primary-color': resolvedPrimaryColor }}
      >
        <BrandingHeader
          companyName={resolvedCompanyName}
          logoUrl={resolvedLogoUrl}
          primaryColor={resolvedPrimaryColor}
          subtitle={subtitle}
          className="login-layout__header"
        >
          {headerActions}
        </BrandingHeader>

        <main className="login-layout__main">
          <LoginForm
            initialSubdomain={resolvedInitialSubdomain}
            primaryColor={resolvedPrimaryColor}
            companyName={resolvedCompanyName}
            title={formTitle}
            subtitle={formSubtitle}
            submitLabel={submitLabel}
            forgotPasswordHref={forgotPasswordHref}
            onSubmit={onSubmit}
            onSignUp={onSignUp}
            onClearAuthError={onClearAuthError}
            authError={authError}
          />
        </main>
      </div>
    </BrandingProvider>
  );
}

export default Login;
