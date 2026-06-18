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
