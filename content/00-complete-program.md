# The Definitive Agent ID Field Guide

_A modular, SME-grade program for identifying, detecting, managing, governing, and strategically aligning AI-agent identities across M365, Azure, AWS, GCP and on-premises — at 100K+ user scale. Eight 30-minute modules, each taking you from executive context (L200) to hands-on depth (L400), with a knowledge check that proves coverage. Microsoft Entra Agent ID is an evolving (preview) capability — object names, Microsoft Graph shapes, AADSTS error codes, and licensing change frequently — so each L400 section now links to the authoritative Microsoft Learn source; verify against it before you build. Quantitative thresholds, weights, RACI and the maturity model in this program are illustrative starting points, not Microsoft-published benchmarks._

## Curriculum

| # | Module | Track | Duration |
| --- | --- | --- | --- |
| 01 | Foundations: The Agent Identity Object Model | Orient | 30 min |
| 02 | Identify: Building a Complete Agent ID Inventory | Discover | 30 min |
| 03 | Spot the Unwanted: Rogue, Orphaned & Over-Privileged | Detect | 30 min |
| 04 | Manage: Lifecycle from Provisioning to Decommission | Operate | 30 min |
| 05 | Govern: Access Reviews, RBAC, Conditional Access & Policy | Control | 30 min |
| 06 | Hygiene: Credentials, Least Privilege & Stale Cleanup | Maintain | 30 min |
| 07 | Multi-Cloud & Hybrid: M365, Azure, AWS, GCP, On-Prem | Scale | 30 min |
| 08 | Strategy: The Mission-Aligned Operating Model | Lead | 30 min |

---

# Module 01 — Foundations: The Agent Identity Object Model

> **Track:** Orient · **Duration:** 30 min · **Audience:** IAM architects, platform engineers, security leads

_Understand what an Agent ID actually is, how it differs from users, service principals and managed identities, and why the Blueprint model changes how you govern non-human identity._

---

## What You Will Gain

- A precise mental model of the **Blueprint → BlueprintPrincipal → Agent Identity** object hierarchy and where credentials, permissions and sponsorship live.
- The ability to articulate — to an exec or an auditor — how an Agent ID differs from a user, a service principal, and a managed identity.
- Clarity on the **blast-radius** argument: why one identity per agent instance is the control plane for everything that follows in this program.
- The vocabulary used by every later module: sponsor, fmi_path exchange, FIC, per-instance grants, autonomous vs OBO.

---

## L200 · Executive Summary

AI agents are now first-class actors in the enterprise: they read mail, file tickets, move money, and call other agents. Until recently they borrowed a human's token or hid behind a shared app registration — which means you could neither attribute their actions nor revoke one without breaking many. **Microsoft Entra Agent ID** closes that gap by giving every agent *instance* a distinct, OAuth 2.0-capable identity with its own audit trail and independently scoped permissions.

The model has three objects. A **Blueprint** is an application object that defines a *type* of agent and holds its credentials. A **BlueprintPrincipal** is the service principal that materializes the Blueprint in your tenant. Each running agent is an **Agent Identity** — a service-principal-only object that cannot hold its own secret and is always tied back to a Blueprint and a human (or group) **sponsor**.

The executive takeaway: **identity is the only durable control surface for agents.** Network boundaries blur, prompts change daily, but a per-instance identity gives you attribution, least privilege, lifecycle, and a kill switch. Everything in this program builds on getting that surface right.

---

## L400 · SME Deep Dive

### The three-object model, precisely

Most governance mistakes trace back to a fuzzy mental model. Internalize this diagram — every later module references it.

```
Agent Identity Blueprint (application)        ← one per agent type / project
  └── BlueprintPrincipal (service principal)   ← MUST be created explicitly
        ├── Agent Identity (SP): invoice-bot-prod-01   ← one per instance
        ├── Agent Identity (SP): invoice-bot-prod-02
        └── Agent Identity (SP): invoice-bot-canary-07
```

| Object | Graph type | Holds credentials? | Holds permissions? | Sponsor |
| --- | --- | --- | --- | --- |
| **Blueprint** | `application` (`agentIdentityBlueprint`) | Yes — secret, cert, or FIC | Defines API surface (`identifierUris`) | User (at creation) |
| **BlueprintPrincipal** | `servicePrincipal` | Inherits Blueprint | Tenant representation of the app | — |
| **Agent Identity** | `servicePrincipal` (`agentIdentity`) | **No** — by design | **Yes — per instance** | User *or* Group |

> **⚠ The #1 provisioning trap** — Creating a Blueprint does **not** auto-create its service principal. If you skip the BlueprintPrincipal step you get `400: The Agent Blueprint Principal for the Agent Blueprint does not exist.` Make every provisioning script idempotent — always check for the BlueprintPrincipal even when the Blueprint already exists.

### Where credentials and permissions live (and why it matters for governance)

This split is the heart of the security model:

- **Credentials live on the Blueprint.** Trying to attach a secret or certificate to an Agent Identity returns `PropertyNotCompatibleWithAgentIdentity`. One credential boundary per agent *type*; rotate it once, every instance benefits.
- **Permissions live on the Agent Identity.** Application permissions (`appRoleAssignments`) and delegated grants (`oauth2PermissionGrants`) are scoped *per instance*, not to the BlueprintPrincipal. This is what makes least privilege and selective revocation possible.

> **Mental shortcut** — Blueprint = *“what kind of agent and how it proves identity.”* Agent Identity = *“which specific running thing and what it’s allowed to touch.”*

### Agent ID vs. the identities you already govern

| Dimension | User | App registration / SP | Managed Identity | Agent Identity |
| --- | --- | --- | --- | --- |
| Granularity | 1 per human | 1 per app (often shared) | 1 per Azure resource | **1 per agent instance** |
| Credential model | Password + MFA | Secret / cert on the app | Platform-managed | On the Blueprint (FIC preferred) |
| Attribution | Per user | Often ambiguous (shared) | Per resource | **Distinct `sub` per instance** |
| OBO (act-as-user) | n/a | Supported | Limited | **First-class** |
| Human owner | Manager | App owner (optional) | Resource owner | **Sponsor (required)** |

### Runtime in one paragraph (you’ll go deep in Module 04)

Microsoft documents that autonomous agents **authenticate directly using their agent identity and the OAuth 2.0 client-credentials flow** ([Security for AI overview](https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview)), while assistive agents act on behalf of a signed-in user via delegated permissions. The **two-step `fmi_path` exchange** that mints a distinct `sub` per instance is an implementation detail of the Entra Agent ID SDKs (e.g. `Microsoft.Identity.Web.AgentIdentities`), not a publicly documented protocol — treat the exact request shape as preview and verify it against current SDK docs. One correction to a common myth: `AADSTS82001` is *not* a grant-type error. Per the live STS error service it means the [agentic application is not permitted to request app-only tokens for the target resource](https://login.microsoftonline.com/error?code=82001) — a permissions problem (see Module 04).

> **Why an identity SME should care** — Every governance lever you already know — access reviews, Conditional Access, PIM-style scoping, lifecycle workflows — only works if the actor has a real, attributable identity. The Blueprint model finally gives agents one. Your existing playbooks transfer; the objects are just new.

### Sources & further reading

- [What is Microsoft Entra Agent ID?](https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id) — product overview and licensing.
- [What are agent identities?](https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/what-are-agent-identities) — how agent identities differ from app and user identities.
- [Agent identity blueprints](https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/agent-blueprint) — the blueprint-to-instance model and inheritance.
- [Microsoft Entra security for AI overview](https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview) — autonomous vs assistive agents, enforced sponsorship.
- [Microsoft Graph: agentIdentity resource](https://learn.microsoft.com/en-us/graph/api/resources/agentidentity) — API surface (preview; subject to change).

---

## Proof of Coverage — Recap

1. An **Agent ID** gives every agent *instance* a distinct OAuth 2.0 identity, audit trail, and independently scoped permissions.
2. The object model is **Blueprint (application) → BlueprintPrincipal (SP) → Agent Identity (SP per instance)**.
3. Creating a Blueprint does **not** auto-create its BlueprintPrincipal — you must create it explicitly or provisioning fails.
4. **Credentials live on the Blueprint**; **permissions live per Agent Identity**. Agent Identities cannot hold their own secrets.
5. Every Agent Identity requires a **sponsor** (a User, or a Group for the instance) — your accountable human.
6. Runtime uses the **client-credentials flow** (autonomous) or delegated/OBO (assistive); the per-instance `fmi_path` exchange is an SDK implementation detail and preview-volatile — verify it against current docs rather than memorizing a request shape.

---

## Knowledge Check

**Q1. In the Agent ID object model, where do credentials (secret, certificate, or federated identity credential) live?**

- A. On each Agent Identity
- B. On the Blueprint
- C. On the BlueprintPrincipal only after admin consent
- D. Credentials are not used by agents

**Q2. You create a Blueprint via the typed endpoint and immediately try to create an Agent Identity under it, but get '400: The Agent Blueprint Principal ... does not exist.' What did you skip?**

- A. Admin consent
- B. Creating the BlueprintPrincipal service principal
- C. Assigning a sponsor
- D. Setting identifierUris

**Q3. What is the single most important governance advantage of one identity per agent instance?**

- A. Lower licensing cost
- B. Per-instance attribution and selective revocation (blast-radius control)
- C. Faster token issuance
- D. It removes the need for Conditional Access

**Q4. Where are application and delegated permissions scoped?**

- A. On the BlueprintPrincipal so all instances share them
- B. Per Agent Identity instance
- C. On the sponsoring user
- D. Globally per tenant

<details><summary>Answer key</summary>

- **Q1:** B — Credentials live on the Blueprint. Agent Identities are SP-only and reject credentials with PropertyNotCompatibleWithAgentIdentity.
- **Q2:** B — Creating a Blueprint does not auto-create its service principal. You must explicitly create the BlueprintPrincipal.
- **Q3:** B — A distinct identity per instance yields per-instance attribution, least privilege, and a kill switch — the foundation for all later governance.
- **Q4:** B — Permissions are granted per Agent Identity via appRoleAssignments (app) or oauth2PermissionGrants (delegated) — not to the BlueprintPrincipal.

</details>


<div style="page-break-after: always;"></div>

# Module 02 — Identify: Building a Complete Agent ID Inventory

> **Track:** Discover · **Duration:** 30 min · **Audience:** IAM operations, detection engineers, GRC analysts

_You can't govern what you can't see. Build a continuous, authoritative inventory of every Agent ID and Blueprint across the estate — and reconcile it against what teams think they deployed._

---

## What You Will Gain

- A repeatable method to enumerate **every Blueprint and Agent Identity** in a tenant via Microsoft Graph, with the exact filters that isolate agent objects from ordinary SPs.
- An **inventory schema** that captures the attributes governance actually needs: sponsor, Blueprint lineage, credential type, permission scope, last sign-in.
- A reconciliation pattern that compares **discovered** agents against an **expected** register, surfacing both unknowns and missing-in-action agents.
- The instrumentation to make inventory **continuous** rather than a quarterly spreadsheet exercise.

---

## L200 · Executive Summary

The first failure mode at scale is invisibility. When 200 teams can each stand up agents, the population grows faster than any manual register. An Agent ID inventory is not a one-time audit — it is a **living control** that answers four questions at any moment: *What agents exist? Who sponsors each? What can each touch? Is each still alive and needed?*

Because every agent now carries a real directory object, inventory becomes tractable: you query Microsoft Graph for Blueprints and Agent Identities, enrich each with its sponsor, credential, and permission footprint, then reconcile against an expected-state register that teams populate at request time. The gap between *discovered* and *expected* is your risk queue.

The executive message: **a complete, continuously refreshed inventory is the precondition for every other control.** Detection, hygiene, access reviews and decommissioning all read from it. Fund the inventory pipeline first; everything downstream depends on its completeness.

---

## L400 · SME Deep Dive

### Step 1 — Enumerate the agent objects

Agent Identities are service principals of a typed sub-kind. Use the typed Graph endpoints rather than filtering raw `/servicePrincipals` by display-name heuristics.

_List all Blueprints and Agent Identities (Graph)_

```
GET https://graph.microsoft.com/v1.0/applications/microsoft.graph.agentIdentityBlueprint
GET https://graph.microsoft.com/v1.0/servicePrincipals/microsoft.graph.agentIdentity

# PowerShell pattern
Connect-MgGraph -Scopes 'AgentIdentity.Read.All','AgentIdentityBlueprint.Read.All','Application.Read.All'
$bp    = Invoke-MgGraphRequest GET '/v1.0/applications/microsoft.graph.agentIdentityBlueprint'
$agents = Invoke-MgGraphRequest GET '/v1.0/servicePrincipals/microsoft.graph.agentIdentity'
```

> **Don’t rely on naming conventions to find agents** — Display-name heuristics (`*-bot`, `*-agent`) miss renamed or adversarial objects and produce false positives. The typed endpoints are authoritative; naming is metadata, not identity.

### Step 2 — Enrich each record into a governance-grade schema

Raw objects aren’t enough. For each Agent Identity, resolve the attributes that downstream controls consume:

| Field | Source | Why governance needs it |
| --- | --- | --- |
| Agent SP id / appId | Agent Identity object | Primary key; revoke target |
| Blueprint lineage | `agentIdentityBlueprintId` | Groups instances; credential boundary |
| Sponsor | `sponsors` (User/Group) | Accountable human for reviews/offboarding |
| Credential type | Blueprint (FIC / secret / cert) | Hygiene risk: secrets > certs > FIC |
| App permissions | `appRoleAssignments` | Autonomous blast radius |
| Delegated grants | `oauth2PermissionGrants` | OBO reach (acts as users) |
| Last sign-in | Sign-in logs / `signInActivity` | Staleness signal (Module 06) |
| Created / createdBy | Directory audit logs | Provenance; rogue detection (Module 03) |

> **Verify sign-in telemetry for agents** — Last-activity data for service principals comes from the [service-principal sign-in activity](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipalsigninactivity) report, and agent-specific events are documented under [sign-in and audit logs for agents](https://learn.microsoft.com/en-us/entra/agent-id/sign-in-audit-logs-agents). Coverage and latency for agent identities are still maturing in preview — confirm a given agent actually emits sign-in events before you treat “no sign-in” as dormancy.

_Pull permission footprint per Agent Identity_

```
GET /v1.0/servicePrincipals/{agentSpId}/appRoleAssignments      # application perms
GET /v1.0/oauth2PermissionGrants?$filter=clientId eq '{agentSpId}'  # delegated perms
```

### Step 3 — Reconcile discovered vs. expected

Inventory has two halves. **Discovered state** comes from Graph. **Expected state** comes from your request/intake process (Module 04) — a register of agents teams declared, with business owner, purpose, environment, and intended scope. Join them on appId:

```
discovered  ⋈  expected   on appId
  ├── in both        → healthy (verify scope drift)
  ├── discovered only → UNKNOWN  → rogue/shadow queue (Module 03)
  └── expected only   → MISSING  → deployment failed or decommissioned
```

> **SME tip — tag at birth** — Require an `environment`, `owner`, and `mission` tag (via Blueprint metadata / extension attributes or your CMDB) at provisioning time. Reconciliation collapses from forensic guesswork to a clean key join.

### Step 4 — Make it continuous

- **Schedule** the enumeration (e.g., hourly to daily) into a store you can query historically — Log Analytics, a Kusto table, or your SIEM.
- **Stream provisioning events**: Entra audit logs emit Add/Update service principal events; route them to your SIEM so new agents appear in minutes, not at the next scan.
- **Snapshot deltas**: persist each scan so you can diff — “17 new Agent Identities since yesterday, 3 without a matching expected record.”
- **Cross-cloud joins** (Module 07): correlate Agent IDs that federate into AWS/GCP via workload identity federation so the inventory spans clouds, not just Entra.

> **Scale reality at 100K+ users** — Expect Graph paging (`@odata.nextLink`), throttling (honor `Retry-After`), and tens of thousands of objects. Page every call, back off on 429s, and never assume a single response is complete.

### Sources & further reading

- [Microsoft Graph: agentIdentity](https://learn.microsoft.com/en-us/graph/api/resources/agentidentity) and [agent blueprint](https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/agent-blueprint) — the typed objects to enumerate.
- [servicePrincipalSignInActivity](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipalsigninactivity) — last-activity reporting for service principals.
- [Microsoft Graph throttling](https://learn.microsoft.com/en-us/graph/throttling) and [paging](https://learn.microsoft.com/en-us/graph/paging) guidance — required at 100K+ scale.
- [Identity governance for agents](https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview) — centralized discovery and inventory.

---

## Proof of Coverage — Recap

1. Inventory is a **living control**, not a quarterly audit — it answers what exists, who sponsors it, what it can touch, and whether it’s still alive.
2. Enumerate agents with the **typed Graph endpoints** (`agentIdentityBlueprint`, `agentIdentity`), never display-name heuristics.
3. Enrich each record with sponsor, Blueprint lineage, credential type, app + delegated permissions, and last sign-in.
4. **Reconcile discovered vs. expected**: discovered-only = rogue/shadow queue; expected-only = failed/decommissioned.
5. **Tag agents at birth** (environment, owner, mission) so reconciliation is a key join, not forensics.
6. Make inventory continuous via scheduled scans + streamed audit events; handle Graph paging and 429 throttling at scale.

---

## Knowledge Check

**Q1. What is the authoritative way to enumerate Agent Identities in a tenant?**

- A. Filter /servicePrincipals by display names ending in -agent or -bot
- B. Use the typed Graph endpoint /servicePrincipals/microsoft.graph.agentIdentity
- C. Export the Enterprise Apps blade to CSV
- D. Query the sign-in logs for app tokens

**Q2. In discovered-vs-expected reconciliation, an object that appears in the discovered set but has no matching expected record is best classified as…**

- A. A healthy agent
- B. A missing/decommissioned agent
- C. An unknown/shadow agent for the rogue queue
- D. A duplicate to ignore

**Q3. Which enrichment field most directly tells you an agent's autonomous blast radius?**

- A. Last sign-in time
- B. appRoleAssignments (application permissions)
- C. Display name
- D. Created date

**Q4. At 100K+ user scale, which two operational realities must your enumeration code handle?**

- A. MFA prompts and CAPTCHA
- B. Graph paging (@odata.nextLink) and 429 throttling (Retry-After)
- C. Browser admin-consent popups
- D. Per-user license checks

<details><summary>Answer key</summary>

- **Q1:** B — Typed endpoints authoritatively return agent objects. Naming heuristics miss renamed/adversarial objects and create false positives.
- **Q2:** C — Discovered-only means something exists that no one declared — the unknown/shadow queue feeding rogue detection in Module 03.
- **Q3:** B — Application permissions (appRoleAssignments) define what the agent can do autonomously — its blast radius when acting on its own.
- **Q4:** B — Large tenants return paged results and throttle aggressively. Page every call and honor Retry-After on 429s.

</details>


<div style="page-break-after: always;"></div>

# Module 03 — Spot the Unwanted: Rogue, Orphaned & Over-Privileged

> **Track:** Detect · **Duration:** 30 min · **Audience:** Detection engineers, SOC, IAM security

_Turn your inventory into a detection engine. Learn the signatures of agents that should not exist, no longer have an owner, or hold far more power than their mission requires._

---

## What You Will Gain

- A taxonomy of **unwanted agent IDs** — rogue, orphaned, over-privileged, dormant, and impersonating — with the concrete signals that distinguish each.
- Detection logic you can implement today against directory audit logs and the inventory from Module 02.
- A **risk-scoring model** that ranks agents so a small team can triage thousands without drowning.
- Guardrails to cut false positives so the signal stays trusted by the SOC.

---

## L200 · Executive Summary

Not every agent that exists should exist. At scale, three populations quietly accumulate: **rogue** agents created outside the sanctioned process, **orphaned** agents whose sponsor has left, and **over-privileged** agents that were granted broad permissions “to get it working” and never trimmed. Each is a standing risk: an unattributable actor, an ungoverned actor, or an oversized blast radius.

The good news is that the same directory objects that make inventory possible also make detection possible. Provisioning events, sponsor links, permission grants, and sign-in activity are all queryable. By codifying the *signatures* of unwanted agents and scoring them by risk, you convert a vague worry into a ranked, actionable queue.

The executive message: **detection is continuous risk triage, not an annual hunt.** A well-tuned scoring model lets a handful of analysts keep a 100K-user estate clean, escalating only the agents that genuinely warrant human judgment.

---

## L400 · SME Deep Dive

### The taxonomy of unwanted agents

| Class | Definition | Primary signal | Why it’s dangerous |
| --- | --- | --- | --- |
| **Rogue / shadow** | Created outside the sanctioned intake process | Discovered-only in reconciliation; created by a non-platform identity | Unattributable; bypasses all controls |
| **Orphaned** | Sponsor disabled/deleted or left the org | Sponsor object resolves to disabled/absent user | No accountable human; survives offboarding |
| **Over-privileged** | Permissions exceed mission need | High-risk app roles; broad `*.ReadWrite.All`; Directory roles | Oversized blast radius if compromised |
| **Dormant** | No sign-in for N days | `signInActivity` beyond threshold | Live credentials, no oversight, no value |
| **Impersonating** | Mimics a sanctioned agent’s name/branding | Name collision with different Blueprint lineage | Social-engineering / approval confusion |

### Detection signatures you can implement now

#### 1 — Rogue creation

Sanctioned agents are created by your provisioning identity (a known app/automation account). Anything else is suspect.

_Entra audit logs / Sentinel (KQL)_

```
AuditLogs
| where OperationName in ('Add service principal','Add application')
| where TargetResources has 'agentIdentity' or TargetResources has 'agentIdentityBlueprint'
| extend creator = tostring(InitiatedBy.user.userPrincipalName)
| where creator !in ('svc-agent-provisioner@contoso.com')   // allow-list your pipeline
| project TimeGenerated, creator, TargetResources
```

#### 2 — Orphaned sponsor

Join each Agent Identity’s sponsor to the user object and flag disabled/absent sponsors. Group sponsors must resolve to a group with at least one enabled owner.

_Pseudocode against the Module 02 inventory_

```
for agent in inventory:
    s = resolve(agent.sponsorId)
    if s is None or s.accountEnabled == False:
        flag(agent, 'ORPHANED', weight=High)
```

#### 3 — Over-privileged

Maintain a list of high-risk application permissions and Directory roles. Any Agent Identity holding them — especially without a matching mission tag — scores high.

| High-risk grant | Why |
| --- | --- |
| `Application.ReadWrite.All` | Can create/modify other apps & agents (privilege escalation) |
| `RoleManagement.ReadWrite.Directory` | Can grant itself or others Directory roles |
| `AppRoleAssignment.ReadWrite.All` | Can grant itself more permissions |
| `Mail.ReadWrite` / `Mail.Send` tenant-wide | Mass data exfiltration / phishing |
| Any Directory role (e.g., Global Reader+) | Agents should rarely hold Directory roles |

#### 4 — Dormant

```
inventory
| where isnotempty(lastSignIn)
| where lastSignIn < ago(45d)   // 45d is an illustrative threshold — tune per environment
| project agent, sponsor, lastSignIn, appPermissions
```

### A pragmatic risk-scoring model

Triage by combining signals into a single score so analysts work the worst agents first. **The weights and thresholds below are illustrative starting points, not Microsoft guidance** — calibrate them to your tenant’s risk appetite and validate against incident history before relying on them. Consider blending in Microsoft’s own [agent risk signals](https://learn.microsoft.com/en-us/entra/id-protection/concept-risky-agents) rather than scoring purely on static attributes.

```
risk = (privilege_weight  × 0.40)
     + (provenance_weight × 0.25)   // rogue / unknown creator
     + (ownership_weight  × 0.20)   // orphaned / no sponsor
     + (exposure_weight   × 0.15)   // OBO reach, multi-tenant, internet-facing
then × dormancy_multiplier (1.0–1.5)
```

> **SME tip — privilege dominates** — Weight privilege highest. A dormant, orphaned agent with read-only scope is housekeeping; a live, orphaned agent with `Application.ReadWrite.All` is an incident. Sort the queue so the second one is never buried under the first.

### Killing false positives (so the SOC keeps trusting the feed)

- **Allow-list the provisioning pipeline** so legitimate automated creation never trips the rogue rule.
- **Honor mission tags**: a high-privilege agent with an approved, matching mission tag is expected — score it down, don’t suppress blindly.
- **Grace windows**: brand-new agents legitimately have no sign-in yet; exempt the first 72 hours from dormancy.
- **Group-sponsor logic**: a group sponsor is healthy as long as the group has an enabled owner — don’t flag it as orphaned.

> **Impersonation is an approval risk, not just a naming nuisance** — An agent named `invoice-bot-prod` under an *unknown* Blueprint is a classic confused-deputy setup — approvers rubber-stamp it because the name looks sanctioned. Always pivot on **Blueprint lineage**, never on display name alone.

### Sources & further reading

- [Security for AI overview](https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview) — agent sprawl, over-privilege, orphaned and impersonation/agent-to-agent risks (the taxonomy basis).
- [Identity Protection for agents](https://learn.microsoft.com/en-us/entra/id-protection/concept-risky-agents) — Microsoft-generated agent risk signals to combine with your scoring.
- [Entra monitoring & health](https://learn.microsoft.com/en-us/entra/identity/monitoring-health/overview-monitoring-health) and [Microsoft Sentinel](https://learn.microsoft.com/en-us/azure/sentinel/overview) — where the detection KQL runs.

---

## Proof of Coverage — Recap

1. Unwanted agents fall into five classes: **rogue, orphaned, over-privileged, dormant, impersonating** — each with a distinct signal.
2. **Rogue** creation is caught by allow-listing the provisioning identity and alerting on any other creator in the audit logs.
3. **Orphaned** agents are found by resolving the sponsor to a disabled/absent user (group sponsors need an enabled owner).
4. **Over-privileged** agents are flagged against a curated list of high-risk app permissions and Directory roles.
5. A weighted **risk score** (privilege-dominant) turns thousands of agents into a ranked triage queue.
6. Cut false positives with pipeline allow-lists, mission-tag awareness, new-agent grace windows, and correct group-sponsor logic; always pivot impersonation checks on **Blueprint lineage**.

---

## Knowledge Check

**Q1. Which signal most reliably identifies a ROGUE (shadow) agent?**

- A. It has no sign-in activity
- B. It was created by an identity outside the allow-listed provisioning pipeline / appears discovered-only
- C. It has a generic display name
- D. It holds delegated permissions

**Q2. An Agent Identity's sponsor resolves to a user whose account is disabled. How do you classify it?**

- A. Over-privileged
- B. Dormant
- C. Orphaned
- D. Impersonating

**Q3. Why should privilege carry the highest weight in the risk-scoring model?**

- A. It is the easiest signal to compute
- B. A live, orphaned agent with broad write permissions is an incident, while a dormant read-only one is mere housekeeping
- C. Privilege never changes
- D. Microsoft requires it

**Q4. What is the correct way to detect an IMPERSONATING agent?**

- A. Match on display name only
- B. Pivot on Blueprint lineage — a sanctioned-looking name under an unknown Blueprint is the red flag
- C. Check last sign-in
- D. Count its permissions

<details><summary>Answer key</summary>

- **Q1:** B — Rogue agents are created outside the sanctioned process — caught by allow-listing the provisioning identity and by discovered-only reconciliation.
- **Q2:** C — A disabled or absent sponsor means no accountable human — the orphaned class. (Group sponsors are healthy if the group has an enabled owner.)
- **Q3:** B — Privilege determines blast radius. Weighting it highest ensures the most dangerous agents surface to the top of the queue.
- **Q4:** B — Impersonation mimics names. Pivoting on Blueprint lineage (not display name) reveals a familiar name backed by an unknown/unsanctioned Blueprint.

</details>


<div style="page-break-after: always;"></div>

# Module 04 — Manage: Lifecycle from Provisioning to Decommission

> **Track:** Operate · **Duration:** 30 min · **Audience:** Platform engineers, IAM operations, SREs

_Operationalize the full lifecycle — intake, provisioning, credentialing, runtime exchange, and clean decommission — so agents are born governed and die cleanly._

---

## What You Will Gain

- A reference **provisioning workflow** that creates Blueprint, BlueprintPrincipal, and Agent Identities idempotently and correctly the first time.
- Clear guidance on **credential strategy** — Workload Identity Federation for production, secrets only for local dev — and where each lives.
- A working understanding of the **two-step `fmi_path`** runtime exchange (autonomous and OBO) and the errors that signal you got it wrong.
- A **decommission runbook** that revokes, disables, and deletes without orphaning permissions or breaking siblings.

---

## L200 · Executive Summary

Agents that are born governed are cheap to keep clean; agents bolted on after the fact are expensive forever. Lifecycle management means every agent passes through the same gates: an **intake** that records owner/purpose/scope, a **provisioning** step that creates the right objects with least privilege, a **credential** choice that favors federation over secrets, a **runtime** pattern that gives each instance its own attributable token, and a **decommission** that fully reverses everything.

This is where the inventory’s “expected state” is populated and where over-privilege is prevented rather than detected. Done well, Modules 03 and 06 have far less to clean up because agents arrive tagged, scoped, federated, and owned.

The executive message: **standardize the pipeline.** One golden path for creating and retiring agents turns governance from a manual chase into an automatic property of how agents come into being.

---

## L400 · SME Deep Dive

### Stage 1 — Intake (populate expected-state)

Before any object is created, capture: business owner, sponsor, mission/purpose, environment, requested scopes, and data sensitivity. This record is the *expected* half of Module 02’s reconciliation and the justification an access review (Module 05) will read.

> **Least privilege starts at intake** — Make requesters declare the *specific* Graph scopes and resources. “Mail.Send for the AP mailbox” is reviewable; “whatever it needs” becomes next quarter’s over-privileged finding.

### Stage 2 — Provision the objects (idempotently)

_Create Blueprint → BlueprintPrincipal → Agent Identity_

```
# 1) Blueprint (typed endpoint; sponsor must be a USER at creation)
POST /v1.0/applications/microsoft.graph.agentIdentityBlueprint
{ "displayName": "AP Invoice Agent",
  "sponsors@odata.bind": ["https://graph.microsoft.com/v1.0/users/{userId}"] }

# 2) BlueprintPrincipal (MANDATORY — not auto-created)
POST /v1.0/servicePrincipals/microsoft.graph.agentIdentityBlueprintPrincipal
{ "appId": "{blueprintAppId}" }

# 3) Agent Identity per instance (sponsor may be USER or GROUP)
POST /v1.0/servicePrincipals/microsoft.graph.agentIdentity
{ "displayName": "invoice-bot-prod-01",
  "agentIdentityBlueprintId": "{blueprintAppId}",
  "sponsors@odata.bind": ["https://graph.microsoft.com/v1.0/groups/{groupId}"] }
```

> **Idempotency rules** — Always include `OData-Version: 4.0`. Check for an existing BlueprintPrincipal even when the Blueprint already exists. Set `identifierUris: ["api://{appId}"]` on the Blueprint before resolving OAuth2 scopes for OBO.

### Stage 3 — Credential strategy

| Option | Use case | Lives on | Hygiene burden |
| --- | --- | --- | --- |
| **Managed Identity + WIF (FIC)** | Production (Azure-hosted) | Blueprint (federated identity credential) | None — no secret to rotate |
| **Client secret** | Local dev / test only | Blueprint (password credential) | High — must rotate & expire |
| **Entra SDK for AgentID (sidecar)** | Polyglot / 3P agents | Sidecar acquires tokens over localhost | Keep on localhost only |

> **Never put credentials on the Agent Identity** — It returns `PropertyNotCompatibleWithAgentIdentity`. Credentials always live on the Blueprint. In production, prefer FIC so there is no secret to leak, rotate, or expire.

### Stage 4 — Runtime token exchange (the part teams get wrong)

Each instance gets a distinct `sub` via the per-instance `fmi_path` exchange (autonomous agents otherwise use the standard client-credentials flow). The error meanings below are taken from the [official AADSTS reference](https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes) and the live [STS error service](https://login.microsoftonline.com/error) — which warns that codes “are subject to change at any time,” so look each one up rather than hard-coding a runbook around it.

| Error | Official meaning (verify at login.microsoftonline.com/error) | What to check |
| --- | --- | --- |
| `AADSTS82001` | [“Agentic application is not permitted to request app-only tokens for resource”](https://login.microsoftonline.com/error?code=82001) — a **permission/authorization** error, not a grant-type error | Grant the agent the required app role/permission on the target resource and ensure admin consent; changing the grant type will *not* fix it |
| `AADSTS65001` | [“DelegationDoesNotExist”](https://login.microsoftonline.com/error?code=65001) — the user or admin hasn’t consented to the application | Ensure the required grant/consent exists; for app-only flows request the `/.default` scope |
| `AADSTS50013` | [“InvalidAssertion”](https://login.microsoftonline.com/error?code=50013) — the client/OBO assertion is invalid (wrong issuer/audience, expired, or malformed) | Check the assertion’s audience, issuer and lifetime; for OBO confirm the user token targets the right API (`api://{blueprintAppId}/...`) |
| `AADSTS700211` | [“No matching federated identity record found for presented assertion issuer”](https://login.microsoftonline.com/error?code=700211) — a federated-credential (FIC) mismatch | Verify the FIC **subject, audience and issuer** match the presented token; a wrong-tenant parent token is one common cause, not the only one |

> **.NET fast path** — For .NET services, `Microsoft.Identity.Web.AgentIdentities` manages the FIC and the two-step exchange for you — fewer hand-rolled errors.

### Stage 5 — Grant least-privilege permissions (per instance)

```
# Application permission (autonomous)
POST /v1.0/servicePrincipals/{agentSpId}/appRoleAssignments
{ "principalId":"{agentSpId}", "resourceId":"{graphSpId}", "appRoleId":"{roleId}" }

# Delegated permission (OBO) — grant programmatically (interactive consent UX may not apply to agents)
POST /v1.0/oauth2PermissionGrants
{ "clientId":"{agentSpId}", "consentType":"AllPrincipals",
  "resourceId":"{graphSpId}", "scope":"Mail.Send" }
```

> **Propagation delay is real** — After a permission or consent change, newly issued tokens may briefly lack the new claims (typically seconds to a few minutes). Retry transient 403s with exponential backoff rather than re-granting.

### Stage 6 — Decommission runbook (reverse everything)

```
1. Disable    → set accountEnabled=false (immediate kill switch)
2. Revoke     → remove appRoleAssignments + oauth2PermissionGrants
3. Drain      → confirm no in-flight work / dependent agents
4. Delete     → DELETE the Agent Identity SP
5. Reconcile  → remove from expected-state register; log closure
6. Blueprint  → delete only when the LAST instance is gone & credential retired
```

> **Don’t delete the Blueprint while siblings live** — The Blueprint is the shared credential boundary. Deleting it kills every Agent Identity under it. Decommission instances first; retire the Blueprint only when its population reaches zero.

### Sources & further reading

- [AADSTS error code reference](https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes) and the live [STS error lookup](https://login.microsoftonline.com/error) — authoritative and explicitly version-volatile.
- [Workload identity federation](https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation) — the FIC model for credential-free production agents.
- [Security for AI overview](https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview) — autonomous (client-credentials) vs assistive (delegated/OBO) authentication.
- [Configure third-party agents](https://learn.microsoft.com/en-us/entra/agent-id/configure-third-party-agents) — the Entra Agent ID SDK / sidecar credential pattern.

---

## Proof of Coverage — Recap

1. Lifecycle has six gates: **intake → provision → credential → runtime → grant → decommission**; agents born governed stay cheap to govern.
2. Provisioning order is **Blueprint → BlueprintPrincipal (mandatory) → Agent Identity**, idempotent, with `OData-Version: 4.0` and `identifierUris` set for OBO.
3. Use **WIF/FIC in production** and secrets only for local dev; credentials always live on the Blueprint, never the Agent Identity.
4. Autonomous runtime uses the **client-credentials flow** (with the per-instance `fmi_path` exchange and `/.default` scope); look up AADSTS codes against the official reference — e.g. `82001` is a *permissions* error (“not permitted to request app-only tokens”), not a grant-type error.
5. Grant permissions **per Agent Identity** programmatically via `appRoleAssignments`/`oauth2PermissionGrants`; allow for consent-propagation delay (retry transient 403s with backoff rather than re-granting).
6. Decommission by disable → revoke → drain → delete instance → reconcile; delete the Blueprint only when its last instance is gone.

---

## Knowledge Check

**Q1. What is the correct, complete provisioning order?**

- A. Agent Identity → Blueprint → BlueprintPrincipal
- B. Blueprint → Agent Identity (BlueprintPrincipal auto-creates)
- C. Blueprint → BlueprintPrincipal → Agent Identity
- D. BlueprintPrincipal → Blueprint → Agent Identity

**Q2. For a production, Azure-hosted agent, the recommended credential approach is…**

- A. A long-lived client secret on the Agent Identity
- B. A client secret on the Blueprint
- C. Managed Identity + Workload Identity Federation (FIC) on the Blueprint
- D. No credential — agents are anonymous

**Q3. Per the live Entra STS error service, AADSTS82001 ('Agentic application is not permitted to request app-only tokens for resource') indicates what — and how do you fix it?**

- A. A grant-type error — switch to RFC 8693 token-exchange
- B. A permission/authorization error — grant the agent the required app role on the target resource and ensure admin consent
- C. A bad secret — move the secret to the Agent Identity
- D. A scope typo — request an individual scope instead of /.default

**Q4. When is it safe to delete a Blueprint?**

- A. Anytime — it doesn't affect instances
- B. Only when its last Agent Identity instance is gone and its credential is retired
- C. Immediately after creating the BlueprintPrincipal
- D. After the first instance is decommissioned

<details><summary>Answer key</summary>

- **Q1:** C — Blueprint, then the mandatory (non-auto) BlueprintPrincipal, then per-instance Agent Identities.
- **Q2:** C — FIC/WIF on the Blueprint removes the secret entirely. Secrets are for local dev only, and never on the Agent Identity.
- **Q3:** B — login.microsoftonline.com/error?code=82001 defines 82001 as the agentic app not being permitted to request app-only tokens for the resource — a permissions problem, fixed by granting the right app role/consent, not by changing the grant type.
- **Q4:** B — The Blueprint is the shared credential boundary; deleting it kills all instances. Retire it only when its population is zero.

</details>


<div style="page-break-after: always;"></div>

# Module 05 — Govern: Access Reviews, RBAC, Conditional Access & Policy

> **Track:** Control · **Duration:** 30 min · **Audience:** IAM governance, security architects, GRC

_Apply your existing identity-governance arsenal to agents: recurring access reviews of agent permissions, least-privilege RBAC, Conditional Access for workload identities, and policy guardrails that prevent drift._

---

## What You Will Gain

- A pattern for **recurring access reviews** of agent permissions and sponsorship, with sponsors (not IT) as reviewers.
- Concrete **RBAC and scoping** guidance: resource-scoped app roles, avoiding Directory roles, and constraining OBO reach.
- How **Conditional Access for workload identities** applies to agents — location, risk, and blocking unsanctioned token flows.
- **Policy guardrails** (app-management policy, permission allow/deny lists, approval workflows) that stop over-privilege before it happens.

---

## L200 · Executive Summary

Governance is what keeps a clean estate clean. The encouraging reality for an identity SME is that **your existing governance tools mostly transfer** — agents are directory principals, so access reviews, RBAC, Conditional Access, and policy all apply. The work is adapting them to non-human actors whose ‘reviewer’ is a sponsor and whose ‘risky sign-in’ is an anomalous token exchange.

Four levers do the heavy lifting: **access reviews** periodically re-justify every agent’s permissions and ownership; **RBAC and scoping** hold the line on least privilege; **Conditional Access for workload identities** constrains where and how agents can authenticate; and **policy guardrails** make the wrong thing hard to do in the first place.

The executive message: **agents are in scope for the same governance you already report on.** Fold them into your existing review cadence and control framework rather than inventing a parallel regime — auditors and boards understand it, and it scales.

---

## L400 · SME Deep Dive

### 1 — Access reviews & governance for agents

Re-justify each agent’s *existence, ownership, and scope* on a recurring basis, with the **sponsor** as the accountable attestor (IT can’t meaningfully attest that ‘invoice-bot still needs Mail.Send’). Be precise about the mechanism, though: classic [Microsoft Entra access reviews](https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview) review *users’* access to groups, apps and roles — service principals/agents are not a general review *subject*. Microsoft’s documented agent-governance path is **enforced sponsors/owners, time-bound [access packages](https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview), and blueprint-level controls**, plus [access reviews for service principals assigned to privileged roles](https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-create-roles-and-resource-roles-review) (via PIM). Build your ‘re-justify the agent’ loop on those primitives rather than assuming a generic per-agent permission review exists.

> **Licensing reality** — Agent governance is not free. Per [the Agent ID docs](https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id), ID Governance for agents and Conditional Access for agents require **Microsoft Entra ID P1**, ID Protection for agents requires **P2**, and operating across Microsoft 365 needs a **Microsoft Agent 365** license per user. Classic access reviews / entitlement management require Microsoft Entra ID Governance (or the Entra Suite). Budget for this before committing to the control.

| Review question | Reviewer | Auto-action on no response |
| --- | --- | --- |
| Does this agent still serve a mission? | Sponsor | Disable (reversible) |
| Are these permissions still required? | Sponsor + resource owner | Remove unattested grants |
| Is the sponsor still valid/employed? | Sponsor’s manager | Reassign or orphan-queue |

> **SME tip — review per mission, not per object** — At 100K-user scale, reviewing thousands of individual agents is noise. Group instances by Blueprint/mission and review the *mission*; only break out instances whose scope drifts from the Blueprint norm.

### 2 — RBAC & scoping (least privilege that holds)

- **Prefer resource-scoped over tenant-wide**: scope an app role to a specific mailbox, site, or resource group rather than `*.ReadWrite.All`. For Microsoft Graph, prefer resource-specific consent and the narrowest role that works.
- **Agents should almost never hold Directory roles.** If one needs Global Reader, that is an exception requiring named approval and an expiry — not a default.
- **Constrain OBO reach**: delegated scopes let an agent act *as a user*. Keep that set minimal; an OBO agent inherits the user’s reach bounded by the granted scopes.
- **Separate prod from non-prod Blueprints** so a generous dev grant can never be exercised by a prod instance.

### 3 — Conditional Access for agents

Agents are workload identities, so Conditional Access can constrain their service principals — with two important nuances. Classic Conditional Access for [workload identities](https://learn.microsoft.com/en-us/entra/workload-id/workload-identities-overview) applies to **single-tenant service principals your organization owns** (it does not cover multi-tenant/foreign SPs — relevant to the multi-tenant Blueprints in Module 07), and Microsoft now ships a dedicated [Conditional Access for agents](https://learn.microsoft.com/en-us/entra/identity/conditional-access/agent-id) capability targeting agent patterns directly via custom security attributes and Microsoft-managed policies. Both require **Microsoft Entra ID P1**. Use them to:

| Control | Applied to agents as… |
| --- | --- |
| **Location / named-location lock** | Allow the agent SP to authenticate only from your hosting IP ranges; block the rest |
| **Workload-identity risk** | Block or alert when Entra flags the SP’s sign-in as risky (leaked cred, anomalous pattern) |
| **Block legacy / unsanctioned flows** | Ensure agents use the sanctioned `fmi_path` exchange, not unexpected grants |

> **Test CA on agents in report-only first** — A location policy that’s too tight will break a legitimately relocated agent host. Roll out in report-only, confirm the agent’s real egress IPs from sign-in logs, then enforce.

### 4 — Policy guardrails (prevent, don’t just detect)

- **Permission allow/deny lists**: maintain a deny-list of high-risk grants (from Module 03) that require explicit exception approval before they can be assigned.
- **App-management policy**: enforce credential rules at the tenant/Blueprint level — e.g., forbid long-lived secrets, require federated credentials, cap secret lifetime.
- **Approval workflow at intake**: high-risk scopes route to a named approver; the approval record becomes audit evidence.
- **Guardrail-as-code**: express these as policy that your provisioning pipeline (Module 04) enforces, so non-compliant agents simply can’t be created.

> **Map to your framework** — Each lever maps to controls auditors already know: access reviews → periodic access recertification; RBAC → least privilege; CA → access enforcement; policy → preventive control. Report agents inside your existing control catalog, not beside it.

### Sources & further reading

- [Identity governance for agents](https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview) — sponsors/owners, access packages, blueprint-level controls.
- [Access reviews overview](https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview) — what objects access reviews actually target, and licensing.
- [Conditional Access for agents](https://learn.microsoft.com/en-us/entra/identity/conditional-access/agent-id) and [workload identities overview](https://learn.microsoft.com/en-us/entra/workload-id/workload-identities-overview) — scope and single-tenant limits.
- [Agent ID licensing](https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id) — P1/P2/Governance/Agent 365 requirements.

---

## Proof of Coverage — Recap

1. Agents are directory principals, so your **existing governance arsenal transfers** — adapt it, don’t reinvent it.
2. Re-justify agents via **sponsors/owners + time-bound access packages + blueprint-level controls** (classic access reviews target users, not agents; SP reviews via PIM cover privileged-role assignments); review per mission, not per object.
3. Enforce least privilege with **resource-scoped roles**, near-zero Directory roles for agents, constrained OBO scopes, and prod/non-prod Blueprint separation.
4. Use **Conditional Access for agents / workload identities** (single-tenant SPs; requires P1) for location locks and risk-based blocking — roll out in report-only first.
5. Prevent over-privilege with **permission deny-lists, app-management policy (no long-lived secrets), approval workflows, and guardrail-as-code**.
6. Map every lever to an existing audit control so agents report **inside** your framework.

---

## Knowledge Check

**Q1. Who should be the reviewer in an agent access review, and why?**

- A. The IT help desk, because they manage tickets
- B. The sponsor, because they own the agent's business purpose
- C. The CISO, for every agent
- D. Nobody — agents are automated

**Q2. Which RBAC practice best reflects least privilege for agents?**

- A. Grant *.ReadWrite.All so the agent never lacks a permission
- B. Scope app roles to the specific resource (mailbox/site/RG) the agent needs
- C. Give every agent Global Reader by default
- D. Share one broad Blueprint across prod and dev

**Q3. Conditional Access for workload identities lets you do which of the following to an agent?**

- A. Require the agent to pass MFA like a user
- B. Restrict the agent SP to authenticate only from approved named locations / IP ranges
- C. Force a password change
- D. Assign it a manager

**Q4. What is the advantage of a permission deny-list plus app-management policy over detection alone?**

- A. It is cheaper to license
- B. It prevents over-privileged or long-lived-secret agents from being created in the first place
- C. It removes the need for inventory
- D. It eliminates the need for sponsors

<details><summary>Answer key</summary>

- **Q1:** B — The sponsor owns the mission and can attest whether the agent and its scopes are still needed. IT can't meaningfully attest business purpose.
- **Q2:** B — Resource-scoped grants minimize blast radius. Tenant-wide wildcards, default Directory roles, and shared prod/dev Blueprints all violate least privilege.
- **Q3:** B — CA for workload identities supports location/named-location restrictions and risk-based blocking for service principals — agents included.
- **Q4:** B — Preventive guardrails stop the bad state from occurring, reducing what detection (Module 03) and hygiene (Module 06) must clean up.

</details>


<div style="page-break-after: always;"></div>

# Module 06 — Hygiene: Credentials, Least Privilege & Stale Cleanup

> **Track:** Maintain · **Duration:** 30 min · **Audience:** IAM operations, SecOps, platform SRE

_Operational hygiene is the recurring maintenance that prevents slow decay — rotating and eliminating credentials, trimming permission creep, and retiring stale agents on a schedule._

---

## What You Will Gain

- A **credential hygiene** program: inventory secrets, drive expiry, migrate to federation, and eliminate standing secrets where possible.
- A **permission right-sizing** method that uses actual usage telemetry to remove grants an agent never exercises.
- A **stale-agent retirement** workflow with safe, staged disable-before-delete and sponsor notification.
- Hygiene **KPIs and SLAs** that make decay visible and create accountability for keeping the estate clean.

---

## L200 · Executive Summary

Even a well-governed estate decays. Secrets accumulate and approach expiry, agents collect permissions they no longer use, and instances outlive the projects that spawned them. **Hygiene** is the scheduled maintenance that reverses this entropy: rotating or eliminating credentials, trimming unused permissions, and retiring dead agents — continuously, not heroically before an audit.

Three workstreams matter most. **Credential hygiene** attacks the highest-likelihood breach vector by eliminating standing secrets in favor of federation. **Permission right-sizing** shrinks blast radius using real usage data. **Stale cleanup** removes the dormant agents that are pure risk with no value.

The executive message: **measure decay and assign SLAs.** Hygiene that isn’t on a dashboard with an owner silently stops happening. Track secret age, unused-permission ratio, and dormant-agent count as standing KPIs.

---

## L400 · SME Deep Dive

### 1 — Credential hygiene (the highest-value workstream)

Standing secrets are the single biggest avoidable risk. Run a continuous program:

- **Inventory every Blueprint credential** and its type and expiry. Secrets and certs have `endDateTime`; flag anything expiring within 30/60/90 days and anything older than policy.
- **Drive toward federation**: for each secret-backed prod Blueprint, open a migration task to FIC/WIF. The end state is *zero standing secrets in production*.
- **Cap secret lifetime by policy** (Module 05 app-management policy) so new long-lived secrets can’t be created.
- **Rotate what must remain** on a schedule, with overlap windows so rotation never causes an outage.

_Find expiring / aged Blueprint secrets_

```
GET /v1.0/applications/microsoft.graph.agentIdentityBlueprint?$select=id,displayName,passwordCredentials,keyCredentials
# flag passwordCredentials[].endDateTime within 60d  → rotate or migrate to FIC
# flag any passwordCredentials on a PROD blueprint     → migration candidate
```

> **FIC turns a recurring chore into a one-time migration** — Every Blueprint you move to federated credentials is a credential you never have to rotate, monitor for expiry, or worry about leaking again. Prioritize the highest-privilege agents first.

### 2 — Permission right-sizing with usage telemetry

Agents accrue permissions defensively (“grant it, just in case”). Right-sizing removes what’s never used. Compare *granted* scopes against *exercised* scopes from sign-in / Graph activity logs:

```
granted_permissions  −  exercised_permissions(last 90d)  =  removal_candidates
→ propose removal to sponsor → stage in non-prod → remove in prod
```

| Signal | Action |
| --- | --- |
| Granted & used regularly | Keep |
| Granted, never used in 90d | Right-size candidate → remove after sponsor confirm |
| High-risk & rarely used | Prioritize removal; consider just-in-time grant instead |

> **Stage before you strip** — Removing a permission an agent uses seasonally (e.g., year-end close) causes a production break. Validate against a full business cycle of telemetry and remove in non-prod first.

### 3 — Stale-agent retirement

Operationalize the dormancy signal from Module 03 into a safe, staged retirement that always gives the sponsor a chance to object. **The day counts below are examples — tune them to your environment.**

```
day 0   detect: no sign-in > 45d
day 0   notify sponsor (reversible warning)
day 7   if no justification → DISABLE (accountEnabled=false)  ← kill switch, recoverable
day 37  if still unjustified → revoke grants + DELETE
always  log every step; honor a re-activation request instantly
```

> **Disable is reversible; delete is not (cleanly)** — Never jump straight to delete on a dormancy signal. Disable first — it is an instant kill switch you can reverse if the agent turns out to be a quarterly job. Delete only after a grace period with no justification.

### 4 — Hygiene KPIs & SLAs

**The specific targets below are illustrative defaults, not Microsoft-published benchmarks** — set your own based on risk appetite and baseline data before committing to them in an SLA.

| KPI | Target | Owner |
| --- | --- | --- |
| Standing secrets in production | Trend → 0 | Platform team |
| Credentials expiring < 30d unrotated | 0 | IAM ops |
| Mean unused-permission ratio | < 15% | Governance |
| Dormant agents > 45d | < 1% of fleet | IAM ops |
| Orphaned agents open | 0 beyond SLA | Sponsor managers |

> **Make decay visible** — Hygiene without a dashboard quietly stops. Publish these KPIs where leadership sees them, attach an owner and an SLA to each, and review the trend — not just the snapshot — every cycle.

### Sources & further reading

- [Workload identity federation](https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation) — eliminate standing secrets with federated credentials.
- [servicePrincipalSignInActivity](https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipalsigninactivity) — usage data for right-sizing and dormancy.
- [Review & right-size application permissions](https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions) — removing unused grants.
- [Identity governance for agents](https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview) — lifecycle from provisioning to deactivation.

---

## Proof of Coverage — Recap

1. Hygiene is **scheduled maintenance against decay** — credentials, permissions, and stale agents — done continuously, not pre-audit.
2. **Credential hygiene** is highest value: inventory secrets, flag expiry (30/60/90d), and migrate prod Blueprints to **FIC/WIF** toward zero standing secrets.
3. **Right-size permissions** by subtracting exercised scopes from granted scopes over a full business cycle; stage removals in non-prod first.
4. Retire stale agents with **notify → disable (reversible) → delete**, never jumping straight to delete on a dormancy signal.
5. Track hygiene as **KPIs with owners and SLAs**: standing prod secrets, expiring creds, unused-permission ratio, dormant and orphaned counts.
6. Disable is the recoverable kill switch; delete is final — always disable before delete and honor instant re-activation.

---

## Knowledge Check

**Q1. Which credential-hygiene end state most reduces recurring risk for production agents?**

- A. Rotating client secrets every 30 days forever
- B. Migrating prod Blueprints to federated credentials (FIC/WIF) — zero standing secrets
- C. Storing secrets in a spreadsheet for tracking
- D. Putting secrets on the Agent Identity instead of the Blueprint

**Q2. How do you identify a permission right-sizing candidate?**

- A. Any permission an agent holds
- B. A scope that is granted but not exercised over a full business cycle of telemetry
- C. The newest permission granted
- D. Permissions held by more than one agent

**Q3. On a dormancy signal (no sign-in > 45d), what is the correct first enforcement action?**

- A. Immediately delete the agent
- B. Notify the sponsor and then disable (reversible) before any delete
- C. Grant more permissions to test it
- D. Rotate its credential

**Q4. Why attach owners and SLAs to hygiene KPIs?**

- A. To satisfy licensing
- B. Because hygiene without a visible owner and SLA silently stops happening
- C. To increase the number of agents
- D. To replace inventory

<details><summary>Answer key</summary>

- **Q1:** B — FIC/WIF eliminates the secret entirely, turning a recurring rotation chore into a one-time migration. Secrets on Agent Identities are not even allowed.
- **Q2:** B — Granted-minus-exercised over a representative period reveals unused grants. Validate across a full cycle to avoid stripping seasonal usage.
- **Q3:** B — Disable is a reversible kill switch. Notify, then disable, and only delete after a grace period with no justification.
- **Q4:** B — Unowned hygiene decays. Visible KPIs with owners and SLAs create accountability and make decay trends actionable.

</details>


<div style="page-break-after: always;"></div>

# Module 07 — Multi-Cloud & Hybrid: M365, Azure, AWS, GCP, On-Prem

> **Track:** Scale · **Duration:** 30 min · **Audience:** Cloud security architects, IAM engineers

_Agents rarely stay in one cloud. Federate Entra Agent IDs outward so a single attributable identity spans M365, Azure, AWS, GCP and on-prem — and your inventory and governance follow it everywhere._

---

## What You Will Gain

- A federation pattern that lets one Entra Agent ID obtain access to **AWS, GCP and on-prem** without minting new long-lived secrets per cloud.
- A map of where each estate’s controls plug in — **M365 (Graph/OBO), Azure (RBAC), AWS (STS/OIDC), GCP (Workload Identity Federation), on-prem (Kerberos/SAML bridges)**.
- A **cross-cloud inventory join** so an agent that hops clouds still shows up as one governed entity.
- The cross-tenant token rules that prevent the most common multi-tenant failure (`AADSTS700211`).

---

## L200 · Executive Summary

Enterprise agents are boundary-crossers: an agent may read from SharePoint (M365), process in Azure, pull data from S3 (AWS), and write to BigQuery (GCP) in a single workflow. The anti-pattern is giving it a separate static credential in every cloud — that multiplies your secret-sprawl and fractures attribution. The pattern is **federation**: keep one authoritative identity in Entra and let each external cloud trust short-lived, exchanged tokens.

Every major cloud supports OIDC-based workload identity federation, which is exactly what Agent ID’s federated credential model is built for. AWS exchanges an OIDC token for STS credentials; GCP’s Workload Identity Federation mints short-lived access tokens; on-prem systems are reached through SAML/Kerberos bridges. The Entra Agent ID remains the root of attribution everywhere.

The executive message: **one identity, many clouds, zero new standing secrets.** Federation keeps governance coherent across a fragmented estate and is the only approach that scales attribution and revocation beyond a single cloud.

---

## L400 · SME Deep Dive

### The federation principle

Workload identity federation replaces a stored secret with a *trust relationship*: the external cloud is configured to trust tokens issued for a specific identity, and exchanges them for its own short-lived credentials. No secret crosses the boundary; nothing long-lived is stored on the far side.

> **Documented direction vs. extrapolation** — Microsoft’s *documented* Agent ID multi-cloud pattern is bringing **externally-built agents (e.g. AWS Bedrock, n8n) under Entra governance** via the [Entra Agent ID SDK/sidecar or workload identity federation](https://learn.microsoft.com/en-us/entra/agent-id/configure-third-party-agents). The outbound pattern below — an Entra agent reaching *out* to assume an AWS IAM role or a GCP service account — is a reasonable architectural extrapolation built on each cloud’s standard OIDC federation ([AWS `AssumeRoleWithWebIdentity`](https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html), [GCP Workload Identity Federation](https://cloud.google.com/iam/docs/workload-identity-federation)), not a Microsoft-prescribed Agent ID flow. Validate it in your environment before standardizing on it.

```
Entra Agent ID (root of attribution)
   │  federated credential / fmi_path exchange
   ├── M365     → Graph app perms + OBO (acts in Teams/SharePoint/Exchange)
   ├── Azure    → Azure RBAC role assignment on the SP (resource-scoped)
   ├── AWS      → OIDC → sts:AssumeRoleWithWebIdentity → temporary STS creds
   ├── GCP      → Workload Identity Federation → short-lived access token
   └── On-prem  → SAML / Kerberos (KCD) bridge via app proxy / federation
```

### Where each estate plugs in

| Estate | Mechanism | What the agent gets | Governance anchor |
| --- | --- | --- | --- |
| **M365** | Graph app perms + OBO via Blueprint API | Mail, Files, Teams, SharePoint access (autonomous or act-as-user) | Per-instance grants; OBO scope limits |
| **Azure** | Azure RBAC role assignment on the agent SP | Resource-scoped data-plane/control-plane access | Resource-scoped role, not subscription Owner |
| **AWS** | IAM OIDC identity provider → `AssumeRoleWithWebIdentity` | Temporary STS credentials for a scoped IAM role | IAM role trust policy + permission boundary |
| **GCP** | Workload Identity Federation pool/provider | Short-lived token, optionally impersonating a scoped service account | WIF attribute conditions + SA IAM bindings |
| **On-prem** | SAML federation / Kerberos constrained delegation via app proxy | Access to legacy/internal apps | KCD scope; published-app authorization |

> **SME tip — put the boundary on the far side too** — Federation gets the agent *in*; the destination cloud’s own scoping (AWS permission boundary, GCP attribute conditions + SA bindings, Azure resource-scoped RBAC) keeps it least-privileged *there*. Govern on both ends — Entra grants the token, the target cloud constrains what it unlocks.

> **M365: agent identity vs. agent user account** — For Microsoft 365, autonomous access uses Graph application permissions and assistive access uses delegated/OBO — but when an agent needs a true user object (mailbox, calendar, Teams membership), Microsoft documents an optional 1:1 [agent user account](https://learn.microsoft.com/en-us/entra/agent-id/agent-users) that pairs with the agent identity. Both must exist; the user account does not replace the agent identity. Don’t model M365 access as OBO-only.

### Cross-tenant token rules (the multi-tenant gotcha)

Multi-tenant Blueprints (`signInAudience: AzureADMultipleOrgs`) enable agents that operate across partner tenants. The exchange has one rule teams repeatedly miss:

> **Get the federated-credential parameters right** — In a cross-tenant exchange, target the correct (home) tenant and ensure the presented token matches the **federated identity credential’s subject, audience, and issuer**. Any mismatch → [`AADSTS700211: No matching federated identity record found for presented assertion issuer`](https://login.microsoftonline.com/error?code=700211). A wrong-tenant parent token is a common cause but not the only one — check all three FIC fields, and use `/.default` in both steps.

### Cross-cloud inventory & governance join

An agent that touches four clouds must still appear as **one governed entity**. Anchor everything to the Entra Agent ID and join outward:

- **AWS**: the IAM OIDC trust policy references the agent’s Entra subject — join CloudTrail `AssumeRoleWithWebIdentity` events back to the Agent ID.
- **GCP**: the WIF provider maps the Entra subject to a principal — correlate Cloud Audit Logs to the same Agent ID.
- **On-prem**: federation/app-proxy logs carry the agent principal — feed them to the same SIEM table.
- **Unified view**: your Module 02 inventory becomes the spine; each cloud contributes ‘where this agent has reach’ so reviews (Module 05) and revocation see the full footprint.

> **Revocation must be cross-cloud too** — Disabling the Entra Agent ID stops new token exchanges, but already-issued STS/WIF tokens live until they expire (typically minutes to an hour). For true containment, disable in Entra *and* invalidate/deny on the target cloud (e.g., AWS role session revocation, GCP SA disable) for high-severity incidents.

### Sources & further reading

- [Configure third-party agents](https://learn.microsoft.com/en-us/entra/agent-id/configure-third-party-agents) — the supported cross-platform integration pattern.
- [Agent user accounts](https://learn.microsoft.com/en-us/entra/agent-id/agent-users) — the M365 user-object path for agents.
- [Entra workload identity federation](https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation), [AWS AssumeRoleWithWebIdentity](https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html), [GCP Workload Identity Federation](https://cloud.google.com/iam/docs/workload-identity-federation) — the underlying federation mechanisms.
- [AADSTS700211](https://login.microsoftonline.com/error?code=700211) — federated-credential mismatch reference.

---

## Proof of Coverage — Recap

1. Use **federation, not per-cloud secrets**: one Entra Agent ID is the root of attribution; each cloud trusts short-lived exchanged tokens.
2. Estate map — **M365**: Graph perms + OBO; **Azure**: resource-scoped RBAC; **AWS**: OIDC → `AssumeRoleWithWebIdentity`; **GCP**: Workload Identity Federation; **on-prem**: SAML/Kerberos bridges.
3. Govern on **both ends**: Entra issues the token; the target cloud’s own boundary (permission boundary, attribute conditions, scoped RBAC) constrains reach there.
4. Cross-tenant **step 1 must target the Agent Identity’s home tenant** or you get `AADSTS700211`; use `/.default` in both steps.
5. Build a **cross-cloud inventory join** anchored on the Entra Agent ID so a cloud-hopping agent is one governed entity in reviews and revocation.
6. Revocation is cross-cloud: disabling in Entra stops new exchanges, but invalidate already-issued STS/WIF sessions on the target cloud for true containment.

---

## Knowledge Check

**Q1. What is the recommended way for one Entra Agent ID to access AWS and GCP?**

- A. Create a static IAM user and a GCP service-account key per agent
- B. Use workload identity federation — OIDC to AWS STS and GCP Workload Identity Federation — so no long-lived secret crosses the boundary
- C. Share the Blueprint client secret with both clouds
- D. Use the user's personal credentials

**Q2. In a cross-tenant token exchange, which tenant must step 1 (the parent token) target?**

- A. The Blueprint's tenant
- B. Any Microsoft tenant
- C. The Agent Identity's home tenant
- D. The resource cloud's tenant

**Q3. After federation gets an agent into AWS, what keeps it least-privileged there?**

- A. Nothing — the Entra grant is sufficient
- B. The AWS IAM role trust policy plus a permission boundary scoping what the assumed role can do
- C. The agent's display name
- D. The Blueprint credential type

**Q4. Why is disabling the Entra Agent ID alone sometimes insufficient for incident containment across clouds?**

- A. It is always sufficient
- B. Already-issued STS/WIF tokens remain valid until they expire, so you must also invalidate sessions on the target cloud
- C. Entra cannot disable agents
- D. Disabling deletes the Blueprint

<details><summary>Answer key</summary>

- **Q1:** B — Federation exchanges short-lived tokens and stores no standing secret in the far cloud, preserving one root of attribution in Entra.
- **Q2:** C — Step 1 must target the Agent Identity's home tenant; targeting the wrong tenant yields AADSTS700211. Use /.default in both steps.
- **Q3:** B — Govern on both ends: Entra issues the token, but AWS's own role scope and permission boundary constrain what it unlocks.
- **Q4:** B — Disabling stops new exchanges, but short-lived tokens already minted live until expiry. High-severity containment also revokes on the target cloud.

</details>


<div style="page-break-after: always;"></div>

# Module 08 — Strategy: The Mission-Aligned Operating Model

> **Track:** Lead · **Duration:** 30 min · **Audience:** Identity leaders, CISO org, enterprise architects

_Tie every agent to a mission, define the operating model and RACI that keeps it that way, and use a maturity ladder to move the enterprise from ad-hoc to optimized agent identity governance._

---

## What You Will Gain

- A definition of **mission alignment** for agents and a practical way to enforce ‘no agent without a mission’ at scale.
- An **operating model and RACI** spanning platform, security, sponsors and GRC so accountability is unambiguous.
- A **five-stage maturity model** to honestly assess where the enterprise is and what the next concrete step is.
- A **board-ready narrative and metrics** that frame agent identity as strategic risk reduction, not a tooling line item.

---

## L200 · Executive Summary

The previous seven modules build capability; this one builds **durability**. Tools and detections decay without an operating model that assigns accountability and a strategy that ties every agent to the mission it serves. **Mission alignment** is the organizing principle: every agent exists to advance a named business outcome, owned by a named sponsor, with a scope that maps to that outcome — and nothing more.

Operationalizing this needs three things: a clear **RACI** so platform, security, sponsors and GRC each know their lane; a **maturity model** so leadership can see the trajectory and fund the next step; and a **metrics narrative** that translates agent hygiene into the language of enterprise risk.

The executive message: **govern agents as a portfolio aligned to mission, not as a pile of service principals.** That reframing is what gets sustained funding and turns the prior seven modules from a project into a program.

---

## L400 · SME Deep Dive

### 1 — Mission alignment as the organizing principle

An agent is mission-aligned when four things are true and verifiable:

| Test | Verifiable artifact |
| --- | --- |
| It serves a **named business mission** | Mission tag on the agent / register entry |
| It has an **accountable sponsor** | Sponsor link resolves to an enabled owner |
| Its **scope maps to the mission** | Granted permissions justified against purpose |
| It is **still needed** | Recent access-review attestation |

> **Operationalize ‘no agent without a mission’** — Enforce the mission tag at intake (Module 04) as a hard gate, surface untagged agents as a top finding in detection (Module 03), and make ‘mission still valid?’ the first question of every access review (Module 05). Strategy is just the prior modules wired to a single principle.

### 2 — Operating model & RACI

The RACI below is a starting template to adapt to your own org structure and naming — not a prescriptive Microsoft standard.

| Activity | Platform | Security/IAM | Sponsor | GRC |
| --- | --- | --- | --- | --- |
| Provisioning pipeline & guardrails | **R/A** | C | I | C |
| Inventory & detection | C | **R/A** | I | C |
| Access reviews | I | C | **R** | **A** |
| Credential & permission hygiene | **R** | **A** | C | I |
| Mission justification | I | C | **R/A** | C |
| Incident revocation | C | **R/A** | I | I |

> **The sponsor is the keystone role** — Most failures (orphaned, over-scoped, stale agents) are accountability failures. A named, accountable sponsor on every agent — and a manager who inherits when they leave — is the single highest-leverage control in the whole program.

### 3 — The agent identity maturity model

**This five-stage ladder is an illustrative framework for this program, not an official Microsoft or analyst maturity model** — use it to locate your next concrete step, not as a certified benchmark.

| Stage | State | Hallmark | Next step |
| --- | --- | --- | --- |
| **1 · Ad-hoc** | Agents share apps/user tokens; no inventory | Can’t answer ‘what agents exist?’ | Adopt Agent ID; build inventory (M02) |
| **2 · Visible** | Complete inventory; basic detection | Knows the population & the unknowns | Stand up detection & scoring (M03) |
| **3 · Governed** | Lifecycle pipeline; access reviews; CA | Agents born governed; reviewed regularly | Add hygiene SLAs (M06) & policy (M05) |
| **4 · Optimized** | FIC everywhere; right-sized; cross-cloud join | Near-zero secrets; least privilege by default | Automate remediation; close loops |
| **5 · Mission-aligned** | Every agent tied to mission & sponsor; portfolio-managed | Agents governed as a strategic portfolio | Continuous improvement; board reporting |

> **Assess honestly, advance one stage at a time** — Most large enterprises starting agents today are Stage 1–2. The value isn’t the label — it’s naming the single next concrete step and funding it. Skipping stages (e.g., policy before inventory) produces controls with nothing to act on.

### 4 — The board-ready narrative & metrics

Translate the program into enterprise-risk language leadership funds:

| Board question | Metric that answers it |
| --- | --- |
| Do we know all our agents? | Inventory completeness; unknown/shadow count (→0) |
| Could one compromised agent run wild? | % agents least-privileged; high-risk-grant count; standing prod secrets (→0) |
| Is every agent owned & needed? | % with valid sponsor; % mission-tagged; orphaned/dormant counts |
| Can we contain an incident fast? | Mean time to disable/revoke (cross-cloud) |
| Are we improving? | Maturity stage trend over time |

> **Frame it as risk reduction, not tooling** — A line like ‘we reduced unattributable autonomous actors from 4,000 to near-zero and cut standing production secrets by 95%’ wins funding (these are *illustrative* figures — substitute your own measured baseline). ‘We deployed Agent ID’ does not. Lead with the risk delta; the platform is the means.

### Bringing the program together

```
M01 Foundations  → the object model everything rests on
M02 Identify     → the inventory spine (expected vs discovered)
M03 Detect       → ranked risk queue from the inventory
M04 Manage       → born-governed lifecycle, least privilege at birth
M05 Govern       → reviews, RBAC, CA, preventive policy
M06 Hygiene      → measured decay control, FIC, right-sizing
M07 Multi-cloud  → one identity, every estate, joined inventory
M08 Strategy     → mission alignment, RACI, maturity, board metrics
```

### Sources & further reading

- [Security for AI overview](https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview) — agent sprawl, sponsorship, and governance-at-scale rationale.
- [Identity governance for agents](https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview) — the lifecycle and ownership model this strategy operationalizes.
- [Zero Trust guidance](https://learn.microsoft.com/en-us/security/zero-trust/) and [Azure Well-Architected security](https://learn.microsoft.com/en-us/azure/well-architected/security/) — frameworks to map agent controls into board reporting.

---

## Proof of Coverage — Recap

1. **Mission alignment** = named mission + accountable sponsor + scope that maps to mission + still needed; enforce ‘no agent without a mission’ as a hard intake gate.
2. An explicit **RACI** across platform, security, sponsor and GRC removes the accountability gaps behind most agent failures.
3. The **sponsor is the keystone** role — named, accountable, with managerial inheritance on departure.
4. Use the **five-stage maturity model** (Ad-hoc → Visible → Governed → Optimized → Mission-aligned) to assess honestly and advance one funded step at a time.
5. Report in **enterprise-risk language**: inventory completeness, least-privilege %, sponsor/mission coverage, mean-time-to-revoke, and maturity trend.
6. Strategy is the prior seven modules **wired to one principle** — agents governed as a mission-aligned portfolio, not a pile of service principals.

---

## Knowledge Check

**Q1. Which set of conditions defines a mission-aligned agent?**

- A. It has a clever name and runs in production
- B. Named mission + accountable sponsor + scope mapped to mission + still needed (attested)
- C. It uses federated credentials
- D. It exists in more than one cloud

**Q2. Why is the sponsor described as the keystone role in the operating model?**

- A. Sponsors write the code
- B. Most agent failures (orphaned, over-scoped, stale) are accountability failures a named, accountable sponsor prevents
- C. Sponsors pay for licensing
- D. Sponsors run the SOC

**Q3. An enterprise has a complete inventory and basic detection but no lifecycle pipeline or access reviews. Which maturity stage is it, and what is the next step?**

- A. Stage 4 Optimized; automate remediation
- B. Stage 2 Visible; stand up governed lifecycle and access reviews (Stage 3)
- C. Stage 5 Mission-aligned; board reporting
- D. Stage 1 Ad-hoc; build an inventory

**Q4. Which framing best wins sustained board funding for the program?**

- A. 'We deployed Microsoft Entra Agent ID'
- B. 'We reduced unattributable autonomous actors to near-zero and cut standing production secrets by 95%'
- C. 'We created many service principals'
- D. 'We bought new tooling'

<details><summary>Answer key</summary>

- **Q1:** B — Mission alignment is the four verifiable tests: named mission, accountable sponsor, mission-mapped scope, and current need.
- **Q2:** B — A named, accountable sponsor — with managerial inheritance on departure — is the highest-leverage control against the most common failure modes.
- **Q3:** B — Inventory + detection without lifecycle/reviews is Stage 2 (Visible). The next funded step is Stage 3 (Governed).
- **Q4:** B — Lead with the risk delta in enterprise terms. The platform is the means; the measurable risk reduction is what leadership funds.

</details>


<div style="page-break-after: always;"></div>

