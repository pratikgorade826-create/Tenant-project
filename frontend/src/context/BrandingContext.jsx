import { createContext, useContext, useEffect, useMemo } from 'react';

const DEFAULT_PRIMARY_COLOR = '#2563eb';

const BrandingContext = createContext({
  primaryColor: DEFAULT_PRIMARY_COLOR,
  companyName: '',
  logoUrl: '',
});

function resolvePrimaryColor(color) {
  if (typeof color === 'string' && color.trim()) {
    return color.trim();
  }
  return DEFAULT_PRIMARY_COLOR;
}

/**
 * Provides multi-tenant branding values (primaryColor, companyName, logoUrl)
 * via React context and syncs the --primary-color CSS custom property.
 */
export function BrandingProvider({
  primaryColor = DEFAULT_PRIMARY_COLOR,
  companyName = '',
  logoUrl = '',
  children,
}) {
  const resolvedPrimaryColor = resolvePrimaryColor(primaryColor);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', resolvedPrimaryColor);
    return () => {
      root.style.removeProperty('--primary-color');
    };
  }, [resolvedPrimaryColor]);

  const value = useMemo(
    () => ({
      primaryColor: resolvedPrimaryColor,
      companyName: typeof companyName === 'string' ? companyName.trim() : '',
      logoUrl: typeof logoUrl === 'string' ? logoUrl.trim() : '',
    }),
    [resolvedPrimaryColor, companyName, logoUrl]
  );

  return (
    <BrandingContext.Provider value={value}>
      <div
        style={{
          display: 'contents',
          '--primary-color': resolvedPrimaryColor,
        }}
      >
        {children}
      </div>
    </BrandingContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBranding() {
  return useContext(BrandingContext);
}

export default BrandingContext;

