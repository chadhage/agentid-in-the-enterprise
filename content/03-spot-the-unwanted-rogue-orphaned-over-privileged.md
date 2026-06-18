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
