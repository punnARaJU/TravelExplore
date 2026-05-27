const { createApp } = require('./src/app');
const { config } = require('./src/config/env');
const { connectDB } = require('./src/db/mongoose');

async function startServer() {
  await connectDB();

  const app = createApp();

  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server', error);
  process.exit(1);
});
