import { useBranding } from '../context/BrandingContext';
import BrandingHeader from '../../../src/components/branding/BrandingHeader';
import LoginForm from '../components/auth/LoginForm';

export default function Login({ tenant }) {
  const branding = useBranding();

  const companyName = tenant?.companyName || branding.companyName;
  const primaryColor = tenant?.branding?.primaryColor || branding.primaryColor;
  const logoUrl = tenant?.branding?.logo || branding.logoUrl;
  const subdomain = tenant?.subdomain || '';

  return (
    <>
      <BrandingHeader
        companyName={companyName}
        logoUrl={logoUrl}
        primaryColor={primaryColor}
      />
      <LoginForm
        initialSubdomain={subdomain}
        companyName={companyName}
        primaryColor={primaryColor}
      />
    </>
  );
}
