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
