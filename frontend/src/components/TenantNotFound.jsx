const STATUS_CONTENT = {
  403: {
    title: '403 — Workspace Suspended',
    message: 'This company workspace is currently suspended. Contact your administrator.',
  },
  404: {
    title: '404 — Workspace Not Found',
    message: 'No company is registered under this subdomain.',
  },
  500: {
    title: 'Unable to Load Workspace',
    message: 'We could not connect to the workspace service. Please try again shortly.',
  },
};

export default function TenantNotFound({ status = 404 }) {
  const content =
    status >= 500
      ? STATUS_CONTENT[500]
      : STATUS_CONTENT[status] || STATUS_CONTENT[404];

  return (
    <div className="status-screen" role="alert">
      <h1>{content.title}</h1>
      <p>{content.message}</p>
    </div>
  );
}
