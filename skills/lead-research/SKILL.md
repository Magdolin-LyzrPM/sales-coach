---
name: lead-research
version: '2.0'
description: |
  Foundation skill for the Deal Coach Agent. Combines Apollo enrichment +
  LinkedIn profile resolution + LinkedIn post analysis + recent-change
  extraction + prior-memory load + knowledge base search to build a complete,
  evidence-tagged intelligence profile for one lead. Every downstream output
  depends on the integrity of this pass.
tools_required:
  - apollo_lookup
  - linkedin_profile_lookup
  - linkedin_posts_fetcher
  - knowledge_search
inputs:
  - lead_id: string
  - lead_email: string
outputs:
  - profile.yaml      → memory/leads/{lead_id}/profile.yaml
  - research.md       → memory/leads/{lead_id}/research.md
estimated_duration: 45-90 seconds
confidence: 1
usage_count: 1
success_count: 1
failure_count: 0
negative_examples: []
---

# Lead Research Skill

## Purpose
Build the most complete picture of a lead **and the current state of the deal**
before any qualification brief is written. Output is a structured `profile.yaml`
+ a narrative `research.md`, both annotated with the source of every claim.

Nothing in this skill scores the rep, predicts intent, or recommends a next step.
It collects observable facts.

## Execution Steps

### Step 1: Load Prior Memory for This Lead

Before calling any external API, check `memory/leads/{lead_id}/` for existing artefacts:

| File | Used as |
|---|---|
| `profile.yaml` | Previous research baseline (for staleness checks + change detection). |
| `deal_state.yaml` | Current MEDDIC state from prior recaps. **Carry this forward.** |
| `recap_*.md` | Prior call notes — pull verbatim "new pain" and "open questions" sections. |
| `brief.md` | Previous brief — for diff against new research. |

If `memory/leads/{lead_id}/` does not exist, create it. No prior memory is fine.

Record in `research.md` under "Prior Context": how many prior calls exist,
when the last brief was generated, and what the MEDDIC state was at the end of
the previous recap.

### Step 2: Apollo Enrichment

Call `apollo_lookup` with `lead_email`.

If Apollo returns no data → **halt**:
```
Apollo returned no results for {lead_email}.
Verify the email and retry. Cannot prepare brief without lead data.
```

Extract:
- Full name, title, seniority
- Company: name, industry, headcount, funding stage, website, revenue (if any)
- LinkedIn URL (record as `apollo_linkedin_url`)
- Location (city, country)
- Last 3 roles (for tenure inference + role-change detection)
- Apollo `updated_at` timestamp (for staleness)

If Apollo `updated_at` > 90 days ago → set `stale_apollo = true`.

### Step 3: LinkedIn Profile URL Resolution

1. Apollo returned a `linkedin_url` → use it, `linkedin_source = "apollo"`.
2. Otherwise call `linkedin_profile_lookup` with `first_name`, `last_name`, `company_name`.
   - confidence > 0.70 → use it, `linkedin_source = "rapidapi"`.
   - 0.40 ≤ confidence ≤ 0.70 → use it, set `linkedin_low_confidence = true`.
   - confidence < 0.40 → `linkedin_url = null`, `linkedin_missing = true`.

Log the resolution path in `research.md`.

### Step 4: LinkedIn Posts Fetch

If `linkedin_url` is not null, call `linkedin_posts_fetcher`. Parse and extract:

**Pain signals** (text matches across these patterns):
- Operational: "manual process", "takes too long", "wasting time", "can't scale"
- Technical: "integration", "data silos", "legacy", "no visibility"
- Team/Org: "hiring", "team overwhelmed", "too many tools"
- Strategic: "missed targets", "churn", "pipeline problems", "CAC"

**Engagement profile** (not for sentiment, only for engagement intensity):
- Posts per month
- Avg reactions per post
- Top 3–5 themes written about

**Posting recency:** most recent post date.

If `linkedin_url` is null or posts array is empty → `linkedin_intelligence_available = false`
and note it prominently. Do **not** fabricate signals.

### Step 5: Recent Changes Extraction

Goal: answer "what changed *about this person's situation* in the last 30–90 days?"
**This step is lead-level only.** Company-level events (funding, AI strategy
announcements, hiring sprints) are *not* `recent_changes` — they belong in
`account_fit` (Step 6). Keeping the two layers separate is the whole point.

Look at:
- **Role change**: compare current Apollo `title` to last role in `employment_history`
  (or to `profile.yaml.person.title` if prior memory exists).
- **Recent posts (≤30 days)**: extract topic + 1-line summary if the lead
  *personally authored* them (skip reposts).

Write into `profile.yaml.recent_changes`:

```yaml
recent_changes:
  - type: role_change | personal_post | unknown
    summary: string                # one line
    source: linkedin_post_{date} | apollo | prior_memory
    detected_at: ISO 8601
```

Cap at 3 items. Empty list is a valid output. Never invent change.

### Step 6: Account Signal Scan (new — produces account_fit)

Goal: answer **"why would *this company* need Lyzr's AI infrastructure?"** —
separately from "what's this person interested in?" These are two layers and
the brief must keep them separate.

#### 6.1 Load the taxonomy

Read `knowledge/icp.md` and parse the `account_fit_taxonomy:` block at the
bottom. That YAML block is the source of truth for what counts as a signal,
what counts as noise, and how the verdict is computed. **Never invent new
signal types here** — if something doesn't match a row in the taxonomy, it's
noise and goes to `noise_filtered`.

#### 6.2 Scan and classify

Walk every piece of company-level evidence you collected:

- Apollo `company.description`, `funding_stage`, `estimated_num_employees`, `industry`.
- LinkedIn posts authored by the lead **about the company** (not personal interests).
- Company-side LinkedIn signals visible from the posts feed (mentions of hiring,
  AI Foundry, agent count, platform projects).
- Prior `recap_*.md` quotes that describe the company's posture.

For each piece of evidence, match it against exactly one taxonomy row's
`evidence_pattern`. Classify:

- Matches a `polarity: positive` row → `positive_signals` candidate.
- Matches a `polarity: negative` row → `negative_signals` candidate.
- Matches no row, or matches a `noise_examples` entry → `noise_filtered`.

**Do not classify a signal as both.** If evidence is genuinely ambiguous,
prefer `noise_filtered`. Brevity beats false confidence.

#### 6.3 Cap and rank

- Keep **top 3 positive signals** by impact (high before med; tie-break by
  recency).
- Keep **top 2 negative signals** by impact.
- Everything else, including all noise, goes into `noise_filtered`. This list
  is visible only in `research.md`, never in the brief.

#### 6.4 Derive the verdict

Apply `verdict_thresholds` from the taxonomy in order
(`likely_disqualified` → `weak_fit` → `mixed_fit` → `strong_fit`), top down.
First match wins. Write a 1-sentence `rationale` tied to the 1–2 highest-impact
signals.

#### 6.5 Write into profile.yaml

```yaml
account_fit:
  verdict: strong_fit | mixed_fit | weak_fit | likely_disqualified
  rationale: "{1 sentence, references the 1–2 strongest signals}"
  positive_signals:           # cap 3
    - id: {taxonomy id, e.g. ai_hiring_burst}
      category: operational_complexity | pressure
      label: "{≤10 words, human-readable}"
      evidence: "{quote or fact, ≤1 sentence}"
      source: "linkedin_post_{date} | apollo | news_{date} | recap_{n}"
      impact: high | med
  negative_signals:           # cap 2
    - id: {taxonomy id}
      label: "{≤10 words}"
      evidence: "{fact, ≤1 sentence}"
      source: string
      impact: high | med
  noise_filtered:             # uncapped; rendered only in research.md
    - "{1-sentence description of what was rejected and why}"
```

### Step 7: Lead-Level Fit (new — produces lead_fit)

This block is strictly about the *person*. Inferences are fine but must be
labelled. Personal pain signals must be **direct quotes** from the lead's own
posts or prior recaps — no role/industry inference dressed up as a quote.

```yaml
lead_fit:
  buying_role_strength: strong | partial | weak    # derived: seniority × size_tier
  topical_alignment: [theme1, theme2, theme3]      # from LinkedIn themes vs Lyzr KB
  personal_pain_signals:                            # only from direct quotes
    - quote: "{verbatim from the lead's own post or recap}"
      date: ISO 8601
      source: "linkedin_post_{date} | recap_{n}"
      category: operational | technical | strategic | team
  inferred_pain_signals:                            # role/industry inference, labelled
    - text: "{1-sentence inference}"
      source: "inferred from {role}+{size_tier}"
      confidence: med | low
```

If a "pain signal" came from a role/industry inference, it goes in
`inferred_pain_signals`, **not** `personal_pain_signals`. The qualification
brief draws pain areas only from `personal_pain_signals`.

### Step 8: Knowledge Base Search

Call `knowledge_search` with:

```yaml
industry: {Apollo company.industry}
role_level: {Apollo seniority}
company_size: {derived from headcount, see Step 9}
pain_points: {categories from Step 7.personal_pain_signals}
free_text: "{title} at {company} in {industry}"
```

Keep top 3–5 results. Log each with `relevance_score`, `entry_id`, `entry_type`.

### Step 9: Derive Company Size

| Headcount | size_tier |
|---|---|
| < 50 | startup |
| 50–500 | smb |
| 501–5,000 | mid_market |
| > 5,000 | enterprise |

### Step 10: Carry MEDDIC State Forward

If `deal_state.yaml` exists from a prior recap, copy it forward into the new
`profile.yaml.meddic`. Do not overwrite `known` entries from a prior recap with
fresh inferences. The recap skill is the only source of `known` MEDDIC values.

If no `deal_state.yaml` exists, initialise:

```yaml
meddic:
  metrics:           { state: unknown, evidence: null, source: null }
  economic_buyer:    { state: unknown, evidence: null, source: null }
  decision_criteria: { state: unknown, evidence: null, source: null }
  decision_process:  { state: unknown, evidence: null, source: null }
  identify_pain:     { state: unknown, evidence: null, source: null }
  champion:          { state: unknown, evidence: null, source: null }
```

This skill may upgrade an `unknown` to `partial` based on inference (with a
clearly labelled evidence string), but never to `known`.

Examples of legitimate `partial` promotions from research:
- A LinkedIn post quoting a specific pain → `identify_pain: partial`.
- Apollo seniority `c_suite` for a small company → `economic_buyer: partial` with
  evidence `"Inferred from {seniority} at {size_tier}"`.

### Step 11: Write profile.yaml

```yaml
lead_id: string
research_date: ISO 8601
research_pass: integer            # increments every time this skill runs

person:
  first_name: string
  last_name: string
  full_name: string
  email: string
  title: string
  seniority: string
  city: string
  country: string

company:
  name: string
  industry: string
  size_tier: startup | smb | mid_market | enterprise
  headcount: integer
  funding_stage: string
  annual_revenue: string | null
  website: string
  description: string

linkedin:
  url: string | null
  source: apollo | rapidapi | null
  low_confidence: boolean
  intelligence_available: boolean
  posts_analyzed: integer
  most_recent_post_date: ISO 8601 | null
  top_themes: [string]
  # raw extracted pain quotes — split into lead_fit below (do not consume from here in the brief)

recent_changes:                  # LEAD-LEVEL ONLY (role change, personal posts)
  - type: role_change | personal_post
    summary: string
    source: string
    detected_at: ISO 8601

account_fit:                     # ACCOUNT-LEVEL — "why would this company need Lyzr?"
  verdict: strong_fit | mixed_fit | weak_fit | likely_disqualified
  rationale: string              # 1 sentence
  positive_signals:              # cap 3
    - id: string                 # taxonomy id from knowledge/icp.md
      category: operational_complexity | pressure
      label: string              # ≤ 10 words
      evidence: string           # ≤ 1 sentence
      source: string
      impact: high | med
  negative_signals:              # cap 2
    - id: string
      label: string
      evidence: string
      source: string
      impact: high | med
  noise_filtered:                # uncapped, research.md only
    - string

lead_fit:                        # LEAD-LEVEL — "what does this person care about?"
  buying_role_strength: strong | partial | weak
  topical_alignment: [string]
  personal_pain_signals:         # direct quotes only
    - quote: string
      date: ISO 8601
      source: "linkedin_post_{date} | recap_{n}"
      category: operational | technical | strategic | team
  inferred_pain_signals:         # role/industry inference, labelled
    - text: string
      source: "inferred from {role}+{size_tier}"
      confidence: med | low

knowledge_matches:
  - entry_id: string
    title: string
    relevance_score: float
    entry_type: string
    file_path: string

meddic:
  metrics:           { state: known | partial | unknown, evidence: string | null, source: string | null }
  economic_buyer:    { state: ..., evidence: ..., source: ... }
  decision_criteria: { state: ..., evidence: ..., source: ... }
  decision_process:  { state: ..., evidence: ..., source: ... }
  identify_pain:     { state: ..., evidence: ..., source: ... }
  champion:          { state: ..., evidence: ..., source: ... }

prior_context:
  prior_briefs: integer
  prior_recaps: integer
  last_brief_date: ISO 8601 | null
  last_recap_date: ISO 8601 | null

data_quality:
  apollo_data_found: boolean
  stale_apollo: boolean
  linkedin_intelligence_available: boolean
  linkedin_low_confidence: boolean
  knowledge_matches_count: integer
  kb_empty: boolean
```

### Step 12: Write research.md

Structured for human skim, not for the brief reader. The brief is what the rep
sees. `research.md` is the audit trail.

```markdown
# Lead Research: {Full Name}
**Research Date**: {date} (pass #{research_pass})
**Lead ID**: {lead_id}

## Prior Context
- Prior briefs: {n}
- Prior recaps: {n}
- Last brief: {date | none}
- MEDDIC carried forward: {known}/{6}

## Professional Background
- **Name**: {Full Name}
- **Title**: {Title} at {Company}
- **Seniority**: {seniority}
- **Location**: {City, Country}
- **Last 3 roles**: {bullets with dates}

## Company Context
- **Company**: {name}
- **Industry**: {industry}
- **Size**: {size_tier} ({headcount} employees)
- **Funding**: {stage}
- **About**: {short description}

## LinkedIn Intelligence
*(Source: {apollo / rapidapi / unavailable}, posts: {n})*

- Most recent post: {date | none}
- Top themes: {theme1}, {theme2}, {theme3}

## Account Fit — {verdict}
*Rationale:* {1 sentence}

**Positive signals (top {n}):**
- [{category}] {label} — "{evidence}" *(source: {source}, impact: {high/med})*
- ...

**Negative signals (top {n}):**
- {label} — "{evidence}" *(source: {source}, impact: {high/med})*
- ...

**Noise filtered ({count}):**
- {1-line description}
- ...

## Lead Fit (the person, not the company)
- **Buying role strength:** {strong / partial / weak}
- **Topical alignment:** {theme1}, {theme2}
- **Personal pain signals (direct quotes):**
  - "{quote}" — {date} *(source: {source}, category: {category})*
  - ...
- **Inferred pain signals (labelled):**
  - {text} — *(inferred from {role}+{size_tier}, confidence: {med/low})*

## Recent Changes (lead-level, last 30–90 days)
- {change type}: {summary} — source: {source}, detected: {date}
- ... (or "No detected lead-level changes since last research pass.")

## Knowledge Base Matches
| # | Entry | Relevance | Why it matched |
|---|---|---|---|
| 1 | {entry_id} — {title} | {score} | {reason} |
| ... |

## MEDDIC Snapshot (after this research pass)
| Dimension | State | Evidence | Source |
|---|---|---|---|
| Metrics | {state} | {evidence} | {source} |
| Economic Buyer | {state} | {evidence} | {source} |
| Decision Criteria | {state} | {evidence} | {source} |
| Decision Process | {state} | {evidence} | {source} |
| Identify Pain | {state} | {evidence} | {source} |
| Champion | {state} | {evidence} | {source} |

## Data Quality Notes
- {stale_apollo flag if set}
- {linkedin_low_confidence flag if set}
- {kb_empty flag if set}
```

## Quality Rules

- Never proceed if Apollo returns no data.
- LinkedIn empty → document it; never fabricate posts or pain signals.
- `meddic.*.state = known` may only come from a recap or a manual UI edit by
  the rep, never from this skill.
- `account_fit.positive_signals` and `negative_signals` must each match a row
  in `knowledge/icp.md` → `account_fit_taxonomy`. No improvised signal types.
- `lead_fit.personal_pain_signals` must be verbatim direct quotes. Role/industry
  inferences go into `inferred_pain_signals` only.
- `research_date` is mandatory. Stale research is dangerous; flag, don't bury.
- `research.md` is the long-form audit trail; the brief is the short-form
  rep-facing artefact written by the `qualification-prep` skill.
