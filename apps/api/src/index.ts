import app, { pool, redis } from './app';
const port = Number(process.env.PORT) || 4000;
const server = app.listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log(`Sweety API listening on ${process.env.HOST || '127.0.0.1'}:${port}`),
);
async function close() {
  server.close();
  await pool.end();
  redis.disconnect();
}
process.on('SIGINT', close);
process.on('SIGTERM', close);
