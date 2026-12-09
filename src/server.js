const app = require('./app');
const config = require('./config');
const log = require('./logger');

const server = app.listen(config.port, () => {
  log.info(`JobTrack ${config.version} started (env: ${config.appEnv}, pid: ${process.pid})`);
  log.info(`Data file: ${config.dataFile}`);
  log.info(`Log file:  ${config.logFile || '(screen only)'}`);
  log.info(`Open http://localhost:${config.port}`);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') log.error(`Port ${config.port} is already in use. Stop the other app or start with PORT=3001`);
  else log.error(err.message);
  process.exit(1);
});

// Ctrl+C or "kill <pid>" (Week 1, Session 2: processes)
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    log.info(`Received ${signal}, shutting down`);
    server.close(() => process.exit(0));
  });
}
