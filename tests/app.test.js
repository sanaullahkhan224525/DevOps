const fs = require('fs');
const os = require('os');
const path = require('path');

// Use a temporary data file and no log file, so tests never touch your real data
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'jobtrack-'));
process.env.DATA_FILE = path.join(tmp, 'jobs.json');
process.env.LOG_FILE = '';

const request = require('supertest');
const app = require('../src/app');

afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

describe('JobTrack', () => {
  it('is alive: /health returns 200', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('serves the home page', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.text).toContain('JobTrack');
  });

  it('starts with sample jobs', async () => {
    const res = await request(app).get('/api/jobs');
    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('adds, updates and deletes a job', async () => {
    const created = await request(app).post('/api/jobs').send({ title: 'DevOps Engineer', company: 'TechyCamp', city: 'Lahore' });
    expect(created.statusCode).toBe(201);
    expect(created.body.status).toBe('Saved');

    const updated = await request(app).patch(`/api/jobs/${created.body.id}`).send({ status: 'Applied' });
    expect(updated.statusCode).toBe(200);
    expect(updated.body.status).toBe('Applied');

    const deleted = await request(app).delete(`/api/jobs/${created.body.id}`);
    expect(deleted.statusCode).toBe(204);
  });

  it('rejects a job without a title or company', async () => {
    const res = await request(app).post('/api/jobs').send({ city: 'Karachi' });
    expect(res.statusCode).toBe(400);
  });

  it('rejects an unknown status', async () => {
    const list = await request(app).get('/api/jobs');
    const res = await request(app).patch(`/api/jobs/${list.body[0].id}`).send({ status: 'Hired?' });
    expect(res.statusCode).toBe(400);
  });
});
