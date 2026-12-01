import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import type { Server } from 'node:http';

const frontendUrl = 'https://frontend.example.test';
process.env.FRONTEND_URL = frontendUrl;

const server: Promise<Server> = import('./app').then(({ default: app }) => new Promise((resolve, reject) => {
  const listeningServer = app.listen(0, '127.0.0.1', () => resolve(listeningServer));
  listeningServer.once('error', reject);
}));
const baseUrl = server.then((listeningServer) => {
  const address = listeningServer.address();
  if (!address || typeof address === 'string') {
    throw new Error('The test server did not bind to a TCP port.');
  }
  return `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    void server.then((listeningServer) => {
      listeningServer.close((error) => error ? reject(error) : resolve());
    }, reject);
  });
});

test('GET / redirects to the configured frontend URL with HTTP 302', async () => {
  const response = await fetch(await baseUrl, { redirect: 'manual' });
  assert.equal(response.status, 302);
  assert.equal(response.headers.get('location'), frontendUrl);
});

test('GET /api/health stays on the backend and returns JSON', async () => {
  const response = await fetch(`${await baseUrl}/api/health`, { redirect: 'manual' });
  assert.ok(response.status === 200 || response.status === 503);
  assert.match(response.headers.get('content-type') || '', /application\/json/);
  assert.equal(response.headers.get('location'), null);
});

test('GET /login serves the frontend application for SPA refreshes', async () => {
  const response = await fetch(`${await baseUrl}/login`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /text\/html/);
  assert.match(await response.text(), /<div id="root"><\/div>/);
});

test('Unknown API routes return JSON instead of the frontend application', async () => {
  const response = await fetch(`${await baseUrl}/api/not-a-route`);
  assert.match(response.headers.get('content-type') || '', /application\/json/);
  const body = await response.json() as { message?: unknown };
  assert.equal(typeof body.message, 'string');
});

test('GET /health returns the requested health response', async () => {
  const response = await fetch(`${await baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    status: 'success',
    message: 'Calculator backend is running',
  });
});

test('CORS allows the deployed Vercel frontend origin', async () => {
  const response = await fetch(`${await baseUrl}/health`, {
    headers: { Origin: frontendUrl },
  });
  assert.equal(response.headers.get('access-control-allow-origin'), frontendUrl);
});

test('CORS allows browser preflight requests from the deployed frontend', async () => {
  const response = await fetch(`${await baseUrl}/api/groups`, {
    method: 'OPTIONS',
    headers: {
      Origin: frontendUrl,
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'authorization,content-type',
    },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), frontendUrl);
});
