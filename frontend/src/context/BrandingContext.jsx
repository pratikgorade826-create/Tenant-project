import { createContext, useContext, useEffect, useMemo } from 'react';
import '../styles/themes.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';

const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

const BrandingContext = createContext({
  theme: 'blue',
  primaryColor: DEFAULT_PRIMARY_COLOR,
  companyName: '',
  logoUrl: '',
});

function resolvePrimaryColor(primaryColor, theme) {
  if (typeof primaryColor === 'string' && primaryColor.trim()) {
    const normalized = primaryColor.trim();
    const preset = THEME_PRESETS[normalized.toLowerCase()];
    return preset || normalized;
  }

  if (typeof theme === 'string' && theme.trim()) {
    const preset = THEME_PRESETS[theme.trim().toLowerCase()];
    if (preset) {
      return preset;
    }
  }

  return DEFAULT_PRIMARY_COLOR;
}

function resolveThemeName(primaryColor, theme) {
  if (typeof theme === 'string' && THEME_PRESETS[theme.trim().toLowerCase()]) {
    return theme.trim().toLowerCase();
  }
  if (typeof primaryColor === 'string') {
    const normalized = primaryColor.trim().toLowerCase();
    if (normalized === 'blue' || normalized === THEME_PRESETS.blue) {
      return 'blue';
    }
    if (normalized === 'green' || normalized === THEME_PRESETS.green) {
      return 'green';
    }
    if (normalized === 'purple' || normalized === THEME_PRESETS.purple) {
      return 'purple';
    }
    if (normalized === 'orange' || normalized === THEME_PRESETS.orange) {
      return 'orange';
    }
  }
  return 'custom';
}

/**
 * Provides multi-tenant branding values (theme, primaryColor, companyName, logoUrl)
 * via React context and syncs the --primary-color CSS custom property.
 */
export function BrandingProvider({
  theme = 'blue',
  primaryColor,
  companyName = '',
  logoUrl = '',
  children,
}) {
  const resolvedPrimaryColor = resolvePrimaryColor(primaryColor, theme);
  const resolvedTheme = resolveThemeName(primaryColor, theme);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--primary-color', resolvedPrimaryColor);
    root.setAttribute('data-theme', resolvedTheme);
    return () => {
      root.style.removeProperty('--primary-color');
      root.removeAttribute('data-theme');
    };
  }, [resolvedPrimaryColor, resolvedTheme]);

  const value = useMemo(
    () => ({
      theme: resolvedTheme,
      primaryColor: resolvedPrimaryColor,
      companyName: typeof companyName === 'string' ? companyName.trim() : '',
      logoUrl: typeof logoUrl === 'string' ? logoUrl.trim() : '',
    }),
    [resolvedTheme, resolvedPrimaryColor, companyName, logoUrl]
  );

  return (
    <BrandingContext.Provider value={value}>
      <div
        data-theme={resolvedTheme}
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
