import assert from 'node:assert/strict';
import { after, test } from 'node:test';
import app from './app';

const server = app.listen(0, '127.0.0.1');
const baseUrl = new Promise<string>((resolve, reject) => {
  server.once('listening', () => {
    const address = server.address();
    if (!address || typeof address === 'string') {
      reject(new Error('The test server did not bind to a TCP port.'));
      return;
    }
    resolve(`http://127.0.0.1:${address.port}`);
  });
  server.once('error', reject);
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  });
});

test('GET / returns the API welcome message', async () => {
  const response = await fetch(await baseUrl);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { message: 'Calculator API is running' });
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
  const response = await fetch(await baseUrl, {
    headers: { Origin: 'https://calculator-topaz-mu-52.vercel.app' },
  });
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://calculator-topaz-mu-52.vercel.app');
});

test('CORS allows browser preflight requests from the deployed frontend', async () => {
  const response = await fetch(`${await baseUrl}/api/groups`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://calculator-topaz-mu-52.vercel.app',
      'Access-Control-Request-Method': 'GET',
      'Access-Control-Request-Headers': 'authorization,content-type',
    },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), 'https://calculator-topaz-mu-52.vercel.app');
});
