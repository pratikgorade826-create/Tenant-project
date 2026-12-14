import BrandingHeader from '../components/branding/BrandingHeader';
import LoginForm from '../components/auth/LoginForm';
import { BrandingProvider, useBranding } from '../context/BrandingContext';
import './Login.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';

const firstNonEmpty = (...values) =>
  values.find((value) => typeof value === 'string' && value.trim())?.trim() || '';

/**
 * Multi-tenant login page combining BrandingHeader at the top and a centered LoginForm.
 */
export function Login({
  tenant,
  companyName,
  logoUrl,
  primaryColor,
  subtitle = 'Enterprise Workspace Portal',
  initialSubdomain,
  formTitle = 'Sign in to your workspace',
  formSubtitle = 'Enter your company subdomain and credentials to continue.',
  submitLabel = 'Login',
  forgotPasswordHref = '',
  onSubmit,
  headerActions,
  className = '',
}) {
  const branding = useBranding();

  const resolvedCompanyName =
    firstNonEmpty(companyName, tenant?.companyName, branding.companyName) ||
    'Acme Corp';
  const resolvedLogoUrl = firstNonEmpty(
    logoUrl,
    tenant?.branding?.logo,
    branding.logoUrl
  );
  const resolvedPrimaryColor =
    firstNonEmpty(
      primaryColor,
      tenant?.branding?.primaryColor,
      branding.primaryColor
    ) || DEFAULT_PRIMARY_COLOR;
  const resolvedSubdomain = firstNonEmpty(initialSubdomain, tenant?.subdomain);

  return (
    <BrandingProvider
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
            initialSubdomain={resolvedSubdomain}
            primaryColor={resolvedPrimaryColor}
            companyName={resolvedCompanyName}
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
