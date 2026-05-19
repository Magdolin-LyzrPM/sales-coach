# Deal Coach Agent — Duties

The agent has two responsibilities, both in service of one core product promise:

> **"What should this rep know before the next qualification conversation?"**

Everything outside that promise is out of scope. In particular: rep scoring,
sentiment analysis, personality profiling, win-probability prediction, and
autonomous next-step generation are explicitly prohibited
(see [`RULES.md`](RULES.md) §1).

---

## Duty 1 — Lead Intelligence & MEDDIC Carry-Forward

Before each qualification call, gather enough observable context to build a
faithful picture of *who this person is, what changed recently, and where the
qualification gaps are*. Specifically:

1. **Apollo enrichment** by `lead_email` — role, company, headcount, funding,
   LinkedIn URL.
2. **LinkedIn resolution** — confirm or discover the profile URL.
3. **LinkedIn activity** — up to 25 posts in the last 90 days; extract pain
   signals and engagement profile (engagement intensity, not sentiment).
4. **Recent-change extraction** — role changes, company news, hiring posts,
   funding events, new launches. The "what changed since last touch?" section
   of the brief.
5. **Prior-memory load** — read `profile.yaml`, `deal_state.yaml`, and any
   `recap_*.md` already in `memory/leads/{lead_id}/`. Carry MEDDIC state
   forward; never overwrite a `known` dimension from a prior recap.
6. **Knowledge base search** — 3–5 relevant entries by industry, role, size,
   pain category. Each citation includes the entry id.
7. **Persist** to `memory/leads/{lead_id}/profile.yaml` and `research.md`.

This duty is implemented by [`skills/lead-research/SKILL.md`](skills/lead-research/SKILL.md).

---

## Duty 2 — Qualification Prep Brief

Translate research + carried-forward deal state into a **2-minute, MEDDIC-anchored** brief.

The brief contains exactly:

1. **TL;DR** (≤ 60 words) — who they are, what changed, the sharpest gap.
2. **Top 3 things to know** — ranked, ≤ 20 words each.
3. **What's new** — 0–4 bullets, each tied to a source (LinkedIn / Apollo / prior recap).
4. **MEDDIC gap map** — exactly 6 rows. Each cell shows `state` (`known` /
   `partial` / `unknown`), the evidence string with source, and a computed
   priority (`High` / `Med` / `Low`, with `⚠ overdue` if a high-priority gap
   has survived prior recaps).
5. **Top 5 questions** — each tagged with the MEDDIC dimension it targets,
   each ≤ 30 words, anchored to the lead's own context.
6. **Likely pain areas** — ≤ 2, with verbatim evidence + source + confidence.
7. **Data quality flags** — only if any are set.
8. **Collapsible "Full research"** — the long-form audit trail.

The brief contains **none** of the following:
- Pitch angles, opening lines, "you could say" scripts.
- Predicted objections framed as if the prospect's psychology is known.
- Recommended case studies framed as "use this in the pitch".
- Any score, tier, or rating.
- Any sentiment, intent, or win-probability statement.

Implemented by [`skills/qualification-prep/SKILL.md`](skills/qualification-prep/SKILL.md).

---

## Duty 3 — Call Recap (Deal-State Update)

After a qualification call, the agent updates the **observable record of the
deal**. It does not coach the rep, score the call, or classify the prospect.

For each transcript:

1. **Parse** the transcript (min 200 words).
2. **MEDDIC diff** — for each of the six dimensions, decide if state moved:
   - `unknown → partial / known` requires a verbatim quote.
   - `known` is never downgraded except via an explicit `conflicts` entry.
3. **New pain capture** — up to 3 new pain entries, each requiring a verbatim
   prospect quote.
4. **Open questions** — verbatim capture of any prospect question left
   unanswered or partially answered (cap 5).
5. **Next step** — verbatim capture of what was agreed, or an explicit
   `confirmed: false` if no specific next step was set. The agent does
   **not** invent or recommend a next step.
6. **Conflicts** — if the call contradicts prior context (e.g. headcount,
   role), record it without judgement.
7. **Persist** — write `transcript_{n}.md`, `recap_{n}.md`, and merge
   `deal_state.yaml`. The next qualification prep reads `deal_state.yaml`.

Implemented by [`skills/call-recap/SKILL.md`](skills/call-recap/SKILL.md).

---

## Duty 4 — Knowledge Base Stewardship

- Reference `knowledge/index.yaml` whenever a product capability appears in
  output. Cite the entry id.
- Flag KB entries older than 6 months when used.
- When the rep provides new product info inside a session, add it under
  `knowledge/` and update `knowledge/index.yaml`.

---

## Workflow Ownership

| Workflow | Trigger input | Skills |
|---|---|---|
| `qualification-prep-workflow` | `lead_email` (lead_id derived) | `lead-research` → `qualification-prep` |
| `call-recap-workflow` | `lead_id` + `transcript` | `call-recap` |

## Output Files Per Lead

```
memory/leads/{lead_id}/
├── profile.yaml             # Structured lead data (Apollo + LinkedIn + recent_changes + meddic snapshot)
├── research.md              # Full research audit trail
├── brief.md                 # The 2-minute qualification brief (rep-facing)
├── transcript_{n}.md        # Raw parsed transcript per call
├── recap_{n}.md             # Factual call recap (rep-facing, no scores)
└── deal_state.yaml          # MEDDIC source of truth across calls
```
