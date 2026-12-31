import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import dns from 'node:dns';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');

test('side-by-side subdomain session isolation between company-a and company-b', async () => {
    const originalLookup = dns.lookup;
    dns.lookup = (hostname, options, cb) => {
        if (typeof options === 'function') {
            cb = options;
            options = {};
        }
        if (typeof hostname === 'string' && hostname.endsWith('.localhost')) {
            if (options && options.all) {
                return cb(null, [{ address: '127.0.0.1', family: 4 }]);
            }
            return cb(null, '127.0.0.1', 4);
        }
        return originalLookup.call(dns, hostname, options, cb);
    };

    const requests = [];
    const server = http.createServer((req, res) => {
        req.resume();
        req.on('end', () => {
            const sub = (req.headers.host || '').split('.')[0];
            requests.push({
                method: req.method,
                url: req.url,
                host: req.headers.host,
                authorization: req.headers.authorization,
            });
            res.writeHead(200, { 'Content-Type': 'application/json' });
            if (req.url === '/api/auth/login') {
                res.end(JSON.stringify({
                    success: true,
                    token: `jwt-${sub}`,
                    user: { email: `user@${sub}.com` },
                    tenant: { subdomain: sub },
                }));
                return;
            }
            res.end(JSON.stringify({
                success: true,
                user: { email: `user@${sub}.com` },
                tenant: { subdomain: sub },
            }));
        });
    });

    await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
    const port = server.address().port;

    const store = new Map();
    const prevLocalStorage = globalThis.localStorage;
    const prevWindow = globalThis.window;
    globalThis.localStorage = {
        getItem: (k) => (store.has(k) ? store.get(k) : null),
        setItem: (k, v) => store.set(k, String(v)),
        removeItem: (k) => store.delete(k),
        clear: () => store.clear(),
    };
    globalThis.window = {
        location: {
            protocol: 'http:',
            hostname: 'localhost',
            pathname: '/login',
            assign: () => {},
        },
    };

    const vite = await createServer({
        root: frontendRoot,
        cacheDir: path.join(os.tmpdir(), 'tenantos-vite-session-test'),
        configFile: false,
        plugins: [react()],
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { middlewareMode: true },
        appType: 'custom',
        logLevel: 'silent',
    });

    try {
        const {
            getTokenKey,
            getStoredToken,
            createAuthClient,
            loginUser,
            logoutUser,
        } = await vite.ssrLoadModule('/src/services/authService.js');

        // 1. Distinct token keys for company-a and company-b
        assert.equal(getTokenKey('company-a'), 'tenantos_token_company-a');
        assert.equal(getTokenKey('company-b'), 'tenantos_token_company-b');

        // 2. Override baseURL port to ephemeral test server port while preserving *.localhost hostnames
        const clientA = createAuthClient('company-a');
        const clientB = createAuthClient('company-b');
        clientA.defaults.baseURL = `http://company-a.localhost:${port}/api`;
        clientB.defaults.baseURL = `http://company-b.localhost:${port}/api`;

        // Login both tenants independently
        await clientA.post('/auth/login', { email: 'a@abc.com', password: 'Password123' }).then((r) => {
            store.set(getTokenKey('company-a'), r.data.token);
        });
        await clientB.post('/auth/login', { email: 'b@xyz.com', password: 'Password123' }).then((r) => {
            store.set(getTokenKey('company-b'), r.data.token);
        });

        assert.equal(getStoredToken('company-a'), 'jwt-company-a');
        assert.equal(getStoredToken('company-b'), 'jwt-company-b');

        // 3. Each client attaches only its own Bearer token
        await clientA.get('/tenant/session');
        await clientB.get('/tenant/session');
        assert.equal(requests.at(-2).authorization, 'Bearer jwt-company-a');
        assert.equal(requests.at(-1).authorization, 'Bearer jwt-company-b');

        // 4. Logging out of company-a does not clear company-b's token
        logoutUser('company-a');
        assert.equal(getStoredToken('company-a'), null);
        assert.equal(getStoredToken('company-b'), 'jwt-company-b');

        void loginUser;
    } finally {
        dns.lookup = originalLookup;
        globalThis.localStorage = prevLocalStorage;
        globalThis.window = prevWindow;
        await vite.close();
        await new Promise((resolve) => server.close(resolve));
    }
});
