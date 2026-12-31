import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendRoot = path.resolve(__dirname, '..');

test('unauthenticated users are redirected from protected dashboard route', async () => {
    const vite = await createServer({
        root: frontendRoot,
        cacheDir: path.join(os.tmpdir(), 'tenantos-vite-protected-test'),
        configFile: false,
        plugins: [react()],
        optimizeDeps: { noDiscovery: true, include: [] },
        server: { middlewareMode: true },
        appType: 'custom',
        logLevel: 'silent',
    });

    try {
        const React = require(path.join(frontendRoot, 'node_modules/react'));
        const { renderToStaticMarkup } = require(path.join(frontendRoot, 'node_modules/react-dom/server'));
        const { MemoryRouter, Routes, Route } = require(path.join(frontendRoot, 'node_modules/react-router-dom'));

        const ProtectedRoute = (await vite.ssrLoadModule('/src/components/ProtectedRoute.jsx')).default;
        const Loading = (await vite.ssrLoadModule('/src/components/Loading.jsx')).default;

        // 1. Loading fallback message renders
        const loadingHtml = renderToStaticMarkup(
            React.createElement(Loading, { message: 'Verifying workspace session...' })
        );
        assert.match(loadingHtml, /Verifying workspace session\.\.\./);

        // 2. Unauthenticated user hitting /dashboard is redirected away from Dashboard
        const html = renderToStaticMarkup(
            React.createElement(
                MemoryRouter,
                { initialEntries: ['/dashboard'] },
                React.createElement(
                    Routes,
                    null,
                    React.createElement(Route, {
                        path: '/login',
                        element: React.createElement('div', null, 'LOGIN_PAGE'),
                    }),
                    React.createElement(Route, {
                        path: '/dashboard',
                        element: React.createElement(
                            ProtectedRoute,
                            null,
                            React.createElement('div', null, 'PROTECTED_DASHBOARD')
                        ),
                    })
                )
            )
        );

        assert.doesNotMatch(html, /PROTECTED_DASHBOARD/);
    } finally {
        await vite.close();
    }
});
