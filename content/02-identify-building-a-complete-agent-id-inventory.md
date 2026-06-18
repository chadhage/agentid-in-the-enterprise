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
