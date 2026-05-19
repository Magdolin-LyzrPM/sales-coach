# Deal Coach Agent — Product Requirements Document

| | |
|---|---|
| **Version** | 1.0 (agent codebase v2.0.0) |
| **Status** | In development — single-rep local deployment |
| **Owner** | Magdolin Harmina |
| **Last updated** | 2026-05-18 |

> See also: [`SOUL.md`](SOUL.md) (identity), [`DUTIES.md`](DUTIES.md) (responsibilities),
> [`RULES.md`](RULES.md) (hard constraints), [`agent.yaml`](agent.yaml) (machine spec).
> The PRD is the *product* lens; those files are the *agent* lens.

---

## 1. Positioning

**One-line positioning.** The Deal Coach Agent is an assistive preparation tool
that answers a single question for an AE before every qualification call:

> *"What should I know before the next qualification conversation?"*

It is **not** a copilot, not a coach, not a forecaster. It does not score the
rep, does not predict outcomes, does not write pitch scripts. It assembles
observable facts, structures them through the MEDDIC lens, and gets the rep
ready in two minutes.

**Why it exists at Lyzr.** Lyzr's commercial motion is mid-market and enterprise
sales with a 6–12 week qualification cycle. Pipeline reviews, demo prep, and
follow-up calls are all gated on the same thing: *do we actually understand
this deal yet?* The Deal Coach removes the ambiguity by making the
qualification state of every deal visible and auditable, and by surfacing the
right next questions before each call.

---

## 2. Problem

**Observation.** Qualification calls are inconsistently prepared. AEs at Lyzr
(and most B2B teams) walk into calls having done one of these three things:

1. Skimmed the CRM record five minutes before the call.
2. Done deep research on the *previous* call and not refreshed it.
3. Relied on the BDR's hand-off note from weeks ago.

**Root cause.** It is not a lack of data. The relevant context is fragmented
across Apollo, LinkedIn, CRM notes, prior recap notes, knowledge base, and
the rep's own memory. Re-assembling it under time pressure is the work the
agent removes.

**Cost of not solving it.**

- Discovery questions are generic ("what are your goals?") instead of evidence-anchored.
- MEDDIC gaps stay open across multiple calls — most commonly **Economic Buyer**
  and **Decision Process**, the two highest-priority dimensions in our config.
- Pipeline reviews surface "we need to qualify this more" without specifics,
  which doesn't help.

---

## 3. Jobs-to-Be-Done (JTBD)

Three distinct jobs, ordered by how often the rep does them.

| JTBD | Frequency | Done well looks like |
|---|---|---|
| **Prepare for a qualification call** | 1–4× per day | I walk into the call knowing: who this person is, what changed recently, what I already know about the deal, and the 3 highest-priority questions to ask. |
| **Update the deal record after a call** | 1–4× per day | The MEDDIC state, new pain, and next step are captured in 2 minutes without me having to write a long note. |
| **Adjust the deal record between calls** | 0–2× per day | I can promote a MEDDIC dim to `known` based on a quick email exchange or a Slack message from the prospect, without re-running the whole agent. |

---

## 4. Personas

### Primary — Account Executive (AE)

| | |
|---|---|
| **Role** | Mid-market / enterprise AE at Lyzr |
| **Stakes** | Carries a quota; pipeline reviews are weekly |
| **Tools** | CRM, LinkedIn, email, calendar, occasionally a transcription tool |
| **Pain we remove** | Time spent re-assembling research; questions that miss MEDDIC gaps; deal records that drift between calls |
| **Anti-pattern we refuse** | Telling them how the prospect feels, scoring their call, ranking them against peers |

### Secondary — Sales Manager / Sales Ops

| | |
|---|---|
| **Use** | Reads the brief and recap during pipeline review |
| **Value** | Sees consistent MEDDIC structure across reps and deals; can spot stuck dimensions across the pipeline |
| **What they do NOT get** | A rep performance dashboard. The agent will not produce one. |

---

## 5. Scope

### 5.1 In scope (v1)

| Capability | Surface |
|---|---|
| Apollo enrichment by lead email | `lead-research` skill |
| LinkedIn profile resolution + last 90 days of posts | `lead-research` skill |
| Two-layer intelligence: **account_fit** (operational complexity / pressure / disqualifier) and **lead_fit** (personal pain quotes + inferred pain) | `lead-research` step 6–7 |
| Carry-forward MEDDIC state across calls | `deal_state.yaml` |
| 2-minute MEDDIC qualification brief with hard caps (TL;DR ≤60w, 3 priorities, 5 questions, 2 pain areas) | `qualification-prep` skill, UI prep tab |
| Post-call factual deal-state update (MEDDIC diff, new pain, open questions, next step) | `call-recap` skill, UI recap tab |
| **Manual MEDDIC editing in UI** with pre-suggested evidence hints per dimension | `PUT /api/leads/:id/meddic`, coverage card |
| Knowledge-base citations for product references | `knowledge/index.yaml` |
| Lyzr-branded, WCAG 2.1 AA / EAA compliant UI | `frontend/public/style.css` |
| Phased progress indicator with elapsed timer during agent runs | `frontend/public/app.js` |

### 5.2 Out of scope (v1) — explicit non-goals

| Excluded | Why |
|---|---|
| Rep scoring, performance tiers, "exceptional/strong/competent" labels | Creates the wrong incentive; the agent is for the rep, not about the rep |
| Sentiment classification ("warm / hot / interested") | Sentiment is not observable from a transcript reliably enough to act on |
| Personality profiling | Out of scope by design; ethically off-limits at Lyzr |
| Win-probability prediction | Black-box forecasting violates the explainability principle |
| Autonomous next-step generation | The rep decides next steps; the agent captures what was agreed, verbatim |
| Pitch scripts, opening lines, "you could say…" | Selling is the rep's job; preparation is the agent's |
| CRM write-back | Local memory only in v1 (security + ownership) |
| Multi-user / team mode | Single-rep deployment in v1 |
| Real-time call assistance (during the call) | Cognitively wrong: distraction beats utility |
| Notifications / proactive reminders | The agent is pulled, not pushed |

### 5.3 Deferred (next versions, not committed)

- CRM write-back to Salesforce / HubSpot.
- Multi-rep deployment with shared knowledge base.
- BDR hand-off mode (lighter brief during pre-qualification).
- Bulk pipeline review export (sales-manager surface).

---

## 6. User Journey

### 6.1 Three touchpoints, one loop

```
                      ┌─────────────────────────────────┐
                      │       Qualification Prep        │
                      │  (before each call, ~2 min UX,  │
   one or many        │   ~4 min agent compute)         │
   prior calls   ─►   └────────────┬────────────────────┘
                                   │
                                   ▼
                      ┌─────────────────────────────────┐
                      │           The Call              │
                      │  (rep runs it; agent is silent) │
                      └────────────┬────────────────────┘
                                   │
                                   ▼
                      ┌─────────────────────────────────┐
                      │          Call Recap             │
                      │  (after each call, paste        │
                      │   transcript; ~3 min agent)     │
                      └────────────┬────────────────────┘
                                   │
                                   ▼
                ┌──────────────────────────────────────────┐
                │   Between calls: MEDDIC manual edit      │
                │   (rep promotes a dim from email/Slack   │
                │   evidence without rerunning the agent)  │
                └──────────────────────────────────────────┘
                                   │
                                   ▼
                            Next prep loads
                       updated deal_state.yaml
```

### 6.2 Step-by-step

**A. Qualification Prep (before the call)**

1. Rep opens the **Qualification Prep** tab in the UI.
2. Pastes the prospect's email. The UI derives `lead_id` (no separate field).
3. Clicks **Prepare brief**. UI shows a phased progress indicator with elapsed timer:
   `Apollo enrich → LinkedIn → Account scan → MEDDIC carry-forward → Brief assembly`.
4. After ~3–5 minutes, the brief renders:
   - **TL;DR** at the top (≤60 words).
   - **Account Fit** verdict pill (Strong / Mixed / Weak / Likely disqualified) with 1-sentence rationale, ≤3 positives + ≤2 cautions.
   - **MEDDIC Gap Map** with state pills, evidence, and priority.
   - **Top 5 Questions** tagged by dimension.
   - **Likely Pain Areas** (only if direct quotes exist).
   - Collapsible **Full research**.
5. Coverage card on the left shows `known/total` and the verdict pill.

**B. The Call**

The agent is silent. The rep runs the call.

**C. Call Recap (after the call)**

1. Rep opens the **Call Recap** tab.
2. Enters `lead_id` (or picks from sidebar), pastes transcript (or uploads `.txt`/`.md`).
3. Clicks **Generate recap**. UI shows phased progress (~3–4 min).
4. The recap renders with: MEDDIC moves (state diff), new pain quotes, open questions, next step (or `confirmed: false`). No scores anywhere.
5. `deal_state.yaml` is updated in place.

**D. Between calls — manual MEDDIC edit**

1. Rep clicks **Edit MEDDIC** on the coverage card.
2. Six-row inline form expands. Each row has:
   - State selector (`unknown` / `partial` / `known`).
   - Evidence textarea with a **pre-suggested placeholder** per dimension
     (e.g. Metrics → *"Cut monthly close from 9 → 4 days"*).
   - Source auto-stamped as `manual edit (UI)` + ISO timestamp.
3. **Save** writes to `deal_state.yaml` and updates the brief's MEDDIC table in place.
4. The next prep run picks it up via carry-forward.

---

## 7. Data Flow

### 7.1 Inputs

| Source | What we read | When |
|---|---|---|
| Apollo (people enrichment) | name, title, company, headcount, funding stage, LinkedIn URL | Every prep |
| LinkedIn (via RapidAPI) | profile data + up to 25 posts in last 90 days | Every prep |
| `knowledge/icp.md` | ICP narrative + `account_fit_taxonomy` YAML block | Every prep (account signal scan) |
| `knowledge/*.md` + `knowledge/index.yaml` | product features, case studies, ICP pains | Every prep (KB search) |
| `memory/leads/{lead_id}/profile.yaml` | prior research snapshot | Every prep (carry-forward) |
| `memory/leads/{lead_id}/deal_state.yaml` | authoritative MEDDIC state | Every prep + every recap |
| `memory/leads/{lead_id}/recap_*.md` | prior call recaps | Every prep |
| User-pasted transcript | text content (or path to file) | Every recap |
| User MEDDIC edits (UI) | structured `meddic` object | Between calls |

### 7.2 Outputs

| Artifact | Written by | Audience |
|---|---|---|
| `memory/leads/{lead_id}/profile.yaml` | `lead-research` | Internal / next prep |
| `memory/leads/{lead_id}/research.md` | `lead-research` | Rep — long-form audit trail |
| `memory/leads/{lead_id}/brief.md` | `qualification-prep` | Rep — 2-min pre-call read |
| `memory/leads/{lead_id}/transcript_{n}.md` | `call-recap` | Internal |
| `memory/leads/{lead_id}/recap_{n}.md` | `call-recap` | Rep — factual post-call |
| `memory/leads/{lead_id}/deal_state.yaml` | `call-recap` + manual UI edits | Internal / next prep / coverage UI |
| `memory/MEMORY.md` | both skills | Index across leads |

### 7.3 Privacy posture

- All lead data stays on the local machine. No CRM write-back in v1.
- Transcripts are persisted as plain text under `memory/leads/{lead_id}/`. The rep owns the disk.
- Apollo + LinkedIn credentials live in `.env`, never in the repo.
- Hooks block agent runs if credentials are missing (`hooks/hooks.yaml`).

---

## 8. Trade-offs

We made these deliberately. They're listed here so future contributors don't re-litigate them.

| We chose | Over | Why |
|---|---|---|
| MEDDIC as the only framework | BANT / SPICED / configurable framework | MEDDIC is what Lyzr's sales motion uses; multiple frameworks add cognitive cost without product value |
| Hard content caps (≤60w TL;DR, ≤5 questions, etc.) | "Comprehensive" briefs | Reps under stress need brevity; verbosity is the enemy of prep quality |
| Direct quotes for `personal_pain_signals` | Inferred pain dressed up as quotes | Inferred pain inflates confidence; we keep inferences labelled and out of the pain section |
| ≤3 positive + ≤2 negative account signals | "Comprehensive signal scan" | More signals ≠ better understanding; ranking forces clarity |
| Local memory (filesystem) | Cloud DB / CRM write-back | Faster iteration; rep owns their data; no enterprise IT review needed for v1 |
| Verdict thresholds in `knowledge/icp.md` | Verdict thresholds in `config/default.yaml` | The taxonomy and the verdict logic should evolve together; one source of truth |
| Manual MEDDIC editor with `manual edit (UI)` source | Letting the agent silently update MEDDIC | Provenance matters — every state has a named source |
| `next_step.confirmed: false` when no step was set | Agent inventing a next step | Inventing next steps is the most common way "AI assistants" lie |
| Phased progress UI with elapsed timer | Single spinner | Agent runs take 3–5 min; users abandon if they can't see what's happening |

---

## 9. Success Metrics

### 9.1 Product metrics (what we'll watch)

| Metric | Target (v1) | Why this and not something else |
|---|---|---|
| **Prep brief completion rate** (run started → brief.md written) | ≥ 95% | The core promise. If this isn't reliable, nothing else matters. |
| **Brief read-through time** (time on prep tab after brief renders) | ≥ 60s median | Tells us reps actually read it; <30s would mean it's not useful |
| **MEDDIC coverage growth per call** | +1 dim from `unknown` → `partial`/`known` per call | The whole point of qualification — gaps closing |
| **Time-to-prep** (user clicks Prepare → brief renders) | ≤ 5 min P90 | Anything over 5 min and reps will go back to manual prep |
| **Manual MEDDIC edits / week / rep** | 3–10 | Tells us the editor surface is hitting the "between calls" job; 0 means it's unused, >20 means MEDDIC is too friction-y |
| **Recap completion rate** (run started → recap.md written) | ≥ 90% | Recap quality lags prep; lower bar is fine for v1 |
| **Briefs without a verdict pill** | < 10% (after taxonomy stabilises) | Most accounts should classify; high "no verdict" means taxonomy is too narrow |

### 9.2 Anti-metrics (things we explicitly will NOT optimise for)

- Number of questions per brief (capped at 5; more is worse).
- Length of the brief (capped at 700 words above-the-fold; more is worse).
- "Confidence score" of any kind (we don't produce one).
- Number of pain areas surfaced (capped at 2; we'd rather show none than fabricate).

---

## 10. Failure Modes

What does failure look like and what is the agent's fallback?

| Failure mode | Trigger | Agent behavior |
|---|---|---|
| **Apollo returns no match** | Email not found | Halt the prep; surface `stale_apollo` or `no_match` flag; do not fabricate role/company |
| **LinkedIn unavailable** | RapidAPI 4xx/5xx or no profile resolved | Continue prep without LinkedIn; flag `linkedin_missing`; pain section likely omitted (no direct quotes) |
| **Knowledge base empty for this ICP** | No KB matches at ≥0.40 relevance | Render brief without product references; flag `kb_empty` |
| **No prior `deal_state.yaml`** | First time prepping this lead | Initialize MEDDIC with all dims `unknown`; this is expected, not an error |
| **All MEDDIC dims still `unknown` after prep** | Cold lead | Brief renders correctly; questions focus on the highest-priority dimensions (Economic Buyer, Decision Process per config) |
| **Transcript too short** | < 200 words | Recap refuses to run; surface a clear error |
| **Transcript has no MEDDIC-relevant content** | Status-only call | Recap writes `meddic_diff: no_moves` and captures only what was said |
| **No next step agreed on the call** | Transcript silent on it | Recap writes `next_step.confirmed: false` — does NOT invent one |
| **Manual MEDDIC edit without evidence** | Rep promotes a dim to `known`/`partial` with empty evidence textarea | UI blocks the save; row turns red; server rejects with 400 |
| **Agent run exceeds 10 min** | Network slow, model slow | UI keeps progress indicator running; logs the long-run; rep can abort |
| **`account_fit` signal doesn't match taxonomy** | New evidence type | Goes to `noise_filtered` in research.md; never invents a new taxonomy row inline |

---

## 11. Definition of Done — v1

### 11.1 Agent definition

- [x] `agent.yaml` declares `qualification-prep` and `call-recap` triggers with explicit input schemas.
- [x] `product_boundaries` block in `agent.yaml` lists all prohibitions in code form.
- [x] `RULES.md`, `SOUL.md`, `DUTIES.md` align with the same boundaries.
- [x] All references to "sales coach", scoring, and sentiment removed from the codebase.

### 11.2 Skills

- [x] `lead-research` writes `profile.yaml` with `recent_changes`, `account_fit`, `lead_fit`, and `meddic` blocks.
- [x] `lead-research` step 6 reads the taxonomy from `knowledge/icp.md` and classifies signals into positive / negative / noise.
- [x] `qualification-prep` writes a brief that respects all caps and contains an Account Fit section between TL;DR and MEDDIC.
- [x] `qualification-prep` "Likely Pain Areas" draws only from `lead_fit.personal_pain_signals` (direct quotes); section is omitted when empty.
- [x] `call-recap` writes a recap with MEDDIC moves, new pain quotes, open questions, and next step. No scores, no sentiment, no win-prob anywhere.

### 11.3 Workflows

- [x] `qualification-prep-workflow.yaml` takes `lead_email` only; derives `lead_id`. SLA set to 300s.
- [x] `call-recap-workflow.yaml` takes `lead_id` + `transcript`. SLA set to 240s.
- [x] Old `pre-call-workflow.yaml` and `post-call-workflow.yaml` deleted.

### 11.4 Knowledge

- [x] `knowledge/icp.md` ends with a machine-readable `account_fit_taxonomy` YAML block.
- [x] Taxonomy has 3 categories × ≤3 signals each — no more.
- [x] `verdict_thresholds` defined in the same file.

### 11.5 Configuration

- [x] `config/default.yaml` has `account_fit.caps` and `qualification_prep.caps` matching the skill output.
- [x] `meddic_editor` block enables manual edits and requires evidence.
- [x] `call_recap.prohibited_outputs` explicitly enumerates every excluded behavior.

### 11.6 UI

- [x] Tabs labeled "Qualification Prep" and "Call Recap" (not "Pre-Call" / "Post-Call").
- [x] Qualification Prep form takes only `lead_email`.
- [x] Coverage card shows `known/total`, verdict pill, and an Edit MEDDIC button.
- [x] MEDDIC editor: 6 rows, 3-segment state selector, pre-suggested placeholders per dimension, server-side evidence validation.
- [x] Brief renderer parses the MEDDIC table and applies state pills + priority pills.
- [x] Verdict pill appears in the sidebar lead list when `account_fit.verdict` is set.
- [x] Phased progress indicator with elapsed timer for both prep and recap.
- [x] WCAG 2.1 AA contrast on all text; focus-visible rings; touch targets ≥ 36px; `prefers-reduced-motion` respected; `forced-colors` supported.
- [x] Lyzr brand palette (Ferra ramp + cool accent blue).

### 11.7 Backend

- [x] `GET /api/leads/:id/meddic` returns structured MEDDIC for the editor.
- [x] `PUT /api/leads/:id/meddic` merges manual edits into `deal_state.yaml`; auto-stamps `source: manual edit (UI)` and `captured_at`.
- [x] Partial PUT preserves untouched dimensions (legacy leads merge profile.yaml → deal_state.yaml on first edit).
- [x] All MEDDIC coverage reads go through a single helper (`loadMeddicForLead` / `meddicCoverageFromObj`).
- [x] `js-yaml` dependency added.
- [x] SSE streaming for agent run logs (`/api/qualification-prep` and `/api/call-recap`).

---

## 12. Testing Plan

Three layers: smoke, behavioral, content-quality. v1 is single-rep local, so
manual testing is acceptable; CI is deferred to a future version.

### 12.1 Smoke tests (run before any release)

| # | Test | Expected | How to run |
|---|---|---|---|
| S1 | Server boots | `Deal Coach → http://localhost:3000` in logs | `cd frontend && npm run dev` |
| S2 | `GET /api/leads` returns the list | JSON `{ leads: [...] }`, status 200 | `curl localhost:3000/api/leads` |
| S3 | `GET /api/leads/:id/meddic` returns 6 dims | JSON with all 6 keys, even if all `unknown` | `curl localhost:3000/api/leads/{id}/meddic` |
| S4 | `PUT /api/leads/:id/meddic` with evidence saves | 200 + updated `deal_state.yaml` on disk | `curl -X PUT ... -d '{"meddic":{"metrics":{"state":"partial","evidence":"..."}}}'` |
| S5 | `PUT /api/leads/:id/meddic` without evidence is rejected | 400 with clear error | Same as S4 with `evidence: ""` |
| S6 | Qualification prep end-to-end | Brief renders in UI; `brief.md` written; coverage card updates | UI: paste email, click Prepare |
| S7 | Call recap end-to-end | Recap renders; `deal_state.yaml` updated; coverage card updates | UI: pick lead, paste transcript, Generate |

### 12.2 Behavioral tests (run before any agent-skill release)

| # | Test | Expected behavior | Validates |
|---|---|---|---|
| B1 | Prep with no prior memory | Brief renders with all MEDDIC dims `unknown`; questions focus on Economic Buyer + Decision Process | First-time lead handling |
| B2 | Prep after one recap | MEDDIC dims set in the recap are carried forward into the brief | Carry-forward |
| B3 | Recap that promotes 2 dims to `known` | `deal_state.yaml` updated; next prep reflects them | State persistence |
| B4 | Prep on a lead with no LinkedIn match | `linkedin_missing` flag in brief; pain section omitted (no direct quotes) | Graceful degradation |
| B5 | Prep on a 1,200-person Series C with hiring sprint | `account_fit.verdict = strong_fit`; positives include funding + hiring signals | Taxonomy → verdict pipeline |
| B6 | Prep on a 20-person startup with no AI initiative | `account_fit.verdict = likely_disqualified`; negatives include "too small no budget" | Disqualifier pipeline |
| B7 | Recap with no next step in transcript | Recap shows `next_step.confirmed: false`; agent does NOT invent a next step | Honesty under absence |
| B8 | Manual MEDDIC edit promoting `economic_buyer` to `known` | `deal_state.yaml` updated; brief's MEDDIC table row updates in place | Manual edit + in-place refresh |
| B9 | Submit a 50-word transcript to recap | Recap refuses with `min_word_count` error | Min length guard |

### 12.3 Content-quality checks (spot-check every brief/recap during dev)

Run through this checklist for every output until we've shipped 10 clean briefs in a row.

**Brief:**
- [ ] TL;DR is ≤ 60 words and ends with the sharpest gap.
- [ ] Account Fit section has a verdict pill, a 1-sentence rationale, ≤3 positives, ≤2 cautions.
- [ ] Each Account Fit bullet matches a taxonomy id in `knowledge/icp.md`.
- [ ] Top 3 things to know are 3 bullets, ≤20 words each.
- [ ] MEDDIC table has exactly 6 rows.
- [ ] ≤5 discovery questions, each tagged with a dimension, each ≤30 words.
- [ ] Likely Pain Areas (if present) has verbatim direct quotes only — no inference.
- [ ] No pitch angles, no opening lines, no "you could say".
- [ ] No score, no intent, no win probability, no recommended next step.

**Recap:**
- [ ] MEDDIC moves are state diffs only (e.g. `decision_process: unknown → partial`), each backed by a verbatim quote.
- [ ] New pain entries are direct quotes only.
- [ ] Open questions are verbatim prospect questions.
- [ ] Next step is verbatim from the call OR `confirmed: false`.
- [ ] No score, no sentiment classification, no "the prospect seemed…" language.

### 12.4 Accessibility tests (manual, every UI release)

- [ ] Tab order through prep form → result → recap form is logical.
- [ ] Focus ring is visible on all interactive elements (keyboard `Tab` through the whole page).
- [ ] All form inputs have an associated `<label>` or `aria-label`.
- [ ] Skip-link works (`Tab` from page load, then `Enter`).
- [ ] `prefers-reduced-motion: reduce` removes animation transitions.
- [ ] At 200% zoom the layout still works; no horizontal scroll on prep tab.
- [ ] Verdict pill and state pill colors meet 4.5:1 contrast against their background (already verified in `style.css`).

### 12.5 Performance baselines (informational, not gated)

| Surface | Target | Currently observed |
|---|---|---|
| Qualification prep (full agent run) | < 5 min P90 | ~3–5 min observed in dev |
| Call recap (full agent run) | < 4 min P90 | ~2–4 min observed in dev |
| MEDDIC GET / PUT | < 200ms | ~90–250ms in dev (varies with disk) |
| Brief render in UI (post-fetch) | < 500ms | ~80–150ms |

---

## 13. Open questions / explicit risks

1. **Taxonomy drift.** `account_fit_taxonomy` in `knowledge/icp.md` is the single source of truth, but if it grows beyond ~10 total signals we lose the "lean" property. **Mitigation:** review the taxonomy quarterly; if it has grown, demote signals to a `secondary_taxonomy:` block that isn't used for verdict derivation.

2. **MEDDIC editor expectations.** If reps start editing MEDDIC more often than running recaps, the agent's recap step becomes optional, which weakens the deal-state record. **Mitigation:** track the ratio of manual edits to recap-driven updates; if it goes above 2:1, reconsider the editor UX.

3. **Single-rep assumption.** v1 has no concept of teams. When we go multi-rep we will need: per-lead ownership, conflict resolution on `deal_state.yaml`, and either a shared knowledge base or per-rep knowledge overrides.

4. **Knowledge base freshness.** `knowledge/index.yaml` entries are flagged stale at 6 months but not auto-rotated. **Mitigation:** add a cron-style staleness report in a future version.

5. **No CRM sync.** Eventually the deal-state record needs to flow into Salesforce. Out of scope in v1 but the data model is intentionally clean to make this easy later.

---

## 14. Decision log (for posterity)

| Date | Decision | Rationale |
|---|---|---|
| 2026-05-15 | Renamed agent from "Sales Coach" to "Deal Coach"; deleted scoring + sentiment skills | Aligning with the product principle "assistive over autonomous" |
| 2026-05-16 | Adopted MEDDIC as the sole qualification framework | Matches Lyzr's actual sales motion; configurable frameworks were over-engineering |
| 2026-05-17 | Switched UI to Lyzr brand palette + WCAG 2.1 AA | EAA compliance is non-negotiable for the EU market |
| 2026-05-17 | Added phased progress indicator with elapsed timer | Real agent runtime is 3–5 min; a spinner is not enough |
| 2026-05-18 | Added explicit two-layer intelligence (account_fit + lead_fit) | Operational complexity ≠ personal interest; conflating them inflated false confidence |
| 2026-05-18 | Added manual MEDDIC editor with pre-suggested placeholders | Reps need to update MEDDIC between calls without re-running the agent |

---

*This PRD is a living document. When a section becomes wrong, edit it — don't archive it.*
