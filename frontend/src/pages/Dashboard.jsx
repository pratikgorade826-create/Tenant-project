import Navbar from '../components/Navbar';
import WorkspaceCard from '../components/WorkspaceCard';
import { BrandingProvider, useBranding } from '../context/BrandingContext';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

const SAMPLE_WORKSPACES = [
  {
    id: 'ws-product-eng',
    title: 'Product Engineering',
    description:
      'Core platform roadmap, sprint deliverables, and release readiness across multi-tenant services.',
    status: 'Active',
    itemCount: 24,
    lastUpdated: '2026-12-18',
  },
  {
    id: 'ws-customer-onboarding',
    title: 'Customer Onboarding',
    description:
      'Implementation playbooks, tenant provisioning checklists, and kickoff milestones for new accounts.',
    status: 'Active',
    itemCount: 15,
    lastUpdated: '2026-12-17',
  },
  {
    id: 'ws-security-audit',
    title: 'Security & Compliance',
    description:
      'SOC 2 control reviews, access policy verifications, and quarterly infrastructure audit evidence.',
    status: 'Pending',
    itemCount: 9,
    lastUpdated: '2026-12-14',
  },
  {
    id: 'ws-revenue-ops',
    title: 'Revenue Operations',
    description:
      'Subscription billing workflows, usage metering updates, and annual renewal forecasting.',
    status: 'Active',
    itemCount: 18,
    lastUpdated: '2026-12-11',
  },
  {
    id: 'ws-brand-portal',
    title: 'Brand & Design System',
    description:
      'Tenant theming tokens, UI component guidelines, and accessibility verification tasks.',
    status: 'Pending',
    itemCount: 7,
    lastUpdated: '2026-12-06',
  },
  {
    id: 'ws-legacy-migration',
    title: 'Q3 Data Migration',
    description:
      'Historical tenant import scripts, schema mapping records, and post-migration validation logs.',
    status: 'Archived',
    itemCount: 31,
    lastUpdated: '2026-11-22',
  },
];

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
 * Multi-tenant SaaS Dashboard page displaying the top Navbar and a responsive
 * CSS Grid of WorkspaceCard items.
 */
export function Dashboard({
  tenant,
  companyName,
  logoUrl,
  tenantName,
  theme,
  primaryColor,
  workspaces = SAMPLE_WORKSPACES,
  onOpenWorkspace,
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

  const resolvedTenantName =
    (typeof tenantName === 'string' && tenantName.trim()) ||
    tenant?.companyName?.trim() ||
    resolvedCompanyName;

  const resolvedPrimaryColor =
    resolveThemeColor(primaryColor, theme) ||
    resolveThemeColor(tenant?.branding?.primaryColor, theme) ||
    resolveThemeColor(branding?.primaryColor, theme) ||
    DEFAULT_PRIMARY_COLOR;

  const workspaceList =
    Array.isArray(workspaces) && workspaces.length > 0
      ? workspaces
      : SAMPLE_WORKSPACES;

  return (
    <BrandingProvider
      theme={theme}
      primaryColor={resolvedPrimaryColor}
      companyName={resolvedCompanyName}
      logoUrl={resolvedLogoUrl}
    >
      <div
        className={className || undefined}
        style={{
          '--primary-color': resolvedPrimaryColor,
          display: 'flex',
          flexDirection: 'column',
          width: '100%',
          maxWidth: '100%',
          minHeight: '100svh',
          textAlign: 'left',
          color: '#0f172a',
          backgroundColor: '#f8fafc',
          overflowX: 'hidden',
          boxSizing: 'border-box',
        }}
      >
        <Navbar
          companyName={resolvedCompanyName}
          logoUrl={resolvedLogoUrl}
          tenantName={resolvedTenantName}
          primaryColor={resolvedPrimaryColor}
        />

        <main
          style={{
            flex: '1 1 auto',
            width: '100%',
            maxWidth: '1280px',
            margin: '0 auto',
            padding: 'clamp(1.25rem, 3vw, 2.25rem) clamp(1rem, 3vw, 1.75rem) 3rem',
            boxSizing: 'border-box',
          }}
        >
          <header
            style={{
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.75rem',
              paddingBottom: '1.25rem',
              borderBottom: '1px solid #e2e8f0',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '0.375rem',
                minWidth: 0,
              }}
            >
              <h1
                style={{
                  margin: 0,
                  fontSize: 'clamp(1.375rem, 2.5vw, 1.75rem)',
                  fontWeight: 700,
                  lineHeight: 1.2,
                  letterSpacing: '-0.02em',
                  color: '#0f172a',
                }}
              >
                Workspace Dashboard
              </h1>
              <p
                style={{
                  margin: 0,
                  fontSize: '0.9375rem',
                  lineHeight: 1.5,
                  color: '#64748b',
                }}
              >
                Manage projects, track progress, and open active tenant
                workspaces.
              </p>
            </div>

            <span
              aria-label="Total workspaces"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '0.375rem 0.875rem',
                fontSize: '0.8125rem',
                fontWeight: 600,
                lineHeight: 1.25,
                color: resolvedPrimaryColor,
                backgroundColor: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '9999px',
                whiteSpace: 'nowrap',
              }}
            >
              {workspaceList.length}{' '}
              {workspaceList.length === 1 ? 'Workspace' : 'Workspaces'}
            </span>
          </header>

          <section aria-labelledby="dashboard-workspaces-heading">
            <h2
              id="dashboard-workspaces-heading"
              style={{
                margin: '0 0 1.125rem',
                fontSize: '1.125rem',
                fontWeight: 600,
                lineHeight: 1.3,
                letterSpacing: '-0.01em',
                color: '#0f172a',
              }}
            >
              Your Workspaces
            </h2>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns:
                  'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
                gap: 'clamp(1rem, 2vw, 1.5rem)',
                width: '100%',
              }}
            >
              {workspaceList.map((workspace) => (
                <WorkspaceCard
                  key={workspace.id || workspace.title}
                  title={workspace.title}
                  description={workspace.description}
                  status={workspace.status}
                  itemCount={workspace.itemCount}
                  lastUpdated={workspace.lastUpdated}
                  primaryColor={resolvedPrimaryColor}
                  onOpen={
                    typeof onOpenWorkspace === 'function'
                      ? () => onOpenWorkspace(workspace)
                      : undefined
                  }
                />
              ))}
            </div>
          </section>
        </main>
      </div>
    </BrandingProvider>
  );
}

export default Dashboard;
