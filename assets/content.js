/* ==========================================================================
   Entra Agent ID Academy — module content
   Single source of truth for the microsite. Consumed by site.js.
   Each module: gain[], execSummary(html), deepDive(html), recap[], quiz[].
   Technical model: Blueprint (application) -> BlueprintPrincipal (SP)
                    -> Agent Identity (SP, one per instance).
   ========================================================================== */
window.ACADEMY = {
  meta: {
    kicker: "Microsoft Entra Agent ID · Enterprise Governance",
    title: "The Definitive Agent ID Field Guide",
    lede:
      "A modular, SME-grade program for identifying, detecting, managing, governing, and strategically aligning AI-agent identities across M365, Azure, AWS, GCP and on-premises — at 100K+ user scale. Eight 30-minute modules, each taking you from executive context (L200) to hands-on depth (L400), with a knowledge check that proves coverage. Microsoft Entra Agent ID is an evolving (preview) capability — object names, Microsoft Graph shapes, AADSTS error codes, and licensing change frequently — so each L400 section now links to the authoritative Microsoft Learn source; verify against it before you build. Quantitative thresholds, weights, RACI and the maturity model in this program are illustrative starting points, not Microsoft-published benchmarks."
  },

  modules: [
    /* ===================== MODULE 01 ===================== */
    {
      id: "01",
      number: "01",
      track: "Orient",
      title: "Foundations: The Agent Identity Object Model",
      tagline:
        "Understand what an Agent ID actually is, how it differs from users, service principals and managed identities, and why the Blueprint model changes how you govern non-human identity.",
      duration: "30 min",
      audience: "IAM architects, platform engineers, security leads",
      gain: [
        "A precise mental model of the <strong>Blueprint → BlueprintPrincipal → Agent Identity</strong> object hierarchy and where credentials, permissions and sponsorship live.",
        "The ability to articulate — to an exec or an auditor — how an Agent ID differs from a user, a service principal, and a managed identity.",
        "Clarity on the <strong>blast-radius</strong> argument: why one identity per agent instance is the control plane for everything that follows in this program.",
        "The vocabulary used by every later module: sponsor, fmi_path exchange, FIC, per-instance grants, autonomous vs OBO."
      ],
      execSummary:
        "<p>AI agents are now first-class actors in the enterprise: they read mail, file tickets, move money, and call other agents. Until recently they borrowed a human's token or hid behind a shared app registration — which means you could neither attribute their actions nor revoke one without breaking many. <strong>Microsoft Entra Agent ID</strong> closes that gap by giving every agent <em>instance</em> a distinct, OAuth 2.0-capable identity with its own audit trail and independently scoped permissions.</p>" +
        "<p>The model has three objects. A <strong>Blueprint</strong> is an application object that defines a <em>type</em> of agent and holds its credentials. A <strong>BlueprintPrincipal</strong> is the service principal that materializes the Blueprint in your tenant. Each running agent is an <strong>Agent Identity</strong> — a service-principal-only object that cannot hold its own secret and is always tied back to a Blueprint and a human (or group) <strong>sponsor</strong>.</p>" +
        "<p>The executive takeaway: <strong>identity is the only durable control surface for agents.</strong> Network boundaries blur, prompts change daily, but a per-instance identity gives you attribution, least privilege, lifecycle, and a kill switch. Everything in this program builds on getting that surface right.</p>",
      deepDive:
        "<h3>The three-object model, precisely</h3>" +
        "<p>Most governance mistakes trace back to a fuzzy mental model. Internalize this diagram — every later module references it.</p>" +
        '<div class="diagram">Agent Identity Blueprint (application)        ← one per agent type / project\n' +
        "  └── BlueprintPrincipal (service principal)   ← MUST be created explicitly\n" +
        "        ├── Agent Identity (SP): invoice-bot-prod-01   ← one per instance\n" +
        "        ├── Agent Identity (SP): invoice-bot-prod-02\n" +
        "        └── Agent Identity (SP): invoice-bot-canary-07</div>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Object</th><th>Graph type</th><th>Holds credentials?</th><th>Holds permissions?</th><th>Sponsor</th></tr></thead><tbody>' +
        "<tr><td><strong>Blueprint</strong></td><td><code>application</code> (<code>agentIdentityBlueprint</code>)</td><td>Yes — secret, cert, or FIC</td><td>Defines API surface (<code>identifierUris</code>)</td><td>User (at creation)</td></tr>" +
        "<tr><td><strong>BlueprintPrincipal</strong></td><td><code>servicePrincipal</code></td><td>Inherits Blueprint</td><td>Tenant representation of the app</td><td>—</td></tr>" +
        "<tr><td><strong>Agent Identity</strong></td><td><code>servicePrincipal</code> (<code>agentIdentity</code>)</td><td><strong>No</strong> — by design</td><td><strong>Yes — per instance</strong></td><td>User <em>or</em> Group</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout danger"><div class="c-title">⚠ The #1 provisioning trap</div>Creating a Blueprint does <strong>not</strong> auto-create its service principal. If you skip the BlueprintPrincipal step you get <code>400: The Agent Blueprint Principal for the Agent Blueprint does not exist.</code> Make every provisioning script idempotent — always check for the BlueprintPrincipal even when the Blueprint already exists.</div>' +
        "<h3>Where credentials and permissions live (and why it matters for governance)</h3>" +
        "<p>This split is the heart of the security model:</p>" +
        "<ul>" +
        "<li><strong>Credentials live on the Blueprint.</strong> Trying to attach a secret or certificate to an Agent Identity returns <code>PropertyNotCompatibleWithAgentIdentity</code>. One credential boundary per agent <em>type</em>; rotate it once, every instance benefits.</li>" +
        "<li><strong>Permissions live on the Agent Identity.</strong> Application permissions (<code>appRoleAssignments</code>) and delegated grants (<code>oauth2PermissionGrants</code>) are scoped <em>per instance</em>, not to the BlueprintPrincipal. This is what makes least privilege and selective revocation possible.</li>" +
        "</ul>" +
        '<div class="callout info"><div class="c-title">Mental shortcut</div>Blueprint = <em>“what kind of agent and how it proves identity.”</em> Agent Identity = <em>“which specific running thing and what it’s allowed to touch.”</em></div>' +
        "<h3>Agent ID vs. the identities you already govern</h3>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Dimension</th><th>User</th><th>App registration / SP</th><th>Managed Identity</th><th>Agent Identity</th></tr></thead><tbody>' +
        "<tr><td>Granularity</td><td>1 per human</td><td>1 per app (often shared)</td><td>1 per Azure resource</td><td><strong>1 per agent instance</strong></td></tr>" +
        "<tr><td>Credential model</td><td>Password + MFA</td><td>Secret / cert on the app</td><td>Platform-managed</td><td>On the Blueprint (FIC preferred)</td></tr>" +
        "<tr><td>Attribution</td><td>Per user</td><td>Often ambiguous (shared)</td><td>Per resource</td><td><strong>Distinct <code>sub</code> per instance</strong></td></tr>" +
        "<tr><td>OBO (act-as-user)</td><td>n/a</td><td>Supported</td><td>Limited</td><td><strong>First-class</strong></td></tr>" +
        "<tr><td>Human owner</td><td>Manager</td><td>App owner (optional)</td><td>Resource owner</td><td><strong>Sponsor (required)</strong></td></tr>" +
        "</tbody></table></div>" +
        "<h3>Runtime in one paragraph (you’ll go deep in Module 04)</h3>" +
        "<p>Microsoft documents that autonomous agents <strong>authenticate directly using their agent identity and the OAuth 2.0 client-credentials flow</strong> (<a href=\"https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview\">Security for AI overview</a>), while assistive agents act on behalf of a signed-in user via delegated permissions. The <strong>two-step <code>fmi_path</code> exchange</strong> that mints a distinct <code>sub</code> per instance is an implementation detail of the Entra Agent ID SDKs (e.g. <code>Microsoft.Identity.Web.AgentIdentities</code>), not a publicly documented protocol — treat the exact request shape as preview and verify it against current SDK docs. One correction to a common myth: <code>AADSTS82001</code> is <em>not</em> a grant-type error. Per the live STS error service it means the <a href=\"https://login.microsoftonline.com/error?code=82001\">agentic application is not permitted to request app-only tokens for the target resource</a> — a permissions problem (see Module 04).</p>" +
        '<div class="callout tip"><div class="c-title">Why an identity SME should care</div>Every governance lever you already know — access reviews, Conditional Access, PIM-style scoping, lifecycle workflows — only works if the actor has a real, attributable identity. The Blueprint model finally gives agents one. Your existing playbooks transfer; the objects are just new.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id">What is Microsoft Entra Agent ID?</a> — product overview and licensing.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/what-are-agent-identities">What are agent identities?</a> — how agent identities differ from app and user identities.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/agent-blueprint">Agent identity blueprints</a> — the blueprint-to-instance model and inheritance.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview">Microsoft Entra security for AI overview</a> — autonomous vs assistive agents, enforced sponsorship.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/graph/api/resources/agentidentity">Microsoft Graph: agentIdentity resource</a> — API surface (preview; subject to change).</li>' +
        '</ul>',
      recap: [
        "An <strong>Agent ID</strong> gives every agent <em>instance</em> a distinct OAuth 2.0 identity, audit trail, and independently scoped permissions.",
        "The object model is <strong>Blueprint (application) → BlueprintPrincipal (SP) → Agent Identity (SP per instance)</strong>.",
        "Creating a Blueprint does <strong>not</strong> auto-create its BlueprintPrincipal — you must create it explicitly or provisioning fails.",
        "<strong>Credentials live on the Blueprint</strong>; <strong>permissions live per Agent Identity</strong>. Agent Identities cannot hold their own secrets.",
        "Every Agent Identity requires a <strong>sponsor</strong> (a User, or a Group for the instance) — your accountable human.",
        "Runtime uses the <strong>client-credentials flow</strong> (autonomous) or delegated/OBO (assistive); the per-instance <code>fmi_path</code> exchange is an SDK implementation detail and preview-volatile — verify it against current docs rather than memorizing a request shape."
      ],
      quiz: [
        {
          q: "In the Agent ID object model, where do credentials (secret, certificate, or federated identity credential) live?",
          options: ["On each Agent Identity", "On the Blueprint", "On the BlueprintPrincipal only after admin consent", "Credentials are not used by agents"],
          answer: 1,
          explanation: "Credentials live on the Blueprint. Agent Identities are SP-only and reject credentials with PropertyNotCompatibleWithAgentIdentity."
        },
        {
          q: "You create a Blueprint via the typed endpoint and immediately try to create an Agent Identity under it, but get '400: The Agent Blueprint Principal ... does not exist.' What did you skip?",
          options: ["Admin consent", "Creating the BlueprintPrincipal service principal", "Assigning a sponsor", "Setting identifierUris"],
          answer: 1,
          explanation: "Creating a Blueprint does not auto-create its service principal. You must explicitly create the BlueprintPrincipal."
        },
        {
          q: "What is the single most important governance advantage of one identity per agent instance?",
          options: ["Lower licensing cost", "Per-instance attribution and selective revocation (blast-radius control)", "Faster token issuance", "It removes the need for Conditional Access"],
          answer: 1,
          explanation: "A distinct identity per instance yields per-instance attribution, least privilege, and a kill switch — the foundation for all later governance."
        },
        {
          q: "Where are application and delegated permissions scoped?",
          options: ["On the BlueprintPrincipal so all instances share them", "Per Agent Identity instance", "On the sponsoring user", "Globally per tenant"],
          answer: 1,
          explanation: "Permissions are granted per Agent Identity via appRoleAssignments (app) or oauth2PermissionGrants (delegated) — not to the BlueprintPrincipal."
        }
      ]
    },

    /* ===================== MODULE 02 ===================== */
    {
      id: "02",
      number: "02",
      track: "Discover",
      title: "Identify: Building a Complete Agent ID Inventory",
      tagline:
        "You can't govern what you can't see. Build a continuous, authoritative inventory of every Agent ID and Blueprint across the estate — and reconcile it against what teams think they deployed.",
      duration: "30 min",
      audience: "IAM operations, detection engineers, GRC analysts",
      gain: [
        "A repeatable method to enumerate <strong>every Blueprint and Agent Identity</strong> in a tenant via Microsoft Graph, with the exact filters that isolate agent objects from ordinary SPs.",
        "An <strong>inventory schema</strong> that captures the attributes governance actually needs: sponsor, Blueprint lineage, credential type, permission scope, last sign-in.",
        "A reconciliation pattern that compares <strong>discovered</strong> agents against an <strong>expected</strong> register, surfacing both unknowns and missing-in-action agents.",
        "The instrumentation to make inventory <strong>continuous</strong> rather than a quarterly spreadsheet exercise."
      ],
      execSummary:
        "<p>The first failure mode at scale is invisibility. When 200 teams can each stand up agents, the population grows faster than any manual register. An Agent ID inventory is not a one-time audit — it is a <strong>living control</strong> that answers four questions at any moment: <em>What agents exist? Who sponsors each? What can each touch? Is each still alive and needed?</em></p>" +
        "<p>Because every agent now carries a real directory object, inventory becomes tractable: you query Microsoft Graph for Blueprints and Agent Identities, enrich each with its sponsor, credential, and permission footprint, then reconcile against an expected-state register that teams populate at request time. The gap between <em>discovered</em> and <em>expected</em> is your risk queue.</p>" +
        "<p>The executive message: <strong>a complete, continuously refreshed inventory is the precondition for every other control.</strong> Detection, hygiene, access reviews and decommissioning all read from it. Fund the inventory pipeline first; everything downstream depends on its completeness.</p>",
      deepDive:
        "<h3>Step 1 — Enumerate the agent objects</h3>" +
        "<p>Agent Identities are service principals of a typed sub-kind. Use the typed Graph endpoints rather than filtering raw <code>/servicePrincipals</code> by display-name heuristics.</p>" +
        '<div class="code-label">List all Blueprints and Agent Identities (Graph)</div>' +
        "<pre><code>GET https://graph.microsoft.com/v1.0/applications/microsoft.graph.agentIdentityBlueprint\nGET https://graph.microsoft.com/v1.0/servicePrincipals/microsoft.graph.agentIdentity\n\n# PowerShell pattern\nConnect-MgGraph -Scopes 'AgentIdentity.Read.All','AgentIdentityBlueprint.Read.All','Application.Read.All'\n$bp    = Invoke-MgGraphRequest GET '/v1.0/applications/microsoft.graph.agentIdentityBlueprint'\n$agents = Invoke-MgGraphRequest GET '/v1.0/servicePrincipals/microsoft.graph.agentIdentity'</code></pre>" +
        '<div class="callout warn"><div class="c-title">Don’t rely on naming conventions to find agents</div>Display-name heuristics (<code>*-bot</code>, <code>*-agent</code>) miss renamed or adversarial objects and produce false positives. The typed endpoints are authoritative; naming is metadata, not identity.</div>' +
        "<h3>Step 2 — Enrich each record into a governance-grade schema</h3>" +
        "<p>Raw objects aren’t enough. For each Agent Identity, resolve the attributes that downstream controls consume:</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Field</th><th>Source</th><th>Why governance needs it</th></tr></thead><tbody>' +
        "<tr><td>Agent SP id / appId</td><td>Agent Identity object</td><td>Primary key; revoke target</td></tr>" +
        "<tr><td>Blueprint lineage</td><td><code>agentIdentityBlueprintId</code></td><td>Groups instances; credential boundary</td></tr>" +
        "<tr><td>Sponsor</td><td><code>sponsors</code> (User/Group)</td><td>Accountable human for reviews/offboarding</td></tr>" +
        "<tr><td>Credential type</td><td>Blueprint (FIC / secret / cert)</td><td>Hygiene risk: secrets &gt; certs &gt; FIC</td></tr>" +
        "<tr><td>App permissions</td><td><code>appRoleAssignments</code></td><td>Autonomous blast radius</td></tr>" +
        "<tr><td>Delegated grants</td><td><code>oauth2PermissionGrants</code></td><td>OBO reach (acts as users)</td></tr>" +
        "<tr><td>Last sign-in</td><td>Sign-in logs / <code>signInActivity</code></td><td>Staleness signal (Module 06)</td></tr>" +
        "<tr><td>Created / createdBy</td><td>Directory audit logs</td><td>Provenance; rogue detection (Module 03)</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout warn"><div class="c-title">Verify sign-in telemetry for agents</div>Last-activity data for service principals comes from the <a href="https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipalsigninactivity">service-principal sign-in activity</a> report, and agent-specific events are documented under <a href="https://learn.microsoft.com/en-us/entra/agent-id/sign-in-audit-logs-agents">sign-in and audit logs for agents</a>. Coverage and latency for agent identities are still maturing in preview — confirm a given agent actually emits sign-in events before you treat &ldquo;no sign-in&rdquo; as dormancy.</div>' +
        '<div class="code-label">Pull permission footprint per Agent Identity</div>' +
        "<pre><code>GET /v1.0/servicePrincipals/{agentSpId}/appRoleAssignments      # application perms\nGET /v1.0/oauth2PermissionGrants?$filter=clientId eq '{agentSpId}'  # delegated perms</code></pre>" +
        "<h3>Step 3 — Reconcile discovered vs. expected</h3>" +
        "<p>Inventory has two halves. <strong>Discovered state</strong> comes from Graph. <strong>Expected state</strong> comes from your request/intake process (Module 04) — a register of agents teams declared, with business owner, purpose, environment, and intended scope. Join them on appId:</p>" +
        '<div class="diagram">discovered  ⋈  expected   on appId\n  ├── in both        → healthy (verify scope drift)\n  ├── discovered only → UNKNOWN  → rogue/shadow queue (Module 03)\n  └── expected only   → MISSING  → deployment failed or decommissioned</div>' +
        '<div class="callout tip"><div class="c-title">SME tip — tag at birth</div>Require an <code>environment</code>, <code>owner</code>, and <code>mission</code> tag (via Blueprint metadata / extension attributes or your CMDB) at provisioning time. Reconciliation collapses from forensic guesswork to a clean key join.</div>' +
        "<h3>Step 4 — Make it continuous</h3>" +
        "<ul>" +
        "<li><strong>Schedule</strong> the enumeration (e.g., hourly to daily) into a store you can query historically — Log Analytics, a Kusto table, or your SIEM.</li>" +
        "<li><strong>Stream provisioning events</strong>: Entra audit logs emit Add/Update service principal events; route them to your SIEM so new agents appear in minutes, not at the next scan.</li>" +
        "<li><strong>Snapshot deltas</strong>: persist each scan so you can diff — “17 new Agent Identities since yesterday, 3 without a matching expected record.”</li>" +
        "<li><strong>Cross-cloud joins</strong> (Module 07): correlate Agent IDs that federate into AWS/GCP via workload identity federation so the inventory spans clouds, not just Entra.</li>" +
        "</ul>" +
        '<div class="callout danger"><div class="c-title">Scale reality at 100K+ users</div>Expect Graph paging (<code>@odata.nextLink</code>), throttling (honor <code>Retry-After</code>), and tens of thousands of objects. Page every call, back off on 429s, and never assume a single response is complete.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/graph/api/resources/agentidentity">Microsoft Graph: agentIdentity</a> and <a href="https://learn.microsoft.com/en-us/entra/agent-id/identity-platform/agent-blueprint">agent blueprint</a> — the typed objects to enumerate.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipalsigninactivity">servicePrincipalSignInActivity</a> — last-activity reporting for service principals.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/graph/throttling">Microsoft Graph throttling</a> and <a href="https://learn.microsoft.com/en-us/graph/paging">paging</a> guidance — required at 100K+ scale.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview">Identity governance for agents</a> — centralized discovery and inventory.</li>' +
        '</ul>',
      recap: [
        "Inventory is a <strong>living control</strong>, not a quarterly audit — it answers what exists, who sponsors it, what it can touch, and whether it’s still alive.",
        "Enumerate agents with the <strong>typed Graph endpoints</strong> (<code>agentIdentityBlueprint</code>, <code>agentIdentity</code>), never display-name heuristics.",
        "Enrich each record with sponsor, Blueprint lineage, credential type, app + delegated permissions, and last sign-in.",
        "<strong>Reconcile discovered vs. expected</strong>: discovered-only = rogue/shadow queue; expected-only = failed/decommissioned.",
        "<strong>Tag agents at birth</strong> (environment, owner, mission) so reconciliation is a key join, not forensics.",
        "Make inventory continuous via scheduled scans + streamed audit events; handle Graph paging and 429 throttling at scale."
      ],
      quiz: [
        {
          q: "What is the authoritative way to enumerate Agent Identities in a tenant?",
          options: ["Filter /servicePrincipals by display names ending in -agent or -bot", "Use the typed Graph endpoint /servicePrincipals/microsoft.graph.agentIdentity", "Export the Enterprise Apps blade to CSV", "Query the sign-in logs for app tokens"],
          answer: 1,
          explanation: "Typed endpoints authoritatively return agent objects. Naming heuristics miss renamed/adversarial objects and create false positives."
        },
        {
          q: "In discovered-vs-expected reconciliation, an object that appears in the discovered set but has no matching expected record is best classified as…",
          options: ["A healthy agent", "A missing/decommissioned agent", "An unknown/shadow agent for the rogue queue", "A duplicate to ignore"],
          answer: 2,
          explanation: "Discovered-only means something exists that no one declared — the unknown/shadow queue feeding rogue detection in Module 03."
        },
        {
          q: "Which enrichment field most directly tells you an agent's autonomous blast radius?",
          options: ["Last sign-in time", "appRoleAssignments (application permissions)", "Display name", "Created date"],
          answer: 1,
          explanation: "Application permissions (appRoleAssignments) define what the agent can do autonomously — its blast radius when acting on its own."
        },
        {
          q: "At 100K+ user scale, which two operational realities must your enumeration code handle?",
          options: ["MFA prompts and CAPTCHA", "Graph paging (@odata.nextLink) and 429 throttling (Retry-After)", "Browser admin-consent popups", "Per-user license checks"],
          answer: 1,
          explanation: "Large tenants return paged results and throttle aggressively. Page every call and honor Retry-After on 429s."
        }
      ]
    },

    /* ===================== MODULE 03 ===================== */
    {
      id: "03",
      number: "03",
      track: "Detect",
      title: "Spot the Unwanted: Rogue, Orphaned & Over-Privileged",
      tagline:
        "Turn your inventory into a detection engine. Learn the signatures of agents that should not exist, no longer have an owner, or hold far more power than their mission requires.",
      duration: "30 min",
      audience: "Detection engineers, SOC, IAM security",
      gain: [
        "A taxonomy of <strong>unwanted agent IDs</strong> — rogue, orphaned, over-privileged, dormant, and impersonating — with the concrete signals that distinguish each.",
        "Detection logic you can implement today against directory audit logs and the inventory from Module 02.",
        "A <strong>risk-scoring model</strong> that ranks agents so a small team can triage thousands without drowning.",
        "Guardrails to cut false positives so the signal stays trusted by the SOC."
      ],
      execSummary:
        "<p>Not every agent that exists should exist. At scale, three populations quietly accumulate: <strong>rogue</strong> agents created outside the sanctioned process, <strong>orphaned</strong> agents whose sponsor has left, and <strong>over-privileged</strong> agents that were granted broad permissions “to get it working” and never trimmed. Each is a standing risk: an unattributable actor, an ungoverned actor, or an oversized blast radius.</p>" +
        "<p>The good news is that the same directory objects that make inventory possible also make detection possible. Provisioning events, sponsor links, permission grants, and sign-in activity are all queryable. By codifying the <em>signatures</em> of unwanted agents and scoring them by risk, you convert a vague worry into a ranked, actionable queue.</p>" +
        "<p>The executive message: <strong>detection is continuous risk triage, not an annual hunt.</strong> A well-tuned scoring model lets a handful of analysts keep a 100K-user estate clean, escalating only the agents that genuinely warrant human judgment.</p>",
      deepDive:
        "<h3>The taxonomy of unwanted agents</h3>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Class</th><th>Definition</th><th>Primary signal</th><th>Why it’s dangerous</th></tr></thead><tbody>' +
        "<tr><td><strong>Rogue / shadow</strong></td><td>Created outside the sanctioned intake process</td><td>Discovered-only in reconciliation; created by a non-platform identity</td><td>Unattributable; bypasses all controls</td></tr>" +
        "<tr><td><strong>Orphaned</strong></td><td>Sponsor disabled/deleted or left the org</td><td>Sponsor object resolves to disabled/absent user</td><td>No accountable human; survives offboarding</td></tr>" +
        "<tr><td><strong>Over-privileged</strong></td><td>Permissions exceed mission need</td><td>High-risk app roles; broad <code>*.ReadWrite.All</code>; Directory roles</td><td>Oversized blast radius if compromised</td></tr>" +
        "<tr><td><strong>Dormant</strong></td><td>No sign-in for N days</td><td><code>signInActivity</code> beyond threshold</td><td>Live credentials, no oversight, no value</td></tr>" +
        "<tr><td><strong>Impersonating</strong></td><td>Mimics a sanctioned agent’s name/branding</td><td>Name collision with different Blueprint lineage</td><td>Social-engineering / approval confusion</td></tr>" +
        "</tbody></table></div>" +
        "<h3>Detection signatures you can implement now</h3>" +
        "<h4>1 — Rogue creation</h4>" +
        "<p>Sanctioned agents are created by your provisioning identity (a known app/automation account). Anything else is suspect.</p>" +
        '<div class="code-label">Entra audit logs / Sentinel (KQL)</div>' +
        "<pre><code>AuditLogs\n| where OperationName in ('Add service principal','Add application')\n| where TargetResources has 'agentIdentity' or TargetResources has 'agentIdentityBlueprint'\n| extend creator = tostring(InitiatedBy.user.userPrincipalName)\n| where creator !in ('svc-agent-provisioner@contoso.com')   // allow-list your pipeline\n| project TimeGenerated, creator, TargetResources</code></pre>" +
        "<h4>2 — Orphaned sponsor</h4>" +
        "<p>Join each Agent Identity’s sponsor to the user object and flag disabled/absent sponsors. Group sponsors must resolve to a group with at least one enabled owner.</p>" +
        '<div class="code-label">Pseudocode against the Module 02 inventory</div>' +
        "<pre><code>for agent in inventory:\n    s = resolve(agent.sponsorId)\n    if s is None or s.accountEnabled == False:\n        flag(agent, 'ORPHANED', weight=High)</code></pre>" +
        "<h4>3 — Over-privileged</h4>" +
        "<p>Maintain a list of high-risk application permissions and Directory roles. Any Agent Identity holding them — especially without a matching mission tag — scores high.</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>High-risk grant</th><th>Why</th></tr></thead><tbody>' +
        "<tr><td><code>Application.ReadWrite.All</code></td><td>Can create/modify other apps &amp; agents (privilege escalation)</td></tr>" +
        "<tr><td><code>RoleManagement.ReadWrite.Directory</code></td><td>Can grant itself or others Directory roles</td></tr>" +
        "<tr><td><code>AppRoleAssignment.ReadWrite.All</code></td><td>Can grant itself more permissions</td></tr>" +
        "<tr><td><code>Mail.ReadWrite</code> / <code>Mail.Send</code> tenant-wide</td><td>Mass data exfiltration / phishing</td></tr>" +
        "<tr><td>Any Directory role (e.g., Global Reader+)</td><td>Agents should rarely hold Directory roles</td></tr>" +
        "</tbody></table></div>" +
        "<h4>4 — Dormant</h4>" +
        "<pre><code>inventory\n| where isnotempty(lastSignIn)\n| where lastSignIn &lt; ago(45d)   // 45d is an illustrative threshold — tune per environment\n| project agent, sponsor, lastSignIn, appPermissions</code></pre>" +
        "<h3>A pragmatic risk-scoring model</h3>" +
        "<p>Triage by combining signals into a single score so analysts work the worst agents first. <strong>The weights and thresholds below are illustrative starting points, not Microsoft guidance</strong> — calibrate them to your tenant’s risk appetite and validate against incident history before relying on them. Consider blending in Microsoft’s own <a href=\"https://learn.microsoft.com/en-us/entra/id-protection/concept-risky-agents\">agent risk signals</a> rather than scoring purely on static attributes.</p>" +
        '<div class="diagram">risk = (privilege_weight  × 0.40)\n     + (provenance_weight × 0.25)   // rogue / unknown creator\n     + (ownership_weight  × 0.20)   // orphaned / no sponsor\n     + (exposure_weight   × 0.15)   // OBO reach, multi-tenant, internet-facing\nthen × dormancy_multiplier (1.0–1.5)</div>' +
        '<div class="callout tip"><div class="c-title">SME tip — privilege dominates</div>Weight privilege highest. A dormant, orphaned agent with read-only scope is housekeeping; a live, orphaned agent with <code>Application.ReadWrite.All</code> is an incident. Sort the queue so the second one is never buried under the first.</div>' +
        "<h3>Killing false positives (so the SOC keeps trusting the feed)</h3>" +
        "<ul>" +
        "<li><strong>Allow-list the provisioning pipeline</strong> so legitimate automated creation never trips the rogue rule.</li>" +
        "<li><strong>Honor mission tags</strong>: a high-privilege agent with an approved, matching mission tag is expected — score it down, don’t suppress blindly.</li>" +
        "<li><strong>Grace windows</strong>: brand-new agents legitimately have no sign-in yet; exempt the first 72 hours from dormancy.</li>" +
        "<li><strong>Group-sponsor logic</strong>: a group sponsor is healthy as long as the group has an enabled owner — don’t flag it as orphaned.</li>" +
        "</ul>" +
        '<div class="callout danger"><div class="c-title">Impersonation is an approval risk, not just a naming nuisance</div>An agent named <code>invoice-bot-prod</code> under an <em>unknown</em> Blueprint is a classic confused-deputy setup — approvers rubber-stamp it because the name looks sanctioned. Always pivot on <strong>Blueprint lineage</strong>, never on display name alone.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview">Security for AI overview</a> — agent sprawl, over-privilege, orphaned and impersonation/agent-to-agent risks (the taxonomy basis).</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/id-protection/concept-risky-agents">Identity Protection for agents</a> — Microsoft-generated agent risk signals to combine with your scoring.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/identity/monitoring-health/overview-monitoring-health">Entra monitoring &amp; health</a> and <a href="https://learn.microsoft.com/en-us/azure/sentinel/overview">Microsoft Sentinel</a> — where the detection KQL runs.</li>' +
        '</ul>',
      recap: [
        "Unwanted agents fall into five classes: <strong>rogue, orphaned, over-privileged, dormant, impersonating</strong> — each with a distinct signal.",
        "<strong>Rogue</strong> creation is caught by allow-listing the provisioning identity and alerting on any other creator in the audit logs.",
        "<strong>Orphaned</strong> agents are found by resolving the sponsor to a disabled/absent user (group sponsors need an enabled owner).",
        "<strong>Over-privileged</strong> agents are flagged against a curated list of high-risk app permissions and Directory roles.",
        "A weighted <strong>risk score</strong> (privilege-dominant) turns thousands of agents into a ranked triage queue.",
        "Cut false positives with pipeline allow-lists, mission-tag awareness, new-agent grace windows, and correct group-sponsor logic; always pivot impersonation checks on <strong>Blueprint lineage</strong>."
      ],
      quiz: [
        {
          q: "Which signal most reliably identifies a ROGUE (shadow) agent?",
          options: ["It has no sign-in activity", "It was created by an identity outside the allow-listed provisioning pipeline / appears discovered-only", "It has a generic display name", "It holds delegated permissions"],
          answer: 1,
          explanation: "Rogue agents are created outside the sanctioned process — caught by allow-listing the provisioning identity and by discovered-only reconciliation."
        },
        {
          q: "An Agent Identity's sponsor resolves to a user whose account is disabled. How do you classify it?",
          options: ["Over-privileged", "Dormant", "Orphaned", "Impersonating"],
          answer: 2,
          explanation: "A disabled or absent sponsor means no accountable human — the orphaned class. (Group sponsors are healthy if the group has an enabled owner.)"
        },
        {
          q: "Why should privilege carry the highest weight in the risk-scoring model?",
          options: ["It is the easiest signal to compute", "A live, orphaned agent with broad write permissions is an incident, while a dormant read-only one is mere housekeeping", "Privilege never changes", "Microsoft requires it"],
          answer: 1,
          explanation: "Privilege determines blast radius. Weighting it highest ensures the most dangerous agents surface to the top of the queue."
        },
        {
          q: "What is the correct way to detect an IMPERSONATING agent?",
          options: ["Match on display name only", "Pivot on Blueprint lineage — a sanctioned-looking name under an unknown Blueprint is the red flag", "Check last sign-in", "Count its permissions"],
          answer: 1,
          explanation: "Impersonation mimics names. Pivoting on Blueprint lineage (not display name) reveals a familiar name backed by an unknown/unsanctioned Blueprint."
        }
      ]
    },

    /* ===================== MODULE 04 ===================== */
    {
      id: "04",
      number: "04",
      track: "Operate",
      title: "Manage: Lifecycle from Provisioning to Decommission",
      tagline:
        "Operationalize the full lifecycle — intake, provisioning, credentialing, runtime exchange, and clean decommission — so agents are born governed and die cleanly.",
      duration: "30 min",
      audience: "Platform engineers, IAM operations, SREs",
      gain: [
        "A reference <strong>provisioning workflow</strong> that creates Blueprint, BlueprintPrincipal, and Agent Identities idempotently and correctly the first time.",
        "Clear guidance on <strong>credential strategy</strong> — Workload Identity Federation for production, secrets only for local dev — and where each lives.",
        "A working understanding of the <strong>two-step <code>fmi_path</code></strong> runtime exchange (autonomous and OBO) and the errors that signal you got it wrong.",
        "A <strong>decommission runbook</strong> that revokes, disables, and deletes without orphaning permissions or breaking siblings."
      ],
      execSummary:
        "<p>Agents that are born governed are cheap to keep clean; agents bolted on after the fact are expensive forever. Lifecycle management means every agent passes through the same gates: an <strong>intake</strong> that records owner/purpose/scope, a <strong>provisioning</strong> step that creates the right objects with least privilege, a <strong>credential</strong> choice that favors federation over secrets, a <strong>runtime</strong> pattern that gives each instance its own attributable token, and a <strong>decommission</strong> that fully reverses everything.</p>" +
        "<p>This is where the inventory’s “expected state” is populated and where over-privilege is prevented rather than detected. Done well, Modules 03 and 06 have far less to clean up because agents arrive tagged, scoped, federated, and owned.</p>" +
        "<p>The executive message: <strong>standardize the pipeline.</strong> One golden path for creating and retiring agents turns governance from a manual chase into an automatic property of how agents come into being.</p>",
      deepDive:
        "<h3>Stage 1 — Intake (populate expected-state)</h3>" +
        "<p>Before any object is created, capture: business owner, sponsor, mission/purpose, environment, requested scopes, and data sensitivity. This record is the <em>expected</em> half of Module 02’s reconciliation and the justification an access review (Module 05) will read.</p>" +
        '<div class="callout tip"><div class="c-title">Least privilege starts at intake</div>Make requesters declare the <em>specific</em> Graph scopes and resources. “Mail.Send for the AP mailbox” is reviewable; “whatever it needs” becomes next quarter’s over-privileged finding.</div>' +
        "<h3>Stage 2 — Provision the objects (idempotently)</h3>" +
        '<div class="code-label">Create Blueprint → BlueprintPrincipal → Agent Identity</div>' +
        "<pre><code># 1) Blueprint (typed endpoint; sponsor must be a USER at creation)\nPOST /v1.0/applications/microsoft.graph.agentIdentityBlueprint\n{ \"displayName\": \"AP Invoice Agent\",\n  \"sponsors@odata.bind\": [\"https://graph.microsoft.com/v1.0/users/{userId}\"] }\n\n# 2) BlueprintPrincipal (MANDATORY — not auto-created)\nPOST /v1.0/servicePrincipals/microsoft.graph.agentIdentityBlueprintPrincipal\n{ \"appId\": \"{blueprintAppId}\" }\n\n# 3) Agent Identity per instance (sponsor may be USER or GROUP)\nPOST /v1.0/servicePrincipals/microsoft.graph.agentIdentity\n{ \"displayName\": \"invoice-bot-prod-01\",\n  \"agentIdentityBlueprintId\": \"{blueprintAppId}\",\n  \"sponsors@odata.bind\": [\"https://graph.microsoft.com/v1.0/groups/{groupId}\"] }</code></pre>" +
        '<div class="callout warn"><div class="c-title">Idempotency rules</div>Always include <code>OData-Version: 4.0</code>. Check for an existing BlueprintPrincipal even when the Blueprint already exists. Set <code>identifierUris: ["api://{appId}"]</code> on the Blueprint before resolving OAuth2 scopes for OBO.</div>' +
        "<h3>Stage 3 — Credential strategy</h3>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Option</th><th>Use case</th><th>Lives on</th><th>Hygiene burden</th></tr></thead><tbody>' +
        "<tr><td><strong>Managed Identity + WIF (FIC)</strong></td><td>Production (Azure-hosted)</td><td>Blueprint (federated identity credential)</td><td>None — no secret to rotate</td></tr>" +
        "<tr><td><strong>Client secret</strong></td><td>Local dev / test only</td><td>Blueprint (password credential)</td><td>High — must rotate &amp; expire</td></tr>" +
        "<tr><td><strong>Entra SDK for AgentID (sidecar)</strong></td><td>Polyglot / 3P agents</td><td>Sidecar acquires tokens over localhost</td><td>Keep on localhost only</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout danger"><div class="c-title">Never put credentials on the Agent Identity</div>It returns <code>PropertyNotCompatibleWithAgentIdentity</code>. Credentials always live on the Blueprint. In production, prefer FIC so there is no secret to leak, rotate, or expire.</div>' +
        "<h3>Stage 4 — Runtime token exchange (the part teams get wrong)</h3>" +
        "<p>Each instance gets a distinct <code>sub</code> via the per-instance <code>fmi_path</code> exchange (autonomous agents otherwise use the standard client-credentials flow). The error meanings below are taken from the <a href=\"https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes\">official AADSTS reference</a> and the live <a href=\"https://login.microsoftonline.com/error\">STS error service</a> — which warns that codes &ldquo;are subject to change at any time,&rdquo; so look each one up rather than hard-coding a runbook around it.</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Error</th><th>Official meaning (verify at login.microsoftonline.com/error)</th><th>What to check</th></tr></thead><tbody>' +
        "<tr><td><code>AADSTS82001</code></td><td><a href=\"https://login.microsoftonline.com/error?code=82001\">&ldquo;Agentic application is not permitted to request app-only tokens for resource&rdquo;</a> — a <strong>permission/authorization</strong> error, not a grant-type error</td><td>Grant the agent the required app role/permission on the target resource and ensure admin consent; changing the grant type will <em>not</em> fix it</td></tr>" +
        "<tr><td><code>AADSTS65001</code></td><td><a href=\"https://login.microsoftonline.com/error?code=65001\">&ldquo;DelegationDoesNotExist&rdquo;</a> — the user or admin hasn’t consented to the application</td><td>Ensure the required grant/consent exists; for app-only flows request the <code>/.default</code> scope</td></tr>" +
        "<tr><td><code>AADSTS50013</code></td><td><a href=\"https://login.microsoftonline.com/error?code=50013\">&ldquo;InvalidAssertion&rdquo;</a> — the client/OBO assertion is invalid (wrong issuer/audience, expired, or malformed)</td><td>Check the assertion’s audience, issuer and lifetime; for OBO confirm the user token targets the right API (<code>api://{blueprintAppId}/...</code>)</td></tr>" +
        "<tr><td><code>AADSTS700211</code></td><td><a href=\"https://login.microsoftonline.com/error?code=700211\">&ldquo;No matching federated identity record found for presented assertion issuer&rdquo;</a> — a federated-credential (FIC) mismatch</td><td>Verify the FIC <strong>subject, audience and issuer</strong> match the presented token; a wrong-tenant parent token is one common cause, not the only one</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout info"><div class="c-title">.NET fast path</div>For .NET services, <code>Microsoft.Identity.Web.AgentIdentities</code> manages the FIC and the two-step exchange for you — fewer hand-rolled errors.</div>' +
        "<h3>Stage 5 — Grant least-privilege permissions (per instance)</h3>" +
        "<pre><code># Application permission (autonomous)\nPOST /v1.0/servicePrincipals/{agentSpId}/appRoleAssignments\n{ \"principalId\":\"{agentSpId}\", \"resourceId\":\"{graphSpId}\", \"appRoleId\":\"{roleId}\" }\n\n# Delegated permission (OBO) — grant programmatically (interactive consent UX may not apply to agents)\nPOST /v1.0/oauth2PermissionGrants\n{ \"clientId\":\"{agentSpId}\", \"consentType\":\"AllPrincipals\",\n  \"resourceId\":\"{graphSpId}\", \"scope\":\"Mail.Send\" }</code></pre>" +
        '<div class="callout warn"><div class="c-title">Propagation delay is real</div>After a permission or consent change, newly issued tokens may briefly lack the new claims (typically seconds to a few minutes). Retry transient 403s with exponential backoff rather than re-granting.</div>' +
        "<h3>Stage 6 — Decommission runbook (reverse everything)</h3>" +
        '<div class="diagram">1. Disable    → set accountEnabled=false (immediate kill switch)\n2. Revoke     → remove appRoleAssignments + oauth2PermissionGrants\n3. Drain      → confirm no in-flight work / dependent agents\n4. Delete     → DELETE the Agent Identity SP\n5. Reconcile  → remove from expected-state register; log closure\n6. Blueprint  → delete only when the LAST instance is gone &amp; credential retired</div>' +
        '<div class="callout danger"><div class="c-title">Don’t delete the Blueprint while siblings live</div>The Blueprint is the shared credential boundary. Deleting it kills every Agent Identity under it. Decommission instances first; retire the Blueprint only when its population reaches zero.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes">AADSTS error code reference</a> and the live <a href="https://login.microsoftonline.com/error">STS error lookup</a> — authoritative and explicitly version-volatile.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation">Workload identity federation</a> — the FIC model for credential-free production agents.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview">Security for AI overview</a> — autonomous (client-credentials) vs assistive (delegated/OBO) authentication.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/configure-third-party-agents">Configure third-party agents</a> — the Entra Agent ID SDK / sidecar credential pattern.</li>' +
        '</ul>',
      recap: [
        "Lifecycle has six gates: <strong>intake → provision → credential → runtime → grant → decommission</strong>; agents born governed stay cheap to govern.",
        "Provisioning order is <strong>Blueprint → BlueprintPrincipal (mandatory) → Agent Identity</strong>, idempotent, with <code>OData-Version: 4.0</code> and <code>identifierUris</code> set for OBO.",
        "Use <strong>WIF/FIC in production</strong> and secrets only for local dev; credentials always live on the Blueprint, never the Agent Identity.",
        "Autonomous runtime uses the <strong>client-credentials flow</strong> (with the per-instance <code>fmi_path</code> exchange and <code>/.default</code> scope); look up AADSTS codes against the official reference — e.g. <code>82001</code> is a <em>permissions</em> error (&ldquo;not permitted to request app-only tokens&rdquo;), not a grant-type error.",
        "Grant permissions <strong>per Agent Identity</strong> programmatically via <code>appRoleAssignments</code>/<code>oauth2PermissionGrants</code>; allow for consent-propagation delay (retry transient 403s with backoff rather than re-granting).",
        "Decommission by disable → revoke → drain → delete instance → reconcile; delete the Blueprint only when its last instance is gone."
      ],
      quiz: [
        {
          q: "What is the correct, complete provisioning order?",
          options: ["Agent Identity → Blueprint → BlueprintPrincipal", "Blueprint → Agent Identity (BlueprintPrincipal auto-creates)", "Blueprint → BlueprintPrincipal → Agent Identity", "BlueprintPrincipal → Blueprint → Agent Identity"],
          answer: 2,
          explanation: "Blueprint, then the mandatory (non-auto) BlueprintPrincipal, then per-instance Agent Identities."
        },
        {
          q: "For a production, Azure-hosted agent, the recommended credential approach is…",
          options: ["A long-lived client secret on the Agent Identity", "A client secret on the Blueprint", "Managed Identity + Workload Identity Federation (FIC) on the Blueprint", "No credential — agents are anonymous"],
          answer: 2,
          explanation: "FIC/WIF on the Blueprint removes the secret entirely. Secrets are for local dev only, and never on the Agent Identity."
        },
        {
          q: "Per the live Entra STS error service, AADSTS82001 ('Agentic application is not permitted to request app-only tokens for resource') indicates what — and how do you fix it?",
          options: ["A grant-type error — switch to RFC 8693 token-exchange", "A permission/authorization error — grant the agent the required app role on the target resource and ensure admin consent", "A bad secret — move the secret to the Agent Identity", "A scope typo — request an individual scope instead of /.default"],
          answer: 1,
          explanation: "login.microsoftonline.com/error?code=82001 defines 82001 as the agentic app not being permitted to request app-only tokens for the resource — a permissions problem, fixed by granting the right app role/consent, not by changing the grant type."
        },
        {
          q: "When is it safe to delete a Blueprint?",
          options: ["Anytime — it doesn't affect instances", "Only when its last Agent Identity instance is gone and its credential is retired", "Immediately after creating the BlueprintPrincipal", "After the first instance is decommissioned"],
          answer: 1,
          explanation: "The Blueprint is the shared credential boundary; deleting it kills all instances. Retire it only when its population is zero."
        }
      ]
    },

    /* ===================== MODULE 05 ===================== */
    {
      id: "05",
      number: "05",
      track: "Control",
      title: "Govern: Access Reviews, RBAC, Conditional Access & Policy",
      tagline:
        "Apply your existing identity-governance arsenal to agents: recurring access reviews of agent permissions, least-privilege RBAC, Conditional Access for workload identities, and policy guardrails that prevent drift.",
      duration: "30 min",
      audience: "IAM governance, security architects, GRC",
      gain: [
        "A pattern for <strong>recurring access reviews</strong> of agent permissions and sponsorship, with sponsors (not IT) as reviewers.",
        "Concrete <strong>RBAC and scoping</strong> guidance: resource-scoped app roles, avoiding Directory roles, and constraining OBO reach.",
        "How <strong>Conditional Access for workload identities</strong> applies to agents — location, risk, and blocking unsanctioned token flows.",
        "<strong>Policy guardrails</strong> (app-management policy, permission allow/deny lists, approval workflows) that stop over-privilege before it happens."
      ],
      execSummary:
        "<p>Governance is what keeps a clean estate clean. The encouraging reality for an identity SME is that <strong>your existing governance tools mostly transfer</strong> — agents are directory principals, so access reviews, RBAC, Conditional Access, and policy all apply. The work is adapting them to non-human actors whose ‘reviewer’ is a sponsor and whose ‘risky sign-in’ is an anomalous token exchange.</p>" +
        "<p>Four levers do the heavy lifting: <strong>access reviews</strong> periodically re-justify every agent’s permissions and ownership; <strong>RBAC and scoping</strong> hold the line on least privilege; <strong>Conditional Access for workload identities</strong> constrains where and how agents can authenticate; and <strong>policy guardrails</strong> make the wrong thing hard to do in the first place.</p>" +
        "<p>The executive message: <strong>agents are in scope for the same governance you already report on.</strong> Fold them into your existing review cadence and control framework rather than inventing a parallel regime — auditors and boards understand it, and it scales.</p>",
      deepDive:
        "<h3>1 — Access reviews &amp; governance for agents</h3>" +
        "<p>Re-justify each agent’s <em>existence, ownership, and scope</em> on a recurring basis, with the <strong>sponsor</strong> as the accountable attestor (IT can’t meaningfully attest that ‘invoice-bot still needs Mail.Send’). Be precise about the mechanism, though: classic <a href=\"https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview\">Microsoft Entra access reviews</a> review <em>users’</em> access to groups, apps and roles — service principals/agents are not a general review <em>subject</em>. Microsoft’s documented agent-governance path is <strong>enforced sponsors/owners, time-bound <a href=\"https://learn.microsoft.com/en-us/entra/id-governance/entitlement-management-overview\">access packages</a>, and blueprint-level controls</strong>, plus <a href=\"https://learn.microsoft.com/en-us/entra/id-governance/privileged-identity-management/pim-create-roles-and-resource-roles-review\">access reviews for service principals assigned to privileged roles</a> (via PIM). Build your ‘re-justify the agent’ loop on those primitives rather than assuming a generic per-agent permission review exists.</p>" +
        '<div class="callout warn"><div class="c-title">Licensing reality</div>Agent governance is not free. Per <a href="https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id">the Agent ID docs</a>, ID Governance for agents and Conditional Access for agents require <strong>Microsoft Entra ID P1</strong>, ID Protection for agents requires <strong>P2</strong>, and operating across Microsoft 365 needs a <strong>Microsoft Agent 365</strong> license per user. Classic access reviews / entitlement management require Microsoft Entra ID Governance (or the Entra Suite). Budget for this before committing to the control.</div>' +
        '<div class="tbl-wrap"><table><thead><tr><th>Review question</th><th>Reviewer</th><th>Auto-action on no response</th></tr></thead><tbody>' +
        "<tr><td>Does this agent still serve a mission?</td><td>Sponsor</td><td>Disable (reversible)</td></tr>" +
        "<tr><td>Are these permissions still required?</td><td>Sponsor + resource owner</td><td>Remove unattested grants</td></tr>" +
        "<tr><td>Is the sponsor still valid/employed?</td><td>Sponsor’s manager</td><td>Reassign or orphan-queue</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout tip"><div class="c-title">SME tip — review per mission, not per object</div>At 100K-user scale, reviewing thousands of individual agents is noise. Group instances by Blueprint/mission and review the <em>mission</em>; only break out instances whose scope drifts from the Blueprint norm.</div>' +
        "<h3>2 — RBAC &amp; scoping (least privilege that holds)</h3>" +
        "<ul>" +
        "<li><strong>Prefer resource-scoped over tenant-wide</strong>: scope an app role to a specific mailbox, site, or resource group rather than <code>*.ReadWrite.All</code>. For Microsoft Graph, prefer resource-specific consent and the narrowest role that works.</li>" +
        "<li><strong>Agents should almost never hold Directory roles.</strong> If one needs Global Reader, that is an exception requiring named approval and an expiry — not a default.</li>" +
        "<li><strong>Constrain OBO reach</strong>: delegated scopes let an agent act <em>as a user</em>. Keep that set minimal; an OBO agent inherits the user’s reach bounded by the granted scopes.</li>" +
        "<li><strong>Separate prod from non-prod Blueprints</strong> so a generous dev grant can never be exercised by a prod instance.</li>" +
        "</ul>" +
        "<h3>3 — Conditional Access for agents</h3>" +
        "<p>Agents are workload identities, so Conditional Access can constrain their service principals — with two important nuances. Classic Conditional Access for <a href=\"https://learn.microsoft.com/en-us/entra/workload-id/workload-identities-overview\">workload identities</a> applies to <strong>single-tenant service principals your organization owns</strong> (it does not cover multi-tenant/foreign SPs — relevant to the multi-tenant Blueprints in Module 07), and Microsoft now ships a dedicated <a href=\"https://learn.microsoft.com/en-us/entra/identity/conditional-access/agent-id\">Conditional Access for agents</a> capability targeting agent patterns directly via custom security attributes and Microsoft-managed policies. Both require <strong>Microsoft Entra ID P1</strong>. Use them to:</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Control</th><th>Applied to agents as…</th></tr></thead><tbody>' +
        "<tr><td><strong>Location / named-location lock</strong></td><td>Allow the agent SP to authenticate only from your hosting IP ranges; block the rest</td></tr>" +
        "<tr><td><strong>Workload-identity risk</strong></td><td>Block or alert when Entra flags the SP’s sign-in as risky (leaked cred, anomalous pattern)</td></tr>" +
        "<tr><td><strong>Block legacy / unsanctioned flows</strong></td><td>Ensure agents use the sanctioned <code>fmi_path</code> exchange, not unexpected grants</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout warn"><div class="c-title">Test CA on agents in report-only first</div>A location policy that’s too tight will break a legitimately relocated agent host. Roll out in report-only, confirm the agent’s real egress IPs from sign-in logs, then enforce.</div>' +
        "<h3>4 — Policy guardrails (prevent, don’t just detect)</h3>" +
        "<ul>" +
        "<li><strong>Permission allow/deny lists</strong>: maintain a deny-list of high-risk grants (from Module 03) that require explicit exception approval before they can be assigned.</li>" +
        "<li><strong>App-management policy</strong>: enforce credential rules at the tenant/Blueprint level — e.g., forbid long-lived secrets, require federated credentials, cap secret lifetime.</li>" +
        "<li><strong>Approval workflow at intake</strong>: high-risk scopes route to a named approver; the approval record becomes audit evidence.</li>" +
        "<li><strong>Guardrail-as-code</strong>: express these as policy that your provisioning pipeline (Module 04) enforces, so non-compliant agents simply can’t be created.</li>" +
        "</ul>" +
        '<div class="callout info"><div class="c-title">Map to your framework</div>Each lever maps to controls auditors already know: access reviews → periodic access recertification; RBAC → least privilege; CA → access enforcement; policy → preventive control. Report agents inside your existing control catalog, not beside it.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview">Identity governance for agents</a> — sponsors/owners, access packages, blueprint-level controls.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/id-governance/access-reviews-overview">Access reviews overview</a> — what objects access reviews actually target, and licensing.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/identity/conditional-access/agent-id">Conditional Access for agents</a> and <a href="https://learn.microsoft.com/en-us/entra/workload-id/workload-identities-overview">workload identities overview</a> — scope and single-tenant limits.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/what-is-microsoft-entra-agent-id">Agent ID licensing</a> — P1/P2/Governance/Agent 365 requirements.</li>' +
        '</ul>',
      recap: [
        "Agents are directory principals, so your <strong>existing governance arsenal transfers</strong> — adapt it, don’t reinvent it.",
        "Re-justify agents via <strong>sponsors/owners + time-bound access packages + blueprint-level controls</strong> (classic access reviews target users, not agents; SP reviews via PIM cover privileged-role assignments); review per mission, not per object.",
        "Enforce least privilege with <strong>resource-scoped roles</strong>, near-zero Directory roles for agents, constrained OBO scopes, and prod/non-prod Blueprint separation.",
        "Use <strong>Conditional Access for agents / workload identities</strong> (single-tenant SPs; requires P1) for location locks and risk-based blocking — roll out in report-only first.",
        "Prevent over-privilege with <strong>permission deny-lists, app-management policy (no long-lived secrets), approval workflows, and guardrail-as-code</strong>.",
        "Map every lever to an existing audit control so agents report <strong>inside</strong> your framework."
      ],
      quiz: [
        {
          q: "Who should be the reviewer in an agent access review, and why?",
          options: ["The IT help desk, because they manage tickets", "The sponsor, because they own the agent's business purpose", "The CISO, for every agent", "Nobody — agents are automated"],
          answer: 1,
          explanation: "The sponsor owns the mission and can attest whether the agent and its scopes are still needed. IT can't meaningfully attest business purpose."
        },
        {
          q: "Which RBAC practice best reflects least privilege for agents?",
          options: ["Grant *.ReadWrite.All so the agent never lacks a permission", "Scope app roles to the specific resource (mailbox/site/RG) the agent needs", "Give every agent Global Reader by default", "Share one broad Blueprint across prod and dev"],
          answer: 1,
          explanation: "Resource-scoped grants minimize blast radius. Tenant-wide wildcards, default Directory roles, and shared prod/dev Blueprints all violate least privilege."
        },
        {
          q: "Conditional Access for workload identities lets you do which of the following to an agent?",
          options: ["Require the agent to pass MFA like a user", "Restrict the agent SP to authenticate only from approved named locations / IP ranges", "Force a password change", "Assign it a manager"],
          answer: 1,
          explanation: "CA for workload identities supports location/named-location restrictions and risk-based blocking for service principals — agents included."
        },
        {
          q: "What is the advantage of a permission deny-list plus app-management policy over detection alone?",
          options: ["It is cheaper to license", "It prevents over-privileged or long-lived-secret agents from being created in the first place", "It removes the need for inventory", "It eliminates the need for sponsors"],
          answer: 1,
          explanation: "Preventive guardrails stop the bad state from occurring, reducing what detection (Module 03) and hygiene (Module 06) must clean up."
        }
      ]
    },

    /* ===================== MODULE 06 ===================== */
    {
      id: "06",
      number: "06",
      track: "Maintain",
      title: "Hygiene: Credentials, Least Privilege & Stale Cleanup",
      tagline:
        "Operational hygiene is the recurring maintenance that prevents slow decay — rotating and eliminating credentials, trimming permission creep, and retiring stale agents on a schedule.",
      duration: "30 min",
      audience: "IAM operations, SecOps, platform SRE",
      gain: [
        "A <strong>credential hygiene</strong> program: inventory secrets, drive expiry, migrate to federation, and eliminate standing secrets where possible.",
        "A <strong>permission right-sizing</strong> method that uses actual usage telemetry to remove grants an agent never exercises.",
        "A <strong>stale-agent retirement</strong> workflow with safe, staged disable-before-delete and sponsor notification.",
        "Hygiene <strong>KPIs and SLAs</strong> that make decay visible and create accountability for keeping the estate clean."
      ],
      execSummary:
        "<p>Even a well-governed estate decays. Secrets accumulate and approach expiry, agents collect permissions they no longer use, and instances outlive the projects that spawned them. <strong>Hygiene</strong> is the scheduled maintenance that reverses this entropy: rotating or eliminating credentials, trimming unused permissions, and retiring dead agents — continuously, not heroically before an audit.</p>" +
        "<p>Three workstreams matter most. <strong>Credential hygiene</strong> attacks the highest-likelihood breach vector by eliminating standing secrets in favor of federation. <strong>Permission right-sizing</strong> shrinks blast radius using real usage data. <strong>Stale cleanup</strong> removes the dormant agents that are pure risk with no value.</p>" +
        "<p>The executive message: <strong>measure decay and assign SLAs.</strong> Hygiene that isn’t on a dashboard with an owner silently stops happening. Track secret age, unused-permission ratio, and dormant-agent count as standing KPIs.</p>",
      deepDive:
        "<h3>1 — Credential hygiene (the highest-value workstream)</h3>" +
        "<p>Standing secrets are the single biggest avoidable risk. Run a continuous program:</p>" +
        "<ul>" +
        "<li><strong>Inventory every Blueprint credential</strong> and its type and expiry. Secrets and certs have <code>endDateTime</code>; flag anything expiring within 30/60/90 days and anything older than policy.</li>" +
        "<li><strong>Drive toward federation</strong>: for each secret-backed prod Blueprint, open a migration task to FIC/WIF. The end state is <em>zero standing secrets in production</em>.</li>" +
        "<li><strong>Cap secret lifetime by policy</strong> (Module 05 app-management policy) so new long-lived secrets can’t be created.</li>" +
        "<li><strong>Rotate what must remain</strong> on a schedule, with overlap windows so rotation never causes an outage.</li>" +
        "</ul>" +
        '<div class="code-label">Find expiring / aged Blueprint secrets</div>' +
        "<pre><code>GET /v1.0/applications/microsoft.graph.agentIdentityBlueprint?$select=id,displayName,passwordCredentials,keyCredentials\n# flag passwordCredentials[].endDateTime within 60d  → rotate or migrate to FIC\n# flag any passwordCredentials on a PROD blueprint     → migration candidate</code></pre>" +
        '<div class="callout tip"><div class="c-title">FIC turns a recurring chore into a one-time migration</div>Every Blueprint you move to federated credentials is a credential you never have to rotate, monitor for expiry, or worry about leaking again. Prioritize the highest-privilege agents first.</div>' +
        "<h3>2 — Permission right-sizing with usage telemetry</h3>" +
        "<p>Agents accrue permissions defensively (“grant it, just in case”). Right-sizing removes what’s never used. Compare <em>granted</em> scopes against <em>exercised</em> scopes from sign-in / Graph activity logs:</p>" +
        '<div class="diagram">granted_permissions  −  exercised_permissions(last 90d)  =  removal_candidates\n→ propose removal to sponsor → stage in non-prod → remove in prod</div>' +
        '<div class="tbl-wrap"><table><thead><tr><th>Signal</th><th>Action</th></tr></thead><tbody>' +
        "<tr><td>Granted &amp; used regularly</td><td>Keep</td></tr>" +
        "<tr><td>Granted, never used in 90d</td><td>Right-size candidate → remove after sponsor confirm</td></tr>" +
        "<tr><td>High-risk &amp; rarely used</td><td>Prioritize removal; consider just-in-time grant instead</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout warn"><div class="c-title">Stage before you strip</div>Removing a permission an agent uses seasonally (e.g., year-end close) causes a production break. Validate against a full business cycle of telemetry and remove in non-prod first.</div>' +
        "<h3>3 — Stale-agent retirement</h3>" +
        "<p>Operationalize the dormancy signal from Module 03 into a safe, staged retirement that always gives the sponsor a chance to object. <strong>The day counts below are examples — tune them to your environment.</strong></p>" +
        '<div class="diagram">day 0   detect: no sign-in &gt; 45d\nday 0   notify sponsor (reversible warning)\nday 7   if no justification → DISABLE (accountEnabled=false)  ← kill switch, recoverable\nday 37  if still unjustified → revoke grants + DELETE\nalways  log every step; honor a re-activation request instantly</div>' +
        '<div class="callout danger"><div class="c-title">Disable is reversible; delete is not (cleanly)</div>Never jump straight to delete on a dormancy signal. Disable first — it is an instant kill switch you can reverse if the agent turns out to be a quarterly job. Delete only after a grace period with no justification.</div>' +
        "<h3>4 — Hygiene KPIs &amp; SLAs</h3>" +
        "<p><strong>The specific targets below are illustrative defaults, not Microsoft-published benchmarks</strong> — set your own based on risk appetite and baseline data before committing to them in an SLA.</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>KPI</th><th>Target</th><th>Owner</th></tr></thead><tbody>' +
        "<tr><td>Standing secrets in production</td><td>Trend → 0</td><td>Platform team</td></tr>" +
        "<tr><td>Credentials expiring &lt; 30d unrotated</td><td>0</td><td>IAM ops</td></tr>" +
        "<tr><td>Mean unused-permission ratio</td><td>&lt; 15%</td><td>Governance</td></tr>" +
        "<tr><td>Dormant agents &gt; 45d</td><td>&lt; 1% of fleet</td><td>IAM ops</td></tr>" +
        "<tr><td>Orphaned agents open</td><td>0 beyond SLA</td><td>Sponsor managers</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout info"><div class="c-title">Make decay visible</div>Hygiene without a dashboard quietly stops. Publish these KPIs where leadership sees them, attach an owner and an SLA to each, and review the trend — not just the snapshot — every cycle.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation">Workload identity federation</a> — eliminate standing secrets with federated credentials.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/graph/api/resources/serviceprincipalsigninactivity">servicePrincipalSignInActivity</a> — usage data for right-sizing and dormancy.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/manage-application-permissions">Review &amp; right-size application permissions</a> — removing unused grants.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview">Identity governance for agents</a> — lifecycle from provisioning to deactivation.</li>' +
        '</ul>',
      recap: [
        "Hygiene is <strong>scheduled maintenance against decay</strong> — credentials, permissions, and stale agents — done continuously, not pre-audit.",
        "<strong>Credential hygiene</strong> is highest value: inventory secrets, flag expiry (30/60/90d), and migrate prod Blueprints to <strong>FIC/WIF</strong> toward zero standing secrets.",
        "<strong>Right-size permissions</strong> by subtracting exercised scopes from granted scopes over a full business cycle; stage removals in non-prod first.",
        "Retire stale agents with <strong>notify → disable (reversible) → delete</strong>, never jumping straight to delete on a dormancy signal.",
        "Track hygiene as <strong>KPIs with owners and SLAs</strong>: standing prod secrets, expiring creds, unused-permission ratio, dormant and orphaned counts.",
        "Disable is the recoverable kill switch; delete is final — always disable before delete and honor instant re-activation."
      ],
      quiz: [
        {
          q: "Which credential-hygiene end state most reduces recurring risk for production agents?",
          options: ["Rotating client secrets every 30 days forever", "Migrating prod Blueprints to federated credentials (FIC/WIF) — zero standing secrets", "Storing secrets in a spreadsheet for tracking", "Putting secrets on the Agent Identity instead of the Blueprint"],
          answer: 1,
          explanation: "FIC/WIF eliminates the secret entirely, turning a recurring rotation chore into a one-time migration. Secrets on Agent Identities are not even allowed."
        },
        {
          q: "How do you identify a permission right-sizing candidate?",
          options: ["Any permission an agent holds", "A scope that is granted but not exercised over a full business cycle of telemetry", "The newest permission granted", "Permissions held by more than one agent"],
          answer: 1,
          explanation: "Granted-minus-exercised over a representative period reveals unused grants. Validate across a full cycle to avoid stripping seasonal usage."
        },
        {
          q: "On a dormancy signal (no sign-in > 45d), what is the correct first enforcement action?",
          options: ["Immediately delete the agent", "Notify the sponsor and then disable (reversible) before any delete", "Grant more permissions to test it", "Rotate its credential"],
          answer: 1,
          explanation: "Disable is a reversible kill switch. Notify, then disable, and only delete after a grace period with no justification."
        },
        {
          q: "Why attach owners and SLAs to hygiene KPIs?",
          options: ["To satisfy licensing", "Because hygiene without a visible owner and SLA silently stops happening", "To increase the number of agents", "To replace inventory"],
          answer: 1,
          explanation: "Unowned hygiene decays. Visible KPIs with owners and SLAs create accountability and make decay trends actionable."
        }
      ]
    },

    /* ===================== MODULE 07 ===================== */
    {
      id: "07",
      number: "07",
      track: "Scale",
      title: "Multi-Cloud & Hybrid: M365, Azure, AWS, GCP, On-Prem",
      tagline:
        "Agents rarely stay in one cloud. Federate Entra Agent IDs outward so a single attributable identity spans M365, Azure, AWS, GCP and on-prem — and your inventory and governance follow it everywhere.",
      duration: "30 min",
      audience: "Cloud security architects, IAM engineers",
      gain: [
        "A federation pattern that lets one Entra Agent ID obtain access to <strong>AWS, GCP and on-prem</strong> without minting new long-lived secrets per cloud.",
        "A map of where each estate’s controls plug in — <strong>M365 (Graph/OBO), Azure (RBAC), AWS (STS/OIDC), GCP (Workload Identity Federation), on-prem (Kerberos/SAML bridges)</strong>.",
        "A <strong>cross-cloud inventory join</strong> so an agent that hops clouds still shows up as one governed entity.",
        "The cross-tenant token rules that prevent the most common multi-tenant failure (<code>AADSTS700211</code>)."
      ],
      execSummary:
        "<p>Enterprise agents are boundary-crossers: an agent may read from SharePoint (M365), process in Azure, pull data from S3 (AWS), and write to BigQuery (GCP) in a single workflow. The anti-pattern is giving it a separate static credential in every cloud — that multiplies your secret-sprawl and fractures attribution. The pattern is <strong>federation</strong>: keep one authoritative identity in Entra and let each external cloud trust short-lived, exchanged tokens.</p>" +
        "<p>Every major cloud supports OIDC-based workload identity federation, which is exactly what Agent ID’s federated credential model is built for. AWS exchanges an OIDC token for STS credentials; GCP’s Workload Identity Federation mints short-lived access tokens; on-prem systems are reached through SAML/Kerberos bridges. The Entra Agent ID remains the root of attribution everywhere.</p>" +
        "<p>The executive message: <strong>one identity, many clouds, zero new standing secrets.</strong> Federation keeps governance coherent across a fragmented estate and is the only approach that scales attribution and revocation beyond a single cloud.</p>",
      deepDive:
        "<h3>The federation principle</h3>" +
        "<p>Workload identity federation replaces a stored secret with a <em>trust relationship</em>: the external cloud is configured to trust tokens issued for a specific identity, and exchanges them for its own short-lived credentials. No secret crosses the boundary; nothing long-lived is stored on the far side.</p>" +
        '<div class="callout warn"><div class="c-title">Documented direction vs. extrapolation</div>Microsoft’s <em>documented</em> Agent ID multi-cloud pattern is bringing <strong>externally-built agents (e.g. AWS Bedrock, n8n) under Entra governance</strong> via the <a href="https://learn.microsoft.com/en-us/entra/agent-id/configure-third-party-agents">Entra Agent ID SDK/sidecar or workload identity federation</a>. The outbound pattern below — an Entra agent reaching <em>out</em> to assume an AWS IAM role or a GCP service account — is a reasonable architectural extrapolation built on each cloud’s standard OIDC federation (<a href="https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html">AWS <code>AssumeRoleWithWebIdentity</code></a>, <a href="https://cloud.google.com/iam/docs/workload-identity-federation">GCP Workload Identity Federation</a>), not a Microsoft-prescribed Agent ID flow. Validate it in your environment before standardizing on it.</div>' +
        '<div class="diagram">Entra Agent ID (root of attribution)\n   │  federated credential / fmi_path exchange\n   ├── M365     → Graph app perms + OBO (acts in Teams/SharePoint/Exchange)\n   ├── Azure    → Azure RBAC role assignment on the SP (resource-scoped)\n   ├── AWS      → OIDC → sts:AssumeRoleWithWebIdentity → temporary STS creds\n   ├── GCP      → Workload Identity Federation → short-lived access token\n   └── On-prem  → SAML / Kerberos (KCD) bridge via app proxy / federation</div>' +
        "<h3>Where each estate plugs in</h3>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Estate</th><th>Mechanism</th><th>What the agent gets</th><th>Governance anchor</th></tr></thead><tbody>' +
        "<tr><td><strong>M365</strong></td><td>Graph app perms + OBO via Blueprint API</td><td>Mail, Files, Teams, SharePoint access (autonomous or act-as-user)</td><td>Per-instance grants; OBO scope limits</td></tr>" +
        "<tr><td><strong>Azure</strong></td><td>Azure RBAC role assignment on the agent SP</td><td>Resource-scoped data-plane/control-plane access</td><td>Resource-scoped role, not subscription Owner</td></tr>" +
        "<tr><td><strong>AWS</strong></td><td>IAM OIDC identity provider → <code>AssumeRoleWithWebIdentity</code></td><td>Temporary STS credentials for a scoped IAM role</td><td>IAM role trust policy + permission boundary</td></tr>" +
        "<tr><td><strong>GCP</strong></td><td>Workload Identity Federation pool/provider</td><td>Short-lived token, optionally impersonating a scoped service account</td><td>WIF attribute conditions + SA IAM bindings</td></tr>" +
        "<tr><td><strong>On-prem</strong></td><td>SAML federation / Kerberos constrained delegation via app proxy</td><td>Access to legacy/internal apps</td><td>KCD scope; published-app authorization</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout tip"><div class="c-title">SME tip — put the boundary on the far side too</div>Federation gets the agent <em>in</em>; the destination cloud’s own scoping (AWS permission boundary, GCP attribute conditions + SA bindings, Azure resource-scoped RBAC) keeps it least-privileged <em>there</em>. Govern on both ends — Entra grants the token, the target cloud constrains what it unlocks.</div>' +
        '<div class="callout info"><div class="c-title">M365: agent identity vs. agent user account</div>For Microsoft 365, autonomous access uses Graph application permissions and assistive access uses delegated/OBO — but when an agent needs a true user object (mailbox, calendar, Teams membership), Microsoft documents an optional 1:1 <a href="https://learn.microsoft.com/en-us/entra/agent-id/agent-users">agent user account</a> that pairs with the agent identity. Both must exist; the user account does not replace the agent identity. Don’t model M365 access as OBO-only.</div>' +
        "<h3>Cross-tenant token rules (the multi-tenant gotcha)</h3>" +
        "<p>Multi-tenant Blueprints (<code>signInAudience: AzureADMultipleOrgs</code>) enable agents that operate across partner tenants. The exchange has one rule teams repeatedly miss:</p>" +
        '<div class="callout danger"><div class="c-title">Get the federated-credential parameters right</div>In a cross-tenant exchange, target the correct (home) tenant and ensure the presented token matches the <strong>federated identity credential’s subject, audience, and issuer</strong>. Any mismatch → <a href="https://login.microsoftonline.com/error?code=700211"><code>AADSTS700211: No matching federated identity record found for presented assertion issuer</code></a>. A wrong-tenant parent token is a common cause but not the only one — check all three FIC fields, and use <code>/.default</code> in both steps.</div>' +
        "<h3>Cross-cloud inventory &amp; governance join</h3>" +
        "<p>An agent that touches four clouds must still appear as <strong>one governed entity</strong>. Anchor everything to the Entra Agent ID and join outward:</p>" +
        "<ul>" +
        "<li><strong>AWS</strong>: the IAM OIDC trust policy references the agent’s Entra subject — join CloudTrail <code>AssumeRoleWithWebIdentity</code> events back to the Agent ID.</li>" +
        "<li><strong>GCP</strong>: the WIF provider maps the Entra subject to a principal — correlate Cloud Audit Logs to the same Agent ID.</li>" +
        "<li><strong>On-prem</strong>: federation/app-proxy logs carry the agent principal — feed them to the same SIEM table.</li>" +
        "<li><strong>Unified view</strong>: your Module 02 inventory becomes the spine; each cloud contributes ‘where this agent has reach’ so reviews (Module 05) and revocation see the full footprint.</li>" +
        "</ul>" +
        '<div class="callout warn"><div class="c-title">Revocation must be cross-cloud too</div>Disabling the Entra Agent ID stops new token exchanges, but already-issued STS/WIF tokens live until they expire (typically minutes to an hour). For true containment, disable in Entra <em>and</em> invalidate/deny on the target cloud (e.g., AWS role session revocation, GCP SA disable) for high-severity incidents.</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/configure-third-party-agents">Configure third-party agents</a> — the supported cross-platform integration pattern.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/agent-users">Agent user accounts</a> — the M365 user-object path for agents.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/workload-id/workload-identity-federation">Entra workload identity federation</a>, <a href="https://docs.aws.amazon.com/STS/latest/APIReference/API_AssumeRoleWithWebIdentity.html">AWS AssumeRoleWithWebIdentity</a>, <a href="https://cloud.google.com/iam/docs/workload-identity-federation">GCP Workload Identity Federation</a> — the underlying federation mechanisms.</li>' +
        '<li><a href="https://login.microsoftonline.com/error?code=700211">AADSTS700211</a> — federated-credential mismatch reference.</li>' +
        '</ul>',
      recap: [
        "Use <strong>federation, not per-cloud secrets</strong>: one Entra Agent ID is the root of attribution; each cloud trusts short-lived exchanged tokens.",
        "Estate map — <strong>M365</strong>: Graph perms + OBO; <strong>Azure</strong>: resource-scoped RBAC; <strong>AWS</strong>: OIDC → <code>AssumeRoleWithWebIdentity</code>; <strong>GCP</strong>: Workload Identity Federation; <strong>on-prem</strong>: SAML/Kerberos bridges.",
        "Govern on <strong>both ends</strong>: Entra issues the token; the target cloud’s own boundary (permission boundary, attribute conditions, scoped RBAC) constrains reach there.",
        "Cross-tenant <strong>step 1 must target the Agent Identity’s home tenant</strong> or you get <code>AADSTS700211</code>; use <code>/.default</code> in both steps.",
        "Build a <strong>cross-cloud inventory join</strong> anchored on the Entra Agent ID so a cloud-hopping agent is one governed entity in reviews and revocation.",
        "Revocation is cross-cloud: disabling in Entra stops new exchanges, but invalidate already-issued STS/WIF sessions on the target cloud for true containment."
      ],
      quiz: [
        {
          q: "What is the recommended way for one Entra Agent ID to access AWS and GCP?",
          options: ["Create a static IAM user and a GCP service-account key per agent", "Use workload identity federation — OIDC to AWS STS and GCP Workload Identity Federation — so no long-lived secret crosses the boundary", "Share the Blueprint client secret with both clouds", "Use the user's personal credentials"],
          answer: 1,
          explanation: "Federation exchanges short-lived tokens and stores no standing secret in the far cloud, preserving one root of attribution in Entra."
        },
        {
          q: "In a cross-tenant token exchange, which tenant must step 1 (the parent token) target?",
          options: ["The Blueprint's tenant", "Any Microsoft tenant", "The Agent Identity's home tenant", "The resource cloud's tenant"],
          answer: 2,
          explanation: "Step 1 must target the Agent Identity's home tenant; targeting the wrong tenant yields AADSTS700211. Use /.default in both steps."
        },
        {
          q: "After federation gets an agent into AWS, what keeps it least-privileged there?",
          options: ["Nothing — the Entra grant is sufficient", "The AWS IAM role trust policy plus a permission boundary scoping what the assumed role can do", "The agent's display name", "The Blueprint credential type"],
          answer: 1,
          explanation: "Govern on both ends: Entra issues the token, but AWS's own role scope and permission boundary constrain what it unlocks."
        },
        {
          q: "Why is disabling the Entra Agent ID alone sometimes insufficient for incident containment across clouds?",
          options: ["It is always sufficient", "Already-issued STS/WIF tokens remain valid until they expire, so you must also invalidate sessions on the target cloud", "Entra cannot disable agents", "Disabling deletes the Blueprint"],
          answer: 1,
          explanation: "Disabling stops new exchanges, but short-lived tokens already minted live until expiry. High-severity containment also revokes on the target cloud."
        }
      ]
    },

    /* ===================== MODULE 08 ===================== */
    {
      id: "08",
      number: "08",
      track: "Lead",
      title: "Strategy: The Mission-Aligned Operating Model",
      tagline:
        "Tie every agent to a mission, define the operating model and RACI that keeps it that way, and use a maturity ladder to move the enterprise from ad-hoc to optimized agent identity governance.",
      duration: "30 min",
      audience: "Identity leaders, CISO org, enterprise architects",
      gain: [
        "A definition of <strong>mission alignment</strong> for agents and a practical way to enforce ‘no agent without a mission’ at scale.",
        "An <strong>operating model and RACI</strong> spanning platform, security, sponsors and GRC so accountability is unambiguous.",
        "A <strong>five-stage maturity model</strong> to honestly assess where the enterprise is and what the next concrete step is.",
        "A <strong>board-ready narrative and metrics</strong> that frame agent identity as strategic risk reduction, not a tooling line item."
      ],
      execSummary:
        "<p>The previous seven modules build capability; this one builds <strong>durability</strong>. Tools and detections decay without an operating model that assigns accountability and a strategy that ties every agent to the mission it serves. <strong>Mission alignment</strong> is the organizing principle: every agent exists to advance a named business outcome, owned by a named sponsor, with a scope that maps to that outcome — and nothing more.</p>" +
        "<p>Operationalizing this needs three things: a clear <strong>RACI</strong> so platform, security, sponsors and GRC each know their lane; a <strong>maturity model</strong> so leadership can see the trajectory and fund the next step; and a <strong>metrics narrative</strong> that translates agent hygiene into the language of enterprise risk.</p>" +
        "<p>The executive message: <strong>govern agents as a portfolio aligned to mission, not as a pile of service principals.</strong> That reframing is what gets sustained funding and turns the prior seven modules from a project into a program.</p>",
      deepDive:
        "<h3>1 — Mission alignment as the organizing principle</h3>" +
        "<p>An agent is mission-aligned when four things are true and verifiable:</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Test</th><th>Verifiable artifact</th></tr></thead><tbody>' +
        "<tr><td>It serves a <strong>named business mission</strong></td><td>Mission tag on the agent / register entry</td></tr>" +
        "<tr><td>It has an <strong>accountable sponsor</strong></td><td>Sponsor link resolves to an enabled owner</td></tr>" +
        "<tr><td>Its <strong>scope maps to the mission</strong></td><td>Granted permissions justified against purpose</td></tr>" +
        "<tr><td>It is <strong>still needed</strong></td><td>Recent access-review attestation</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout tip"><div class="c-title">Operationalize ‘no agent without a mission’</div>Enforce the mission tag at intake (Module 04) as a hard gate, surface untagged agents as a top finding in detection (Module 03), and make ‘mission still valid?’ the first question of every access review (Module 05). Strategy is just the prior modules wired to a single principle.</div>' +
        "<h3>2 — Operating model &amp; RACI</h3>" +
        "<p>The RACI below is a starting template to adapt to your own org structure and naming — not a prescriptive Microsoft standard.</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Activity</th><th>Platform</th><th>Security/IAM</th><th>Sponsor</th><th>GRC</th></tr></thead><tbody>' +
        "<tr><td>Provisioning pipeline &amp; guardrails</td><td><strong>R/A</strong></td><td>C</td><td>I</td><td>C</td></tr>" +
        "<tr><td>Inventory &amp; detection</td><td>C</td><td><strong>R/A</strong></td><td>I</td><td>C</td></tr>" +
        "<tr><td>Access reviews</td><td>I</td><td>C</td><td><strong>R</strong></td><td><strong>A</strong></td></tr>" +
        "<tr><td>Credential &amp; permission hygiene</td><td><strong>R</strong></td><td><strong>A</strong></td><td>C</td><td>I</td></tr>" +
        "<tr><td>Mission justification</td><td>I</td><td>C</td><td><strong>R/A</strong></td><td>C</td></tr>" +
        "<tr><td>Incident revocation</td><td>C</td><td><strong>R/A</strong></td><td>I</td><td>I</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout info"><div class="c-title">The sponsor is the keystone role</div>Most failures (orphaned, over-scoped, stale agents) are accountability failures. A named, accountable sponsor on every agent — and a manager who inherits when they leave — is the single highest-leverage control in the whole program.</div>' +
        "<h3>3 — The agent identity maturity model</h3>" +
        "<p><strong>This five-stage ladder is an illustrative framework for this program, not an official Microsoft or analyst maturity model</strong> — use it to locate your next concrete step, not as a certified benchmark.</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Stage</th><th>State</th><th>Hallmark</th><th>Next step</th></tr></thead><tbody>' +
        "<tr><td><strong>1 · Ad-hoc</strong></td><td>Agents share apps/user tokens; no inventory</td><td>Can’t answer ‘what agents exist?’</td><td>Adopt Agent ID; build inventory (M02)</td></tr>" +
        "<tr><td><strong>2 · Visible</strong></td><td>Complete inventory; basic detection</td><td>Knows the population &amp; the unknowns</td><td>Stand up detection &amp; scoring (M03)</td></tr>" +
        "<tr><td><strong>3 · Governed</strong></td><td>Lifecycle pipeline; access reviews; CA</td><td>Agents born governed; reviewed regularly</td><td>Add hygiene SLAs (M06) &amp; policy (M05)</td></tr>" +
        "<tr><td><strong>4 · Optimized</strong></td><td>FIC everywhere; right-sized; cross-cloud join</td><td>Near-zero secrets; least privilege by default</td><td>Automate remediation; close loops</td></tr>" +
        "<tr><td><strong>5 · Mission-aligned</strong></td><td>Every agent tied to mission &amp; sponsor; portfolio-managed</td><td>Agents governed as a strategic portfolio</td><td>Continuous improvement; board reporting</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout warn"><div class="c-title">Assess honestly, advance one stage at a time</div>Most large enterprises starting agents today are Stage 1–2. The value isn’t the label — it’s naming the single next concrete step and funding it. Skipping stages (e.g., policy before inventory) produces controls with nothing to act on.</div>' +
        "<h3>4 — The board-ready narrative &amp; metrics</h3>" +
        "<p>Translate the program into enterprise-risk language leadership funds:</p>" +
        '<div class="tbl-wrap"><table><thead><tr><th>Board question</th><th>Metric that answers it</th></tr></thead><tbody>' +
        "<tr><td>Do we know all our agents?</td><td>Inventory completeness; unknown/shadow count (→0)</td></tr>" +
        "<tr><td>Could one compromised agent run wild?</td><td>% agents least-privileged; high-risk-grant count; standing prod secrets (→0)</td></tr>" +
        "<tr><td>Is every agent owned &amp; needed?</td><td>% with valid sponsor; % mission-tagged; orphaned/dormant counts</td></tr>" +
        "<tr><td>Can we contain an incident fast?</td><td>Mean time to disable/revoke (cross-cloud)</td></tr>" +
        "<tr><td>Are we improving?</td><td>Maturity stage trend over time</td></tr>" +
        "</tbody></table></div>" +
        '<div class="callout tip"><div class="c-title">Frame it as risk reduction, not tooling</div>A line like ‘we reduced unattributable autonomous actors from 4,000 to near-zero and cut standing production secrets by 95%’ wins funding (these are <em>illustrative</em> figures — substitute your own measured baseline). ‘We deployed Agent ID’ does not. Lead with the risk delta; the platform is the means.</div>' +
        "<h3>Bringing the program together</h3>" +
        '<div class="diagram">M01 Foundations  → the object model everything rests on\nM02 Identify     → the inventory spine (expected vs discovered)\nM03 Detect       → ranked risk queue from the inventory\nM04 Manage       → born-governed lifecycle, least privilege at birth\nM05 Govern       → reviews, RBAC, CA, preventive policy\nM06 Hygiene      → measured decay control, FIC, right-sizing\nM07 Multi-cloud  → one identity, every estate, joined inventory\nM08 Strategy     → mission alignment, RACI, maturity, board metrics</div>' +
        '<h3>Sources &amp; further reading</h3><ul>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/agent-id/security-for-ai-overview">Security for AI overview</a> — agent sprawl, sponsorship, and governance-at-scale rationale.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/entra/id-governance/agent-id-governance-overview">Identity governance for agents</a> — the lifecycle and ownership model this strategy operationalizes.</li>' +
        '<li><a href="https://learn.microsoft.com/en-us/security/zero-trust/">Zero Trust guidance</a> and <a href="https://learn.microsoft.com/en-us/azure/well-architected/security/">Azure Well-Architected security</a> — frameworks to map agent controls into board reporting.</li>' +
        '</ul>',
      recap: [
        "<strong>Mission alignment</strong> = named mission + accountable sponsor + scope that maps to mission + still needed; enforce ‘no agent without a mission’ as a hard intake gate.",
        "An explicit <strong>RACI</strong> across platform, security, sponsor and GRC removes the accountability gaps behind most agent failures.",
        "The <strong>sponsor is the keystone</strong> role — named, accountable, with managerial inheritance on departure.",
        "Use the <strong>five-stage maturity model</strong> (Ad-hoc → Visible → Governed → Optimized → Mission-aligned) to assess honestly and advance one funded step at a time.",
        "Report in <strong>enterprise-risk language</strong>: inventory completeness, least-privilege %, sponsor/mission coverage, mean-time-to-revoke, and maturity trend.",
        "Strategy is the prior seven modules <strong>wired to one principle</strong> — agents governed as a mission-aligned portfolio, not a pile of service principals."
      ],
      quiz: [
        {
          q: "Which set of conditions defines a mission-aligned agent?",
          options: ["It has a clever name and runs in production", "Named mission + accountable sponsor + scope mapped to mission + still needed (attested)", "It uses federated credentials", "It exists in more than one cloud"],
          answer: 1,
          explanation: "Mission alignment is the four verifiable tests: named mission, accountable sponsor, mission-mapped scope, and current need."
        },
        {
          q: "Why is the sponsor described as the keystone role in the operating model?",
          options: ["Sponsors write the code", "Most agent failures (orphaned, over-scoped, stale) are accountability failures a named, accountable sponsor prevents", "Sponsors pay for licensing", "Sponsors run the SOC"],
          answer: 1,
          explanation: "A named, accountable sponsor — with managerial inheritance on departure — is the highest-leverage control against the most common failure modes."
        },
        {
          q: "An enterprise has a complete inventory and basic detection but no lifecycle pipeline or access reviews. Which maturity stage is it, and what is the next step?",
          options: ["Stage 4 Optimized; automate remediation", "Stage 2 Visible; stand up governed lifecycle and access reviews (Stage 3)", "Stage 5 Mission-aligned; board reporting", "Stage 1 Ad-hoc; build an inventory"],
          answer: 1,
          explanation: "Inventory + detection without lifecycle/reviews is Stage 2 (Visible). The next funded step is Stage 3 (Governed)."
        },
        {
          q: "Which framing best wins sustained board funding for the program?",
          options: ["'We deployed Microsoft Entra Agent ID'", "'We reduced unattributable autonomous actors to near-zero and cut standing production secrets by 95%'", "'We created many service principals'", "'We bought new tooling'"],
          answer: 1,
          explanation: "Lead with the risk delta in enterprise terms. The platform is the means; the measurable risk reduction is what leadership funds."
        }
      ]
    }
  ]
};
