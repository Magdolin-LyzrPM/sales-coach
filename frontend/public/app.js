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
    document.getElementById('recap-transcript').classList.toggle('hidden', mode !== 'paste');
    document.getElementById('upload-area').classList.toggle('hidden', mode !== 'upload');
  });
});

const transcriptArea = document.getElementById('recap-transcript');
const wordCountEl = document.getElementById('word-count');
transcriptArea.addEventListener('input', () => {
  const words = transcriptArea.value.trim() ? transcriptArea.value.trim().split(/\s+/).length : 0;
  wordCountEl.textContent = `${words} word${words !== 1 ? 's' : ''}`;
  wordCountEl.className = 'word-count ' + (words === 0 ? '' : words < 200 ? 'warn' : 'ok');
});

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

function escapeHtml(s) {
  return (s || '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
}

// Render markdown with MEDDIC-aware post-processing:
//  - find the MEDDIC table and add state-pill classes
//  - find discovery questions with [Dimension] tags and add a tag chip
//  - if a leadId is provided, attach per-row inline editors to the MEDDIC table
function renderBrief(panelId, title, markdown, leadId = null) {
  const panel = document.getElementById(panelId);
  const raw = markdown || '';
  panel.innerHTML = `
    <div class="result-toolbar">
      <span class="result-toolbar-title">${title}</span>
      <button class="btn-copy" data-copy="${encodeURIComponent(raw)}">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        Copy
      </button>
    </div>
    <div class="markdown-body brief-body">${marked.parse(raw)}</div>`;

  const body = panel.querySelector('.brief-body');
  if (!body) return;

  body.querySelectorAll('table').forEach(table => {
    const headers = Array.from(table.querySelectorAll('thead th')).map(th => th.textContent.trim().toLowerCase());
    const isMeddic = headers.includes('dimension') && headers.includes('state');
    if (!isMeddic) return;

    table.classList.add('meddic-table');
    const stateIdx = headers.indexOf('state');
    const priorityIdx = headers.indexOf('priority to close');

    table.querySelectorAll('tbody tr').forEach(tr => {
      const cells = Array.from(tr.children);
      if (stateIdx >= 0 && cells[stateIdx]) {
        const text = cells[stateIdx].textContent.trim().toLowerCase();
        let cls = 'pill-unknown';
        if (text.includes('known')) cls = 'pill-known';
        else if (text.includes('partial')) cls = 'pill-partial';
        cells[stateIdx].innerHTML = `<span class="state-pill ${cls}">${escapeHtml(text)}</span>`;
      }
      if (priorityIdx >= 0 && cells[priorityIdx]) {
        const t = cells[priorityIdx].textContent.trim();
        const low = t.toLowerCase();
        let cls = 'pri-none';
        if (low.includes('high')) cls = 'pri-high';
        else if (low.includes('med')) cls = 'pri-med';
        else if (low.includes('low')) cls = 'pri-low';
        if (low.includes('overdue') || t.includes('⚠')) cls += ' pri-overdue';
        cells[priorityIdx].innerHTML = `<span class="priority-pill ${cls}">${escapeHtml(t)}</span>`;
      }
    });

    if (leadId) attachMeddicRowEditors(table, leadId, panelId);
  });

  body.querySelectorAll('ol li, ul li').forEach(li => {
    const html = li.innerHTML;
    const tagged = html.replace(/(<strong>)?\[([A-Za-z ]+)\](<\/strong>)?/, (m, _o, dim) =>
      `<span class="dim-chip">${escapeHtml(dim.trim())}</span>`);
    if (tagged !== html) li.innerHTML = tagged;
  });

  body.querySelectorAll('blockquote').forEach(bq => {
    const text = bq.textContent.trim();
    if (text.toLowerCase().startsWith('tl;dr')) bq.classList.add('tldr');
  });

  panel.querySelector('.btn-copy').addEventListener('click', e => {
    const text = decodeURIComponent(e.currentTarget.dataset.copy || '');
    navigator.clipboard.writeText(text).then(() => {
      e.currentTarget.classList.add('copied');
      e.currentTarget.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg> Copied`;
    });
  });
}

// Phase definitions per workflow. Each phase has:
//   id          — internal key
//   label       — shown in the UI
//   eta         — expected duration in seconds (used for the indeterminate band)
//   tools       — gitclaw tool names that move us INTO this phase
const PHASES = {
  prep: [
    { id: 'load',     label: 'Loading prior memory',    eta: 15  },
    { id: 'apollo',   label: 'Enriching from Apollo',   eta: 20,  tools: ['apollo_lookup'] },
    { id: 'linkedin', label: 'Reading LinkedIn signals', eta: 60, tools: ['linkedin_profile_lookup', 'linkedin_posts_fetcher'] },
    { id: 'kb',       label: 'Matching knowledge base', eta: 45,  tools: ['knowledge_search'] },
    { id: 'brief',    label: 'Writing the brief',       eta: 60,  tools: ['write'] },
  ],
  recap: [
    { id: 'load',     label: 'Loading deal context',    eta: 10 },
    { id: 'parse',    label: 'Parsing the transcript',  eta: 30, tools: ['transcript_reader', 'read'] },
    { id: 'meddic',   label: 'Computing MEDDIC diff',   eta: 60 },
    { id: 'write',    label: 'Updating deal state',     eta: 60, tools: ['write'] },
  ],
};

function showStreamPanel(panelId, kind = 'prep') {
  const panel = document.getElementById(panelId);
  const phases = PHASES[kind];
  const totalEta = phases.reduce((s, p) => s + p.eta, 0);
  const phasesHtml = phases.map(p => `
    <li class="phase" data-phase="${p.id}">
      <span class="phase-marker" aria-hidden="true"></span>
      <span class="phase-label">${p.label}</span>
      <span class="phase-eta">~${Math.round(p.eta)}s</span>
    </li>`).join('');

  panel.innerHTML = `
    <div class="result-toolbar">
      <div class="toolbar-left">
        <span class="result-toolbar-title">Agent running</span>
        <span class="stream-status" role="status" aria-live="polite">
          <svg class="spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--accent-cool)" stroke-width="2" aria-hidden="true">
            <path d="M21 12a9 9 0 1 1-6.219-8.56"/>
          </svg>
          <span class="stream-elapsed" id="${panelId}-elapsed">00:00</span>
          <span class="stream-eta">/ ~${Math.round(totalEta / 60)} min typical</span>
        </span>
      </div>
    </div>

    <div class="phase-tracker">
      <ol class="phase-list">${phasesHtml}</ol>
      <div class="phase-leave-hint">
        It's safe to leave this page — the brief saves automatically and will appear under <em>Recent leads</em> when it's ready.
      </div>
    </div>

    <details class="stream-log-wrapper">
      <summary>Show live agent log</summary>
      <div class="stream-log" id="${panelId}-log"></div>
    </details>`;

  const elapsedEl = document.getElementById(`${panelId}-elapsed`);
  const startedAt = Date.now();
  const tick = setInterval(() => {
    if (!document.body.contains(elapsedEl)) { clearInterval(tick); return; }
    const s = Math.floor((Date.now() - startedAt) / 1000);
    const mm = String(Math.floor(s / 60)).padStart(2, '0');
    const ss = String(s % 60).padStart(2, '0');
    elapsedEl.textContent = `${mm}:${ss}`;
  }, 1000);

  return {
    logEl: document.getElementById(`${panelId}-log`),
    panel,
    kind,
    stopTimer: () => clearInterval(tick),
    advanceTo: (phaseId) => advancePhase(panel, kind, phaseId),
    markAllDone: () => phases.forEach(p => advancePhase(panel, kind, p.id, 'done')),
  };
}

function advancePhase(panel, kind, phaseId, forceState) {
  const phases = PHASES[kind];
  const idx = phases.findIndex(p => p.id === phaseId);
  if (idx < 0) return;
  panel.querySelectorAll('.phase').forEach((el, i) => {
    el.classList.remove('phase-active');
    if (i < idx) el.classList.add('phase-done');
    if (i === idx) el.classList.add(forceState === 'done' ? 'phase-done' : 'phase-active');
  });
}

function appendLog(logEl, type, text) {
  if (!logEl || !text) return;
  const line = document.createElement('div');
  line.className = `log-line log-${type}`;
  line.textContent = text;
  logEl.appendChild(line);
  logEl.scrollTop = logEl.scrollHeight;
}

// Map a tool name to a phase id, given the workflow kind.
function phaseForTool(kind, toolName) {
  if (!toolName) return null;
  const phases = PHASES[kind];
  for (const p of phases) {
    if (p.tools && p.tools.some(t => toolName.toLowerCase().includes(t.toLowerCase()))) return p.id;
  }
  return null;
}

function updateMeddicCard(prefix, meddic, leadId, accountFit) {
  if (!meddic) return;
  const card = document.getElementById(`${prefix}-meddic-card`);
  const score = document.getElementById(`${prefix}-meddic-score`);
  const known = document.getElementById(`${prefix}-bar-known`);
  const partial = document.getElementById(`${prefix}-bar-partial`);
  if (!card) return;
  card.classList.remove('hidden');
  const total = meddic.total || 6;
  score.textContent = `${meddic.known || 0}/${total}`;
  const k = ((meddic.known || 0) / total) * 100;
  const p = ((meddic.partial || 0) / total) * 100;
  known.style.width = `${k}%`;
  partial.style.width = `${p}%`;

  if (leadId) {
    card.dataset.leadId = leadId;
    ensureVerdictPill(card, accountFit);
  }
}

// ─── Account-fit verdict pill on the coverage card ────────────────────────────

function verdictMeta(verdict) {
  switch ((verdict || '').toLowerCase()) {
    case 'strong_fit':          return { label: 'Strong fit',         cls: 'verdict-strong' };
    case 'mixed_fit':           return { label: 'Mixed fit',          cls: 'verdict-mixed' };
    case 'weak_fit':            return { label: 'Weak fit',           cls: 'verdict-weak' };
    case 'likely_disqualified': return { label: 'Likely disqualified', cls: 'verdict-dq' };
    default: return null;
  }
}

function ensureVerdictPill(card, accountFit) {
  let pillRow = card.querySelector('.verdict-row');
  const meta = verdictMeta(accountFit?.verdict);
  if (!meta) {
    if (pillRow) pillRow.remove();
    return;
  }
  if (!pillRow) {
    pillRow = document.createElement('div');
    pillRow.className = 'verdict-row';
    card.querySelector('.meddic-card-header').after(pillRow);
  }
  const rationale = accountFit?.rationale ? `<span class="verdict-rationale">${escapeHtml(accountFit.rationale)}</span>` : '';
  pillRow.innerHTML = `
    <span class="verdict-pill ${meta.cls}" title="Account fit verdict">${meta.label}</span>
    ${rationale}`;
}

// ─── Per-row MEDDIC editor (inline inside the brief's MEDDIC table) ──────────

const MEDDIC_DIMS = ['metrics', 'economic_buyer', 'decision_criteria', 'decision_process', 'identify_pain', 'champion'];

const MEDDIC_FIELDS = {
  metrics: {
    label: 'Metrics',
    placeholder: 'e.g. "Cut monthly close from 9 → 4 days" / "40 hours/month back to ops"',
  },
  economic_buyer: {
    label: 'Economic Buyer',
    placeholder: 'e.g. "Sarah Patel, VP Ops — signs off on anything > $50k"',
  },
  decision_criteria: {
    label: 'Decision Criteria',
    placeholder: 'e.g. "Splunk integration, no separate admin, SOC2 ready"',
  },
  decision_process: {
    label: 'Decision Process',
    placeholder: 'e.g. "Eval → security review → 2 references → VP sign-off; target close end Q3"',
  },
  identify_pain: {
    label: 'Identify Pain',
    placeholder: 'e.g. "Reporting takes 3 days every month — call it 40h/month"',
  },
  champion: {
    label: 'Champion',
    placeholder: 'e.g. "Marcus, Ops Manager — already pitched it to his director"',
  },
};

const DIM_NAME_TO_ID = {
  'metrics': 'metrics',
  'economic buyer': 'economic_buyer',
  'decision criteria': 'decision_criteria',
  'decision process': 'decision_process',
  'identify pain': 'identify_pain',
  'champion': 'champion',
};

// Add per-row Edit buttons + a single delegated handler to the MEDDIC table.
function attachMeddicRowEditors(table, leadId, panelId) {
  table.dataset.leadId = leadId;
  table.dataset.panelId = panelId;

  // Add Action header (once)
  const headerRow = table.querySelector('thead tr');
  if (headerRow && !headerRow.querySelector('.meddic-action-col')) {
    const th = document.createElement('th');
    th.className = 'meddic-action-col';
    th.textContent = '';
    th.setAttribute('aria-label', 'Edit dimension');
    headerRow.appendChild(th);
  }

  // Tag each body row with its dim + add an Edit button cell
  table.querySelectorAll('tbody tr').forEach(tr => {
    const dimName = tr.children[0]?.textContent.trim().toLowerCase();
    const dim = DIM_NAME_TO_ID[dimName];
    if (!dim) return;
    tr.dataset.dim = dim;
    if (tr.querySelector('.meddic-action-cell')) return;
    const td = document.createElement('td');
    td.className = 'meddic-action-cell';
    td.innerHTML = `<button type="button" class="meddic-row-edit-btn" aria-label="Edit ${MEDDIC_FIELDS[dim].label}">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
      </svg>
      Edit
    </button>`;
    tr.appendChild(td);
  });

  // Delegated handler — set once per table
  if (!table.dataset.editorWired) {
    table.dataset.editorWired = '1';
    table.addEventListener('click', onMeddicTableClick);
  }
}

function onMeddicTableClick(e) {
  const target = e.target;
  const table = e.currentTarget;

  const editBtn = target.closest('.meddic-row-edit-btn');
  if (editBtn) { beginRowEdit(editBtn.closest('tr'), table); return; }

  const saveBtn = target.closest('.meddic-row-save-btn');
  if (saveBtn) { saveRowEdit(saveBtn.closest('tr'), table); return; }

  const cancelBtn = target.closest('.meddic-row-cancel-btn');
  if (cancelBtn) { cancelRowEdit(cancelBtn.closest('tr')); return; }

  const segment = target.closest('.state-segment');
  if (segment) { handleStateSegmentClick(segment); return; }
}

function handleStateSegmentClick(seg) {
  const group = seg.parentElement;
  const target = seg.dataset.state;
  group.dataset.value = target;
  group.querySelectorAll('.state-segment').forEach(b => {
    b.classList.toggle('active', b.dataset.state === target);
    b.setAttribute('aria-checked', b.dataset.state === target ? 'true' : 'false');
  });
}

function beginRowEdit(tr, table) {
  if (tr.classList.contains('row-editing')) return;

  // Lock other rows on the same table while editing
  table.querySelectorAll('tr.row-editing').forEach(other => cancelRowEdit(other));

  const dim = tr.dataset.dim;
  const field = MEDDIC_FIELDS[dim];
  const stateCell = tr.children[1];
  const evidenceCell = tr.children[2];
  const actionCell = tr.querySelector('.meddic-action-cell');

  // Snapshot original for cancel
  tr._origState = stateCell.innerHTML;
  tr._origEvidence = evidenceCell.innerHTML;
  tr._origAction = actionCell.innerHTML;

  const currentState = (stateCell.querySelector('.state-pill')?.textContent || 'unknown').trim();
  const currentEvidenceText = evidenceCell.textContent.trim();
  const evidenceValue = currentEvidenceText === '—' ? '' : currentEvidenceText;

  stateCell.innerHTML = `
    <div class="state-group row-state-group" role="radiogroup" aria-label="${field.label} state" data-value="${currentState}">
      ${['unknown','partial','known'].map(s => `
        <button type="button" class="state-segment state-segment-${s} ${s === currentState ? 'active' : ''}" data-state="${s}" role="radio" aria-checked="${s === currentState}">${s}</button>`).join('')}
    </div>`;

  evidenceCell.innerHTML = `<textarea class="meddic-row-evidence" rows="2" aria-label="${field.label} evidence" placeholder="${escapeHtml(field.placeholder)}">${escapeHtml(evidenceValue)}</textarea>
    <div class="meddic-row-feedback" role="status" aria-live="polite"></div>`;

  actionCell.innerHTML = `
    <div class="meddic-row-actions">
      <button type="button" class="btn-ghost meddic-row-cancel-btn" aria-label="Cancel edit">Cancel</button>
      <button type="button" class="meddic-row-save-btn" aria-label="Save ${field.label}">Save</button>
    </div>`;

  tr.classList.add('row-editing');
  evidenceCell.querySelector('textarea').focus();
}

function cancelRowEdit(tr) {
  if (!tr.classList.contains('row-editing')) return;
  tr.children[1].innerHTML = tr._origState;
  tr.children[2].innerHTML = tr._origEvidence;
  tr.querySelector('.meddic-action-cell').innerHTML = tr._origAction;
  tr.classList.remove('row-editing');
  delete tr._origState; delete tr._origEvidence; delete tr._origAction;
}

async function saveRowEdit(tr, table) {
  const dim = tr.dataset.dim;
  const leadId = table.dataset.leadId;
  const panelId = table.dataset.panelId;
  const stateCell = tr.children[1];
  const evidenceCell = tr.children[2];
  const actionCell = tr.querySelector('.meddic-action-cell');
  const feedback = evidenceCell.querySelector('.meddic-row-feedback');

  const state = stateCell.querySelector('.state-group')?.dataset.value || 'unknown';
  const evidence = evidenceCell.querySelector('textarea').value.trim();

  if (state !== 'unknown' && !evidence) {
    feedback.className = 'meddic-row-feedback error';
    feedback.textContent = 'Evidence required to promote to partial or known.';
    evidenceCell.querySelector('textarea').focus();
    return;
  }

  const saveBtn = actionCell.querySelector('.meddic-row-save-btn');
  const cancelBtn = actionCell.querySelector('.meddic-row-cancel-btn');
  saveBtn.disabled = true; cancelBtn.disabled = true;
  saveBtn.textContent = 'Saving…';
  feedback.className = 'meddic-row-feedback';
  feedback.textContent = '';

  try {
    const res = await fetch(`/api/leads/${encodeURIComponent(leadId)}/meddic`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ meddic: { [dim]: { state, evidence: evidence || null } } }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error || 'Save failed.');

    const updated = body.meddic[dim];
    stateCell.innerHTML = `<span class="state-pill pill-${updated.state}">${updated.state}</span>`;
    evidenceCell.textContent = updated.evidence || '—';
    actionCell.innerHTML = `<button type="button" class="meddic-row-edit-btn" aria-label="Edit ${MEDDIC_FIELDS[dim].label}">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
      </svg>
      Edit
    </button>`;
    tr.classList.remove('row-editing');
    tr.classList.add('row-saved');
    setTimeout(() => tr.classList.remove('row-saved'), 1400);

    const prefix = panelId.replace('-result', '');
    updateMeddicCard(prefix, body.coverage, leadId, null);
    loadLeads();
  } catch (err) {
    saveBtn.disabled = false; cancelBtn.disabled = false;
    saveBtn.textContent = 'Save';
    feedback.className = 'meddic-row-feedback error';
    feedback.textContent = `✗ ${err.message}`;
  }
}

// ─── SSE Stream Consumer ──────────────────────────────────────────────────────

async function consumeSSE(response, { onStatus, onDelta, onTool, onError }) {
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop();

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

// ─── Qualification Prep Form ──────────────────────────────────────────────────

document.getElementById('prep-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const lead_email = document.getElementById('prep-lead-email').value.trim();

  setLoading('prep-btn', true);
  document.getElementById('prep-meta').classList.add('hidden');
  document.getElementById('prep-meddic-card').classList.add('hidden');

  const stream = showStreamPanel('prep-result', 'prep');
  stream.advanceTo('load');

  try {
    const response = await fetch('/api/qualification-prep', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lead_email })
    });

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error);
    }

    const result = await consumeSSE(response, {
      onStatus: msg => appendLog(stream.logEl, 'status', `→ ${msg}`),
      onDelta:  text => appendLog(stream.logEl, 'delta', text),
      onTool:   (name, args) => {
        appendLog(stream.logEl, 'tool', `⚙ ${name}(${args ? JSON.stringify(args).slice(0, 80) : ''})`);
        const phase = phaseForTool('prep', name);
        if (phase) stream.advanceTo(phase);
      },
      onError:  msg => { throw new Error(msg); }
    });

    stream.markAllDone();
    stream.stopTimer();

    if (result?.brief) {
      renderBrief('prep-result', `Qualification brief — ${result.lead_id}`, result.brief, result.lead_id);
      updateMeddicCard('prep', result.meddic, result.lead_id, result.account_fit);
      showMeta('prep-meta', 'success', `✓ Brief ready · lead_id: <code>${result.lead_id}</code>`);
    } else {
      showMeta('prep-meta', 'warning', '⚠ Agent ran but no brief was written. Check agent logs.');
    }
    loadLeads();
  } catch (err) {
    appendLog(stream.logEl, 'error', `✗ ${err.message}`);
    stream.stopTimer();
    showMeta('prep-meta', 'error', err.message);
  } finally {
    setLoading('prep-btn', false);
  }
});

// ─── Call Recap Form ──────────────────────────────────────────────────────────

document.getElementById('recap-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const lead_id = document.getElementById('recap-lead-id').value.trim();
  const isUpload = document.querySelector('.trans-tab[data-mode="upload"]').classList.contains('active');

  setLoading('recap-btn', true);
  document.getElementById('recap-meta').classList.add('hidden');
  document.getElementById('recap-meddic-card').classList.add('hidden');

  const stream = showStreamPanel('recap-result', 'recap');
  stream.advanceTo('load');

  try {
    let response;

    if (isUpload && fileInput.files[0]) {
      const form = new FormData();
      form.append('lead_id', lead_id);
      form.append('transcript_file', fileInput.files[0]);
      response = await fetch('/api/call-recap', { method: 'POST', body: form });
    } else {
      const transcript = transcriptArea.value.trim();
      if (!transcript) throw new Error('Paste a transcript or upload a file.');
      response = await fetch('/api/call-recap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lead_id, transcript })
      });
    }

    if (!response.ok) {
      const err = await response.json();
      throw new Error(err.error);
    }

    const result = await consumeSSE(response, {
      onStatus: msg => appendLog(stream.logEl, 'status', `→ ${msg}`),
      onDelta:  text => appendLog(stream.logEl, 'delta', text),
      onTool:   (name, args) => {
        appendLog(stream.logEl, 'tool', `⚙ ${name}(${args ? JSON.stringify(args).slice(0, 80) : ''})`);
        const phase = phaseForTool('recap', name);
        if (phase) stream.advanceTo(phase);
      },
      onError:  msg => { throw new Error(msg); }
    });

    stream.markAllDone();
    stream.stopTimer();

    if (result?.recap) {
      renderBrief('recap-result', `Call recap — ${result.lead_id}`, result.recap);
      updateMeddicCard('recap', result.meddic, result.lead_id, null);
      showMeta('recap-meta', 'success', '✓ Deal state updated');
    } else {
      showMeta('recap-meta', 'warning', '⚠ Agent ran but no recap was written. Check agent logs.');
    }
    loadLeads();
  } catch (err) {
    appendLog(stream.logEl, 'error', `✗ ${err.message}`);
    stream.stopTimer();
    showMeta('recap-meta', 'error', err.message);
  } finally {
    setLoading('recap-btn', false);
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

    list.innerHTML = leads.slice(0, 12).map(lead => {
      const k = lead.meddic?.known || 0;
      const p = lead.meddic?.partial || 0;
      const t = lead.meddic?.total || 6;
      const coverage = `${k}/${t}`;
      const briefBadge = lead.has_brief ? '<span class="badge badge-green">Brief</span>' : '<span class="badge badge-dim">No brief</span>';
      const callsBadge = lead.recap_count > 0 ? `<span class="badge badge-dim">${lead.recap_count} call${lead.recap_count > 1 ? 's' : ''}</span>` : '';
      const coverageBadge = `<span class="badge badge-meddic" title="MEDDIC: ${k} known, ${p} partial, ${t - k - p} unknown">${coverage}</span>`;
      const meta = verdictMeta(lead.verdict);
      const verdictBadge = meta ? `<span class="badge verdict-badge ${meta.cls}" title="Account fit">${meta.label}</span>` : '';
      return `
        <div class="lead-item" data-lead='${JSON.stringify({ id: lead.lead_id, has_brief: lead.has_brief, recaps: lead.recap_count })}'>
          <div class="lead-item-id">${escapeHtml(lead.display_name || lead.lead_id)}</div>
          <div class="lead-item-meta">
            ${briefBadge}${callsBadge}${coverageBadge}${verdictBadge}
          </div>
        </div>`;
    }).join('');

    list.querySelectorAll('.lead-item').forEach(item => {
      item.addEventListener('click', () => {
        const data = JSON.parse(item.dataset.lead);
        loadLead(data.id, data.has_brief, data.recaps);
      });
    });
  } catch {}
}

async function loadLead(lead_id, hasBrief, recapCount) {
  if (hasBrief) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="prep"]').classList.add('active');
    document.getElementById('tab-prep').classList.add('active');

    try {
      const { content, meddic, account_fit } = await fetch(`/api/leads/${lead_id}/brief`).then(r => r.json());
      renderBrief('prep-result', `Qualification brief — ${lead_id}`, content, lead_id);
      updateMeddicCard('prep', meddic, lead_id, account_fit);
      showMeta('prep-meta', 'success', `✓ Loaded saved brief · lead_id: <code>${lead_id}</code>`);
    } catch {}
  } else if (recapCount > 0) {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
    document.querySelector('[data-tab="recap"]').classList.add('active');
    document.getElementById('tab-recap').classList.add('active');
    document.getElementById('recap-lead-id').value = lead_id;

    try {
      const { recaps, meddic } = await fetch(`/api/leads/${lead_id}/recaps`).then(r => r.json());
      if (recaps.length) {
        renderBrief('recap-result', `Call recap — ${lead_id} (call #${recaps[0].call_number})`, recaps[0].content);
        updateMeddicCard('recap', meddic, lead_id, null);
        showMeta('recap-meta', 'success', `✓ Loaded saved recap for ${lead_id}`);
      }
    } catch {}
  }
}

loadLeads();
