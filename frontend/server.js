import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import dotenv from 'dotenv';
import yaml from 'js-yaml';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const app = express();
const PORT = process.env.PORT || 3000;
const AGENT_ROOT = path.resolve(__dirname, '..');
const LEADS_DIR = path.join(AGENT_ROOT, 'memory', 'leads');
const MODEL = process.env.GITCLAW_MODEL || 'anthropic:claude-sonnet-4-5-20250929';

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const upload = multer({ dest: path.join(AGENT_ROOT, 'memory', 'tmp') });

// ─── Load gitclaw SDK ─────────────────────────────────────────────────────────

let gitclawQuery = null;

try {
  const { query } = await import('gitclaw');
  gitclawQuery = query;
  console.log('✓ gitclaw SDK loaded');
} catch {
  console.warn('⚠  gitclaw not found. Run: npm install -g gitclaw && npm install gitclaw');
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function readFile(filePath) {
  return fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null;
}

function latestFile(dir, prefix) {
  if (!fs.existsSync(dir)) return null;
  const files = fs.readdirSync(dir)
    .filter(f => f.startsWith(prefix) && f.endsWith('.md'))
    .sort()
    .reverse();
  return files.length > 0 ? path.join(dir, files[0]) : null;
}

function countFiles(dir, prefix) {
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir).filter(f => f.startsWith(prefix)).length;
}

// Derive a filesystem-safe lead_id from an email address.
// Example: "sarah.chen+sales@meridian-logistics.com" → "sarah-chen-sales-at-meridian-logistics-com"
function deriveLeadId(email) {
  if (!email) return null;
  return email
    .toLowerCase()
    .trim()
    .replace(/@/g, '-at-')
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

// Read raw YAML text for things that just need string-level access (sidebar
// quick scan, badge counts).
function readYamlLite(filePath) {
  const raw = readFile(filePath);
  if (!raw) return null;
  return raw;
}

// Parse YAML to JS for things that need structured access (MEDDIC editor).
function readYamlParsed(filePath) {
  const raw = readFile(filePath);
  if (!raw) return null;
  try { return yaml.load(raw) || null; } catch { return null; }
}

function writeYaml(filePath, obj) {
  const out = yaml.dump(obj, { lineWidth: 100, noRefs: true, sortKeys: false });
  fs.writeFileSync(filePath, out);
}

// The six MEDDIC dimensions, in the canonical order we present them.
const MEDDIC_DIMS = [
  'metrics',
  'economic_buyer',
  'decision_criteria',
  'decision_process',
  'identify_pain',
  'champion',
];

function blankMeddic() {
  const out = {};
  for (const d of MEDDIC_DIMS) {
    out[d] = { state: 'unknown', evidence: null, source: null };
  }
  return out;
}

// Pull a clean meddic object from whichever yaml we have. Prefer deal_state.
function loadMeddicForLead(leadDir) {
  const dealState = readYamlParsed(path.join(leadDir, 'deal_state.yaml'));
  if (dealState?.meddic) {
    return normaliseMeddic(dealState.meddic);
  }
  const profile = readYamlParsed(path.join(leadDir, 'profile.yaml'));
  if (profile?.meddic) {
    return normaliseMeddic(profile.meddic);
  }
  return blankMeddic();
}

function normaliseMeddic(raw) {
  const out = blankMeddic();
  for (const d of MEDDIC_DIMS) {
    const cell = raw?.[d];
    if (!cell) continue;
    const state = ['known', 'partial', 'unknown'].includes(cell.state) ? cell.state : 'unknown';
    out[d] = {
      state,
      evidence: cell.evidence ?? null,
      source: cell.source ?? null,
      captured_at: cell.captured_at ?? null,
    };
  }
  return out;
}

function meddicCoverageFromObj(meddic) {
  let known = 0, partial = 0;
  for (const d of MEDDIC_DIMS) {
    if (meddic?.[d]?.state === 'known') known++;
    else if (meddic?.[d]?.state === 'partial') partial++;
  }
  return { known, partial, total: 6 };
}

function startSSE(res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  return (type, data) => {
    res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
  };
}

async function runWorkflow(res, prompt, onComplete) {
  const send = startSSE(res);

  if (!gitclawQuery) {
    send('error', { message: 'gitclaw SDK not available. Run: npm install gitclaw' });
    res.end();
    return;
  }

  try {
    send('status', { message: 'Agent starting...' });

    for await (const msg of gitclawQuery({ prompt, dir: AGENT_ROOT, model: MODEL })) {
      switch (msg.type) {
        case 'delta':
          if (msg.content) send('delta', { content: msg.content });
          break;
        case 'tool_use':
          send('tool', { name: msg.toolName, args: msg.args });
          break;
        case 'tool_result':
          send('tool_result', { content: typeof msg.content === 'string' ? msg.content.slice(0, 200) : '' });
          break;
        case 'system':
          if (msg.subtype === 'error') {
            send('error', { message: msg.content });
            res.end();
            return;
          }
          break;
      }
    }

    const result = await onComplete();
    send('complete', result);
  } catch (err) {
    send('error', { message: err.message || String(err) });
  } finally {
    res.end();
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /api/qualification-prep
// Body: { lead_email, lead_id? }
// SSE response. On complete: { brief, research, lead_id, meddic }
app.post('/api/qualification-prep', async (req, res) => {
  const { lead_email } = req.body;
  const lead_id = (req.body.lead_id && req.body.lead_id.trim()) || deriveLeadId(lead_email);

  if (!lead_email) {
    return res.status(400).json({ error: 'lead_email is required' });
  }
  if (!lead_id) {
    return res.status(400).json({ error: 'Could not derive lead_id from the email address.' });
  }

  const leadDir = path.join(LEADS_DIR, lead_id);
  fs.mkdirSync(leadDir, { recursive: true });

  const prompt =
    `Run the qualification-prep-workflow for lead_email="${lead_email}" and lead_id="${lead_id}". ` +
    `1) Execute the lead-research skill (Apollo enrichment, LinkedIn resolution and posts, recent-changes ` +
    `extraction, prior memory load, knowledge base search, MEDDIC carry-forward). ` +
    `2) Execute the qualification-prep skill to write the MEDDIC qualification brief. ` +
    `Save all outputs to memory/leads/${lead_id}/.\n\n` +
    `STRICT product boundaries: do NOT score the rep, do NOT classify prospect sentiment or intent, ` +
    `do NOT predict win probability, do NOT generate pitch scripts or "opening lines", do NOT ` +
    `recommend autonomous next steps. Respect every cap defined in skills/qualification-prep/SKILL.md.`;

  await runWorkflow(res, prompt, async () => {
    const brief = readFile(path.join(leadDir, 'brief.md'));
    const research = readFile(path.join(leadDir, 'research.md'));
    const profile = readYamlParsed(path.join(leadDir, 'profile.yaml'));
    const meddic = meddicCoverageFromObj(loadMeddicForLead(leadDir));
    return { brief, research, lead_id, meddic, account_fit: profile?.account_fit || null };
  });
});

// POST /api/call-recap
// Body: { lead_id, transcript } OR multipart with transcript_file
// SSE response. On complete: { recap, deal_state, lead_id, meddic }
app.post('/api/call-recap', upload.single('transcript_file'), async (req, res) => {
  const { lead_id } = req.body;
  let transcript = req.body.transcript;

  if (!lead_id) {
    return res.status(400).json({ error: 'lead_id is required' });
  }

  if (req.file) {
    transcript = fs.readFileSync(req.file.path, 'utf8');
    fs.unlinkSync(req.file.path);
  }

  const wordCount = transcript ? transcript.trim().split(/\s+/).length : 0;
  if (wordCount < 200) {
    return res.status(400).json({ error: `Transcript is too short (${wordCount} words). Minimum 200 words required.` });
  }

  const leadDir = path.join(LEADS_DIR, lead_id);
  fs.mkdirSync(leadDir, { recursive: true });

  const n = countFiles(leadDir, 'transcript_') + 1;
  const transcriptPath = path.join(leadDir, `transcript_${n}_input.md`);
  fs.writeFileSync(transcriptPath, transcript);

  const prompt =
    `Run the call-recap-workflow for lead_id="${lead_id}". ` +
    `The transcript is saved at ${transcriptPath}. ` +
    `Parse the transcript, run the call-recap skill, and write recap_${n}.md and ` +
    `merge deal_state.yaml under memory/leads/${lead_id}/.\n\n` +
    `STRICT product boundaries: do NOT score the rep or the call, do NOT compute talk ratio as ` +
    `a quality signal, do NOT classify prospect sentiment or intent, do NOT predict win ` +
    `probability or "likely next action", do NOT recommend autonomous follow-ups. Capture only ` +
    `verbatim MEDDIC moves, new pain, open questions, and the explicit next step (or its absence).`;

  await runWorkflow(res, prompt, async () => {
    const recapPath = latestFile(leadDir, 'recap_');
    const recap = recapPath ? readFile(recapPath) : null;
    const meddic = meddicCoverageFromObj(loadMeddicForLead(leadDir));
    return { recap, lead_id, meddic };
  });
});

// GET /api/leads — list with MEDDIC coverage, account-fit verdict, recap count
app.get('/api/leads', (_, res) => {
  if (!fs.existsSync(LEADS_DIR)) return res.json({ leads: [] });

  const leads = fs.readdirSync(LEADS_DIR)
    .filter(name => fs.statSync(path.join(LEADS_DIR, name)).isDirectory())
    .map(lead_id => {
      const dir = path.join(LEADS_DIR, lead_id);
      const files = fs.readdirSync(dir);
      const profile = readYamlParsed(path.join(dir, 'profile.yaml'));
      const meddicObj = loadMeddicForLead(dir);
      const meddic = meddicCoverageFromObj(meddicObj);
      return {
        lead_id,
        display_name: profile?.person?.full_name || lead_id,
        title: profile?.person?.title || null,
        company: profile?.company?.name || null,
        verdict: profile?.account_fit?.verdict || null,
        has_brief: files.includes('brief.md'),
        has_deal_state: files.includes('deal_state.yaml'),
        recap_count: files.filter(f => f.startsWith('recap_') && f.endsWith('.md')).length,
        meddic,
        last_modified: fs.statSync(dir).mtime.toISOString()
      };
    })
    .sort((a, b) => new Date(b.last_modified) - new Date(a.last_modified));

  res.json({ leads });
});

// GET /api/leads/:id/brief
app.get('/api/leads/:id/brief', (req, res) => {
  const leadDir = path.join(LEADS_DIR, req.params.id);
  const content = readFile(path.join(leadDir, 'brief.md'));
  if (!content) return res.status(404).json({ error: 'No brief found. Run qualification-prep first.' });
  const meddicObj = loadMeddicForLead(leadDir);
  const meddic = meddicCoverageFromObj(meddicObj);
  const profile = readYamlParsed(path.join(leadDir, 'profile.yaml'));
  const accountFit = profile?.account_fit || null;
  res.json({ content, meddic, account_fit: accountFit });
});

// GET /api/leads/:id/meddic — structured MEDDIC for the editor
app.get('/api/leads/:id/meddic', (req, res) => {
  const leadDir = path.join(LEADS_DIR, req.params.id);
  if (!fs.existsSync(leadDir)) return res.status(404).json({ error: 'Lead not found' });
  const meddic = loadMeddicForLead(leadDir);
  res.json({ meddic, coverage: meddicCoverageFromObj(meddic) });
});

// PUT /api/leads/:id/meddic — save manual edits into deal_state.yaml.
// Body: { meddic: { metrics: { state, evidence, source? }, ... } }
// Server stamps source: "manual edit (UI)" if not provided, and captured_at = now.
app.put('/api/leads/:id/meddic', (req, res) => {
  const leadDir = path.join(LEADS_DIR, req.params.id);
  if (!fs.existsSync(leadDir)) return res.status(404).json({ error: 'Lead not found. Run qualification-prep first.' });

  const incoming = req.body?.meddic;
  if (!incoming || typeof incoming !== 'object') {
    return res.status(400).json({ error: 'Request body must include a `meddic` object.' });
  }

  const dealStatePath = path.join(leadDir, 'deal_state.yaml');
  const existing = readYamlParsed(dealStatePath) || {
    lead_id: req.params.id,
    meddic: loadMeddicForLead(leadDir),   // seed from profile.yaml if deal_state.yaml absent
    call_history: [],
  };

  const now = new Date().toISOString();
  // Always start from the merged authoritative MEDDIC view so partial PUTs preserve untouched dims.
  const merged = { ...loadMeddicForLead(leadDir), ...(existing.meddic || {}) };

  for (const d of MEDDIC_DIMS) {
    const cell = incoming[d];
    if (!cell) continue;
    const state = ['known', 'partial', 'unknown'].includes(cell.state) ? cell.state : 'unknown';
    const evidence = typeof cell.evidence === 'string' ? cell.evidence.trim() : null;
    const source = typeof cell.source === 'string' && cell.source.trim() ? cell.source.trim() : 'manual edit (UI)';

    if (state !== 'unknown' && !evidence) {
      return res.status(400).json({
        error: `Cannot set "${d}" to "${state}" without evidence. Add a one-line evidence string.`,
      });
    }

    merged[d] = {
      state,
      evidence: evidence || null,
      source: state === 'unknown' ? null : source,
      captured_at: state === 'unknown' ? null : now,
    };
  }

  const updated = {
    ...existing,
    lead_id: existing.lead_id || req.params.id,
    last_updated: now,
    last_edited_source: 'manual_ui',
    meddic: merged,
  };

  writeYaml(dealStatePath, updated);

  res.json({
    meddic: merged,
    coverage: meddicCoverageFromObj(merged),
    saved_at: now,
  });
});

// GET /api/leads/:id/recaps
app.get('/api/leads/:id/recaps', (req, res) => {
  const leadDir = path.join(LEADS_DIR, req.params.id);
  if (!fs.existsSync(leadDir)) return res.status(404).json({ error: 'Lead not found' });

  const files = fs.readdirSync(leadDir)
    .filter(f => f.startsWith('recap_') && f.endsWith('.md'))
    .sort()
    .reverse();

  const recaps = files.map((f, i) => ({
    call_number: files.length - i,
    filename: f,
    content: readFile(path.join(leadDir, f))
  }));

  const meddic = meddicCoverageFromObj(loadMeddicForLead(leadDir));
  res.json({ recaps, meddic });
});

app.listen(PORT, () => {
  console.log(`\nDeal Coach → http://localhost:${PORT}`);
  console.log(`Agent root : ${AGENT_ROOT}`);
  console.log(`Model      : ${MODEL}\n`);
});
