# Lyzr Ideal Customer Profile (ICP)

## Primary Industries
- **Financial Services / BFSI** — 70% of Lyzr's customers; banking, insurance, fintech, PE/VC
- **Technology / IT Services** — 46% of demo requests; SaaS, software, services
- **Consulting & Professional Services** — 18% of demo requests
- Healthcare (compliance-heavy, HIPAA requirements)
- Government (data sovereignty requirements)
- E-commerce / Retail
- Telecom
- Manufacturing / Industrial

## Company Size
- **Primary commercial:** Mid-market and Enterprise (500+ employees)
- **Community/developer base:** Startups and SMBs (65% of platform users)
- Sweet spot for ACV deals: 500–5,000 employees

## Buyer Personas by Role

### CTO / VP Engineering
**Cares about:** Infrastructure reliability, vendor lock-in, build vs. buy decision, engineering team capacity
**Pain:** "We've been prototyping with LangChain/CrewAI but can't get to production" / "We don't want to build and maintain agent infrastructure ourselves"
**Pitch angle:** Agent Studio as infrastructure — your team builds the agents, Lyzr provides the rails

### CISO / Security Leadership
**Cares about:** Data sovereignty, compliance certifications, audit trails, regulatory requirements
**Pain:** "We can't use public LLMs — data can't leave our environment" / "Regulators need proof of data residency"
**Pitch angle:** Private VPC / on-prem deployment, built-in SOC2/GDPR/HIPAA/ISO 27001, customer-owned audit trails

### CRO / VP Sales
**Cares about:** Pipeline velocity, BDR team efficiency, meeting booking volume, revenue targets
**Pain:** "Our outbound team can't scale without more headcount" / "We're missing pipeline targets"
**Pitch angle:** Jazon (AI SDR) — 72% email open rate, 24-hour deployment, 4x more channels than typical SDR tools

### CHRO / VP People
**Cares about:** Hiring speed, employee experience, L&D delivery, HR team efficiency
**Pain:** "Hiring takes too long" / "Onboarding is inconsistent" / "L&D doesn't reach everyone"
**Pitch angle:** Diane (AI HR Manager) — 5x faster hiring (47 → 10 days), 60% less sourcing time

### CMO / VP Marketing
**Cares about:** Content output, SEO performance, campaign ROI, team leverage
**Pain:** "We can't produce enough content" / "We can't prove marketing ROI" / "We need to do more with the same team"
**Pitch angle:** Skott (AI Marketer) — 10x content output, $2.4M pipeline attributed, 18% CTR improvement

### COO / Head of Operations
**Cares about:** Process efficiency, cost reduction, workflow automation, team leverage
**Pain:** "Too many manual processes" / "We're scaling headcount to match volume — not sustainable"
**Pitch angle:** Agent Studio use cases for ops — billing, procurement, KYC, support

### Head of AI / AI CoE
**Cares about:** Getting POCs to production, governance framework, model choice, organizational AI strategy
**Pain:** "We have 10 POCs and nothing in production" / "Leadership wants results but we can't ship fast enough"
**Pitch angle:** ADLC + ATC team — 85% production rate, 4-week avg deployment, 20,000-simulation evaluation engine

### CFO / Finance Leadership
**Cares about:** ROI, cost control, hidden costs of AI, TCO
**Pain:** "We need to justify the AI spend" / "We're not sure what we're getting for the money"
**Pitch angle:** 171% avg ROI on agentic AI; platform fee = only 17-40% of 3-year TCO; concrete case study metrics

## Buying Signals to Watch For
- "We have a POC but can't get to production"
- "Our LangChain / CrewAI setup is hard to maintain"
- "Our security team won't approve public LLM tools"
- "We're evaluating Agentforce / Copilot"
- "We need to scale [outbound/content/support/hiring] without more headcount"
- "We have compliance requirements that make AI deployment complicated"
- "We want model flexibility — we don't want to be locked into OpenAI"
- Job postings for AI engineers, ML infrastructure, or agent developers
- Recent funding round (more budget for AI investment)
- Leadership talking publicly about AI transformation

## Disqualifiers
- Company < 50 employees with no AI budget (push to Community plan / defer)
- Fully technical team that wants raw open-source control with no governance needs (edge case)
- No urgency around any AI use case

---

## Account-Fit Signal Taxonomy (machine-readable)

This block is the source of truth for the `lead-research` skill's **Account
Signal Scan** step. Each signal type below has:

- a `category` (operational_complexity / pressure / disqualifier),
- a `polarity` (positive = buy reason; negative = friction or disqualifier),
- an `evidence_pattern` (what to look for in Apollo / LinkedIn / news),
- an `impact` (`high` or `med` — Lyzr-ICP-aware weighting).

Keep it lean. Three signals per bucket is enough for a qualification call.
More signals ≠ better understanding.

```yaml
account_fit_taxonomy:

  operational_complexity:        # positive — "they have the shape that needs Lyzr"
    - id: ai_at_production_scale
      polarity: positive
      evidence_pattern: "Public mentions of 'agents in production', 'AI platform', 'AI Foundry', 'AI Center of Excellence', or a stated count of agents/workflows in use."
      impact: high
    - id: ai_hiring_burst
      polarity: positive
      evidence_pattern: "Two or more open roles in last 30 days for AI / ML / agent / platform engineering / 'AI ops'."
      impact: high
    - id: build_then_maintain_burden
      polarity: positive
      evidence_pattern: "Public statement that the company built its own AI / agent platform AND any signal of maintenance cost (hiring for platform team, complaint about LLM landscape complexity, OSS abstraction debt)."
      impact: high

  pressure:                       # positive — "there is a forcing function on timing"
    - id: recent_funding
      polarity: positive
      evidence_pattern: "Funding round closed in the last 6 months (Apollo funding_stage / company description / news)."
      impact: med
    - id: new_exec_with_ai_mandate
      polarity: positive
      evidence_pattern: "Head of AI, CTO, CDO, or COO joined in the last 6 months AND public AI mandate exists."
      impact: high
    - id: public_ai_strategy
      polarity: positive
      evidence_pattern: "Leadership publicly committed to AI strategy on earnings call, board agenda, or LinkedIn post in last 60 days."
      impact: med

  disqualifier:                   # negative — "this account probably won't move"
    - id: too_small_no_budget
      polarity: negative
      evidence_pattern: "Headcount < 50 AND no funding round AND no AI initiative mentioned anywhere."
      impact: high
    - id: tech_team_wants_oss_no_governance
      polarity: negative
      evidence_pattern: "Engineering leader publicly favours raw OSS (LangChain, CrewAI, AutoGen) with no governance / compliance requirement visible."
      impact: med
    - id: locked_in_competitor_no_pain
      polarity: negative
      evidence_pattern: "Heavy current investment in Agentforce / Vertex / Bedrock Agents AND no maintenance-pain signal in last 90 days."
      impact: med

  noise_examples:                 # explicitly filtered out — these are NOT signals
    - "Generic 'we love AI' posts with no company-level commitment."
    - "Conference attendance, training course completions, certificate posts."
    - "Consumer ChatGPT usage by individuals (no enterprise context)."
    - "Job titles containing 'AI' without recent activity or hiring signal."

# Verdict thresholds — used by lead-research to derive account_fit.verdict.
# Counts are taken AFTER capping (top 3 positive, top 2 negative).
verdict_thresholds:
  strong_fit:        { min_positive_high: 2, max_negative_high: 0 }
  mixed_fit:         { min_positive_high: 1, max_negative_high: 1 }
  weak_fit:          { min_positive_high: 0, max_negative_high: 1 }
  likely_disqualified: { min_negative_high: 2 }
```

If a real-world signal doesn't fit any taxonomy row, **do not invent a new
row** — it goes in `noise_filtered` for the rep to inspect in `research.md`.
The taxonomy is updated deliberately, not per lead.

