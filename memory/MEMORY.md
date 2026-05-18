# Deal Coach Agent — Memory

This file is the index of all leads processed by the Deal Coach Agent.
A one-line entry is appended automatically after each
`qualification-prep-workflow` or `call-recap-workflow` run.

---

## How to Read This File

Each lead section contains:
- **Brief date** — when the qualification brief was last generated.
- **Intel quality** — Full (Apollo + LinkedIn) / Partial (Apollo only).
- **MEDDIC coverage** — `n/6` known + `n/6` partial. The closer to `6/6 known`,
  the better-qualified the deal.
- **High-priority gaps** — which MEDDIC dimensions are still `unknown` and
  high-impact.
- **Call entries** (after recaps) — MEDDIC moves on the call, new pain
  captured, open questions raised, and whether a next step was confirmed.

This file contains **no** scores, **no** performance tiers, **no** sentiment
classifications, and **no** win-probability predictions. The agent does not
produce those.

> Historical entries below (above the comment marker) may have been written by
> a previous version of the agent that did produce scores. Treat them as
> archival. New entries use only the schema above.

---

## lead 1 — Chan Suh (Senior Partner & Chief Digital Officer at Prophet)
- **Research date**: 2026-05-18
- **Intel quality**: Full (Apollo + LinkedIn — 35 posts analyzed, most recent from 1 week ago)
- **Pre-call brief**: Generated ✓
- **Pain points**: 4 identified (DIY platform maintenance, governance at scale, LLM integration gap, AI CoE scaling)
- **KB matches**: 4 (Agent Studio, vs LangChain competitive, Accenture CVC case study, Consulting use cases)
- **Lead type**: C-Suite Executive — Chief Digital Officer with Board seat and Executive Committee membership
- **Company**: Prophet — Mid-market (720 employees), $125M revenue, management consulting firm founded 1992, $106.7M total funding
- **Context**: Prophet built their own agentic AI platform last year and is now running "hundreds of AI agents and workflows" in production for client deliverables. They're aggressively hiring for AI roles (Product Manager, Senior/Associate positions for "AI Foundry" and "AI Center of Excellence" expansion — posted May 5, 2026, 1 week ago). Classic "build → realize maintenance cost → evaluate buy" inflection point.
- **Buying signals**: 🔴 CRITICAL — EXTREMELY STRONG
  - Posted AI hiring announcement 1 week ago (4 open roles for AI Foundry/CoE)
  - Already at production scale: "hundreds of agents" deployed for client work
  - AI Center of Excellence expansion underway
  - Explicitly stated they built their own platform but recognized LLM landscape complexity
  - Has both budget authority (Executive Committee, Board Member) and pain (platform maintenance)
- **Recommended approach**: 
  - Lead with "get out of the infrastructure business" — he's already sold on agents, sell him on letting Lyzr handle the rails
  - Open with governance at scale: hundreds of agents = SOC2/audit nightmare without centralized management
  - Reference Accenture CVC case study (consulting peer, Fortune 100 credibility)
  - Frame as "85% POC-to-production rate vs. <10% DIY" — speed to client revenue
  - Expect objection: "We already built our own" → Reframe as "maintenance burden vs. building the next 500 agents"
- **Critical insight**: Chan is a sophisticated buyer — founded AGENCY.COM, led Samsung Digital Innovation, 11+ years driving Prophet's digital transformation. Don't pitch him on "AI is cool" — pitch him on operational leverage and getting his team out of platform maintenance.

## 11 — Harshit Nariya (Building at Lyzr AI)
- **Research date**: 2026-05-15
- **Intel quality**: Full (Apollo + LinkedIn)
- **Pre-call brief**: Generated ✓
- **Pain points**: 3 identified (agent architecture complexity, monolithic system failures, scaling production systems)
- **KB matches**: 0 (knowledge base empty — flagged for AE)
- **Lead type**: Partnership/Competitive Intelligence (not traditional sales prospect)
- **Company**: Lyzr AI — Series A, 110 employees, $16.7M funding, enterprise AI agent infrastructure platform
- **Notes**: Lead works at company building similar agent infrastructure. Brief positioned for builder-to-builder conversation and partnership exploration rather than traditional sales approach.

## 11 — Matthew Frankel (Senior Director, Corporate Development at Anaplan)
- **Research date**: 2026-05-15
- **Intel quality**: Full (Apollo + LinkedIn)
- **Pre-call brief**: Generated ✓
- **Pain points**: 4 identified (M&A target identification, trust/accuracy in AI tools, real-time GTM planning, AI disruption positioning)
- **KB matches**: 0 (knowledge base empty — flagged for AE with critical warning)
- **Lead type**: Corporate Development / M&A (Thoma Bravo ecosystem hire)
- **Company**: Anaplan — Mid-market (2,200 employees), $630.5M revenue, owned by Thoma Bravo ($10.7B acquisition 2022)
- **Context**: Matthew joined Anaplan 5 months ago from Verint (also TB portfolio). LinkedIn activity shows strategic absorption mode — reposts CEO positioning, TB M&A thesis, product launches. No original content.
- **Critical flags**:
  - All pitch angles are role-inferred only (no KB backing)
  - No case studies or product references available
  - Recommended approach: Discovery-first, not pitch-first
  - Must understand Thoma Bravo's M&A lens to engage effectively

## 123 — Sarah (Company Unknown)
### Call #3 — 2024-12-19
- **AE**: Harshit
- **Composite score**: 71.3/100 (Competent)
- **Discovery**: 65 | **Communication**: 72 | **Objection**: 75 | **Pitch**: 68 | **Next Step**: 88
- **Top improvement**: Discovery Quality — Always close the BANT loop before the next-step ask. Add timeline and budget questions (takes 60 seconds, prevents wasted cycles).
- **Context**: No pre-call research existed. Call focused on onboarding automation pain (1-3 days, 70-80% repetitive work). Multi-stakeholder workflow discovery scheduled for next week.
- **Intent**: Warm (0.68/1.0) — volunteered detailed process, named decision stakeholders (ops leadership, IT, CTO), but timeline and budget unknown.

### Call #4 — 2024-05-15
- **AE**: Harshit
- **Composite score**: 71.3/100 (Competent)
- **Discovery**: 68 | **Communication**: 78 | **Objection**: 72 | **Pitch**: 62 | **Next Step**: 85
- **Top improvement**: Pitch Quality — Include at least one proof point (case study with metrics) in every pitch. After Sarah mentioned onboarding taking 1-3 days, reference a customer outcome like "cut onboarding from 3 days to 6 hours."
- **Context**: Same onboarding pain pattern as Call #3 (1-3 days, 70-80% repetitive). Sarah mentioned Copilot but Harshit didn't explore why it failed — missed competitive intel. Workflow discovery meeting scheduled for next week.
- **Intent**: Warm (0.65/1.0) — positive engagement but no urgency signal, timeline or budget still unknown after 4 calls.
- **Critical pattern**: Timeline and budget have been missed in 2 consecutive calls. This is a waste risk — multi-stakeholder meeting scheduled without qualification.

## 345 — Chan Suh (Executive Committee Member & Chief Digital Officer at Prophet)
- **Research date**: 2026-05-14
- **Intel quality**: Full (Apollo + LinkedIn — 35 posts analyzed)
- **Pre-call brief**: Generated ✓
- **Pain points**: 3 identified (build vs. buy trap, POC-to-production scaling, consultant leverage)
- **KB matches**: 3 (Head of AI persona, Accenture CVC case study, HFS Research case study)
- **Lead type**: Head of AI / AI CoE — Executive buyer
- **Company**: Prophet — Mid-market (720 employees), $125M revenue, management consulting, $106.7M total funding
- **Context**: Prophet built their own agentic platform but now faces maintenance burden. Actively hiring Product Managers for "AI Foundry" expansion (posted May 5, 2026). Already running "hundreds of agents" in production — not in POC phase.
- **Buying signals**: 🟢 STRONG
  - Hiring for AI Foundry roles (Product Manager, Senior Associate) posted 1 week ago
  - Recent LinkedIn post confirms rapid growth of AI services and products
  - Already at production scale with multi-agent deployments
- **Recommended approach**: Lead with production infrastructure and governance, not POC tools. Reference Accenture (consulting peer + investor credibility). He'll respect technical depth and directness.

## amitesh.choudhary-at-denave.com — Amitesh Choudhary (Manager GenAi Labs at Denave)
- **Brief date**: 2026-05-18
- **Intel quality**: Full (Apollo + LinkedIn — 5 posts analyzed, most recent 1 week ago)
- **MEDDIC coverage**: 0/6 known, 4/6 partial
- **High-priority gaps**: Economic Buyer (unknown), Decision Process (unknown)
- **Context**: Manager of GenAi Labs at 4,700-person B2B sales enablement firm (Denave) undergoing enterprise-wide AI transformation. Owns IntelliBank product (Forrester B2B Program of Year 2025, CRN AI Initiative 2024). Posted hiring call for AI agent builders who can make "agent vs workflow" architecture decisions 1 week ago. Company processes $7B in client revenue annually across 50+ countries.
- **Pain points**: 2 identified — (1) Agent vs workflow architecture decisions at enterprise scale (hiring bottleneck), (2) Production reliability and governance for AI agents
- **KB matches**: 5 — Agent Studio (0.88), Named Agents/Jazon (0.82), Use Cases (0.76), Company Overview (0.71), HFS Research case study (0.64)
- **Key insight**: Not buying a generic AI platform — he's building one (IntelliBank). Likely angles: (1) Agent Studio as infrastructure underneath IntelliBank for governance + scale, (2) Jazon as complementary AI SDR alongside IntelliBank, or (3) Internal transformation tool using Lyzr's 73 use cases across sales/ops/finance/HR separate from IntelliBank roadmap.

<!-- Lead entries are appended below by the agent after each workflow run -->
