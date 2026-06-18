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
