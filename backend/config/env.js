const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

const BACKEND_ROOT = path.resolve(__dirname, '..');
const BACKEND_ENV_PATH = path.join(BACKEND_ROOT, '.env');
const DEFAULT_MONGO_URI = 'mongodb://127.0.0.1:27017/tenantos_master';
const DEFAULT_MONGO_BASE_URI = 'mongodb://127.0.0.1:27017';
const PLACEHOLDER_JWT_SECRET = 'replace_with_a_strong_random_secret';

let envLoaded = false;

const loadBackendEnv = () => {
    if (!envLoaded && fs.existsSync(BACKEND_ENV_PATH)) {
        dotenv.config({ path: BACKEND_ENV_PATH, quiet: true });
    }
    envLoaded = true;
};

const getMongoUri = () => {
    loadBackendEnv();
    return process.env.MONGO_URI?.trim() || DEFAULT_MONGO_URI;
};

const buildTenantMongoUri = (dbName) => {
    if (!dbName || typeof dbName !== 'string' || !dbName.trim()) {
        throw new Error('Tenant dbName is required');
    }

    const cleanDbName = dbName.trim();
    const explicitBase = process.env.MONGO_BASE_URI?.trim();
    if (explicitBase) {
        return `${explicitBase.replace(/\/+$/, '')}/${cleanDbName}`;
    }

    const mongoUri = getMongoUri();
    const queryIndex = mongoUri.indexOf('?');
    const uriWithoutQuery = queryIndex >= 0 ? mongoUri.slice(0, queryIndex) : mongoUri;
    const queryPart = queryIndex >= 0 ? mongoUri.slice(queryIndex) : '';

    const schemeEnd = uriWithoutQuery.indexOf('://');
    if (schemeEnd !== -1) {
        const pathStart = uriWithoutQuery.indexOf('/', schemeEnd + 3);
        const base = pathStart !== -1 ? uriWithoutQuery.slice(0, pathStart) : uriWithoutQuery;
        return `${base}/${cleanDbName}${queryPart}`;
    }

    return `${DEFAULT_MONGO_BASE_URI}/${cleanDbName}`;
};

const getAllowedOrigins = () => {
    loadBackendEnv();
    const rawValues = [process.env.FRONTEND_ORIGIN, process.env.CORS_ORIGINS]
        .filter((val) => typeof val === 'string' && val.trim());

    const origins = new Set();
    for (const raw of rawValues) {
        for (const item of raw.split(',')) {
            const trimmed = item.trim().replace(/\/+$/, '');
            if (trimmed) {
                origins.add(trimmed);
            }
        }
    }
    return origins;
};

const validateBackendEnv = ({ requireJwtSecret = true } = {}) => {
    loadBackendEnv();

    const mongoUri = getMongoUri();
    if (!/^mongodb(\+srv)?:\/\//i.test(mongoUri)) {
        throw new Error(
            `Invalid MONGO_URI "${mongoUri}". Expected a mongodb:// or mongodb+srv:// connection string in backend/.env.`
        );
    }

    const jwtSecret = process.env.JWT_SECRET?.trim() || '';
    if (requireJwtSecret && (!jwtSecret || jwtSecret === PLACEHOLDER_JWT_SECRET)) {
        const hasEnvFile = fs.existsSync(BACKEND_ENV_PATH);
        const setupHint = hasEnvFile
            ? 'Set a strong, non-placeholder JWT_SECRET inside backend/.env.'
            : 'Copy backend/.env.example to backend/.env and set a strong JWT_SECRET.';
        throw new Error(`Missing or insecure JWT_SECRET. ${setupHint}`);
    }

    return {
        port: Number(process.env.PORT) || 5000,
        mongoUri,
        allowedOrigins: getAllowedOrigins()
    };
};

module.exports = {
    BACKEND_ENV_PATH,
    DEFAULT_MONGO_URI,
    DEFAULT_MONGO_BASE_URI,
    PLACEHOLDER_JWT_SECRET,
    loadBackendEnv,
    getMongoUri,
    buildTenantMongoUri,
    getAllowedOrigins,
    validateBackendEnv
};
