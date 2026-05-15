# Product: Lyzr Agent Studio

## What It Is
Low-code platform for building, deploying, and managing secure AI agents tailored to enterprise workflows. The core Lyzr platform — everything runs through Agent Studio.

## The 6-Stage ADLC (Agent Development Lifecycle)
1. **Design** — Architect agent workflows and logic visually
2. **Build** — Prompt-driven setup, LLM provider selection, tool integrations, no heavy coding
3. **Evaluate** — Simulation engine (up to 20,000 simulations before production); JEPA-inspired testing
4. **Deploy** — One-click VPC deployment; Git-native; 4-week average to production
5. **Observe** — Trace logs, cost monitoring, performance dashboards, real-time metrics
6. **Govern** — SSO/RBAC, PII detection, audit trails, kill-switch controls

## Key Modules

| Module | What It Does |
|---|---|
| Hallucination Manager | Six Sigma-style scoring — controls AI accuracy every interaction, not just in testing |
| AgentMesh | Multi-agent communication — agents share context across departments |
| Agent Control Plane | "The Vercel for AI Agents" — manages deployment at scale |
| Responsible AI | Built-in guardrails and ethical AI controls by use case |
| Orchestration as a Service | Agent workflow coordination |
| Knowledge Base as a Service | Managed knowledge layer for agents |
| Knowledge Graph as a Service | Relationship mapping for complex enterprise data |

## Security & Compliance (Built-In, Not Bolt-On)
- **Certifications:** SOC2, GDPR, HIPAA, ISO 27001
- **Deployment:** Private VPC or on-premises — data never leaves customer infrastructure
- **Access control:** 4-tier RBAC (Super Admin / Admin / Agent Managers / Members)
- **Data protection:** PII redaction at the model layer; full audit trails owned by the customer
- **Kill switch:** Human approval checkpoints mandatory in agent lifecycle

## Integrations
Salesforce, SAP, Workday, ServiceNow, HubSpot, Google Drive, Notion, SharePoint, Slack, Trello, LinkedIn, WordPress, Webflow, GA4, Meta Ads, Google Ads, Amazon Bedrock

## Model Agnosticism
Supports OpenAI, Anthropic (Claude), Google (Gemini), Groq, Perplexity, open-source models. Auto-routes prompts to the optimal model per task (e.g., Claude for legal analysis, GPT-4o for reasoning, Perplexity for research).

## Pricing

| Plan | Price | Credits/Month | Agents |
|---|---|---|---|
| Community | Free | 500 | Up to 10 |
| Starter | $19/mo | 2,000 | Up to 15 |
| Pro | $99/mo ($79 annual) | 10,000+ | Up to 25 |
| Teams | $999/mo | 2.5M | Unlimited |
| Enterprise Cloud | Custom | Unlimited | Unlimited |
| On-Premises | Custom | Unlimited | Unlimited |

**Production run pricing:**
- Lyzr Cloud: $0.08/agent run
- Lyzr VPC/On-Premises: $0.03/agent run
- Each run includes: KB Call + Tool Call + Agent Call + Memory Call + Responsible AI Guardrails + Security Policy

## Key Proof Points
- 85% of agent projects reach production (vs. industry avg far lower)
- 4 weeks average from POC to production
- 1B+ simulations completed to date
- 99.9% uptime
