const STATUSES = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];
const $ = (id) => document.getElementById(id);
let jobs = [];

function esc(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function message(text, isError) {
  $('msg').textContent = text;
  $('msg').className = 'msg' + (isError ? ' err' : '');
}

async function api(method, url, body) {
  const res = await fetch(url, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

function render() {
  $('stats').innerHTML = STATUSES.map((s) =>
    `<div class="stat"><b>${jobs.filter((j) => j.status === s).length}</b><span>${s}</span></div>`).join('');

  const filter = $('filter').value;
  const shown = filter ? jobs.filter((j) => j.status === filter) : jobs;
  if (!shown.length) {
    $('jobs').innerHTML = `<li class="empty">${jobs.length ? 'No jobs with this status.' : 'No jobs yet. Add your first one above.'}</li>`;
    return;
  }
  $('jobs').innerHTML = shown.map((j) => `
    <li class="job">
      <div><b>${esc(j.title)}</b><small>${esc(j.company)}${j.city ? ' · ' + esc(j.city) : ''}</small></div>
      <select class="s-${esc(j.status)}" data-id="${esc(j.id)}" aria-label="Status">
        ${STATUSES.map((s) => `<option${s === j.status ? ' selected' : ''}>${s}</option>`).join('')}
      </select>
      <button class="del" data-id="${esc(j.id)}" title="Delete" aria-label="Delete ${esc(j.title)}">×</button>
    </li>`).join('');
}

async function load() {
  try {
    jobs = await api('GET', '/api/jobs');
    render();
  } catch (err) {
    $('jobs').innerHTML = `<li class="empty">${esc(err.message)}</li>`;
  }
}

$('add').addEventListener('submit', async (e) => {
  e.preventDefault();
  const form = e.target;
  try {
    const job = await api('POST', '/api/jobs', Object.fromEntries(new FormData(form)));
    jobs.unshift(job);
    form.reset();
    message(`Added “${job.title}”.`);
    render();
  } catch (err) {
    message(err.message, true);
  }
});

$('jobs').addEventListener('change', async (e) => {
  if (!e.target.matches('select')) return;
  try {
    const updated = await api('PATCH', `/api/jobs/${e.target.dataset.id}`, { status: e.target.value });
    jobs = jobs.map((j) => (j.id === updated.id ? updated : j));
    message('');
  } catch (err) {
    message(err.message, true);
  }
  render();
});

$('jobs').addEventListener('click', async (e) => {
  const btn = e.target.closest('.del');
  if (!btn) return;
  try {
    await api('DELETE', `/api/jobs/${btn.dataset.id}`);
    jobs = jobs.filter((j) => j.id !== btn.dataset.id);
    message('');
    render();
  } catch (err) {
    message(err.message, true);
  }
});

$('filter').innerHTML += STATUSES.map((s) => `<option>${s}</option>`).join('');
$('filter').addEventListener('change', render);

async function checkHealth() {
  try {
    await api('GET', '/health');
    $('health').className = 'live ok';
    $('health').lastElementChild.textContent = 'Live';
  } catch {
    $('health').className = 'live down';
    $('health').lastElementChild.textContent = 'Server down';
  }
}

api('GET', '/api/info')
  .then((i) => { $('info').textContent = `JobTrack v${i.version} · ${i.environment} · running on ${i.host} (${i.platform}) · Node ${i.node}`; })
  .catch(() => {});

load();
checkHealth();
setInterval(checkHealth, 10000);
