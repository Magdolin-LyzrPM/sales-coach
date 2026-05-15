---
name: pre-call-coaching
version: '1.0'
description: |
  Generates a structured pre-call coaching brief for the AE. Reads the lead profile and research from memory, then produces pain point analysis, pitch angles, discovery questions, objection predictions, and product recommendations — all grounded in lead-specific evidence and the knowledge base.
tools_required:
  - knowledge_search
depends_on:
  - lead_research
inputs:
  - lead_id: string
outputs:
  - brief.md → memory/leads/{lead_id}/brief.md
estimated_duration: 20-40 seconds
confidence: 1
usage_count: 1
success_count: 1
failure_count: 0
negative_examples: []
---

# Pre-Call Coaching Skill

## Purpose
Turn raw lead intelligence into a 5-minute read for the AE before they get on a call. The brief should answer: "Who is this person, what do they care about, what should I say, and what am I likely to face?"

## Execution Steps

### Step 1: Load Lead Context
Read from memory:
- `memory/leads/{lead_id}/profile.yaml` → structured lead data
- `memory/leads/{lead_id}/research.md` → narrative research

If `profile.yaml` does not exist → fail with message:
```
No lead profile found for {lead_id}. Run pre-call-workflow first.
```

### Step 2: Classify the Lead

**Seniority Tier** (from `profile.person.seniority`):
| Apollo Value | Brief Style |
|---|---|
| c_suite / owner / founder | Executive: lead with business outcomes and ROI |
| vp | Strategic: lead with scale, team, and efficiency |
| director | Operational: lead with process, team productivity |
| manager / individual_contributor | Tactical: lead with day-to-day pain relief |

**Company Stage** (from `profile.company.size_tier`):
| Stage | Framing |
|---|---|
| startup | Speed, cost efficiency, competitive edge |
| smb | Growth without headcount, doing more with less |
| mid_market | Scale, process standardization, ROI at scale |
| enterprise | Security, compliance, integration, procurement |

**Intelligence Quality** (from `profile.data_quality`):
| Level | Action |
|---|---|
| `apollo_found=true, linkedin_available=true` | Full brief with evidence-backed everything |
| `apollo_found=true, linkedin_available=false` | Brief with role-inferred insights, clearly labeled |
| `apollo_found=false` | Skill halts — no brief possible |

### Step 3: Extract Pain Points

From `profile.linkedin.pain_signals` and company context, identify 2-4 pain points.

For each pain point:
```yaml
pain_point:
  label: string           # short label e.g. "Manual Reporting Overhead"
  evidence: string        # direct quote from LinkedIn or "Inferred from {title} at {size} company"
  evidence_type: linkedin_post | role_inference | company_stage | industry_pattern
  severity: high | medium | low
  business_impact: string # what this costs them (time, money, risk, opportunity)
  our_solution: string    # which product feature/capability addresses this
  kb_entry: string        # knowledge base entry ID backing this claim
```

Severity logic:
- high → LinkedIn post directly expressing this pain, or industry-standard pain for this role
- medium → Role-inferred pain that is common for this seniority + company stage
- low → Possible pain with limited evidence

### Step 4: Build Pitch Angles (3-5)

Map each pain point to a specific pitch angle. Each angle must:
1. Be personalized to THIS lead's role, industry, and company stage
2. Reference a specific knowledge base entry (product feature, case study, or use case)
3. Lead with a business outcome, not a feature

Format:
```
Angle {n}: {One-line pitch headline}
  Evidence: "{why this angle fits this lead}"
  KB Reference: {entry_id and title}
  Opening line: "{How to introduce this angle naturally in conversation}"
```

**Do not write more than 5 pitch angles.** The best brief focuses, not overwhelms.

### Step 5: Discovery Questions (exactly 5)

Generate 5 questions that:
- Are specific to this lead's profile (use their title, industry, company stage)
- Cover BANT without sounding like a checklist
- Progress naturally from need → impact → urgency → decision → process

**Structure:**
1. **Need** — Uncover if the pain actually exists at scale
   `"When you look at your {relevant process}, where does your team lose the most time or hit the most friction?"`
2. **Impact** — Quantify the cost of the problem
   `"If you could fix {inferred pain}, what would that mean for {business metric relevant to their role}?"`
3. **Authority** — Understand decision dynamics
   `"When you evaluated tools like this in the past, who else was part of that conversation?"`
4. **Timeline** — Surface urgency
   `"Is there a specific initiative or deadline that's driving the need to solve this now?"`
5. **Budget/Fit** — Understand constraints
   `"How do you typically approach investments like this — is there an existing budget for it, or is this something you'd need to build a business case for?"`

Personalize each question using the lead's actual title, company, and detected pain signals. Do not use the generic templates above verbatim — they are starting structures only.

### Step 6: Objection Predictions (top 3)

Based on company stage, seniority, and industry, predict the 3 most likely objections and provide response frameworks.

Common objections by segment:
- **Startup**: "Too expensive right now" / "We built something internally" / "We need to focus"
- **Mid-market**: "We already have a tool for this" / "Integration complexity" / "Need to involve IT"
- **Enterprise**: "Security and compliance concerns" / "Too long to implement" / "Procurement process"
- **C-suite**: "Prove the ROI" / "We've tried AI before and it didn't work" / "Board won't approve"
- **IC/Manager**: "I need to get buy-in from leadership" / "We don't have bandwidth to onboard"

For each predicted objection:
```
Objection: "{Likely objection verbatim}"
  Probability: high | medium | low
  Why likely: "{Why this lead specifically might raise it}"
  Response Framework:
    1. Acknowledge: "Validate their concern without agreeing it's a dealbreaker"
    2. Reframe: "Position the objection in context of the cost of not solving the problem"
    3. Evidence: "{Specific case study or metric from KB that addresses this objection}"
    4. Bridge: "Move toward next step"
```

### Step 7: Select Case Studies / Product References (2-3)

From `profile.knowledge_matches`, select the 2-3 most relevant entries.

Prioritize:
1. Exact industry match over adjacent
2. Similar company size
3. Similar role/seniority (use case framing should match the buyer's perspective)
4. Entries with concrete metrics (e.g., "reduced costs by 60%") over descriptive ones

For each selected reference:
```
Reference: "{Title}"
  Type: case_study | product_feature | use_case
  Why relevant: "{1 sentence tying it to this lead's profile}"
  Key metric/proof point: "{The number or outcome to mention}"
  When to use: "{discovery | pitch | objection handling | closing}"
```

### Step 8: Write brief.md

Save to `memory/leads/{lead_id}/brief.md`:

```markdown
# Pre-Call Brief: {Full Name}
**{Title} at {Company}**
**Prepared**: {date} | **Research quality**: {Full / Partial — no LinkedIn}

---

## Quick Snapshot
> {3-4 sentence synthesis: who they are, what they care about, why they should care about us, and the tone to use}

**Seniority Frame**: {Executive / Strategic / Operational / Tactical}
**Company Stage**: {startup / smb / mid_market / enterprise}
**Intel Quality**: {Full | Partial | Limited}

---

## Pain Points

### {Pain Point 1 Label} — {Severity: 🔴 High / 🟡 Medium / 🟢 Low}
- **Evidence**: {quote or inference label}
- **Business impact**: {what it costs them}
- **Our answer**: {specific capability — cite KB entry}

### {Pain Point 2 Label} — {Severity}
...

---

## Pitch Angles

**Angle 1: {Headline}**
- Why it fits: {evidence}
- Reference: {KB entry}
- Open with: "{Natural opening line}"

**Angle 2-5: ...**

---

## Discovery Questions
1. {Personalized need question}
2. {Personalized impact question}
3. {Personalized authority question}
4. {Personalized timeline question}
5. {Personalized budget/fit question}

---

## Anticipated Objections

**"{Objection 1}"** — {Probability}
- Acknowledge: {how}
- Reframe: {how}
- Evidence: {KB proof point}

**"{Objection 2-3}"** ...

---

## References to Use

| # | Title | When to Use | Key Metric |
|---|---|---|---|
| 1 | {Reference title} | {discovery/pitch/objection} | {metric} |
| 2 | ... | ... | ... |

---

## ⚠ Data Quality Flags
{Any warnings: low-confidence LinkedIn, no posts, inferred insights, stale Apollo data}
```

## Quality Checks Before Saving
- [ ] At least 2 pain points with evidence source
- [ ] All pitch angles cite a KB entry
- [ ] Exactly 5 discovery questions
- [ ] 3 objections each with response framework
- [ ] 2-3 references selected
- [ ] Data quality flags section complete
- [ ] No product claims without KB backing
