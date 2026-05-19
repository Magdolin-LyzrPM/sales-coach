---
name: call-recap
version: '1.0'
description: |
  Post-call deal-state update for the Deal Coach Agent. Reads a call transcript,
  loads existing lead context, and extracts ONLY factual updates to the deal:
  which MEDDIC dimensions moved, new pain points surfaced (with verbatim quotes),
  the explicit next step (or its absence), and open questions raised by the
  prospect. Writes/merges `deal_state.yaml` so the next qualification-prep
  picks it up.

  This skill produces NO scores, NO performance tiers, NO sentiment/intent
  classifications, NO win probability, and NO autonomous follow-up
  recommendations. It only updates the observable record of what is now known
  about the deal.
tools_required:
  - transcript_reader
depends_on:
  - lead-research
inputs:
  - lead_id: string
  - transcript: string
  - call_number: integer
outputs:
  - transcript_{n}.md → memory/leads/{lead_id}/
  - recap_{n}.md      → memory/leads/{lead_id}/
  - deal_state.yaml   → memory/leads/{lead_id}/  (created or merged)
estimated_duration: 20-40 seconds
confidence: 1
usage_count: 0
success_count: 0
failure_count: 0
negative_examples: []
---

# Call Recap Skill

## Purpose

After a qualification call, the rep needs one thing: an updated, factual record
of where this deal now stands. The recap is **not** a coaching report. It is a
delta on `deal_state.yaml`.

The next qualification-prep run will read `deal_state.yaml` and reflect the new
state in the next brief. That feedback loop is the whole point of this skill.

## What this skill does NOT do

- Score the rep or the call.
- Identify strengths, weaknesses, or "missed opportunities" as judgements.
- Measure talk ratio as a flag or quality signal.
- Classify prospect sentiment, interest level, or "intent tier".
- Predict win probability or "likely next action".
- Recommend a follow-up plan or specific next step. The rep decides.
  (The skill *captures* the explicit next step that was agreed on the call.
  Different thing.)

If any of these creep in during generation, drop them before saving.

## Execution Steps

### Step 1: Load Lead Context

Read:
- `memory/leads/{lead_id}/profile.yaml` — required.
- `memory/leads/{lead_id}/brief.md` — if present, list which MEDDIC gaps the
  brief flagged as priority.
- `memory/leads/{lead_id}/deal_state.yaml` — current MEDDIC state. If missing,
  start from `profile.yaml.meddic`.
- `memory/leads/{lead_id}/recap_*.md` — for counting prior calls (already
  given as `call_number` input; cross-check).

If `profile.yaml` does not exist, write a minimal stub note in the recap header:
`"No prior research available; recap based on transcript only."`

### Step 2: Parse Transcript

Call `transcript_reader`. Halt if word count < 200:
```
Transcript too short for a recap ({word_count} words). Need ≥200 words.
```

From the parsed segments, capture:
- Speaker-labeled exchange (preserved verbatim into `transcript_{n}.md`).
- Approximate duration.
- Topics covered (factual list — `intro`, `discovery`, `product walkthrough`, `pricing discussion`, `objections`, `closing`, etc.).
- Verbatim quotes that map to MEDDIC dimensions or pain.

Do **not** compute talk ratio. Do not classify segments by "quality".

### Step 3: MEDDIC State Diff

For each of the six MEDDIC dimensions, decide the new state using **only** what
appears in the transcript:

| Promotion | Rule |
|---|---|
| → `known` | A prospect (or AE confirmed by prospect) quote that directly answers the dimension. Capture the verbatim quote. |
| → `partial` | The dimension was discussed but the answer was incomplete or hedged. Capture the closest quote. |
| stays `unknown` | Not raised, or raised and deflected. |

**Never downgrade** a dimension that was `known` in the prior `deal_state.yaml`,
unless the prospect explicitly contradicts the prior evidence (record this as a
`conflicts` entry).

Each promoted dimension gets:

```yaml
state: known | partial
evidence: "{verbatim quote, 1 sentence}"
source: "recap call #{n}"
captured_at: ISO 8601
```

### Step 4: New Pain Areas

Scan prospect turns for new pain not already in `profile.yaml.linkedin.pain_signals`
or prior recaps. Each new pain requires a verbatim quote.

```yaml
new_pain:
  - label: string                 # 3-6 words
    quote: string                 # verbatim, prospect's words
    speaker_turn_index: integer
    category: operational | technical | strategic | team
```

Cap at 3 new pain entries. If more emerge, keep the three with the most explicit
quotes (longest direct statement of the problem).

### Step 5: Open Questions Raised by the Prospect

Capture verbatim any question the prospect asked that was **not fully answered**
on the call. These become open items the next brief will surface.

```yaml
open_questions:
  - quote: string                 # verbatim prospect question
    topic: pricing | integration | security | timeline | references | other
    answered_on_call: boolean
```

Cap at 5.

### Step 6: Next Step (Factual Capture Only)

If the call ended with a confirmed next step, capture it verbatim:

```yaml
next_step:
  confirmed: true
  description: "{verbatim agreement, e.g. 'Demo on May 21st 2pm ET with Sarah + Head of IT'}"
  who_committed: "ae | prospect | both"
  date_mentioned: ISO 8601 | "no specific date"
```

If no next step was confirmed:

```yaml
next_step:
  confirmed: false
  description: null
  notes: "No specific next step agreed before the call ended."
```

Do not invent or recommend a next step. If the AE said "I'll follow up", that
is `confirmed: false` (a one-sided intention is not a confirmed step).

### Step 7: Conflicts (Optional Section)

If the call contradicted information in `profile.yaml` or prior recaps, record
it without judgement:

```yaml
conflicts:
  - field: "company.headcount"
    prior: 1200
    on_call: "around 1,800 now after the acquisition"
    source: "recap call #{n}, prospect turn {i}"
```

### Step 8: Write `transcript_{n}.md`

Raw parsed transcript with speaker labels and topic markers. No annotation.

### Step 9: Merge and Write `deal_state.yaml`

```yaml
lead_id: string
last_updated: ISO 8601
last_recap_call: integer

meddic:
  metrics:           { state: ..., evidence: ..., source: ..., captured_at: ... }
  economic_buyer:    { ... }
  decision_criteria: { ... }
  decision_process:  { ... }
  identify_pain:     { ... }
  champion:          { ... }

new_pain_cumulative:
  - { label, quote, source: "recap call #{n}", category, captured_at }

open_questions_cumulative:
  - { quote, topic, source: "recap call #{n}", answered: boolean }

next_step:
  confirmed: boolean
  description: string | null
  who_committed: string | null
  date_mentioned: string | null
  source_call: integer

conflicts:
  - { field, prior, on_call, source }

call_history:
  - call_number: integer
    date: ISO 8601
    meddic_known_count: integer
    next_step_confirmed: boolean
```

Merging rules:
- MEDDIC: take the **most recent** `known` per dimension; never overwrite `known`
  with `partial` or `unknown` unless `conflicts` records the contradiction.
- `new_pain_cumulative` and `open_questions_cumulative` are appended, not replaced.
- `next_step` is replaced by the latest call's value.

### Step 10: Write `recap_{n}.md`

This is the human-readable artefact for the rep. **Strictly factual**, no
adjectives.

```markdown
# Call Recap — {Full Name} ({Title} at {Company})
**Call #{n}** · {date} · Duration ~{duration} min · Topics: {topics list}

## MEDDIC moves on this call
| Dimension | Before | After | Evidence (verbatim) |
|---|---|---|---|
| Metrics | {state} | {state} | "{quote or —}" |
| Economic Buyer | {state} | {state} | "{quote or —}" |
| Decision Criteria | {state} | {state} | "{quote or —}" |
| Decision Process | {state} | {state} | "{quote or —}" |
| Identify Pain | {state} | {state} | "{quote or —}" |
| Champion | {state} | {state} | "{quote or —}" |

**Coverage after this call:** {known_count}/6 known, {partial_count}/6 partial.

## New pain surfaced
- **{Label}** — "{verbatim quote}" *(prospect, turn {i}, category: {category})*
- ...
*(Omit section if none.)*

## Open questions the prospect raised
- "{verbatim quote}" — topic: {topic} — {answered on call: yes/no}
- ...
*(Omit section if none.)*

## Next step
- **Confirmed:** Yes / No
- **What was agreed:** "{verbatim}" *(or: No specific next step agreed.)*
- **Who committed:** {ae / prospect / both / —}
- **Date:** {date / —}

## Conflicts with prior context
- {field}: prior "{value}" → on this call "{value}"
*(Omit section if none.)*

---
<details>
<summary>Full parsed transcript</summary>

See `transcript_{n}.md`.

</details>
```

## Quality Rules

- Every MEDDIC promotion needs a verbatim quote. No quote → state stays as it was.
- New pain entries require verbatim quotes from the prospect.
- "No specific next step agreed" is a fully valid output. Do not invent one.
- The recap contains **no** judgements of the rep's performance.
- The recap contains **no** sentiment classification of the prospect.
- The recap contains **no** prediction of what happens next.
