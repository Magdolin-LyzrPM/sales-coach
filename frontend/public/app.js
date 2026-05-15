// ─── Tab Navigation ───────────────────────────────────────────────────────────

document.querySelectorAll('.nav-item').forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`tab-${tab}`).classList.add('active');
  });
});

// ─── Transcript Mode Toggle ───────────────────────────────────────────────────

document.querySelectorAll('.trans-tab').forEach(btn => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode;
    document.querySelectorAll('.trans-tab').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('post-transcript').classList.toggle('hidden', mode !== 'paste');
    document.getElementById('upload-area').classList.toggle('hidden', mode !== 'upload');
  });
});

// Word count
const transcriptArea = document.getElementById('post-transcript');
const wordCountEl = document.getElementById('word-count');
transcriptArea.addEventListener('input', () => {
  const words = transcriptArea.value.trim() ? transcriptArea.value.trim().split(/\s+/).length : 0;
  wordCountEl.textContent = `${words} word${words !== 1 ? 's' : ''}`;
  wordCountEl.className = 'word-count ' + (words === 0 ? '' : words < 200 ? 'warn' : 'ok');
});

// File upload
const fileInput = document.getElementById('transcript-file');
const uploadArea = document.getElementById('upload-area');
const uploadLabelText = document.getElementById('upload-label-text');

fileInput.addEventListener('change', () => {
  if (fileInput.files[0]) {
    uploadArea.classList.add('has-file');
    uploadLabelText.textContent = fileInput.files[0].name;
  }
});

uploadArea.addEventListener('dragover', e => { e.preventDefault(); uploadArea.style.borderColor = 'var(--accent)'; });
uploadArea.addEventListener('dragleave', () => { uploadArea.style.borderColor = ''; });
uploadArea.addEventListener('drop', e => {
  e.preventDefault();
  uploadArea.style.borderColor = '';
  const file = e.dataTransfer.files[0];
  if (file) {
    const dt = new DataTransfer();
    dt.items.add(file);
    fileInput.files = dt.files;
    uploadArea.classList.add('has-file');
    uploadLabelText.textContent = file.name;
  }
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function setLoading(btnId, loading) {
  const btn = document.getElementById(btnId);
  btn.disabled = loading;
  btn.querySelector('.btn-text').classList.toggle('hidden', loading);
  btn.querySelector('.btn-loader').classList.toggle('hidden', !loading);
}

function showMeta(elId, type, html) {
  const el = document.getElementById(elId);
  el.className = `result-meta ${type}`;
  el.innerHTML = html;
  el.classList.remove('hidden');
}

function renderMarkdown(panelId, title, markdown) {
  const panel = document.getElementById(panelId);
  const raw = markdown || '';
  panel.innerHTML = `
    <div class="result-toolbar">
      <span class="result-toolbar-title">${title}</span>
      <button class="btn-copy" onclick="copyText(this, ${JSON.stringify(raw)})">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Copy
      </button>
    </div>
    <div class="markdown-body">${marked.parse(raw)}</div>`;
}

function showStreamPanel(panelId) {
  const panel = document.getElementById(panelId);
  panel.innerHTML = `
    <div class="result-toolbar">
      <span class="result-toolbar-title">Running agent...</span>
      <span class="stream-status">
        <svg class="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2">
          <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
        </svg>
        Live
      </span>
    </div>
    <div class="stream-log" id="${panelId}-log"></div>`;
  return document.getElementById(`${panelId}-log`);
}

function appendLog(logEl, type, text) {
  if (!logEl || !text) return;
  const line = document.createElement('div');
  line.className = `log-line log-${type}`;
  line.textContent = text;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

function copyText(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    btn.classList.add('copied');
    btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied`;
    setTimeout(() => {
      btn.classList.remove('copied');
      btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> Copy`;
    }, 2000);
  });
}

// ─── SSE Stream Consumer ──────────────────────────────────────────────────────
// Reads an SSE response from a POST fetch and calls handlers for each event.
// Returns a promise that resolves to the `complete` event data or rejects on error.

async function consumeSSE(response, { onStatus, onDelta, onTool, onError }) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop(); // keep incomplete last line

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue;
      let event;
      try { event = JSON.parse(line.slice(6)); } catch { continue; }

      switch (event.type) {
        case 'status':  onStatus?.(event.message); break;
        case 'delta':   onDelta?.(event.content);  break;
        case 'tool':    onTool?.(event.name, event.args); break;
        case 'error':   onError?.(event.message);  break;
        case 'complete': return event;
      }
    }
  }
  return null;
}

// ─── Pre-Call Form ────────────────────────────────────────────────────────────

document.getElementById('pre-call-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const lead_id = document.getElementById('pre-lead-id').value.trim();
  const lead_email = document.getElementById('pre-lead-email').value.trim();

  setLoading('pre-call-btn', true);
  document.getElementById('pre-call-meta').classList.add('hidden');

  const logEl = showStreamPanel('pre-call-result');

  try {
    const response = await fetch('/api/pre-call', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_id, lead_email })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error);
    }

    const result = await consumeSSE(response, {
      onStatus: msg => appendLog(logEl, 'status', `→ ${msg}`),
      onDelta:  text => appendLog(logEl, 'delta', text),
      onTool:   (name, args) => appendLog(logEl, 'tool', `⚙ ${name}(${args ? JSON.stringify(args).slice(0, 80) : ''})`),
      onError:  msg => { throw new Error(msg); }
    });

    if (result?.brief) {
      renderMarkdown('pre-call-result', `Pre-Call Brief — ${lead_id}`, result.brief);
      showMeta('pre-call-meta', 'success', '✓ Brief generated');
    } else {
      showMeta('pre-call-meta', 'warning', '⚠ Agent ran but no brief file was written. Check agent logs.');
    }
    loadLeads();
  } catch (err) {
    appendLog(logEl, 'error', `✗ ${err.message}`);
    showMeta('pre-call-meta', 'error', err.message);
  } finally {
    setLoading('pre-call-btn', false);
  }
});

// ─── Post-Call Form ───────────────────────────────────────────────────────────

document.getElementById('post-call-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const lead_id   = document.getElementById('post-lead-id').value.trim();
  const ae_name   = document.getElementById('post-ae-name').value.trim();
  const isUpload  = document.querySelector('.trans-tab[data-mode="upload"]').classList.contains('active');

  setLoading('post-call-btn', true);
  document.getElementById('post-call-meta').classList.add('hidden');

  const logEl = showStreamPanel('post-call-result');

  try {
    let response;

    if (isUpload && fileInput.files[0]) {
      const form = new FormData();
      form.append('lead_id', lead_id);
      form.append('ae_name', ae_name);
      form.append('transcript_file', fileInput.files[0]);
      response = await fetch('/api/post-call', { method: 'POST', body: form });
    } else {
      const transcript = transcriptArea.value.trim();
      if (!transcript) throw new Error('Paste a transcript or upload a file.');
      response = await fetch('/api/post-call', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id, ae_name, transcript })
      });
    }

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error);
    }

    const result = await consumeSSE(response, {
      onStatus: msg => appendLog(logEl, 'status', `→ ${msg}`),
      onDelta:  text => appendLog(logEl, 'delta', text),
      onTool:   (name, args) => appendLog(logEl, 'tool', `⚙ ${name}(${args ? JSON.stringify(args).slice(0, 80) : ''})`),
      onError:  msg => { throw new Error(msg); }
    });

    if (result?.analysis) {
      renderMarkdown('post-call-result', `Call Analysis — ${lead_id}`, result.analysis);
      showMeta('post-call-meta', 'success', '✓ Analysis complete');
    } else {
      showMeta('post-call-meta', 'warning', '⚠ Agent ran but no analysis file was written. Check agent logs.');
    }
    loadLeads();
  } catch (err) {
    appendLog(logEl, 'error', `✗ ${err.message}`);
    showMeta('post-call-meta', 'error', err.message);
  } finally {
    setLoading('post-call-btn', false);
  }
});

// ─── Sidebar: Recent Leads ────────────────────────────────────────────────────

async function loadLeads() {
  try {
    const { leads } = await fetch('/api/leads').then(r => r.json());
    const list = document.getElementById('leads-list');

    if (!leads.length) {
      list.innerHTML = '<div class="leads-empty">No leads yet</div>';
      return;
    }

    list.innerHTML = leads.slice(0, 12).map(lead => `
      <div class="lead-item" onclick="loadLead('${lead.lead_id}', ${lead.has_brief}, ${lead.call_count})">
        <div class="lead-item-id">${lead.lead_id}</div>
        <div class="lead-item-meta">
          ${lead.has_brief
            ? '<span class="badge badge-green">Brief</span>'
            : '<span class="badge badge-dim">No brief</span>'}
          ${lead.call_count > 0
            ? `<span class="badge badge-dim">${lead.call_count} call${lead.call_count > 1 ? 's' : ''}</span>`
            : ''}
        </div>
      </div>`).join('');
  } catch {}
}

async function loadLead(lead_id, hasBrief, callCount) {
  if (hasBrief) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="pre-call"]').classList.add('active');
    document.getElementById('tab-pre-call').classList.add('active');
    document.getElementById('pre-lead-id').value = lead_id;

    try {
      const { content } = await fetch(`/api/leads/${lead_id}/brief`).then(r => r.json());
      renderMarkdown('pre-call-result', `Pre-Call Brief — ${lead_id}`, content);
      showMeta('pre-call-meta', 'success', `✓ Loaded saved brief for ${lead_id}`);
    } catch {}
  } else if (callCount > 0) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="post-call"]').classList.add('active');
    document.getElementById('tab-post-call').classList.add('active');
    document.getElementById('post-lead-id').value = lead_id;

    try {
      const { analyses } = await fetch(`/api/leads/${lead_id}/analyses`).then(r => r.json());
      if (analyses.length) {
        renderMarkdown('post-call-result', `Call Analysis — ${lead_id} (Call #${analyses[0].call_number})`, analyses[0].content);
        showMeta('post-call-meta', 'success', `✓ Loaded saved analysis for ${lead_id}`);
      }
    } catch {}
  }
}

loadLeads();
