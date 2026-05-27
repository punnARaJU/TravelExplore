const { createApp } = require('../src/app');

async function request(server, path, options = {}) {
  const port = server.address().port;
  const response = await fetch(`http://127.0.0.1:${port}${path}`, options);
  const body = await response.json();
  return { response, body };
}

async function run() {
  const server = createApp().listen(0);

  try {
    const health = await request(server, '/health');
    if (health.response.status !== 200 || health.body.status !== 'ok') {
      throw new Error('Health check failed');
    }

    const apiIndex = await request(server, '/api/v1');
    if (apiIndex.response.status !== 200 || !Array.isArray(apiIndex.body.modules)) {
      throw new Error('API index check failed');
    }

    const invalidUser = await request(server, '/api/v1/users/not-a-valid-id');
    if (invalidUser.response.status !== 400 || invalidUser.body.error.code !== 'INVALID_USER_ID') {
      throw new Error('User route validation check failed');
    }

    const login = await request(server, '/api/v1/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'missing@example.com', password: 'password123' }),
    });
    if (login.response.status === 404 || !login.body.error?.code) {
      throw new Error('Auth login route check failed');
    }

    console.log('Backend smoke tests passed');
  } finally {
    server.close();
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
