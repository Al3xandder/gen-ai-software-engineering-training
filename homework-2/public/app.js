'use strict';
const API = ''; // same origin; set to e.g. 'http://localhost:3000' if hosted separately
const ENUMS = {
  category: ['account_access', 'technical_issue', 'billing_question', 'feature_request', 'bug_report', 'other'],
  priority: ['urgent', 'high', 'medium', 'low'],
  status: ['new', 'in_progress', 'waiting_customer', 'resolved', 'closed'],
  source: ['web_form', 'email', 'api', 'chat', 'phone'],
  device_type: ['desktop', 'mobile', 'tablet'],
};
const $ = (s) => document.querySelector(s);
let current = null; // ticket shown in detail
let editingId = null;

function toast(msg, error = false) {
  const t = $('#toast'); t.textContent = msg; t.className = error ? 'error' : ''; t.style.display = 'block';
  clearTimeout(toast.h); toast.h = setTimeout(() => { t.style.display = 'none'; }, 4000);
}
async function api(path, opts = {}) {
  const res = await fetch(API + path, opts);
  const body = res.status === 204 ? null : await res.json().catch(() => ({}));
  if (!res.ok && !(body && body.total !== undefined)) {
    const err = new Error((body && body.error) || `HTTP ${res.status}`); err.details = body && body.details; throw err;
  }
  return body;
}
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opts = (list, blank) => (blank ? `<option value="">${blank}</option>` : '') + list.map((v) => `<option value="${v}">${v.replace('_', ' ')}</option>`).join('');

function initSelects() {
  for (const k of ['category', 'priority', 'status']) {
    $(`#f-${k}`).insertAdjacentHTML('beforeend', opts(ENUMS[k]));
    $(`#form [name=${k}]`).innerHTML = opts(ENUMS[k]);
  }
  $('#form [name=source]').innerHTML = opts(ENUMS.source);
  $('#form [name=device_type]').insertAdjacentHTML('beforeend', opts(ENUMS.device_type));
}

async function load() {
  const p = new URLSearchParams();
  for (const k of ['category', 'priority', 'status']) if ($(`#f-${k}`).value) p.set(k, $(`#f-${k}`).value);
  if ($('#f-q').value.trim()) p.set('q', $('#f-q').value.trim());
  try {
    const list = await api(`/tickets?${p}`);
    $('#count').textContent = `${list.length} ticket(s)`;
    $('#tickets tbody').innerHTML = list.length ? list.map((t) => `
      <tr data-id="${t.id}"><td class="subject">${esc(t.subject)}</td><td>${esc(t.customer_name)}</td>
      <td><span class="badge">${esc(t.category)}</span></td><td><span class="badge ${t.priority}">${t.priority}</span></td>
      <td><span class="badge">${esc(t.status)}</span></td><td>${new Date(t.created_at).toLocaleString()}</td></tr>`).join('')
      : '<tr><td colspan="6" class="muted">No tickets. Create one or import a file.</td></tr>';
  } catch (e) { toast(`Failed to load tickets: ${e.message}`, true); }
}

function renderDetail(t) {
  current = t;
  const c = t.classification;
  $('#detail').innerHTML = `<h2>${esc(t.subject)}</h2><p>${esc(t.description)}</p>
    ${c ? `<div class="classification"><strong>Classification</strong>${c.manual_override ? ' (manually overridden)' : ''}<br>
      ${esc(c.category)} / ${esc(c.priority)} — confidence ${c.confidence}<br><small>${esc(c.reasoning)}</small><br>
      <small>Keywords: ${c.keywords.map(esc).join(', ') || '—'}</small></div>` : '<p class="muted">Not classified yet.</p>'}
    <dl><dt>ID</dt><dd>${t.id}</dd><dt>Customer</dt><dd>${esc(t.customer_name)} (${esc(t.customer_id)}) · ${esc(t.customer_email)}</dd>
    <dt>Category</dt><dd>${t.category}</dd><dt>Priority</dt><dd>${t.priority}</dd><dt>Status</dt><dd>${t.status}</dd>
    <dt>Assigned to</dt><dd>${esc(t.assigned_to) || '—'}</dd><dt>Tags</dt><dd>${t.tags.map(esc).join(', ') || '—'}</dd>
    <dt>Source</dt><dd>${esc(t.metadata.source)}</dd><dt>Browser / device</dt><dd>${esc(t.metadata.browser) || '—'} / ${esc(t.metadata.device_type) || '—'}</dd>
    <dt>Created</dt><dd>${new Date(t.created_at).toLocaleString()}</dd><dt>Updated</dt><dd>${new Date(t.updated_at).toLocaleString()}</dd>
    <dt>Resolved</dt><dd>${t.resolved_at ? new Date(t.resolved_at).toLocaleString() : '—'}</dd></dl>`;
}

function clientValidate(d) {
  const e = [];
  if (!d.customer_id) e.push('Customer ID is required');
  if (!d.customer_name) e.push('Customer name is required');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.customer_email)) e.push('A valid customer email is required');
  if (!d.subject || d.subject.length > 200) e.push('Subject is required (max 200 characters)');
  if (!d.description || d.description.length < 10 || d.description.length > 2000) e.push('Description must be 10-2000 characters');
  return e;
}

function openForm(ticket) {
  const f = $('#form'); f.reset(); $('#form-errors').innerHTML = '';
  editingId = ticket ? ticket.id : null;
  $('#form-title').textContent = ticket ? 'Edit ticket' : 'New ticket';
  $('#auto-wrap').style.display = ticket ? 'none' : 'flex';
  if (ticket) {
    for (const k of ['customer_id', 'customer_name', 'customer_email', 'subject', 'description', 'category', 'priority', 'status', 'assigned_to']) f[k].value = ticket[k] ?? '';
    f.tags.value = ticket.tags.join(', '); f.source.value = ticket.metadata.source;
    f.device_type.value = ticket.metadata.device_type || ''; f.browser.value = ticket.metadata.browser || '';
  }
  $('#dlg-form').showModal();
}

$('#form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target;
  const d = Object.fromEntries(['customer_id', 'customer_name', 'customer_email', 'subject', 'description', 'category', 'priority', 'status'].map((k) => [k, f[k].value.trim()]));
  const errs = clientValidate(d);
  if (errs.length) { $('#form-errors').innerHTML = errs.map((x) => `<li>${esc(x)}</li>`).join(''); return; }
  d.assigned_to = f.assigned_to.value.trim() || null;
  d.tags = f.tags.value.split(',').map((s) => s.trim()).filter(Boolean);
  d.metadata = { source: f.source.value, browser: f.browser.value.trim() || null, device_type: f.device_type.value || null };
  try {
    if (editingId) await api(`/tickets/${editingId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    else await api(`/tickets${f.auto_classify.checked ? '?auto_classify=true' : ''}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(d) });
    $('#dlg-form').close(); toast(editingId ? 'Ticket updated' : 'Ticket created'); load();
  } catch (e) { $('#form-errors').innerHTML = [e.message, ...(e.details || [])].map((x) => `<li>${esc(x)}</li>`).join(''); }
});

$('#import-form').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const f = ev.target; const fd = new FormData(); fd.append('file', f.file.files[0]);
  try {
    const r = await api(`/tickets/import${f.auto_classify.checked ? '?auto_classify=true' : ''}`, { method: 'POST', body: fd });
    $('#import-result').innerHTML = `<p><strong>${r.successful}</strong> imported, <strong>${r.failed}</strong> failed of ${r.total}.</p>` +
      (r.errors.length ? `<ul class="errors">${r.errors.slice(0, 20).map((x) => `<li>Record ${x.record}: ${esc(x.errors.join('; '))}</li>`).join('')}</ul>` : '');
    toast(`Imported ${r.successful} of ${r.total} tickets`, r.failed > 0 && r.successful === 0); load();
  } catch (e) { $('#import-result').innerHTML = `<ul class="errors"><li>${esc(e.message)}</li></ul>`; toast(e.message, true); }
});

$('#tickets tbody').addEventListener('click', async (ev) => {
  const tr = ev.target.closest('tr[data-id]'); if (!tr) return;
  try { renderDetail(await api(`/tickets/${tr.dataset.id}`)); $('#dlg-detail').showModal(); } catch (e) { toast(e.message, true); }
});
$('#d-classify').addEventListener('click', async () => {
  try { await api(`/tickets/${current.id}/auto-classify`, { method: 'POST' }); renderDetail(await api(`/tickets/${current.id}`)); toast('Ticket classified'); load(); } catch (e) { toast(e.message, true); }
});
$('#d-edit').addEventListener('click', () => { $('#dlg-detail').close(); openForm(current); });
$('#d-delete').addEventListener('click', async () => {
  if (!confirm('Delete this ticket?')) return;
  try { await api(`/tickets/${current.id}`, { method: 'DELETE' }); $('#dlg-detail').close(); toast('Ticket deleted'); load(); } catch (e) { toast(e.message, true); }
});
$('#btn-new').addEventListener('click', () => openForm(null));
$('#btn-import').addEventListener('click', () => { $('#import-form').reset(); $('#import-result').innerHTML = ''; $('#dlg-import').showModal(); });
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));
for (const id of ['#f-category', '#f-priority', '#f-status']) $(id).addEventListener('change', load);
$('#f-q').addEventListener('input', () => { clearTimeout(load.h); load.h = setTimeout(load, 250); });
initSelects(); load();
