const express = require('express');
const router = express.Router();

const { tenantDbChain } = require('../middleware/tenantGuard');
const { login } = require('../controllers/authController');

router.post('/login', tenantDbChain, login);

module.exports = router;
