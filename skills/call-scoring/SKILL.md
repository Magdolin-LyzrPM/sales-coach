---
name: call-scoring
version: "1.0"
description: >
  Scores a sales call across 5 weighted dimensions using structured analysis data
  from transcript_analysis. Produces a final scorecard with dimension scores,
  rationale, composite weighted score, performance tier, and ranked improvement
  recommendations.
tools_required: []
depends_on:
  - transcript_analysis  # analysis_data must be passed in
inputs:
  - lead_id: string
  - analysis_data: object   # output from transcript_analysis skill
  - call_number: integer    # which call this is for this lead
outputs:
  - scorecard_{n}.yaml → memory/leads/{lead_id}/
  - Appended section in analysis_{n}.md
estimated_duration: 10-20 seconds
---

# Call Scoring Skill

## Purpose
Translate transcript analysis into a structured, honest scorecard. Scores must be defensible — every dimension score includes a one-sentence rationale with transcript evidence. This is not a reward system; it is a growth tool.

## Scoring Dimensions

### Dimension 1: Discovery Quality (Weight: 30%)

**What it measures**: Did the AE uncover genuine, specific pain? Did they understand the prospect's current situation, the impact of the problem, who owns the decision, what timeline they're working with, and whether budget exists?

**Scoring rubric**:
| Score | Description |
|---|---|
| 90-100 | BANT fully covered with follow-up questions. Pain quantified. Prospect revealed something they didn't expect to share. |
| 75-89 | Most of BANT covered. Good questions but missed 1 follow-up opportunity. Pain named but not fully quantified. |
| 60-74 | Some discovery questions asked but skipped one or more BANT components. Surface-level pain exploration. |
| 40-59 | Minimal discovery. Moved to pitch too quickly. One or two questions but did not dig deeper. |
| Below 40 | Little to no discovery. Primarily a feature dump. Prospect's actual situation largely unknown after the call. |
| N/A | Call was too short or transcript is incomplete to assess discovery. |

**Automatic deductions**:
- -15 if AE talked > 60% and discovery < 3 questions asked
- -10 if no question about timeline/urgency
- -10 if no question about decision-making process

### Dimension 2: Communication (Weight: 20%)

**What it measures**: Was the AE clear and concise? Did they listen, or did they talk over the prospect? Did they use language appropriate for the buyer's seniority and technical level? Did they avoid filler, jargon, or over-explanation?

**Scoring rubric**:
| Score | Description |
|---|---|
| 90-100 | Concise answers, active listening demonstrated (referencing what prospect said), vocabulary matched buyer seniority, natural pacing. |
| 75-89 | Mostly clear, minor over-explanation. Listened well but occasional talk-over or premature response. |
| 60-74 | Some clarity issues. Periodic jargon or overly technical language for non-technical buyer, or over-explanation of simple concepts. |
| 40-59 | Noticeable communication issues. Talk ratio > 65%, frequent filler words, or frequent interruptions. |
| Below 40 | Significant communication breakdown. Prospect repeatedly redirected, didn't understand, or disengaged. |

**Automatic deductions**:
- -10 if AE interrupted prospect mid-sentence more than twice
- -15 if AE talk ratio > 70%
- -5 if pitch vocabulary clearly mismatched to buyer's seniority (jargon to non-technical, oversimplified to technical)

### Dimension 3: Objection Handling (Weight: 20%)

**What it measures**: When objections arose, did the AE use a structured approach (acknowledge → reframe → evidence → bridge)? Did they panic, capitulate, or skip past the objection? Did they use relevant proof points?

**Scoring rubric**:
| Score | Description |
|---|---|
| 90-100 | Full acknowledge → reframe → evidence → bridge. Specific case study or metric cited. Moved forward after. |
| 75-89 | Good acknowledgment and reframe. Evidence present but generic. Successfully bridged. |
| 60-74 | Acknowledged objection but reframe was weak. Proof point missing or vague. Partially bridged. |
| 40-59 | Tried to handle objection but stumbled. Partial acknowledgment, little reframe, no bridge. |
| Below 40 | Ignored, accepted, or over-defended. No structured handling. Prospect's concern left unresolved. |
| N/A | No objections arose on this call. |

**Automatic deductions**:
- -20 if AE accepted "we'll think about it" as a final answer without exploring or bridging
- -10 if AE used pricing as a rebuttal before understanding what the objection was really about
- -15 if AE became defensive or argumentative

### Dimension 4: Pitch Quality (Weight: 20%)

**What it measures**: Was the pitch relevant to what the prospect revealed? Did it lead with outcomes or features? Was it backed by evidence (case study, metric, demo)? Was it appropriately timed (after discovery, not before)?

**Scoring rubric**:
| Score | Description |
|---|---|
| 90-100 | Pitch directly tied to pain points uncovered in discovery. Outcome-led. Case study with metric cited. Appropriate timing. |
| 75-89 | Mostly relevant pitch. Led with outcome but one generic feature mention. Evidence present. |
| 60-74 | Somewhat relevant. Mixed outcomes and features. Partial evidence. Slightly premature. |
| 40-59 | Generic pitch. Primarily feature-focused. Minimal relevance to what prospect said. |
| Below 40 | Pitch disconnected from discovery. Full feature dump. Premature (before pain uncovered). No evidence. |

**Automatic deductions**:
- -20 if pitch started before AE asked any discovery questions
- -15 if pitch never referenced anything the prospect said
- -10 if pitch lasted > 5 minutes without prospect engagement
- -10 if no case study or proof point was mentioned

### Dimension 5: Next-Step Clarity (Weight: 10%)

**What it measures**: Was a specific next step confirmed before the call ended? Specific = date, attendees, and purpose. "I'll follow up" or "let's be in touch" do not qualify.

**Scoring rubric**:
| Score | Description |
|---|---|
| 90-100 | Next step confirmed with: specific date, specific attendees named, clear purpose/agenda. |
| 70-89 | Next step agreed upon with date and purpose, but attendees not confirmed. |
| 50-69 | Vague commitment to next step. "Let's find a time next week" without specific date. |
| 20-49 | Prospect gave non-committal response ("I'll get back to you"). AE accepted it. |
| 0-19 | No mention of next steps. Call ended without any commitment. |
| N/A | Call was exploratory/intro call with no expectation of next step. |

---

## Composite Score Calculation

```
composite = (discovery * 0.30) + (communication * 0.20) + (objection_handling * 0.20) + (pitch_quality * 0.20) + (next_step * 0.10)
```

For N/A dimensions: redistribute weight proportionally among scored dimensions.

**Performance Tiers**:
| Score | Tier |
|---|---|
| 90-100 | Exceptional — Textbook call. Share as training example. |
| 75-89 | Strong — Minor improvements available. Coachable moments. |
| 60-74 | Competent — Clear gaps in 1-2 dimensions. Prioritize coaching. |
| 40-59 | Developing — Significant issues in multiple dimensions. Structured coaching needed. |
| Below 40 | Needs Coaching — Manager review recommended. Pattern of call-breaking behaviors. |

---

## Improvement Priority Ranking

After scoring, rank the 3 most impactful improvements by:
1. Dimension weight × gap from 80 (target score)
2. Highest-weight dimension gaps first
3. Include "quick win" flag if improvement is simple to implement

---

## Scorecard Output

### Save `scorecard_{n}.yaml`
```yaml
lead_id: string
call_number: integer
scored_date: ISO 8601
ae_name: string

dimensions:
  discovery:
    score: integer | null
    weight: 0.30
    weighted_contribution: float
    rationale: string           # 1 sentence with transcript evidence
    na: boolean
  communication:
    score: integer | null
    weight: 0.20
    weighted_contribution: float
    rationale: string
    na: boolean
  objection_handling:
    score: integer | null
    weight: 0.20
    weighted_contribution: float
    rationale: string
    na: boolean
  pitch_quality:
    score: integer | null
    weight: 0.20
    weighted_contribution: float
    rationale: string
    na: boolean
  next_step_clarity:
    score: integer | null
    weight: 0.10
    weighted_contribution: float
    rationale: string
    na: boolean

composite_score: float
performance_tier: Exceptional | Strong | Competent | Developing | Needs Coaching

top_improvements:
  - rank: 1
    dimension: string
    current_score: integer
    target_score: 80
    gap: integer
    quick_win: boolean
    recommendation: string    # specific, actionable, 1-2 sentences
  - rank: 2
    ...
  - rank: 3
    ...

call_snapshot:
  ae_talk_ratio: float
  duration_minutes: integer
  next_step_confirmed: boolean
  brief_used: boolean           # was there a pre-call brief and was it referenced?
```

### Append Scorecard Section to `analysis_{n}.md`

```markdown
---

## Scorecard

| Dimension | Score | Weight | Contribution |
|---|---|---|---|
| Discovery Quality | {score}/100 | 30% | {weighted}/30 |
| Communication | {score}/100 | 20% | {weighted}/20 |
| Objection Handling | {score or N/A}/100 | 20% | {weighted}/20 |
| Pitch Quality | {score}/100 | 20% | {weighted}/20 |
| Next-Step Clarity | {score}/100 | 10% | {weighted}/10 |
| **COMPOSITE** | **{composite}/100** | 100% | — |

**Performance Tier**: {tier}

### Rationale
- **Discovery**: {1-sentence rationale with quote}
- **Communication**: {1-sentence rationale with quote}
- **Objection Handling**: {1-sentence rationale with quote or N/A note}
- **Pitch Quality**: {1-sentence rationale with quote}
- **Next Step**: {1-sentence rationale with quote}

### Top 3 Improvements (by impact)
1. **{Dimension}** (Score: {n}/100) — {Quick Win flag if applicable}
   {Specific recommendation}

2. **{Dimension}** ...

3. **{Dimension}** ...
```

## Scoring Rules
- Never score above 80 if next step was not confirmed
- Never score discovery above 70 if AE talked > 60%
- All scores require a one-sentence rationale with transcript evidence
- N/A is a valid score — do not default to 0 for dimensions that didn't apply
- Composite is always a weighted average, never a simple average
