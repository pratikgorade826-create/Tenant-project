const express = require('express');
const router = express.Router();

const {
    createTenant,
    getAllTenants,
    updateTenantStatus
} = require('../controllers/tenantController');

router.post('/', createTenant);
router.get('/', getAllTenants);
router.patch('/:id/status', updateTenantStatus);

module.exports = router;