import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Load .env from agent root (parent of this frontend/ directory)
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

// Set SSE headers and return a helper to write events
function startSSE(res) {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  return (type, data) => {
    res.write(`data: ${JSON.stringify({ type, ...data })}\n\n`);
  };
}

// Run a gitclaw query and stream SSE events back.
// onComplete() is called after the query finishes to collect output files.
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

    // Agent finished — collect output files
    const result = await onComplete();
    send('complete', result);
  } catch (err) {
    send('error', { message: err.message || String(err) });
  } finally {
    res.end();
  }
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// POST /api/pre-call  →  SSE stream
app.post('/api/pre-call', async (req, res) => {
  const { lead_id, lead_email } = req.body;

  if (!lead_id || !lead_email) {
    return res.status(400).json({ error: 'lead_id and lead_email are required' });
  }

  const leadDir = path.join(LEADS_DIR, lead_id);
  fs.mkdirSync(leadDir, { recursive: true });

  const prompt =
    `Run the pre-call workflow for lead_id="${lead_id}" and lead_email="${lead_email}". ` +
    `Research this lead via Apollo and LinkedIn, then generate the pre-call coaching brief. ` +
    `Save all output to memory/leads/${lead_id}/.`;

  await runWorkflow(res, prompt, async () => {
    const brief = readFile(path.join(leadDir, 'brief.md'));
    const research = readFile(path.join(leadDir, 'research.md'));
    return { brief, research };
  });
});

// POST /api/post-call  →  SSE stream
app.post('/api/post-call', upload.single('transcript_file'), async (req, res) => {
  const { lead_id, ae_name } = req.body;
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

  const aeClause = ae_name ? ` The AE on the call is ${ae_name}.` : '';
  const prompt =
    `Run the post-call workflow for lead_id="${lead_id}".${aeClause} ` +
    `The transcript has been saved to ${transcriptPath}. ` +
    `Analyze the call and generate the coaching report and scorecard. ` +
    `Save all output to memory/leads/${lead_id}/.`;

  await runWorkflow(res, prompt, async () => {
    const analysisPath = latestFile(leadDir, 'analysis_');
    const analysis = analysisPath ? readFile(analysisPath) : null;
    return { analysis };
  });
});

// GET /api/leads  →  list all leads
app.get('/api/leads', (_, res) => {
  if (!fs.existsSync(LEADS_DIR)) return res.json({ leads: [] });

  const leads = fs.readdirSync(LEADS_DIR)
    .filter(name => fs.statSync(path.join(LEADS_DIR, name)).isDirectory())
    .map(lead_id => {
      const dir = path.join(LEADS_DIR, lead_id);
      const files = fs.readdirSync(dir);
      const profile = readFile(path.join(dir, 'profile.yaml'));
      const nameMatch = profile?.match(/full_name:\s*"?(.+?)"?\s*$/m);
      return {
        lead_id,
        display_name: nameMatch ? nameMatch[1] : lead_id,
        has_brief: files.includes('brief.md'),
        call_count: files.filter(f => f.startsWith('analysis_')).length,
        last_modified: fs.statSync(dir).mtime.toISOString()
      };
    })
    .sort((a, b) => new Date(b.last_modified) - new Date(a.last_modified));

  res.json({ leads });
});

// GET /api/leads/:id/brief
app.get('/api/leads/:id/brief', (req, res) => {
  const content = readFile(path.join(LEADS_DIR, req.params.id, 'brief.md'));
  if (!content) return res.status(404).json({ error: 'No brief found. Run pre-call workflow first.' });
  res.json({ content });
});

// GET /api/leads/:id/analyses
app.get('/api/leads/:id/analyses', (req, res) => {
  const leadDir = path.join(LEADS_DIR, req.params.id);
  if (!fs.existsSync(leadDir)) return res.status(404).json({ error: 'Lead not found' });

  const files = fs.readdirSync(leadDir)
    .filter(f => f.startsWith('analysis_') && f.endsWith('.md'))
    .sort()
    .reverse();

  const analyses = files.map((f, i) => ({
    call_number: files.length - i,
    filename: f,
    content: readFile(path.join(leadDir, f))
  }));

  res.json({ analyses });
});

app.listen(PORT, () => {
  console.log(`\nSales Coach UI → http://localhost:${PORT}`);
  console.log(`Agent root : ${AGENT_ROOT}`);
  console.log(`Model      : ${MODEL}\n`);
});
