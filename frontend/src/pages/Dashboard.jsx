import { useCallback, useEffect, useId, useState } from 'react';
import Navbar from '../components/Navbar';
import WorkspaceCard from '../components/WorkspaceCard';
import RecordList from '../components/RecordList';
import AuditLogPanel from '../components/AuditLogPanel';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import AddItemModal from '../components/AddItemModal';
import RecordForm from '../components/RecordForm';
import SuspendedTenant from './SuspendedTenant';
import { BrandingProvider, useBranding } from '../context/BrandingContext';
import '../styles/statusBadge.css';
import './dashboard.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
  purple: '#7c3aed',
  orange: '#c2410c',
};

const SAMPLE_WORKSPACES = [
  {
    id: 'ws-1',
    title: 'Customer Onboarding Portal',
    description:
      'Centralized checklist, tenant provisioning templates, and SLA milestones for new enterprise accounts.',
    status: 'Active',
    itemCount: 18,
    lastUpdated: '2026-12-28',
  },
  {
    id: 'ws-2',
    title: 'Security & Compliance Hub',
    description:
      'SOC 2 Type II evidence collection, access reviews, and automated policy attestation workflows.',
    status: 'Active',
    itemCount: 24,
    lastUpdated: '2026-12-27',
  },
  {
    id: 'ws-3',
    title: 'Q1 Product Launch Ops',
    description:
      'Cross-functional release readiness tasks, beta customer cohorts, and documentation sign-offs.',
    status: 'Pending',
    itemCount: 11,
    lastUpdated: '2026-12-22',
  },
  {
    id: 'ws-4',
    title: 'Legacy Migration Archive',
    description:
      'Historical migration runbooks and completed tenant cutover records preserved for reference.',
    status: 'Archived',
    itemCount: 9,
    lastUpdated: '2026-11-30',
  },
];

const SAMPLE_RECORDS = [
  {
    id: 'rec-101',
    title: 'Enterprise SSO Provisioning Guide',
    description:
      'Step-by-step SAML 2.0 and SCIM identity provider configuration instructions for tenant admins.',
    category: 'Documentation',
    status: 'Active',
    priority: 'High',
    createdDate: '2026-12-28',
  },
  {
    id: 'rec-102',
    title: 'Quarterly Role Audit Checklist',
    description:
      'Review admin privileges, scoped API tokens, and suspended workspace retention policies.',
    category: 'Project',
    status: 'Pending',
    priority: 'Critical',
    createdDate: '2026-12-26',
  },
  {
    id: 'rec-103',
    title: 'Tenant Theme Palette Rollout',
    description:
      'Apply custom primary branding tokens across customer login, navbar, and workspace cards.',
    category: 'Workspace',
    status: 'Completed',
    priority: 'Medium',
    createdDate: '2026-12-21',
  },
  {
    id: 'rec-104',
    title: 'Webhook Delivery Retry Runbook',
    description:
      'Operational procedure for inspecting failed event webhooks and replaying queued payloads.',
    category: 'Task',
    status: 'Active',
    priority: 'High',
    createdDate: '2026-12-18',
  },
  {
    id: 'rec-105',
    title: 'Deprecated API v1 Sunset Notice',
    description:
      'Customer communication template and migration timeline for remaining v1 endpoint consumers.',
    category: 'Documentation',
    status: 'Archived',
    priority: 'Low',
    createdDate: '2026-12-05',
  },
];

const SAMPLE_AUDIT_LOGS = [
  {
    id: 'audit-201',
    userName: 'Ananya Sharma',
    userRole: 'Admin',
    action: 'Create',
    resourceName: 'Enterprise SSO Provisioning Guide',
    timestamp: '2026-12-30T14:22:00Z',
    status: 'Success',
  },
  {
    id: 'audit-202',
    userName: 'Marcus Chen',
    userRole: 'Admin',
    action: 'Update',
    resourceName: 'Tenant Theme Palette Rollout',
    timestamp: '2026-12-30T12:45:00Z',
    status: 'Success',
  },
  {
    id: 'audit-203',
    userName: 'Priya Nair',
    userRole: 'Member',
    action: 'Login',
    resourceName: 'Acme Corp Workspace Portal',
    timestamp: '2026-12-30T10:15:00Z',
    status: 'Success',
  },
  {
    id: 'audit-204',
    userName: 'David Morales',
    userRole: 'Admin',
    action: 'Delete',
    resourceName: 'Deprecated Webhook Endpoint #4',
    timestamp: '2026-12-29T18:05:00Z',
    status: 'Pending',
  },
  {
    id: 'audit-205',
    userName: 'Elena Rostova',
    userRole: 'Member',
    action: 'Logout',
    resourceName: 'Admin Security Console',
    timestamp: '2026-12-29T16:40:00Z',
    status: 'Success',
  },
  {
    id: 'audit-206',
    userName: 'Unknown Actor',
    userRole: 'Guest',
    action: 'Login',
    resourceName: 'SSO Identity Callback',
    timestamp: '2026-12-29T08:12:00Z',
    status: 'Failed',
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
 * Multi-tenant SaaS Dashboard integrating Navbar, WorkspaceCard grid, RecordList,
 * AuditLogPanel (admin RBAC), LoadingSkeleton, EmptyState, AddItemModal, RecordForm, and SuspendedTenant.
 */
export function Dashboard({
  tenant,
  user,
  userRole,
  onLogout,
  companyName,
  logoUrl,
  tenantName,
  theme,
  primaryColor,
  isSuspended = false,
  supportEmail = 'support@tenantos.io',
  loading = false,
  initialWorkspaces = SAMPLE_WORKSPACES,
  initialRecords = SAMPLE_RECORDS,
  initialAuditLogs = SAMPLE_AUDIT_LOGS,
  className = '',
}) {
  const branding = useBranding();
  const workspacesHeadingId = useId();
  const recordsHeadingId = useId();
  const auditHeadingId = useId();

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

  const resolvedUserRole = userRole ?? user?.role ?? 'admin';
  const isAdmin = resolvedUserRole === 'admin';
  const resolvedUserName =
    (typeof user?.name === 'string' && user.name.trim()) ||
    (typeof user?.email === 'string' && user.email.split('@')[0]) ||
    'Team Member';

  const tenantSuspended =
    isSuspended ||
    String(tenant?.status || '').toLowerCase() === 'suspended';

  const [workspaces] = useState(() =>
    Array.isArray(initialWorkspaces) ? initialWorkspaces : []
  );
  const [records, setRecords] = useState(() =>
    Array.isArray(initialRecords) ? initialRecords : []
  );
  const [auditLogs] = useState(() =>
    Array.isArray(initialAuditLogs) ? initialAuditLogs : []
  );
  const [selectedWorkspaceMessage, setSelectedWorkspaceMessage] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [editingRecord, setEditingRecord] = useState(null);

  const isRecordDialogOpen = Boolean(viewingRecord || editingRecord);

  useEffect(() => {
    if (!isRecordDialogOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setViewingRecord(null);
        setEditingRecord(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isRecordDialogOpen]);

  const handleOpenWorkspace = useCallback((workspace) => {
    setSelectedWorkspaceMessage(
      `Opened workspace: ${workspace?.title || 'Untitled Workspace'}`
    );
  }, []);

  const handleCreateRecord = useCallback((newItem) => {
    const today = new Date().toISOString().slice(0, 10);
    setRecords((prev) => [
      {
        id: `rec-${Date.now()}`,
        title: newItem.name,
        description: newItem.description,
        category: newItem.category || 'Workspace',
        status: 'Active',
        priority: newItem.priority || 'Medium',
        createdDate: today,
      },
      ...prev,
    ]);
  }, []);

  const handleSaveEditedRecord = useCallback(
    (updatedValues) => {
      if (!editingRecord) return;
      setRecords((prev) =>
        prev.map((item) =>
          item.id === editingRecord.id
            ? {
                ...item,
                title: updatedValues.title,
                description: updatedValues.description,
                category: updatedValues.category,
                status: updatedValues.status,
                priority: updatedValues.priority,
              }
            : item
        )
      );
      setEditingRecord(null);
    },
    [editingRecord]
  );

  const handleDeleteRecord = useCallback((recordId) => {
    setRecords((prev) => prev.filter((item) => item.id !== recordId));
  }, []);

  if (tenantSuspended) {
    return (
      <BrandingProvider
        primaryColor={resolvedPrimaryColor}
        companyName={resolvedCompanyName}
        logoUrl={resolvedLogoUrl}
      >
        <SuspendedTenant
          companyName={resolvedCompanyName}
          supportEmail={supportEmail}
          primaryColor={resolvedPrimaryColor}
          onBackToLogin={onLogout}
        />
      </BrandingProvider>
    );
  }

  return (
    <BrandingProvider
      primaryColor={resolvedPrimaryColor}
      companyName={resolvedCompanyName}
      logoUrl={resolvedLogoUrl}
    >
      <div
        className={`dashboard ${className}`.trim()}
        style={{ '--primary-color': resolvedPrimaryColor }}
      >
        <Navbar
          companyName={resolvedCompanyName}
          logoUrl={resolvedLogoUrl}
          tenantName={resolvedTenantName}
          primaryColor={resolvedPrimaryColor}
          userEmail={user?.email || ''}
          onLogout={onLogout}
        />

        <main className="dashboard__main">
          <header className="dashboard__header">
            <div className="dashboard__heading">
              <h1 className="dashboard__title">
                Welcome back, {resolvedUserName}
              </h1>
              <p className="dashboard__subtitle">
                Manage your {resolvedTenantName} workspaces, review active records,
                and keep team initiatives moving forward.
              </p>
            </div>

            <div className="dashboard__header-actions">
              <span className="dashboard__count">
                {workspaces.length}{' '}
                {workspaces.length === 1 ? 'workspace' : 'workspaces'} &middot;{' '}
                {records.length} {records.length === 1 ? 'record' : 'records'}
              </span>
              <button
                type="button"
                className="dashboard__btn dashboard__btn--primary dashboard__action-button"
                onClick={() => setIsAddModalOpen(true)}
              >
                <svg
                  className="dashboard__icon"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  focusable="false"
                >
                  <path d="M12 5v14" />
                  <path d="M5 12h14" />
                </svg>
                <span>New Record</span>
              </button>
            </div>
          </header>

          {selectedWorkspaceMessage ? (
            <p className="dashboard__page-info" role="status" aria-live="polite">
              {selectedWorkspaceMessage}
            </p>
          ) : null}

          <section
            className="dashboard__section"
            aria-labelledby={workspacesHeadingId}
          >
            <h2 id={workspacesHeadingId} className="dashboard__section-title">
              Your Workspaces
            </h2>

            {loading ? (
              <LoadingSkeleton
                count={3}
                primaryColor={resolvedPrimaryColor}
                label="Loading workspaces..."
              />
            ) : workspaces.length === 0 ? (
              <EmptyState
                title="No Workspaces Yet"
                description="Get started by creating a workspace to organize projects, records, and team permissions."
                actionLabel="Create Workspace"
                onAction={() => setIsAddModalOpen(true)}
                primaryColor={resolvedPrimaryColor}
              />
            ) : (
              <div className="dashboard__grid">
                {workspaces.map((workspace) => (
                  <WorkspaceCard
                    key={workspace.id}
                    title={workspace.title}
                    description={workspace.description}
                    status={workspace.status}
                    itemCount={workspace.itemCount}
                    lastUpdated={workspace.lastUpdated}
                    primaryColor={resolvedPrimaryColor}
                    onOpen={() => handleOpenWorkspace(workspace)}
                  />
                ))}
              </div>
            )}
          </section>

          <div className="dashboard-spacer-md" aria-hidden="true" />

          <section
            className="dashboard__section"
            aria-labelledby={recordsHeadingId}
          >
            <h2 id={recordsHeadingId} className="dashboard__section-title">
              Recent Records
            </h2>

            <RecordList
              records={records}
              loading={loading}
              userRole={resolvedUserRole}
              primaryColor={resolvedPrimaryColor}
              onView={(record) => setViewingRecord(record)}
              onEdit={(record) => setEditingRecord(record)}
              onDelete={handleDeleteRecord}
              onCreate={() => setIsAddModalOpen(true)}
            />
          </section>

          {isAdmin ? (
            <>
              <div className="dashboard-spacer-md" aria-hidden="true" />

              <section
                className="dashboard__section"
                aria-labelledby={auditHeadingId}
              >
                <h2 id={auditHeadingId} className="dashboard__section-title">
                  Recent Audit Activity
                </h2>

                <AuditLogPanel
                  logs={auditLogs}
                  loading={loading}
                  primaryColor={resolvedPrimaryColor}
                />
              </section>
            </>
          ) : null}
        </main>

        <AddItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleCreateRecord}
          primaryColor={resolvedPrimaryColor}
        />

        {viewingRecord ? (
          <div
            className="dashboard__modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dashboard-record-view-title"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setViewingRecord(null);
              }
            }}
          >
            <div className="dashboard__modal">
              <div className="dashboard__modal-header">
                <h2 id="dashboard-record-view-title">{viewingRecord.title}</h2>
                <button
                  type="button"
                  className="dashboard__btn dashboard__btn--secondary dashboard__secondary-button"
                  onClick={() => setViewingRecord(null)}
                >
                  Close
                </button>
              </div>
              <p className="dashboard__subtitle">{viewingRecord.description}</p>
              <div className="dashboard-spacer-sm" aria-hidden="true" />
              <div className="badge-group">
                <span
                  className={`status-badge status-badge--${String(
                    viewingRecord.status || 'active'
                  )
                    .trim()
                    .toLowerCase()} badge--sm`}
                >
                  <span className="status-badge__dot" aria-hidden="true" />
                  <span>{viewingRecord.status}</span>
                </span>
                <span
                  className={`priority-tag priority-tag--${String(
                    viewingRecord.priority || 'medium'
                  )
                    .trim()
                    .toLowerCase()} badge--sm`}
                >
                  <span className="priority-tag__dot" aria-hidden="true" />
                  <span>{viewingRecord.priority} Priority</span>
                </span>
                <span className="dashboard__count">
                  {viewingRecord.category}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {editingRecord ? (
          <div
            className="dashboard__modal-backdrop"
            role="dialog"
            aria-modal="true"
            aria-label="Edit Record"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setEditingRecord(null);
              }
            }}
          >
            <RecordForm
              initialData={editingRecord}
              isEditing={true}
              primaryColor={resolvedPrimaryColor}
              onSubmit={handleSaveEditedRecord}
              onCancel={() => setEditingRecord(null)}
            />
          </div>
        ) : null}
      </div>
    </BrandingProvider>
  );
}

export default Dashboard;
