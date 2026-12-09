const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('./config');
const log = require('./logger');

// Jobs are saved in a plain JSON file (data/jobs.json).
// Week 1: you can read it with cat, and break it with chmod.
// Later in the course this moves to a real database.

const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

const SAMPLE_JOBS = [
  { title: 'Junior DevOps Engineer', company: 'Sample Cloud Co.', city: 'Lahore', status: 'Saved' },
  { title: 'DevOps Intern', company: 'Example Tech', city: 'Islamabad', status: 'Applied' },
  { title: 'Cloud Support Engineer', company: 'Demo Systems', city: 'Remote', status: 'Interview' },
];

class StoreError extends Error {
  constructor(message, code) {
    super(message);
    this.code = code;
  }
}

function hint(err, file) {
  if (err.code === 'EACCES' || err.code === 'EPERM') {
    return `Permission denied on ${file}. Check it with: ls -l ${path.dirname(file)}`;
  }
  if (err.code === 'ENOENT') return `File or folder not found: ${file}`;
  return `${err.code || 'Error'} on ${file}: ${err.message}`;
}

function readAll() {
  const file = config.dataFile;
  if (!fs.existsSync(file)) {
    const now = new Date().toISOString();
    const jobs = SAMPLE_JOBS.map((j) => ({ id: crypto.randomUUID(), ...j, createdAt: now, updatedAt: now }));
    writeAll(jobs);
    log.info(`Created ${file} with ${jobs.length} sample jobs`);
    return jobs;
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (err) {
    if (err instanceof SyntaxError) throw new StoreError(`${file} is not valid JSON. Fix it or delete it to start fresh.`, 'BADJSON');
    throw new StoreError(hint(err, file), err.code);
  }
}

function writeAll(jobs) {
  const file = config.dataFile;
  try {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(jobs, null, 2) + '\n');
  } catch (err) {
    throw new StoreError(hint(err, file), err.code);
  }
}

function clean(input) {
  const job = {};
  for (const key of ['title', 'company', 'city']) {
    if (input[key] !== undefined) job[key] = String(input[key]).trim().slice(0, 80);
  }
  if (input.status !== undefined) job.status = String(input.status);
  return job;
}

function validate(job, isNew) {
  if (isNew && (!job.title || !job.company)) return 'Title and company are required.';
  if (job.title === '' || job.company === '') return 'Title and company cannot be empty.';
  if (job.status !== undefined && !STATUSES.includes(job.status)) return `Status must be one of: ${STATUSES.join(', ')}.`;
  return null;
}

module.exports = {
  STATUSES,
  StoreError,
  list: () => readAll(),
  create(input) {
    const job = clean(input);
    const problem = validate(job, true);
    if (problem) throw new StoreError(problem, 'INVALID');
    const now = new Date().toISOString();
    const saved = { id: crypto.randomUUID(), title: job.title, company: job.company, city: job.city || '', status: job.status || 'Saved', createdAt: now, updatedAt: now };
    const jobs = readAll();
    jobs.unshift(saved);
    writeAll(jobs);
    return saved;
  },
  update(id, input) {
    const changes = clean(input);
    const problem = validate(changes, false);
    if (problem) throw new StoreError(problem, 'INVALID');
    const jobs = readAll();
    const job = jobs.find((j) => j.id === id);
    if (!job) throw new StoreError('Job not found.', 'NOTFOUND');
    Object.assign(job, changes, { updatedAt: new Date().toISOString() });
    writeAll(jobs);
    return job;
  },
  remove(id) {
    const jobs = readAll();
    const left = jobs.filter((j) => j.id !== id);
    if (left.length === jobs.length) throw new StoreError('Job not found.', 'NOTFOUND');
    writeAll(left);
  },
};
