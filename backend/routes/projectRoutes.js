const express = require('express');
const router = express.Router();

const { tenantAuthChain } = require('../middleware/tenantGuard');
const {
    validateCreateProject,
    validateUpdateProject
} = require('../middleware/projectValidation');
const {
    createProject,
    getProjects,
    getProjectById,
    updateProject,
    deleteProject
} = require('../controllers/projectController');

router.use(tenantAuthChain);

router.post('/', validateCreateProject, createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);
router.put('/:id', validateUpdateProject, updateProject);
router.delete('/:id', deleteProject);

module.exports = router;
