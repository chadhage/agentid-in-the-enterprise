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
