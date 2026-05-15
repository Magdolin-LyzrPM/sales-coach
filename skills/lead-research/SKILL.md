---
name: lead-research
version: '1.0'
description: |
  Combines Apollo enrichment + LinkedIn profile resolution + LinkedIn post analysis + internal knowledge base search to build a comprehensive lead intelligence profile. This is the foundation skill — all pre-call coaching depends on its output.
tools_required:
  - apollo_lookup
  - linkedin_profile_lookup
  - linkedin_posts_fetcher
  - knowledge_search
inputs:
  - lead_id: string
  - lead_email: string
outputs:
  - profile.yaml → memory/leads/{lead_id}/profile.yaml
  - research.md  → memory/leads/{lead_id}/research.md
estimated_duration: 45-90 seconds
confidence: 1
usage_count: 1
success_count: 1
failure_count: 0
negative_examples: []
---

# Lead Research Skill

## Purpose
Build the most complete picture of a lead before any coaching begins. Everything downstream — pitch angles, discovery questions, objection prep — depends on the quality of this intelligence pass.

## Execution Steps

### Step 1: Apollo Enrichment
Call `apollo_lookup` with `lead_email`.

If Apollo returns no data → **halt skill, output error to AE immediately**:
```
Apollo enrichment returned no results for {lead_email}.
Verify the email address is correct and retry.
Cannot generate coaching brief without lead data.
```

Extract and log:
- Full name, title, seniority level
- Company: name, industry, size (headcount), funding stage, website
- LinkedIn URL (primary source — save as `apollo_linkedin_url`)
- Location (city, country)
- Employment history (last 3 roles)
- Company short description

### Step 2: LinkedIn Profile URL Resolution

**Logic:**
1. If Apollo returned a `linkedin_url` → use it as `linkedin_url`, set `linkedin_source = "apollo"`
2. If Apollo returned no LinkedIn URL → call `linkedin_profile_lookup` with `first_name`, `last_name`, `company_name`
   - If match found with confidence > 0.7 → use it, set `linkedin_source = "rapidapi"`
   - If match found with confidence 0.4-0.7 → use it, flag `linkedin_low_confidence = true`
   - If no match → set `linkedin_url = null`, flag `linkedin_missing = true`

Log the resolution path in `research.md`.

### Step 3: LinkedIn Posts Fetch
If `linkedin_url` is not null → call `linkedin_posts_fetcher` with the resolved URL.

Parse returned posts and extract the following signals:

**Pain Signals** (search post text for):
- Operational: "manual process", "takes too long", "inefficient", "wasting time", "can't scale"
- Technical: "integration issues", "data silos", "legacy system", "no visibility"
- Team/Org: "hiring challenges", "team overwhelmed", "too many tools", "context switching"
- Strategic: "missing targets", "churn", "pipeline problems", "CAC too high"

**Buying Signals** (search post text for):
- "evaluating", "looking for", "exploring solutions", "open to", "any recommendations"
- Company job postings (especially in relevant areas)
- Competitor mentions (positive or negative)
- Recent funding, expansion, or new initiative announcements

**Engagement Profile:**
- Avg reactions per post → classify: thought_leader (>50), active_poster (>15), moderate (<15), lurker (0 posts)
- Posts per month → frequency score
- Topics written about → build topic_themes list (top 3-5 themes)

**Recent Activity:**
- Any post in last 30 days? → `recently_active: true/false`
- Any post mentioning your company's category? → `category_aware: true/false`

If `linkedin_url` is null or posts array is empty → set `linkedin_intelligence_available = false` and note it prominently in `research.md`.

### Step 4: Knowledge Base Search
Call `knowledge_search` with:
```yaml
industry: {from Apollo}
role_level: {from Apollo seniority}
company_size: {derived from headcount}
pain_points: {extracted in Step 3}
free_text: "{title} at {company} in {industry}"
```

Retrieve top 3-5 results. Log each with its `relevance_score` and `match_reason`.

### Step 5: Derive Company Size
Map Apollo `estimated_num_employees` to size tier:
- < 50 → "startup"
- 50-500 → "smb"
- 500-5000 → "mid_market"
- > 5000 → "enterprise"

### Step 6: Write profile.yaml
Save to `memory/leads/{lead_id}/profile.yaml`:

```yaml
lead_id: "{lead_id}"
research_date: "{ISO 8601 timestamp}"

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
  annual_revenue: string
  website: string
  description: string

linkedin:
  url: string
  source: apollo | rapidapi | null
  low_confidence: boolean
  posts_analyzed: integer
  recently_active: boolean
  category_aware: boolean
  engagement_tier: thought_leader | active_poster | moderate | lurker
  top_themes:
    - string
  pain_signals:
    - text: string
      source: "post excerpt or inferred from role"
      category: operational | technical | strategic | team
  buying_signals:
    - text: string
      source: string

knowledge_matches:
  - entry_id: string
    title: string
    relevance_score: float
    entry_type: string
    file_path: string

data_quality:
  apollo_data_found: boolean
  linkedin_intelligence_available: boolean
  linkedin_low_confidence: boolean
  knowledge_matches_count: integer
```

### Step 7: Write research.md
Save to `memory/leads/{lead_id}/research.md`:

```markdown
# Lead Research: {Full Name}
**Research Date**: {date}
**Lead ID**: {lead_id}

## Professional Background
- **Name**: {Full Name}
- **Title**: {Title} at {Company}
- **Seniority**: {Level}
- **Location**: {City, Country}
- **Employment History**: (last 3 roles with dates)

## Company Context
- **Company**: {Company Name}
- **Industry**: {Industry}
- **Size**: {Size Tier} ({headcount} employees)
- **Funding**: {Stage} — ${amount if available}
- **About**: {Short description from Apollo}

## LinkedIn Intelligence
*(Source: {apollo/rapidapi/unavailable})*

**Engagement Level**: {tier}
**Recently Active**: {yes/no}
**Top Topics Written About**: {theme1}, {theme2}, {theme3}

### Pain Signals Detected
{list each signal with source quote and category}

### Buying Signals Detected
{list each signal with source quote}

### Notable Posts
{2-3 most relevant post summaries with dates}

## Knowledge Base Matches
{List each match with title, relevance score, and why it's relevant}

## Summary: Who Is This Person?
{3-4 sentence synthesis: who they are, what they care about, why they might be interested in our product, and what approach is likely to resonate}

## Data Quality Notes
{Any flags: low confidence LinkedIn, no posts available, missing fields, etc.}
```

## Quality Rules
- Never proceed to pre-call coaching if Apollo returns no data
- If LinkedIn posts empty → document clearly in research.md; do not fabricate signals
- research.md must have a "Who Is This Person?" synthesis section — it's what AEs read first
- Always record `research_date` — stale research is dangerous
