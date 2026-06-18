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
