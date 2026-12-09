const express = require('express');
const os = require('os');
const path = require('path');
const config = require('./config');
const log = require('./logger');
const store = require('./store');

const app = express();
app.use(express.json());

// Log every request: method, path, status code and how long it took
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
    log[level](`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
});

app.use(express.static(path.join(__dirname, '..', 'public')));

// Health check: "are you alive?" (used by Docker, Azure and Kubernetes later)
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Where and how is this copy of the app running?
app.get('/api/info', (req, res) => {
  res.json({ app: 'JobTrack', version: config.version, environment: config.appEnv, host: os.hostname(), platform: `${os.type()} ${os.release()}`, node: process.version });
});

app.get('/api/jobs', (req, res, next) => {
  try { res.json(store.list()); } catch (err) { next(err); }
});

app.post('/api/jobs', (req, res, next) => {
  try { res.status(201).json(store.create(req.body || {})); } catch (err) { next(err); }
});

app.patch('/api/jobs/:id', (req, res, next) => {
  try { res.json(store.update(req.params.id, req.body || {})); } catch (err) { next(err); }
});

app.delete('/api/jobs/:id', (req, res, next) => {
  try { store.remove(req.params.id); res.status(204).end(); } catch (err) { next(err); }
});

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Errors: friendly message for the browser, full detail in the logs
app.use((err, req, res, next) => {
  if (err.code === 'INVALID') return res.status(400).json({ error: err.message });
  if (err.code === 'NOTFOUND') return res.status(404).json({ error: err.message });
  if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request body is not valid JSON.' });
  log.error(err.message);
  res.status(500).json({ error: 'The server could not read or save jobs. Check the app logs.' });
});

module.exports = app;
