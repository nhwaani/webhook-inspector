export function dashboardHTML(adminToken: string): string {
  return /* html */`<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Webhook Inspector</title>
<style>
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #0d1117; color: #c9d1d9; padding: 20px; }
h1 { font-size: 1.5rem; margin-bottom: 8px; }
.container { max-width: 1200px; margin: 0 auto; }
.card { background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 16px; margin-bottom: 16px; }
.card h2 { font-size: 1rem; margin-bottom: 8px; color: #e6edf3; }
.endpoint-row { display: flex; justify-content: space-between; align-items: center; padding: 8px 12px; border-bottom: 1px solid #21262d; }
.endpoint-row:last-child { border-bottom: 0; }
.endpoint-row .slug { font-family: monospace; color: #58a6ff; }
.endpoint-row .count { color: #8b949e; font-size: 0.85rem; }
.endpoint-row .delete-btn { color: #f85149; cursor: pointer; background: none; border: none; font-size: 0.85rem; }
.btn { background: #238636; color: #fff; border: none; border-radius: 6px; padding: 6px 14px; cursor: pointer; font-size: 0.9rem; }
.btn:hover { background: #2ea043; }
.copy-btn { background: #1f6feb; }
.copy-btn:hover { background: #388bfd; }
.url-display { font-family: monospace; background: #0d1117; padding: 8px 12px; border-radius: 6px; margin-top: 4px; word-break: break-all; color: #58a6ff; }
.request-row { padding: 8px 12px; border-bottom: 1px solid #21262d; cursor: pointer; }
.request-row:hover { background: #1c2128; }
.request-row .meta { display: flex; gap: 8px; font-size: 0.85rem; }
.method { display: inline-block; padding: 1px 6px; border-radius: 4px; font-weight: 600; font-size: 0.8rem; }
.method.get { background: #1f6feb; color: #58a6ff; }
.method.post { background: #238636; color: #3fb950; }
.method.put { background: #d29922; color: #d29922; }
.method.delete { background: #da3633; color: #f85149; }
.method.patch { background: #d29922; color: #d29922; }
.timestamp { color: #8b949e; }
.body-preview { color: #8b949e; font-family: monospace; font-size: 0.85rem; margin-top: 4px; max-height: 60px; overflow: hidden; }
.modal-overlay { display: none; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.6); z-index: 100; }
.modal { display: none; position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%); background: #161b22; border: 1px solid #30363d; border-radius: 8px; padding: 20px; z-index: 101; max-width: 90vw; max-height: 80vh; overflow: auto; }
.modal pre { white-space: pre-wrap; word-break: break-all; font-size: 0.85rem; color: #c9d1d9; }
.modal-close { float: right; cursor: pointer; color: #8b949e; }
.empty-state { color: #8b949e; text-align: center; padding: 40px; }
input { background: #0d1117; border: 1px solid #30363d; border-radius: 6px; padding: 6px 10px; color: #c9d1d9; font-size: 0.9rem; width: 200px; }
.flex { display: flex; gap: 8px; align-items: center; }
</style>
</head>
<body>
<div class="container">
  <div class="flex" style="justify-content:space-between;margin-bottom:12px;">
    <h1>🔗 Webhook Inspector</h1>
    <button class="btn" onclick="createEndpoint()">+ New Endpoint</button>
  </div>
  <p style="color:#8b949e;font-size:0.85rem;margin-bottom:16px;">
    Create endpoints and inspect incoming webhook requests in real time.
  </p>

  <div class="card" id="endpoints-card">
    <h2>Endpoints</h2>
    <div id="endpoints-list"><div class="empty-state">Loading...</div></div>
  </div>

  <div class="card" id="requests-card" style="display:none;">
    <div class="flex" style="justify-content:space-between;">
      <h2>Requests for <span id="current-endpoint-name" style="font-family:monospace;color:#58a6ff;"></span></h2>
      <button class="copy-btn btn" onclick="copyWebhookUrl()">📋 Copy URL</button>
    </div>
    <div class="url-display" id="webhook-url-display"></div>
    <div id="requests-list"><div class="empty-state">Select an endpoint to see captured requests</div></div>
  </div>
</div>

<div class="modal-overlay" id="modal-overlay" onclick="closeModal()"></div>
<div class="modal" id="modal">
  <span class="modal-close" onclick="closeModal()">✕</span>
  <h3 style="margin-bottom:8px;">Request Detail</h3>
  <pre id="modal-content"></pre>
</div>

<script>
const BASE = '';
let TOKEN = '${adminToken}';
let ENDPOINTS = [];
let SELECTED_ID = null;

async function api(method, path, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + TOKEN },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    alert('Session expired. Reload the page.');
    return null;
  }
  return res.json();
}

async function loadEndpoints() {
  ENDPOINTS = await api('GET', '/api/endpoints') || [];
  renderEndpoints();
  if (SELECTED_ID && ENDPOINTS.some(e => e.id === SELECTED_ID)) {
    loadRequests(SELECTED_ID);
  } else {
    document.getElementById('requests-card').style.display = 'none';
  }
}

function renderEndpoints() {
  const list = document.getElementById('endpoints-list');
  if (ENDPOINTS.length === 0) {
    list.innerHTML = '<div class="empty-state">No endpoints yet. Create one to get started.</div>';
    return;
  }
  list.innerHTML = ENDPOINTS.map(e => \`
    <div class="endpoint-row" onclick="loadRequests(\${e.id})">
      <div>
        <div class="slug">/\${e.slug}</div>
        <div class="count">\${e.requestCount} requests · created \${new Date(e.createdAt).toLocaleDateString()}</div>
      </div>
      <button class="delete-btn" onclick="event.stopPropagation();deleteEndpoint(\${e.id})">delete</button>
    </div>
  \`).join('');
}

async function loadRequests(id) {
  SELECTED_ID = id;
  const ep = ENDPOINTS.find(e => e.id === id);
  document.getElementById('requests-card').style.display = 'block';
  document.getElementById('current-endpoint-name').textContent = '/' + (ep?.slug || '');
  document.getElementById('webhook-url-display').textContent = window.location.origin + '/hook/' + (ep?.slug || '');
  
  const reqs = await api('GET', \`/api/endpoints/\${id}/requests\`) || [];
  const list = document.getElementById('requests-list');
  if (reqs.length === 0) {
    list.innerHTML = '<div class="empty-state">No requests captured yet. Send a webhook to the URL above.</div>';
    return;
  }
  list.innerHTML = reqs.map(r => \`
    <div class="request-row" onclick="showRequest(\${r.id})">
      <div class="meta">
        <span class="method \${r.method.toLowerCase()}">\${r.method}</span>
        <span class="timestamp">\${new Date(r.capturedAt).toLocaleString()}</span>
      </div>
      <div class="body-preview">\${(r.body || r.query ? JSON.stringify(r.body || r.query).slice(0, 120) : '(empty)')}</div>
    </div>
  \`).join('');
}

async function createEndpoint() {
  const name = prompt('Name for this endpoint (optional):');
  const ep = await api('POST', '/api/endpoints', { name: name || undefined });
  if (ep) await loadEndpoints();
}

async function deleteEndpoint(id) {
  if (!confirm('Delete this endpoint and all captured requests?')) return;
  await api('DELETE', \`/api/endpoints/\${id}\`);
  if (SELECTED_ID === id) { SELECTED_ID = null; document.getElementById('requests-card').style.display = 'none'; }
  await loadEndpoints();
}

function copyWebhookUrl() {
  const url = document.getElementById('webhook-url-display').textContent;
  navigator.clipboard.writeText(url);
}

async function showRequest(id) {
  const r = await api('GET', \`/api/requests/\${id}\`);
  if (!r) return;
  const content = JSON.stringify(r, null, 2);
  document.getElementById('modal-content').textContent = content;
  document.getElementById('modal').style.display = 'block';
  document.getElementById('modal-overlay').style.display = 'block';
}

function closeModal() {
  document.getElementById('modal').style.display = 'none';
  document.getElementById('modal-overlay').style.display = 'none';
}

loadEndpoints();
setInterval(loadEndpoints, 5000);
</script>
</body>
</html>`;
}
