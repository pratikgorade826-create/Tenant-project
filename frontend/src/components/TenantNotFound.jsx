const NOT_FOUND_ERROR = {
    title: '404 — Workspace Not Found',
    description: 'No company is registered under this subdomain.'
};

const ERROR_MESSAGES = {
    403: {
        title: '403 — Workspace Suspended',
        description: 'This company workspace has been suspended. Please contact your administrator.'
    },
    404: NOT_FOUND_ERROR,
    408: {
        title: '408 — Request Timeout',
        description: 'The workspace configuration request timed out. Please try again.'
    },
    500: {
        title: '500 — Server Error',
        description: 'Something went wrong while loading this workspace. Please try again later.'
    },
    503: {
        title: '503 — Service Unavailable',
        description: 'Unable to reach the workspace server. Please check your connection and try again.'
    }
};

function getErrorContent(status) {
    if (status == null) {
        return NOT_FOUND_ERROR;
    }

    if (ERROR_MESSAGES[status]) {
        return ERROR_MESSAGES[status];
    }

    const title = typeof status === 'number'
        ? `${status} — Unable to Load Workspace`
        : 'Unable to Load Workspace';

    return {
        title,
        description: 'Unable to load workspace configuration. Please try again later.'
    };
}

export default function TenantNotFound({ status = 404 }) {
    const { title, description } = getErrorContent(status);

    return (
        <div className="status-screen">
            <h1>{title}</h1>
            <p>{description}</p>
        </div>
    );
}
