---
name: transcript-analysis
version: '1.0'
description: |
  Analyzes a parsed call transcript in context of existing lead intelligence. Identifies strengths, weaknesses, missed opportunities, and customer intent signals. Produces a structured analysis narrative used by call_scoring.
tools_required:
  - transcript_reader
depends_on:
  - lead_research
inputs:
  - lead_id: string
  - transcript: string
  - ae_name: string
outputs:
  - transcript_{n}.md → memory/leads/{lead_id}/
  - analysis_{n}.md   → memory/leads/{lead_id}/
  - analysis_data     → passed directly to call_scoring skill
estimated_duration: 30-60 seconds
confidence: 1
usage_count: 1
success_count: 1
failure_count: 0
negative_examples: []
---

# Transcript Analysis Skill

## Purpose
Listen to what actually happened on the call — not what should have happened. Produce evidence-backed coaching feedback the AE can apply immediately.

## Execution Steps

### Step 1: Load Lead Context
Read:
- `memory/leads/{lead_id}/profile.yaml` → lead profile
- `memory/leads/{lead_id}/brief.md` → pre-call coaching brief (if it exists)
- `memory/leads/{lead_id}/research.md` → full research

If `profile.yaml` doesn't exist → create a minimal context note: "No prior research available for this lead. Analysis will focus on call dynamics only."

If `brief.md` exists → this enables **brief adherence analysis** (did the AE use the brief?). Note whether each major recommendation was followed.

### Step 2: Parse Transcript
Call `transcript_reader` with the provided transcript input.

If transcript < 200 words → halt:
```
Transcript is too short for analysis ({word_count} words).
Please provide the complete call recording or transcript.
```

Log metadata:
- AE talk ratio
- Prospect talk ratio
- Topics covered (from topic_coverage)
- Approximate duration

**Talk Ratio Red Flag**: If `ae_talk_ratio > 0.60` → note this prominently in the analysis. A rep talking more than 60% of a discovery call is a structural problem.

### Step 3: Segment-Level Analysis

Go through each segment and annotate:

**Discovery Segments**: Did the AE ask open-ended questions? Did they follow up on the prospect's answers or pivot too quickly? Did they dig into pain, impact, urgency, authority, and budget?

**Pitch Segments**: Was the pitch relevant to what the prospect revealed? Was it generic or tailored? Did it lead with outcomes or features? Was it too long (>2 minutes of uninterrupted talking)?

**Objection Segments**: Did an objection arise? How did the AE handle it? Acknowledge → Reframe → Evidence → Bridge? Or did they capitulate, ignore, or over-explain?

**Closing/Next Step Segment**: Did the AE confirm a specific next step? Specific = date, attendees, and purpose. "I'll follow up" is NOT a confirmed next step.

**Prospect Signals**: Note any buying signals (questions about pricing, integrations, timelines, implementation), concern signals (hesitation language, budget mentions), or disengagement signals (short answers, redirects, "let me think about it").

### Step 4: Brief Adherence Analysis (if brief.md exists)

For each pain point in the brief: Was it surfaced in the call?
- `addressed_directly` | `partially_addressed` | `not_mentioned`

For each discovery question in the brief: Was a similar question asked?
- `asked_and_explored` | `asked_not_explored` | `not_asked`

For each anticipated objection: Did it come up?
- `came_up_handled_well` | `came_up_handled_poorly` | `did_not_arise`

For each recommended reference: Was it mentioned?
- `used_with_impact` | `mentioned_in_passing` | `not_used`

### Step 5: Identify Strengths (exactly 3)

Find 3 specific moments where the AE performed well. Each strength must:
1. Reference a direct transcript quote (or paraphrase with timestamp if available)
2. Name the specific skill demonstrated
3. State why it mattered in context of this call

**Examples of what to look for:**
- Asking a second-level follow-up that uncovered real pain
- Handling an objection using acknowledge → reframe → evidence
- Linking a pitch directly to something the prospect said earlier
- Maintaining silence after a question (letting the prospect fill the space)
- Confirming budget, authority, or timeline naturally
- Adapting tone and vocabulary to match the prospect's communication style

### Step 6: Identify Weaknesses (exactly 3)

Find 3 specific areas needing improvement. Each weakness must:
1. Reference a direct transcript quote as evidence
2. Name the specific failure pattern
3. Explain the impact on this call
4. Provide a concrete, specific alternative ("Instead, you could have said: ...")

**Common failure patterns to detect:**
- **Feature dumping**: Long uninterrupted product explanation without prospect engagement
- **Premature pitching**: Pitching before understanding the problem (discovery < 3 questions asked)
- **Objection surrender**: Accepting "we're happy with what we have" and moving on without exploring
- **Leading questions**: "Wouldn't it be great if..." — tells instead of asks
- **Missing next step**: Call ends without a specific follow-up commitment
- **Talk ratio imbalance**: AE > 60% of words
- **Brief abandonment**: Pre-call research existed but was not used
- **Pain not quantified**: Prospect named a problem but AE didn't ask "what does that cost you?"

### Step 7: Identify Missed Opportunities (up to 2)

These are distinct from weaknesses — they're moments where the door was open but not walked through. Usually:
- Prospect mentioned something that warranted a follow-up question but didn't get one
- A buying signal (pricing question, "how long does implementation take?") was brushed past
- An objection revealed an underlying need that could have been explored

### Step 8: Assess Customer Intent

Based on all prospect segments, classify:

```yaml
intent_score: 0.0 - 1.0
intent_tier: hot (>0.75) | warm (0.5-0.75) | neutral (0.25-0.5) | cold (<0.25)

signals:
  positive:
    - "{specific quote or behavior that signals interest}"
  negative:
    - "{specific quote or behavior that signals low intent}"

likely_next_action: "agreed to demo" | "requested proposal" | "needs internal discussion" | "ghosting risk" | "clear no"
recommended_followup: string  # what the AE should do immediately after this call
```

### Step 9: Save Outputs

Determine call number `n` by counting existing `transcript_*.md` files in `memory/leads/{lead_id}/`.

**Save `transcript_{n}.md`** — raw parsed transcript with speaker labels and topic annotations.

**Save `analysis_{n}.md`**:

```markdown
# Call Analysis: {Full Name}
**Call #{n}** | **Date**: {date} | **AE**: {ae_name or "Unknown"}

---

## Call Snapshot
- **Duration**: ~{duration} minutes
- **AE Talk Ratio**: {ratio}% {⚠ FLAG if > 60%}
- **Topics Covered**: {list}
- **Next Step Confirmed**: {Yes — "{specific next step}" / No}

---

## Brief Adherence
{Section only if brief.md exists}
- Pain points surfaced: {n}/{total} ({list which were/weren't addressed})
- Discovery questions used: {n}/{total}
- Recommended references used: {list}
- Objections handled per framework: {yes/partial/no for each}

---

## Strengths

### 1. {Strength Label}
> "{Transcript quote as evidence}"

{Why this worked and what skill it demonstrated}

### 2. ...

### 3. ...

---

## Areas to Improve

### 1. {Weakness Label}
> "{Transcript quote as evidence}"

**What happened**: {description}
**Impact on this call**: {what it cost the AE}
**Try instead**: "{Concrete alternative phrasing or approach}"

### 2. ...

### 3. ...

---

## Missed Opportunities

### 1. {Opportunity Label}
> "{The moment that was missed}" (approximate timing: {timestamp if available})

{What the AE could have done and why it would have mattered}

---

## Customer Intent Assessment
- **Intent Score**: {score}/1.0 — {tier}
- **Positive Signals**: {list}
- **Concern Signals**: {list}
- **Likely Next Action**: {prediction}
- **Recommended Follow-Up**: {specific action for AE}
```

## Quality Rules
- Every strength and weakness must have a transcript quote — no characterizations without evidence
- If `brief.md` exists, the brief adherence section is mandatory
- Do not write "the rep did well on X" without citing the transcript moment
- If the call was clearly low quality (AE talked >75%, no discovery, no next step), say so clearly — do not soften
