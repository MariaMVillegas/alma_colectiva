import { createApp } from './app.js';

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || '0.0.0.0';
const app = createApp();

try {
  await app.locals.ready;
} catch (error) {
  console.error(`No se pudo iniciar la persistencia (${process.env.DB_DRIVER || 'json'}): ${error.code || 'Error de configuración'}`);
  await app.locals.closeStore?.().catch(() => {});
  process.exit(1);
}

const server = app.listen(port, host, () => console.log(`Alma Colectiva API: http://${host}:${server.address().port}/api/health · persistencia ${process.env.DB_DRIVER || 'json'}`));
server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? `El puerto ${port} está ocupado. Cambia PORT en .env.` : error.message);
  process.exitCode = 1;
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => server.close(async () => {
    await app.locals.closeStore?.();
    process.exit(0);
  }));
}
