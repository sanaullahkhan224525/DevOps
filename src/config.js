const path = require('path');

// Every setting can be changed with an environment variable,
// so the same code runs on a laptop, a Linux server, Docker or Kubernetes.
const root = path.join(__dirname, '..');

module.exports = {
  port: Number(process.env.PORT) || 3000,
  appEnv: process.env.APP_ENV || 'development',
  dataFile: process.env.DATA_FILE || path.join(root, 'data', 'jobs.json'),
  logFile: process.env.LOG_FILE === undefined ? path.join(root, 'logs', 'app.log') : process.env.LOG_FILE,
  version: process.env.APP_VERSION || require('../package.json').version,
};
