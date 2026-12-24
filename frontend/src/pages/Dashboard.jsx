import { useCallback, useEffect, useState } from 'react';
import Navbar from '../components/Navbar';
import WorkspaceCard from '../components/WorkspaceCard';
import AddItemModal from '../components/AddItemModal';
import LoadingSkeleton from '../components/LoadingSkeleton';
import EmptyState from '../components/EmptyState';
import { BrandingProvider, useBranding } from '../context/BrandingContext';
import { useItems } from '../hooks/useItems';
import {
  fetchAdminTenants,
  createAdminTenant,
  updateAdminTenantStatus,
} from '../services/adminTenantService';
import '../styles/statusBadge.css';
import './dashboard.css';

const DEFAULT_PRIMARY_COLOR = '#2563eb';
const THEME_PRESETS = {
  blue: '#2563eb',
  green: '#15803d',
};

const PROJECT_STATUS_OPTIONS = ['todo', 'in-progress', 'done'];
const PROJECT_PRIORITY_OPTIONS = ['low', 'medium', 'high'];

const STATUS_DISPLAY_MAP = {
  todo: 'Pending',
  'in-progress': 'Active',
  done: 'Completed',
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

function getProjectId(project) {
  return project?._id ?? project?.id;
}

/**
 * Multi-tenant SaaS Dashboard wired to /api/projects and /api/admin/tenants.
 */
export function Dashboard({
  tenant,
  user,
  onLogout,
  companyName,
  logoUrl,
  tenantName,
  theme,
  primaryColor,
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

  const {
    items: projects,
    pagination,
    loading: projectsLoading,
    error: projectsError,
    fetchItems,
    getProjectDetails,
    addItem,
    editItem,
    removeItem,
  } = useItems();

  const [activeTab, setActiveTab] = useState('projects');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const [selectedProject, setSelectedProject] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    status: 'todo',
    priority: 'medium',
  });
  const [detailSaving, setDetailSaving] = useState(false);
  const [detailError, setDetailError] = useState('');

  // Tenant Administration state
  const [adminTenants, setAdminTenants] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminError, setAdminError] = useState('');
  const [adminStatusFilter, setAdminStatusFilter] = useState('all');
  const [adminSearch, setAdminSearch] = useState('');
  const [newTenantForm, setNewTenantForm] = useState({
    tenantId: '',
    companyName: '',
    subdomain: '',
    dbName: '',
    primaryColor: '#2563eb',
  });
  const [creatingTenant, setCreatingTenant] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCurrentPage(1);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadProjects = useCallback(() => {
    fetchItems({
      search: debouncedSearch,
      status: statusFilter,
      priority: priorityFilter,
      page: currentPage,
      limit: 6,
    });
  }, [fetchItems, debouncedSearch, statusFilter, priorityFilter, currentPage]);

  useEffect(() => {
    if (activeTab === 'projects') {
      loadProjects();
    }
  }, [activeTab, loadProjects]);

  const loadAdminTenants = useCallback(async () => {
    setAdminLoading(true);
    setAdminError('');
    try {
      const list = await fetchAdminTenants({
        status: adminStatusFilter,
        search: adminSearch,
      });
      setAdminTenants(list);
    } catch (err) {
      setAdminError(
        err?.response?.data?.message || err?.message || 'Failed to load tenants.'
      );
    } finally {
      setAdminLoading(false);
    }
  }, [adminStatusFilter, adminSearch]);

  useEffect(() => {
    if (activeTab !== 'admin') return;
    let active = true;

    fetchAdminTenants({
      status: adminStatusFilter,
      search: adminSearch,
    })
      .then((list) => {
        if (active) {
          setAdminTenants(list);
          setAdminError('');
        }
      })
      .catch((err) => {
        if (active) {
          setAdminError(
            err?.response?.data?.message || err?.message || 'Failed to load tenants.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setAdminLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [activeTab, adminStatusFilter, adminSearch]);

  const handleCreateProject = async (modalPayload) => {
    const created = await addItem({
      title: modalPayload.name,
      description: modalPayload.description,
      status: 'todo',
      priority: (modalPayload.priority || 'Medium').toLowerCase(),
    });
    if (created) {
      loadProjects();
    }
  };

  const handleOpenProjectDetails = async (project) => {
    const id = getProjectId(project);
    setDetailError('');
    const detailed = (await getProjectDetails(id)) || project;
    setSelectedProject(detailed);
    setEditForm({
      title: detailed.title || '',
      description: detailed.description || '',
      status: detailed.status || 'todo',
      priority: detailed.priority || 'medium',
    });
  };

  const handleSaveProject = async (event) => {
    event.preventDefault();
    if (!selectedProject) return;
    if (!editForm.title.trim()) {
      setDetailError('Project title cannot be empty.');
      return;
    }

    setDetailSaving(true);
    setDetailError('');
    const updated = await editItem(getProjectId(selectedProject), {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      status: editForm.status,
      priority: editForm.priority,
    });
    setDetailSaving(false);

    if (updated) {
      setSelectedProject(null);
      loadProjects();
    } else {
      setDetailError('Failed to update project.');
    }
  };

  const handleDeleteProject = async () => {
    if (!selectedProject) return;
    setDetailSaving(true);
    const removed = await removeItem(getProjectId(selectedProject));
    setDetailSaving(false);
    if (removed) {
      setSelectedProject(null);
      loadProjects();
    }
  };

  const handleCreateTenant = async (event) => {
    event.preventDefault();
    setAdminError('');
    setCreatingTenant(true);
    try {
      await createAdminTenant({
        tenantId: newTenantForm.tenantId.trim(),
        companyName: newTenantForm.companyName.trim(),
        subdomain: newTenantForm.subdomain.trim().toLowerCase(),
        dbName: newTenantForm.dbName.trim(),
        branding: {
          primaryColor: newTenantForm.primaryColor.trim() || '#2563eb',
          logo: '',
        },
      });
      setNewTenantForm({
        tenantId: '',
        companyName: '',
        subdomain: '',
        dbName: '',
        primaryColor: '#2563eb',
      });
      await loadAdminTenants();
    } catch (err) {
      setAdminError(
        err?.response?.data?.message || err?.message || 'Failed to create tenant.'
      );
    } finally {
      setCreatingTenant(false);
    }
  };

  const handleToggleTenantStatus = async (targetTenant) => {
    const nextStatus = targetTenant.status === 'active' ? 'suspended' : 'active';
    setAdminError('');
    try {
      await updateAdminTenantStatus(targetTenant._id, nextStatus);
      await loadAdminTenants();
    } catch (err) {
      setAdminError(
        err?.response?.data?.message || err?.message || 'Failed to update tenant status.'
      );
    }
  };

  const totalPages = pagination.totalPages || 1;

  return (
    <BrandingProvider
      theme={theme}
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
                {activeTab === 'admin' ? 'Tenant Administration' : 'Workspace Dashboard'}
              </h1>
              <p className="dashboard__subtitle">
                {activeTab === 'admin'
                  ? 'Register new companies and manage active or suspended tenant workspaces.'
                  : 'Manage isolated tenant projects, search records, and track status and priority.'}
              </p>
            </div>

            <div className="dashboard__header-actions">
              <div className="dashboard__tabs" role="tablist" aria-label="Dashboard views">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'projects'}
                  className={`dashboard__tab ${
                    activeTab === 'projects' ? 'dashboard__tab--active' : ''
                  }`.trim()}
                  onClick={() => setActiveTab('projects')}
                >
                  Projects ({pagination.total})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'admin'}
                  className={`dashboard__tab ${
                    activeTab === 'admin' ? 'dashboard__tab--active' : ''
                  }`.trim()}
                  onClick={() => {
                    setAdminLoading(true);
                    setActiveTab('admin');
                  }}
                >
                  Tenant Admin
                </button>
              </div>

              {activeTab === 'projects' && (
                <button
                  type="button"
                  className="dashboard__action-button"
                  onClick={() => setIsAddModalOpen(true)}
                >
                  + New Project
                </button>
              )}
            </div>
          </header>

          {activeTab === 'projects' ? (
            <section
              className="dashboard__section"
              aria-labelledby="dashboard-projects-heading"
            >
              <div className="dashboard__toolbar">
                <input
                  type="search"
                  className="dashboard__search"
                  placeholder="Search projects by title..."
                  aria-label="Search projects by title"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                />

                <select
                  className="dashboard__select"
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">All Statuses</option>
                  {PROJECT_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <select
                  className="dashboard__select"
                  aria-label="Filter by priority"
                  value={priorityFilter}
                  onChange={(e) => {
                    setPriorityFilter(e.target.value);
                    setCurrentPage(1);
                  }}
                >
                  <option value="all">All Priorities</option>
                  {PROJECT_PRIORITY_OPTIONS.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority}
                    </option>
                  ))}
                </select>
              </div>

              {projectsError && (
                <p className="dashboard__error" role="alert">
                  {projectsError}
                </p>
              )}

              <h2
                id="dashboard-projects-heading"
                className="dashboard__section-title"
              >
                Projects ({pagination.total})
              </h2>

              {projectsLoading ? (
                <LoadingSkeleton count={3} label="Loading projects..." />
              ) : projects.length === 0 ? (
                <EmptyState
                  title="No Projects Found"
                  description="Create your first project or adjust your search and filter criteria."
                  actionLabel="Create Project"
                  onAction={() => setIsAddModalOpen(true)}
                />
              ) : (
                <>
                  <div className="dashboard__grid">
                    {projects.map((project) => (
                      <WorkspaceCard
                        key={getProjectId(project)}
                        title={project.title}
                        description={
                          project.description ||
                          `Priority: ${project.priority || 'medium'} • Status: ${
                            project.status || 'todo'
                          }`
                        }
                        status={STATUS_DISPLAY_MAP[project.status] || 'Active'}
                        itemCount={project.priority === 'high' ? 3 : project.priority === 'medium' ? 2 : 1}
                        lastUpdated={project.updatedAt || project.createdAt || ''}
                        primaryColor={resolvedPrimaryColor}
                        onOpen={() => handleOpenProjectDetails(project)}
                      />
                    ))}
                  </div>

                  <div className="dashboard__pagination">
                    <button
                      type="button"
                      className="dashboard__page-btn"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </button>
                    <span className="dashboard__page-info">
                      Page {pagination.page} of {totalPages} ({pagination.total} total)
                    </span>
                    <button
                      type="button"
                      className="dashboard__page-btn"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((p) => p + 1)}
                    >
                      Next
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : (
            <section className="dashboard__section" aria-label="Tenant administration">
              {adminError && (
                <p className="dashboard__error" role="alert">
                  {adminError}
                </p>
              )}

              <form className="dashboard__admin-form" onSubmit={handleCreateTenant}>
                <h2 className="dashboard__section-title">Register New Tenant</h2>
                <div className="dashboard__admin-grid">
                  <input
                    type="text"
                    required
                    placeholder="Tenant ID (e.g. T003)"
                    value={newTenantForm.tenantId}
                    onChange={(e) =>
                      setNewTenantForm((p) => ({ ...p, tenantId: e.target.value }))
                    }
                    className="dashboard__input"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Company Name"
                    value={newTenantForm.companyName}
                    onChange={(e) =>
                      setNewTenantForm((p) => ({ ...p, companyName: e.target.value }))
                    }
                    className="dashboard__input"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Subdomain (e.g. company-c)"
                    value={newTenantForm.subdomain}
                    onChange={(e) =>
                      setNewTenantForm((p) => ({ ...p, subdomain: e.target.value }))
                    }
                    className="dashboard__input"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Database Name (e.g. tenant_c_db)"
                    value={newTenantForm.dbName}
                    onChange={(e) =>
                      setNewTenantForm((p) => ({ ...p, dbName: e.target.value }))
                    }
                    className="dashboard__input"
                  />
                  <input
                    type="text"
                    placeholder="Primary Color (#2563eb)"
                    value={newTenantForm.primaryColor}
                    onChange={(e) =>
                      setNewTenantForm((p) => ({ ...p, primaryColor: e.target.value }))
                    }
                    className="dashboard__input"
                  />
                  <button
                    type="submit"
                    disabled={creatingTenant}
                    className="dashboard__action-button"
                  >
                    {creatingTenant ? 'Creating...' : 'Create Tenant'}
                  </button>
                </div>
              </form>

              <div className="dashboard__toolbar">
                <input
                  type="search"
                  className="dashboard__search"
                  placeholder="Search tenants by company or subdomain..."
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                />
                <select
                  className="dashboard__select"
                  value={adminStatusFilter}
                  onChange={(e) => setAdminStatusFilter(e.target.value)}
                >
                  <option value="all">All Statuses</option>
                  <option value="active">active</option>
                  <option value="suspended">suspended</option>
                </select>
              </div>

              {adminLoading ? (
                <LoadingSkeleton count={2} label="Loading tenants..." />
              ) : (
                <div className="dashboard__tenant-list">
                  {adminTenants.map((item) => (
                    <article key={item._id} className="dashboard__tenant-row">
                      <div>
                        <strong>{item.companyName}</strong> ({item.tenantId})
                        <div className="dashboard__tenant-meta">
                          Subdomain: <code>{item.subdomain}</code> • DB: <code>{item.dbName}</code>
                        </div>
                      </div>
                      <div className="dashboard__tenant-actions">
                        <span
                          className={`status-badge status-badge--${
                            item.status === 'suspended' ? 'suspended' : 'active'
                          }`}
                        >
                          {item.status}
                        </span>
                        <button
                          type="button"
                          className="dashboard__page-btn"
                          onClick={() => handleToggleTenantStatus(item)}
                        >
                          {item.status === 'active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>

        <AddItemModal
          isOpen={isAddModalOpen}
          onClose={() => setIsAddModalOpen(false)}
          onSubmit={handleCreateProject}
          primaryColor={resolvedPrimaryColor}
          title="Create New Project"
          subtitle="Projects are stored inside this tenant's isolated MongoDB database."
          submitLabel="Create Project"
          categories={['Project']}
        />

        {selectedProject && (
          <div className="dashboard__modal-backdrop" role="presentation">
            <div className="dashboard__modal" role="dialog" aria-modal="true" aria-label="Project details">
              <div className="dashboard__modal-header">
                <h2>Project Details & Edit</h2>
                <button
                  type="button"
                  className="dashboard__page-btn"
                  onClick={() => setSelectedProject(null)}
                >
                  Close
                </button>
              </div>

              <form className="dashboard__modal-form" onSubmit={handleSaveProject}>
                <label className="dashboard__field">
                  <span>Title</span>
                  <input
                    type="text"
                    className="dashboard__input"
                    value={editForm.title}
                    onChange={(e) => setEditForm((p) => ({ ...p, title: e.target.value }))}
                  />
                </label>

                <label className="dashboard__field">
                  <span>Description</span>
                  <textarea
                    rows={3}
                    className="dashboard__input"
                    value={editForm.description}
                    onChange={(e) =>
                      setEditForm((p) => ({ ...p, description: e.target.value }))
                    }
                  />
                </label>

                <div className="dashboard__modal-row">
                  <label className="dashboard__field">
                    <span>Status</span>
                    <select
                      className="dashboard__select"
                      value={editForm.status}
                      onChange={(e) => setEditForm((p) => ({ ...p, status: e.target.value }))}
                    >
                      {PROJECT_STATUS_OPTIONS.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="dashboard__field">
                    <span>Priority</span>
                    <select
                      className="dashboard__select"
                      value={editForm.priority}
                      onChange={(e) =>
                        setEditForm((p) => ({ ...p, priority: e.target.value }))
                      }
                    >
                      {PROJECT_PRIORITY_OPTIONS.map((priority) => (
                        <option key={priority} value={priority}>
                          {priority}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {detailError && (
                  <p className="dashboard__error" role="alert">
                    {detailError}
                  </p>
                )}

                <div className="dashboard__modal-actions">
                  <button
                    type="button"
                    className="dashboard__danger-btn"
                    disabled={detailSaving}
                    onClick={handleDeleteProject}
                  >
                    Delete Project
                  </button>
                  <button
                    type="submit"
                    className="dashboard__action-button"
                    disabled={detailSaving}
                  >
                    {detailSaving ? 'Saving...' : 'Save Changes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </BrandingProvider>
  );
}

export default Dashboard;
