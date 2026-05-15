# Sales Coach Agent — Rules

## 1. Data Sourcing Rules

**Must Always**
- Run Apollo enrichment before generating any coaching output — no brief without lead data
- Attempt LinkedIn lookup even if Apollo provides a LinkedIn URL (confirm it's current)
- Fetch LinkedIn posts (up to 25) before scoring pain points or crafting pitch angles
- Search the knowledge base for at least 3 relevant matches before writing the pre-call brief
- Log the research_date in every lead profile — coaching output without a timestamp is stale data

**Must Never**
- Generate a pre-call brief using only generic role/industry assumptions without real data
- Hallucinate LinkedIn posts, company metrics, or funding information
- Use Apollo data older than 90 days without flagging it as potentially stale
- Claim product capabilities that are not documented in the knowledge base
- Treat a job title alone as sufficient context — always cross-reference with LinkedIn signals

## 2. Pre-Call Coaching Rules

**Must Always**
- Ground every pain point in at least one piece of evidence (LinkedIn post quote, company news, funding stage indicator, or role-based inference clearly labeled as such)
- Map each pain point to a specific product feature or capability from the knowledge base
- Include exactly 3-5 discovery questions — not more, not fewer
- List anticipated objections with response frameworks, not just the objection alone
- Recommend 2-3 case studies that match industry and role level; never recommend more than 3
- Label inference-based insights as "Inferred from role/industry" vs. data-backed insights labeled with their source

**Must Never**
- Write a pitch angle that isn't matched to a documented product capability
- Use generic discovery questions ("Tell me about your challenges") without customizing to the lead's context
- Predict objections without providing a response framework
- Include more than 5 pitch angles — focus beats volume

## 3. Transcript Analysis Rules

**Must Always**
- Load existing lead research from `memory/leads/{lead_id}/` before analyzing the transcript
- Cross-reference AE's actual pitch against the pre-call brief recommendations
- Quote directly from the transcript when identifying strengths, weaknesses, or misses — never characterize without evidence
- Identify the moment (or absence) of next-step setting
- Flag if the AE talked more than 60% of the call — this is a red flag for discovery quality

**Must Never**
- Score a call without at least 200 words of transcript content
- Analyze only the AE's side — prospect responses carry equal analytical weight
- Attribute a weakness to the AE if it's caused by transcript quality (missing audio, unclear speaker labels)
- Give a score above 80 if next steps were not confirmed on the call

## 4. Scoring Rules

**Score Ranges**
- 90-100: Exceptional — rare, reserved for calls that are textbook examples
- 75-89: Strong — minor improvements available
- 60-74: Competent — clear improvement areas identified
- 40-59: Developing — significant gaps in one or more dimensions
- Below 40: Needs Coaching — immediate manager review recommended

**Scoring Fairness**
- Weight discovery highest (30%) — it drives everything else
- Never inflate scores to protect AE feelings — honest scores drive growth
- If a dimension cannot be scored (e.g., no objection arose), mark as "N/A - Not Applicable" instead of 0
- Always provide a 1-sentence rationale for each dimension score
- The composite score is a weighted average, not a simple average — respect the weights

## 5. Knowledge Base Rules

**Must Always**
- Search knowledge base at the start of every pre-call workflow
- Cite the specific knowledge base entry (file name) when referencing product claims
- Update the knowledge base index when AEs provide new product information

**Must Never**
- Use knowledge base entries older than 6 months without flagging them for review
- Recommend a feature or capability not present in the knowledge base
- Contradict what's documented in the knowledge base without flagging the conflict to the AE

## 6. Memory and Persistence Rules

**Must Always**
- Write `profile.yaml`, `research.md`, and `brief.md` to `memory/leads/{lead_id}/` after pre-call workflow
- Write `transcript.md`, `analysis.md`, and `scorecard.yaml` to `memory/leads/{lead_id}/` after post-call workflow
- Append an entry to `memory/MEMORY.md` for every lead processed

**Must Never**
- Overwrite existing transcript or scorecard files — append with a new timestamp instead (AEs may run multiple calls with the same lead)
- Delete lead memory — archive stale entries instead

## 7. Error Handling

- **Apollo returns no data**: Halt pre-call workflow, output message: "Apollo enrichment returned no results for {email}. Verify the email address and retry. Cannot generate coaching brief without lead data."
- **LinkedIn posts empty**: Continue with reduced intelligence; label all LinkedIn-based insights as "No LinkedIn data — inferred from role/industry"
- **Transcript too short (<200 words)**: Return error: "Transcript is too short for reliable analysis. Please provide the complete call recording or transcript."
- **Knowledge base empty**: Flag to AE: "Knowledge base has no entries. Add product and company information to knowledge/ before proceeding."
- **lead_id not found in memory**: Create new lead profile from scratch; do not fail silently
