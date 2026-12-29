const express = require('express');
const router = express.Router();

const { tenantDbChain } = require('../middleware/tenantGuard');
const { register, login } = require('../controllers/authController');

router.post('/register', tenantDbChain, register);
router.post('/login', tenantDbChain, login);

module.exports = router;
