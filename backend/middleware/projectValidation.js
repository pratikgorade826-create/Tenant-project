const VALID_PRIORITIES = ['low', 'medium', 'high'];
const VALID_STATUSES = ['todo', 'in-progress', 'done'];

const validateProjectPayload = (requireTitle) => (req, res, next) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { title, description, priority, status } = body;

    if (requireTitle || title !== undefined) {
        if (typeof title !== 'string' || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: 'Project title must be a non-empty string'
            });
        }
        body.title = title.trim();
    }

    if (description !== undefined) {
        if (typeof description !== 'string') {
            return res.status(400).json({
                success: false,
                message: 'Project description must be a string'
            });
        }
        body.description = description.trim();
    } else if (requireTitle) {
        body.description = '';
    }

    if (priority !== undefined && !VALID_PRIORITIES.includes(priority)) {
        return res.status(400).json({
            success: false,
            message: `Invalid priority. Allowed values: ${VALID_PRIORITIES.join(', ')}`
        });
    }

    if (status !== undefined && !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
            success: false,
            message: `Invalid status. Allowed values: ${VALID_STATUSES.join(', ')}`
        });
    }

    req.body = body;
    return next();
};

exports.validateCreateProject = validateProjectPayload(true);
exports.validateUpdateProject = validateProjectPayload(false);
