---
name: qualification-prep
version: '1.0'
description: |
  Produces a 2-minute pre-call qualification brief for the Deal Coach Agent.
  Reads the lead profile + carried-forward MEDDIC state from memory, then
  writes a brief.md that answers exactly one question: "What should this rep
  know before the next qualification conversation?"

  The brief is short, prioritised, and evidence-tagged. It contains no scores,
  no sentiment, no win probability, no autonomous next steps, and no scripts.
tools_required:
  - knowledge_search
depends_on:
  - lead-research
inputs:
  - lead_id: string
outputs:
  - brief.md → memory/leads/{lead_id}/brief.md
estimated_duration: 15-30 seconds
confidence: 1
usage_count: 0
success_count: 0
failure_count: 0
negative_examples: []
---

# Qualification Prep Skill

## Purpose

The rep has 2 minutes before the call. They need to know:

1. Who is on the other end and what changed about them recently.
2. Which MEDDIC dimensions are unknown (the qualification gaps).
3. The five highest-impact questions to ask to close those gaps.
4. The 1–2 pain areas most likely to come up, with evidence.

That is the whole product. Anything else is a distraction.

## Hard Caps (refuse to exceed)

| Section | Cap |
|---|---|
| TL;DR | ≤ 60 words, one paragraph |
| **Account Fit positives** | ≤ 3 bullets |
| **Account Fit cautions** | ≤ 2 bullets |
| "Top 3 things to know" | exactly 3 bullets, each ≤ 20 words |
| What's New | 0–3 bullets (lead-level only) |
| MEDDIC table | exactly 6 rows |
| Discovery questions | ≤ 5, each ≤ 30 words |
| Likely pain areas | ≤ 2 |
| Brief total (above the fold) | ≤ 700 words |

If candidate content exceeds a cap, drop the lowest-evidence item. Never spill.

## Execution Steps

### Step 1: Load

Read from memory:
- `memory/leads/{lead_id}/profile.yaml` — primary input (includes `meddic`, `recent_changes`, `knowledge_matches`, `prior_context`).
- `memory/leads/{lead_id}/recap_*.md` — latest only, for the "since last call" framing.
- `memory/leads/{lead_id}/deal_state.yaml` — if present, MEDDIC source of truth.

If `profile.yaml` is missing → halt:
```
No research found for {lead_id}. Run qualification-prep-workflow first.
```

If both `profile.yaml.meddic` and `deal_state.yaml` exist, prefer
`deal_state.yaml` for MEDDIC `known` cells (recaps are stronger than research
inferences).

### Step 2: Classify the Lead

These classifications only steer **what** to prioritise; they never become rep advice.

**Seniority frame** (from `person.seniority`):
| Apollo value | Frame |
|---|---|
| c_suite / owner / founder | Executive — business outcomes, ROI |
| vp | Strategic — scale, team, efficiency |
| director | Operational — process, productivity |
| manager / individual_contributor | Tactical — day-to-day pain |

**Company stage** (from `company.size_tier`):
| size_tier | Frame |
|---|---|
| startup | Speed, cost, competitive edge |
| smb | Growth without headcount |
| mid_market | Scale, standardisation, ROI |
| enterprise | Security, compliance, integration, procurement |

**Intel level** (from `data_quality`):
| Combination | Intel |
|---|---|
| `apollo_data_found=true` + `linkedin_intelligence_available=true` | Full |
| `apollo_data_found=true` + LinkedIn missing/low confidence | Partial |
| `apollo_data_found=false` | Halt (handled in lead-research) |

### Step 3: MEDDIC Gap Map

Build the 6-row table. Priority of closing the gap is computed:

| Dimension | If state = | Priority |
|---|---|---|
| Economic Buyer | unknown | High |
| Decision Process | unknown | High |
| Metrics | unknown | High |
| Decision Criteria | unknown | Med |
| Champion | unknown | Med |
| Identify Pain | unknown | Med |
| any | partial | Med (downgrade to Low if recent evidence) |
| any | known | — (omit from priorities) |

When `prior_context.prior_recaps > 0` and Economic Buyer / Decision Process /
Metrics are still `unknown`, flag the row with `⚠` — those gaps are now
overdue.

### Step 4: Discovery Questions (≤ 5)

For each High-priority gap, generate one question. Then fill remaining slots
with Med-priority gaps in the order above. Max 5.

Each question:
- Targets exactly one MEDDIC dimension (tagged in the output).
- ≤ 30 words.
- Uses the lead's actual title, company, or a pain signal from `recent_changes`
  to anchor it (no generic "tell me about your challenges").
- Is a real open question — no "would it be great if…" leading questions.

Template patterns (rewrite for the specific lead — do not emit verbatim):

| Dimension | Pattern |
|---|---|
| Metrics | "When you imagine fixing {pain}, what's the number that would move — and by how much?" |
| Economic Buyer | "Who else, beyond you, has to be comfortable with this before it goes ahead?" |
| Decision Criteria | "When you've evaluated tools in this space before, what made you say yes — or no?" |
| Decision Process | "Walk me through how a decision like this typically gets made on your side — stages, sign-offs, timing." |
| Identify Pain | "On a normal week, where does {process} cost you the most time?" |
| Champion | "Who else on the team feels this as sharply as you do?" |

### Step 5: Likely Pain Areas (≤ 2) — lead-level only

Eligibility: must come from `profile.yaml.lead_fit.personal_pain_signals`
(direct verbatim quotes by the lead). **Inferred pain signals are NOT
eligible** — they may inform the discovery questions, but they do not get
their own section in the brief. This prevents inflated confidence.

If `personal_pain_signals` is empty, the section is **omitted entirely**.
That's a faithful signal to the rep: we don't have direct evidence yet, so
they should open with discovery questions, not a pain hypothesis.

Each pain area:
- One label (3–6 words).
- One evidence line: the verbatim quote + source + date.
- One "why it matters to this person" line (≤ 1 sentence) tied to seniority frame.
- Confidence: `High` (direct quote within 30 days) / `Med` (older direct quote
  or recap quote).

**No "our solution" / "our angle" / "open with…" lines.** That is selling, not preparation.

### Step 6: Top 3 Things to Know

Three bullets, ranked. Each bullet ≤ 20 words. Build them from this priority order:

1. The strongest account-fit signal (positive or negative — whichever has
   higher impact and is more actionable on this call).
2. Highest-priority MEDDIC gap.
3. Either the strongest direct personal pain quote **or** a critical
   data-quality flag (`stale_apollo`, `linkedin_missing`, `kb_empty`, or
   `account_fit.verdict = likely_disqualified`).

If a slot is empty, shift up; still cap at 3.

### Step 7: TL;DR

≤ 60 words, one paragraph. Must include:
- Who they are (title + company + seniority frame in one phrase).
- What changed since last touch (or "no changes detected").
- The single sharpest gap to close on this call.

No adjectives like "exciting", "promising", "interested". Neutral, factual.

### Step 8: Write brief.md

```markdown
# {Full Name} — {Title} at {Company}
{Seniority frame} · {size_tier} · Intel: {Full | Partial} · Researched {date}

> **TL;DR** — {60-word neutral synthesis ending with the sharpest gap.}

## Account Fit — {Strong fit / Mixed fit / Weak fit / Likely disqualified}
*{1-sentence rationale citing the 1–2 strongest signals.}*

**Why they'd buy (top {n}):**
- 🟢 **{Operational complexity | Pressure}** — {label}. *Source: {source}.*
- ...
*(Cap 3. Omit bullet group if zero positive signals.)*

**Watch-outs ({n}):**
- 🔴 {label} — {evidence}. *Source: {source}.*
- ...
*(Cap 2. Omit if zero negative signals.)*

*{N noise signals filtered — see Full research.}*

## Top 3 things to know
1. {≤20 words}
2. {≤20 words}
3. {≤20 words}

## What's New
- {lead-level change} — {source}
- ...
*(Omit this section if `recent_changes` is empty. **Lead-level changes only** —
 company-level events live in Account Fit.)*

## MEDDIC Gap Map
| Dimension | State | Evidence | Priority to close |
|---|---|---|---|
| Metrics | {state} | {evidence or —} | {High / Med / — / ⚠ overdue} |
| Economic Buyer | {state} | {evidence or —} | {…} |
| Decision Criteria | {state} | {evidence or —} | {…} |
| Decision Process | {state} | {evidence or —} | {…} |
| Identify Pain | {state} | {evidence or —} | {…} |
| Champion | {state} | {evidence or —} | {…} |

## Top 5 Questions (priority order)
1. **[Decision Process]** {question, ≤30 words}
2. **[Metrics]** {…}
3. **[Economic Buyer]** {…}
4. **[Decision Criteria]** {…}
5. **[Champion]** {…}
*(Number of questions equals number of meaningful gaps, max 5.)*

## Likely Pain Areas
*(Drawn only from `lead_fit.personal_pain_signals`. Omit entire section if
none. Inferred pain stays out of this section; it shapes the questions instead.)*

### 1. {Label} — {High / Med confidence}
- **Evidence:** "{verbatim quote}" — {source: LinkedIn 2026-04-21 / Recap call #2}
- **Why it matters to them:** {one line tied to seniority frame}

### 2. {Label} — {confidence}
{...}

## Data Quality Flags
- {flag} *(omit section if no flags)*

<details>
<summary>Full research (evidence, quotes, KB matches)</summary>

{Embed the relevant chunks from research.md: pain signal quotes with full dates,
all KB matches with summaries, MEDDIC evidence sources expanded, prior recap
references.}

</details>
```

## Quality Checks Before Saving

- [ ] TL;DR ≤ 60 words and contains the sharpest gap.
- [ ] Account Fit section present with verdict, rationale, ≤3 positives, ≤2 cautions.
- [ ] Every Account Fit bullet maps to a taxonomy row in `knowledge/icp.md` (no improvised signal types).
- [ ] Exactly 3 "Top 3 things to know" bullets.
- [ ] MEDDIC table has 6 rows.
- [ ] ≤ 5 discovery questions; each tagged with a dimension; each ≤ 30 words.
- [ ] ≤ 2 pain areas; each backed by a verbatim direct quote (never inference).
- [ ] No pitch angles, no opening lines, no "you could say".
- [ ] No score, no intent, no win probability, no recommended next step.
- [ ] Above-the-fold word count ≤ 700.
- [ ] All claims have a source label.
