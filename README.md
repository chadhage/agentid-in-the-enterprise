# Entra Agent ID Academy

> The definitive, modular enterprise field guide for **identifying, detecting unwanted, managing, governing, performing hygiene on, and strategically aligning Microsoft Entra Agent IDs** across M365, Azure, AWS, GCP and on-premises — at 100K+ user scale.

Built for identity SMEs and platform teams. Eight self-contained **30-minute modules**, each taking participants from executive context (**L200**) to hands-on depth (**L400**), proving coverage with a recap and an interactive **knowledge check**.

---

## What's in the box

| Deliverable | Path | Format |
| --- | --- | --- |
| Interactive microsite | [index.html](index.html) | HTML + CSS + JS |
| Theme & layout | [assets/site.css](assets/site.css) | CSS (Clawpilot light/dark) |
| App engine (router, quiz, progress) | [assets/site.js](assets/site.js) | JavaScript |
| Module content (single source of truth) | [assets/content.js](assets/content.js) | JavaScript data |
| Per-module Markdown | [content/](content/) | Markdown |
| Combined PDF-ready program | [content/00-complete-program.md](content/00-complete-program.md) | Markdown → PDF |
| Markdown generator | [tools/generate-markdown.js](tools/generate-markdown.js) | Node script |
| PDF builder | [tools/build-pdf.js](tools/build-pdf.js) | Node script |

Every module follows the required pedagogy:

1. **What You Will Gain** — the value proposition up front.
2. **L200 · Executive Summary** — exec-level framing.
3. **L400 · SME Deep Dive** — hands-on best practice, code, scenarios.
4. **Proof of Coverage — Recap** — every claim restated for retention.
5. **Knowledge Check** — graded questions (pass mark 70%) that prove exposure.

---

## The curriculum

| # | Module | Track | Focus |
| --- | --- | --- | --- |
| 01 | Foundations: The Agent Identity Object Model | Orient | Blueprint → BlueprintPrincipal → Agent Identity |
| 02 | Identify: Building a Complete Agent ID Inventory | Discover | Enumeration, enrichment, reconciliation |
| 03 | Spot the Unwanted: Rogue, Orphaned & Over-Privileged | Detect | Signatures, risk scoring, false-positive control |
| 04 | Manage: Lifecycle from Provisioning to Decommission | Operate | Born-governed lifecycle, runtime exchange |
| 05 | Govern: Access Reviews, RBAC, Conditional Access & Policy | Control | Reviews, scoping, CA, preventive guardrails |
| 06 | Hygiene: Credentials, Least Privilege & Stale Cleanup | Maintain | FIC migration, right-sizing, retirement, KPIs |
| 07 | Multi-Cloud & Hybrid: M365, Azure, AWS, GCP, On-Prem | Scale | Federation, cross-cloud inventory & revocation |
| 08 | Strategy: The Mission-Aligned Operating Model | Lead | Mission alignment, RACI, maturity, board metrics |

---

## Run the microsite

**Option A — open directly.** Double-click `index.html`. Everything (content, theme, quiz, progress) works offline from `file://` because the content is bundled in `assets/content.js`. Quiz scores and completion persist in the browser's local storage.

**Option B — local web server** (recommended for a clean URL and shared delivery):

```powershell
# from the agent-id-academy folder
python -m http.server 8080
# then browse to http://localhost:8080
```

Features:

- Light/dark theme (auto-detects OS preference, toggle in the top bar).
- Sidebar navigation with live **progress tracking** across the eight modules.
- Interactive knowledge checks with instant feedback and a pass/retry score badge.
- **Print / PDF** button on every page for a clean handout.

---

## Generate / regenerate the Markdown

The Markdown files are generated from `assets/content.js`, so the microsite and the docs never drift. After editing content:

```powershell
# from the agent-id-academy folder
node tools/generate-markdown.js
```

This rewrites every file in `content/` plus the combined `00-complete-program.md`.

---

## Produce PDFs

**Quickest (no dependencies):** open any module in the microsite and click **⎙ Print / PDF**, or use the browser's *Print → Save as PDF*. The print stylesheet hides navigation and lays the content out for paper.

**Automated, repeatable PDFs** from the combined Markdown:

```powershell
# from the agent-id-academy folder
node tools/build-pdf.js
```

The script tries, in order: a local `md-to-pdf`/`puppeteer` toolchain, then falls back to writing a print-ready `content/00-complete-program.html` you can open and *Save as PDF*. See [tools/build-pdf.js](tools/build-pdf.js) for details and install hints.

---

## Delivering the program

- **Single 4-hour workshop:** run all eight modules back-to-back (8 × 30 min) with short breaks.
- **Modular drip:** deliver one module per week; each is fully standalone.
- **Role-based tracks:** Execs → Modules 01, 05, 08 (L200 emphasis). Engineers → 01–04, 06, 07 (L400 emphasis). Leaders/GRC → 05, 06, 08.
- **Certification:** require a 70%+ score on each module's knowledge check; the score badge and local progress provide self-attestation. For formal attestation, collect the answer keys in `content/*.md` (`<details>` blocks).

---

## Technical accuracy & scope

Content is grounded in the Microsoft Entra Agent ID object model: a **Blueprint** (application) holds credentials; a **BlueprintPrincipal** (service principal) must be created explicitly; each **Agent Identity** (service-principal-only) is one per agent instance, carries per-instance permissions, and requires a **sponsor**. At runtime, autonomous agents use the **OAuth 2.0 client-credentials flow** and assistive agents use delegated/OBO; the per-instance `fmi_path` exchange that mints a distinct `sub` is an Entra Agent ID **SDK implementation detail** (e.g. `Microsoft.Identity.Web.AgentIdentities`), not a documented protocol. Multi-cloud reach uses workload identity federation (AWS STS / GCP WIF) and SAML/Kerberos bridges on-prem.

> **Preview & accuracy.** Agent ID is an evolving preview: object names, Microsoft Graph shapes, AADSTS error codes, and licensing change frequently. Every L400 deep-dive now ends with a **Sources & further reading** section linking to the authoritative Microsoft Learn (and STS error) pages — validate exact request shapes and error meanings against those before automating in production.
>
> **Note on AADSTS codes.** Per the live STS error service, `AADSTS82001` is a *permission* error ("agentic application is not permitted to request app-only tokens for resource"), **not** a grant-type error — verify each code at `login.microsoftonline.com/error`.
>
> **Illustrative figures.** Risk weights, dormancy/KPI thresholds, propagation timings, the RACI, the maturity model, and example metrics (e.g. "4,000 agents", "95%") are *illustrative starting points*, not Microsoft-published benchmarks — calibrate to your environment.

---

## Maintainer notes

- **Single source of truth:** `assets/content.js`. Edit there, then run the generator.
- **No build step** for the microsite — plain HTML/CSS/JS, framework-free, offline-capable.
- **Theme:** Clawpilot variables only (`var(--cp-*)`); no hardcoded colors.
