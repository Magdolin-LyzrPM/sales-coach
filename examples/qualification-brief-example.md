# Example: Qualification Brief Output

Sample output produced by `qualification-prep-workflow`. Strictly factual,
MEDDIC-anchored, ≤600 words above the fold, no pitch scripts.

---

# Sarah Chen — VP of Operations at Meridian Logistics
Strategic · mid_market · Intel: Full · Researched 2026-05-14

> **TL;DR** — VP Ops at a 1,200-person Series C logistics firm. Recent $40M Series C and AI-engineering hiring sprint create a forcing function. After two prior calls, Economic Buyer and Decision Process are still unknown — the sharpest gap to close on this call is the buyer/process side.

## Account Fit — Strong fit
*$40M Series C closed in March plus an active AI / platform hiring sprint give this account both budget and operational urgency.*

**Why they'd buy (top 3):**
- 🟢 **Pressure** — Series C $40M closed 2026-03-14. *Source: Apollo + news 2026-03-14.*
- 🟢 **Operational complexity** — 3 open AI / platform engineering roles posted in last 30 days. *Source: LinkedIn company page 2026-05-05.*
- 🟢 **Operational complexity** — Built internal reporting stack; explicit maintenance pain quoted by lead. *Source: LinkedIn post 2026-04-28.*

**Watch-outs (1):**
- 🔴 Heavy current Splunk investment — possible "we already have a tool" friction. *Source: Recap call #2.*

*4 noise signals filtered — see Full research.*

## Top 3 things to know
1. Series C just closed (Mar 2026) — budget exists and capital is being deployed.
2. Economic Buyer and Decision Process remain `unknown` after two calls — overdue.
3. Splunk is the incumbent and the lead is protective of it — frame around it, not against it.

## What's New
- Posted "automating our weekly ops report — only took 3 months" three weeks ago (lead-authored, LinkedIn 2026-04-28).
- *(No other lead-level changes since last research pass.)*

## MEDDIC Gap Map
| Dimension | State | Evidence | Priority to close |
|---|---|---|---|
| Metrics | partial | "Reports take a full day on Mondays" — recap call #1 | Med |
| Economic Buyer | unknown | — | High ⚠ overdue |
| Decision Criteria | unknown | — | Med |
| Decision Process | unknown | — | High ⚠ overdue |
| Identify Pain | known | "Living in spreadsheets while managing 3x the volume" — LinkedIn 2026-03-12 | — |
| Champion | partial | Sarah is hands-on user; not confirmed she advocates internally | Med |

## Top 5 Questions (priority order)
1. **[Decision Process]** Walk me through how a decision like this gets made on your side — stages, sign-offs, expected timing?
2. **[Economic Buyer]** Beyond you, who has to be comfortable with this before it goes ahead — and what would they need to see?
3. **[Metrics]** If we cut that Monday reporting day in half, what's the number that would move for you — and by how much?
4. **[Decision Criteria]** When you evaluated Splunk and what came before it, what made you say yes — or no?
5. **[Champion]** Who else on your ops team feels the spreadsheet pain as sharply as you do?

## Likely Pain Areas
*Drawn only from lead's own direct quotes.*

### 1. Manual monthly reporting cycle — High confidence
- **Evidence:** "Finally automated our weekly ops report… only took 3 months." — LinkedIn 2026-04-28
- **Why it matters to them:** Senior ops staff at her stage are graded on team scale, not personal output — this pain costs her bandwidth, not just her time.

### 2. Tooling not keeping up with growth — Med confidence
- **Evidence:** "Living in spreadsheets while managing 3x the volume." — LinkedIn 2026-03-12
- **Why it matters to them:** Strategic frame — fixing this lets her present a process win at the next board check-in (mentioned in recap call #2).

## Data Quality Flags
- `stale_apollo` warning cleared on 2026-04-02 refresh.

<details>
<summary>Full research (evidence, quotes, KB matches)</summary>

### LinkedIn posts surfaced
- 2026-04-28 — "Finally automated our weekly ops report… only took 3 months of 'just one more data source'." (12 reactions, 4 comments)
- 2026-03-12 — "Living in spreadsheets while managing 3x the volume." (38 reactions)
- 2026-02-09 — Repost of a "scaling ops" newsletter — engagement 8.

### Engagement profile
- ~3 posts/month, avg 15 reactions. Top themes: ops automation, data hygiene, hiring under growth.

### Knowledge base matches
| # | Entry | Relevance | Why it matched |
|---|---|---|---|
| 1 | kb-005 (use-cases/by-function.md) | 0.82 | Ops automation patterns at mid-market |
| 2 | kb-002 (products/agent-studio.md) | 0.71 | Workflow automation capability fit |
| 3 | kb-006 (case-studies/accenture-cvc.md) | 0.58 | Enterprise-scale automation precedent (use only if asked) |

### Prior recap excerpts (call #1, call #2)
- Call #1 (2026-04-15): pain confirmed verbatim; budget cycle not discussed.
- Call #2 (2026-05-02): named Splunk; no next step confirmed.

### MEDDIC source trail
- `identify_pain.known` source: LinkedIn 2026-03-12, corroborated in recap call #1.
- `champion.partial` source: Inferred from Sarah's tone in recap call #2 ("I want to fix this"); no confirmation she's actively selling internally.

</details>
