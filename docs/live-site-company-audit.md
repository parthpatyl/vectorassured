# VectorAssured — Live Website Company & Product Intelligence Audit

## 1. Executive Summary

**VectorAssured** operates as an **"Engineering assurance platform"** (`https://www.vectorassured.com/`, live asset timestamp `2026-12-08`, hosted on Vercel) designed for regulated hardware engineering organizations. The platform functions as a read-only analytical and evidentiary layer positioned above a customer's existing Product Lifecycle Management (PLM) system, evaluating proposed engineering changes prior to production release.

Across its published materials, VectorAssured states four primary operational capabilities:
1. Ingests assembly structures, bills of materials (BOMs), CAD relationships, and component datasheets from an existing PLM or exported files without mutating PLM records.
2. Decomposes proposed part substitutions across downstream load paths and physical interfaces.
3. Executes automated physical rule checks and stress–strength failure probability modelling using customer operating data and datasheet parameters.
4. Presents plain-language risk evidence to designated human approvers and freezes an e-signed audit bundle upon password re-authentication.

The live site states **"pilots open"** for **"a small number of hardware teams in 2027"** under a **12-week pilot programme**, directing all commercial inquiries to `founders@vectorassured.com`.

---

## 2. Identified Market Gap

In **"The gap"** section, VectorAssured contrasts its platform against conventional PLM change-control workflows:

- **Capabilities Attributed to Conventional PLMs:** Routing change requests, maintaining BOM "where-used" lists, and recording approval signatures (**"records who approved a change"**).
- **Deficiencies Cited in Conventional PLMs:** Absence of automated verification for structural, thermal, clearance, or vibration survival; lack of cross-subsystem propagation analysis; and no quantitative failure-probability modelling.
- **Operational Status Quo Claimed:** Hardware teams evaluate load margins, downstream part interactions, and cost impacts manually **"in spreadsheets and email,"** exposing programs to late-stage defects that **"can cost ten times more at every later stage."**

---

## 3. Product Architecture & Four-Stage Workflow

Based on the **"How it works"**, **"Why VectorAssured"**, and **"Frequently asked"** sections, VectorAssured structures change assurance as a four-stage workflow:

| Stage | Stated Capability | Supporting Mechanism Quoted on Live Site |
| --- | --- | --- |
| **01. Connect your PLM** | Read-only system integration | Connects via **"a live connector, or an import of bills of materials, documents and CAD from any PLM."** Guarantees **"Nothing in your PLM is changed"** and **"Your PLM stays the system of record."** |
| **02. Describe the change** | Manual or AI-assisted drafting | Engineers **"Pick the part and its replacement, or let the AI draft the change from a note or a supplier datasheet."** |
| **03. Model the impact** | Interface tracing & risk quantification | Computes **"Where-used across products, physical rule checks, figures read from datasheets, and a risk score for every affected part."** Extends BOM where-used lists with **"CAD relationships"** and **"Modelled failure probability."** Every figure **"links back to its source, and the model shows its working."** |
| **04. Decide and sign** | Human review & frozen evidence record | Approvers inspect **"the evidence in plain words"** and sign electronically. **"Every approval asks for the signer's password again, and the reports are frozen at that moment."** Failed checks block release alongside missing approvals. |

### AI Governance Boundary
The FAQ (**"Can the AI make the decision on its own?"**) defines a strict boundary between automated drafting and human release authority. AI components parse supplier datasheets and draft change descriptions, whereas deterministic rule checks and risk models expose their underlying calculations. Final release authority remains exclusively human: **"a named person reviews the evidence and signs every approval."**

---

## 4. Target Market & Buyer Personas

VectorAssured targets **"hardware where a wrong part is not an option"** and **"regulated engineering teams,"** highlighting four primary verticals:

1. **Space** — Flight hardware operating under tight structural and thermal margins with mandatory review evidence.
2. **Drones** — Rapid development cycles involving frequent component substitutions across deployed fleets.
3. **Robotics** — Multi-disciplinary BOMs spanning mechanical structures, electronics, and actuators with cross-domain dependencies.
4. **Defense tech** — Programs requiring traceable e-signed decisions, on-premise hosting, and internal-network AI execution.

Based on site copy and the demo-request template, primary buyer and user stakeholders comprise release approvers and engineering leads (requiring plain-language risk evidence), design and reliability engineers (replacing spreadsheet-based impact checks), and IT, security, and PLM administrators (evaluating SSO, isolated deployment, and read-only PLM integrity).

---

## 5. Security, Deployment & Compliance Architecture

Under **"Security and deployment"**, VectorAssured specifies six architectural controls:

| Control Area | Stated Implementation |
| --- | --- |
| **Tenant Isolation** | **"Each customer gets its own installation, never shared with anyone else."** |
| **Hosting Options** | Identical software package deployed in a **dedicated cloud account** or **on-premise** on customer servers. |
| **AI Model Hosting** | Choice between VectorAssured's **"hosted Claude connection"** or a customer's **"own self-hosted model so nothing leaves your network."** |
| **Audit Logging** | Immutable record of every change, signature, and deletion capturing actor identity and timestamp (**"who and when"**). |
| **Electronic Signatures** | Mandatory **password re-entry** on each approval action, freezing the associated evidence reports at sign-off. |
| **Identity & SSO** | **Microsoft Entra ID** and **Okta** integration provisioned during the pilot programme. |

---

## 6. Commercial Model & Pilot Structure

- **Pilot Format:** A structured **12-week pilot programme** executed on live customer engineering changes (cohort intake stated as **"a small number of hardware teams in 2027"**).
- **Included Scope:** Configuration on customer PLM connectors or file exports, dedicated cloud or on-premise installation, engineer and approver training, and quantitative ROI tracking (**"Hours saved, measured per change"**).
- **Intake Channel:** No web form or self-serve sandbox exists; **"Request a demo"** triggers a `mailto:founders@vectorassured.com` template requesting `Company`, `Industry`, `PLM in use`, and `Engineering changes per year (approx.)`.

---

## 7. Stated Product Capabilities vs. Illustrative Simulation Data

The live page embeds an interactive Three.js and SVG **"Live model"** console (`#console`) alongside a **"Risk model"** summary (`#risk`). Audit consumers must distinguish general platform claims from the hardcoded quadcopter simulation defined in `/app.js`:

| Dimension | Stated Platform Capability | Hardcoded Client-Side Demo (`/app.js`) |
| --- | --- | --- |
| **Hardware Assembly** | Supports Space, Drones, Robotics, and Defense hardware | Simulated **10-part-number quadcopter assembly** (`DR-2210-*`, `MT-2807-1300KV`, `FC-H7-IMU`; counter animates to `27` parts and `40` checks) |
| **Change Requests** | Traces customer BOMs, CAD interfaces, and datasheets | Four fixed scenarios: `CR-0042` (Thinner motor mount), `CR-0043` (Bigger battery), `CR-0044` (Higher-pitch propeller), `CR-0045` (6K camera upgrade) |
| **Risk Scoring** | Scores affected parts across a Likelihood × Severity matrix | Illustrative formula `round(L*S*3 + (L+S)*2.5)` with `High >= 60`, `Medium >= 30`, `Low > 0` |
| **Failure Probability** | Models failure probability from customer load and strength data | Gaussian stress–strength interference (`Phi(-beta)`) over static mean/SD arrays (e.g., `CR-0042` fatigue margin `1.38 / 1.50`) |
| **Site Disclosure** | — | HTML explicitly notes: *"Illustrative example with simulated data. In a pilot, the model runs on your parts, your documents and your PLM."* |

---

## 8. Undisclosed Specifications & Verification Gaps

Endpoint probing confirms `https://www.vectorassured.com/` is a single-page site; `/robots.txt`, `/sitemap.xml`, `/llms.txt`, and standard informational routes (`/about`, `/pricing`, `/security`, `/docs`, `/privacy`, `/terms`, `/blog`, `/contact`, `/demo`, `/faq`, `/careers`) all return `404`. The following details remain undisclosed on the public site:

1. **Pricing & Licensing:** No pilot pricing (paid vs. complimentary), seat/usage model, or annual subscription tiers are published.
2. **Named PLM Integrations:** References **"live connectors for a growing list of systems"** without enumerating supported PLM vendors (such as Windchill, Teamcenter, Arena, Aras, Duro, or SolidWorks PDM).
3. **Supported CAD & Document Formats:** Mentions **"bills of materials, documents and CAD exports"** without specifying supported schemas or extensions (e.g., STEP, IGES, Parasolid, native CAD, PDF, CSV/XLSX).
4. **Physical Solver Architecture:** Does not specify whether automated checks invoke external FEA/CFD solvers or rely on analytical engineering equations and datasheet extraction.
5. **Regulatory & Security Certifications:** Claims suitability for Defense tech and regulated teams, yet publishes no SOC 2, ISO 27001, ITAR/EAR, FedRAMP, AS9100, or FDA 21 CFR Part 11 attestation.
6. **Corporate Entity & Track Record:** Discloses no legal entity name, corporate jurisdiction, founder identities, team headcount, funding history, named customers, or case studies.
7. **Legal Governance Documents:** Publishes no Privacy Policy, Terms of Service, or Security Whitepaper links.
