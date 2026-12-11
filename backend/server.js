require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// Test route to check if server is alive
app.get('/health', (req, res) => {
    res.status(200).json({ status: 'ok', service: 'TenantOS API' });
});

// Turn on the server on port 5000
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`TenantOS Server running on port ${PORT}`);
});