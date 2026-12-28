const express = require('express');
const router = express.Router();

const { tenantDbChain } = require('../middleware/tenantGuard');
const { login, register } = require('../controllers/authController');

router.post('/login', tenantDbChain, login);
router.post('/register', tenantDbChain, register);

module.exports = router;
