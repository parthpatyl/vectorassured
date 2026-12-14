# VectorAssured — Company & Product Intelligence Report

## 1. Executive Understanding: What VectorAssured Is and Does

**VectorAssured** (`https://www.vectorassured.com/`) is an **engineering assurance platform** built for aerospace, unmanned aerial, robotics, and defense hardware organizations where component revisions or part substitutions carry structural, thermal, dynamic, or safety risk. Its core thesis is summarized in a single contrast: **"Your PLM records who approved a change. Nobody models what it risks."**

Conventional Product Lifecycle Management (PLM) systems route engineering change requests, maintain flat Bill of Materials (BOM) "where-used" lists, and log approval signatures. However, verifying whether a modified part survives its operating loads, destabilizes adjacent subsystems, shifts center of gravity, or raises failure probability still happens manually in spreadsheets and email.

VectorAssured addresses this operational gap as a **read-only analytical and evidentiary layer positioned on top of a customer's existing PLM**:
1. It ingests assembly structures, BOMs, CAD relationships, and component datasheets from the existing PLM or exported engineering files without modifying PLM records.
2. It traces how a proposed part change propagates across mechanical load paths and physical interfaces.
3. It executes automated physical rule checks and stress–strength failure probability models linked back to source engineering data.
4. It presents plain-language risk evidence to designated human approvers, requires password re-entry for electronic sign-off, and freezes the complete evidence bundle at release.

The company is currently in an early pilot stage (**"pilots open"** for **"a small number of hardware teams in 2027"**), onboarding organizations through a **12-week pilot programme** led directly by its founders (`founders@vectorassured.com`).

---

## 2. The Engineering Change Problem & PLM Gap

In regulated hardware programs, engineering change workflows govern safety, airworthiness, and fleet reliability, yet typical PLM software tracks administrative state rather than physical safety. VectorAssured defines five structural differences between standard PLM change workflows and its assurance layer:

| Evaluation Dimension | Typical PLM Workflow | With VectorAssured |
| --- | --- | --- |
| **Impact Scope** | Flat BOM where-used list | Where-used hierarchy combined with CAD interface and load-path relationships |
| **Physical Safety Verification** | Checked manually outside the PLM in spreadsheets and email | Automated physical rule checks against loads, clearances, frequencies, and thermal limits |
| **Failure Risk Quantification** | Qualitative engineering judgment | Modelled failure probability via stress–strength interference |
| **Release Gate Criteria** | Missing approval signatures only | Failed physical checks as well as missing approvals |
| **PLM Compatibility** | Locked to a single vendor's native workflow | Any PLM via live connector or BOM, document, and CAD file imports |

By catching downstream subsystem coupling prior to release, the platform aims to prevent late-stage hardware escapes that **"can cost ten times more at every later stage."**

---

## 3. Product Intelligence: Mechanics, AI Boundaries & Governance

### 3.1 Read-Only PLM Boundary
VectorAssured does not replace a company's PLM. Ingestion operates read-only via live connectors (for a growing, unnamed list of PLM platforms) or structured file imports covering BOMs, engineering documents, and CAD exports. The platform guarantees **"Nothing in your PLM is changed"** and **"Your PLM stays the system of record."**

### 3.2 Separation of AI Datasheet Parsing from Deterministic Verification
To satisfy engineering review standards in safety-critical industries, VectorAssured isolates probabilistic AI extraction from deterministic engineering evaluation across three tiers:
- **AI Extraction & Drafting Layer:** Parses supplier datasheets and engineering notes to draft change descriptions and extract component ratings. Customers can use VectorAssured's **"hosted Claude connection"** or deploy their **"own self-hosted model so nothing leaves your network."**
- **Deterministic Rules & Stress–Strength Model:** Evaluates physical engineering rules (static yield, fatigue margin, modal frequency separation, bearing crush stress, thermal limits, clearance, center of gravity) and load-versus-capacity interference. Every calculated value links back to its underlying source document or PLM field, and **"the model shows its working."**
- **Exclusive Human Release Authority:** The AI cannot approve or release an engineering change on its own. A named human reviewer inspects plain-language evidence and executes every sign-off.

### 3.3 Auditability, E-Signatures & Record Freeze
Every change, approval signature, and deletion is logged with actor identity and timestamp (**"who and when"**). Each release approval forces **signer password re-entry** and freezes the associated risk reports at the moment of signing, establishing an immutable review record.

---

## 4. Engineering Change Modelling Walkthrough & Flight-Hardware Scenarios

To illustrate cross-subsystem risk propagation, VectorAssured publishes a simulated **10-part-number unmanned aerial vehicle (quadcopter) assembly** (`DR-2210-MB` motor mount bracket ×4, `MT-2807-1300KV` brushless motor ×4, `DR-2210-AR` carbon arm tube ×4, `PR-7040-CF` propeller ×4, `GB-3AX-4K` camera gimbal, `FC-H7-IMU` flight controller, `DR-2210-FP` centre frame plate, `BT-6S-5200` battery pack, `DR-2210-CN` canopy, and `DR-2210-LG` landing gear; `27` total parts and `40` baseline checks).

### 4.1 Six-Stage Assurance Workflow
1. **Assembly Ingestion:** Loads every part, part number, and mechanical/electrical interface from PLM.
2. **Baseline Physical Audit:** Evaluates each component against structural loads, clearances, natural frequencies, and thermal ratings (`40 / 40` baseline checks passing).
3. **Baseline Risk Scoring:** Confirms pre-change assembly health across the low-risk band (`Low 22`).
4. **Change Definition:** Applies a proposed part or material revision (`CR-0042`–`CR-0045`) and immediately re-scores the modified component.
5. **Load-Path & Interface Propagation:** Traces physical coupling across downstream subsystems (`stiffness`, `clamp load`, `clearance`, `vibration`, `mass · CG`, `thrust margin`, `torque`, `flight time`, `ground clearance`), scoring each reached part on a `1–5` Likelihood × Severity scale (`0–100` composite score: `High >= 60`, `Medium >= 30`, `Low > 0`).
6. **Pre-Release Check Generation & Verdict:** Surfaces failing and warning checks alongside stress–strength interference probability (`beta = (capacity_mean - demand_mean) / hypot(demand_sd, capacity_sd)` and `P(failure) = Phi(-beta)`) and a release verdict.

### 4.2 Illustrative Flight-Hardware Change Scenarios (`CR-0042`–`CR-0045`)

| Change ID | Proposed Modification | Reached Subsystems & Coupling Paths | Critical Engineering Finding / Limit | Release Verdict |
| --- | --- | --- | --- | --- |
| **`CR-0042`** | Motor mount bracket: `6061-T6 → 7075-T6`, wall `3.0 → 2.2 mm` | `6` subsystems: motor (stiffness), arm (clamp load, bolt torque `2.0 → 1.6 N·m`, work instruction `WI-114`), props (clearance), frame (CG `+1.8 mm`), flight controller & gimbal (vibration `+12%`) | Fatigue margin falls to `1.38` vs. `1.50` required (`180 Hz`); `P(failure)` rises `~12×` (`6.91 × 10⁻⁴` to `8.51 × 10⁻³`); `+$1.50`/bracket, `−72 g`/vehicle | **Hold · High risk** |
| **`CR-0043`** | Battery pack: `5200 → 6000 mAh`, new cell supplier (`+110 g`, `+6 mm`) | `6` subsystems: frame (tray length `+6 mm`), motor (thrust-to-weight `2.4 → 2.2`, hover throttle `48%` vs. `45%` target), landing gear (`+9%` skid stress), flight controller (failsafe), canopy (clearance `3 mm`), gimbal (CG `+4 mm`) | Frame tray requires `+6 mm` CAD revision; low-battery failsafe recalibration and incoming cell inspection plan needed; `+$9`/pack | **Proceed with conditions** |
| **`CR-0044`** | Propeller: `7040 → 7050` higher pitch | `6` subsystems: motor (torque), battery (`+14%` peak current, `−6%` flight time), mount & arm (thrust load), flight controller (PID tune), frame (blade-pass resonance) | Motor winding reaches `138 °C` at full throttle vs. `150 °C` limit (`P(failure)` rises from `3.87 × 10⁻⁵` to `8.15 × 10⁻²`); requires motor upgrade (`+$14`/motor) or keeping `7040` | **Hold · High risk** |
| **`CR-0045`** | Camera gimbal: `4K → 6K` payload (`+60 g`, `+4 mm` height) | `5` subsystems: frame (CG `+6 mm`), landing gear (ground clearance), battery (`−3%` flight time), motor (thrust-to-weight `2.35`), flight controller (pitch response) | Ground clearance under camera drops to `8 mm` vs. `10 mm` required; requires `LG-15` longer skids (`+$6`/vehicle) plus `+$120`/unit camera cost | **Proceed with conditions** |

These scenarios demonstrate multi-physics and operational awareness spanning structural fatigue, modal frequency separation, thermal derating, center-of-gravity budgets, flight-control tuning, shop-floor work instructions, supplier qualification, and unit BOM cost.

---

## 5. Aerospace & Regulated Target Market, Security & Pilot Model

### 5.1 Target Hardware Verticals
VectorAssured positions its platform for **"hardware where a wrong part is not an option"** across four sectors:
- **Space:** Flight hardware operating with narrow structural and thermal margins where formal design reviews require traceable evidence.
- **Drones:** Rapid iteration cycles with frequent component substitutions across deployed fleets.
- **Robotics:** Deep, multi-disciplinary BOMs spanning mechanical structures, electronics, and actuators with tightly coupled dependencies.
- **Defense tech:** Programs requiring traceable e-signed decisions, on-premise deployment, and AI execution inside isolated corporate networks.

### 5.2 Security & Deployment Controls
To meet defense and aerospace IT governance expectations, VectorAssured specifies six architectural controls:
- **Single-Tenant Isolation:** Dedicated installation per customer, never shared across tenants.
- **Cloud or On-Premise Parity:** Identical software package deployed in a dedicated cloud account or on customer-managed servers.
- **Selectable AI Hosting:** Hosted Claude integration or customer self-hosted model execution so proprietary CAD and BOM records stay inside the customer's network.
- **Full Audit Trail:** Immutable log of every change, approval signature, and deletion with user identity and timestamp.
- **Re-Authenticated E-Signatures:** Mandatory password re-entry on each approval, freezing the evidence report set at sign-off.
- **Enterprise SSO:** **Microsoft Entra ID** and **Okta** configured as part of pilot onboarding.

### 5.3 Pilot Programme & Commercial Intake
VectorAssured engages teams through a **12-week pilot programme** targeting **"a small number of hardware teams in 2027"**. Pilot scope includes setup on the customer's PLM or file exports, cloud or on-premise installation, training for engineers and approvers, and explicit efficiency measurement (**"Hours saved, measured per change"**). Prospective teams initiate qualification via `founders@vectorassured.com` with four intake parameters: `Company`, `Industry`, `PLM in use`, and `Engineering changes per year (approx.)`.

---

## 6. Strategic Assessment & Undisclosed Specifications

### 6.1 Core Positioning Strengths
- **Non-Disruptive PLM Overlay:** Positioning above existing PLMs avoids multi-year PLM replacement risk while capturing engineering-review hours currently lost to spreadsheets.
- **Deterministic Engineering Credibility:** Keeping AI bounded to document extraction/drafting while exposing source-linked equations and requiring human sign-off matches aerospace and defense review culture.

### 6.2 Undisclosed Commercial, Technical & Compliance Specifications
Publicly published company materials omit seven operational and compliance details required for enterprise or aerospace procurement due diligence:

1. **Pricing & Commercial Structure:** No pilot fee, seat/change-volume licensing model, or annual contract pricing is disclosed.
2. **Named PLM Connectors:** Mentions **"live connectors for a growing list of systems"** without identifying supported PLM vendors (such as Windchill, Teamcenter, Arena, Aras, Duro, or SolidWorks PDM).
3. **Supported CAD & Document Formats:** Refers broadly to **"bills of materials, documents and CAD exports"** without listing supported schemas or formats (STEP, IGES, Parasolid, native CAD assemblies, PDF, CSV/XLSX).
4. **External Solver Integration:** Does not specify whether production rule checks invoke external FEA/CFD solvers or rely exclusively on analytical engineering rules and datasheet extraction.
5. **Formal Aerospace & Security Certifications:** Targets Space and Defense tech without disclosing SOC 2, ISO 27001, ITAR/EAR, FedRAMP, or AS9100 certification status.
6. **Corporate Identity & Flight Heritage:** Discloses no legal entity name, corporate jurisdiction, founder backgrounds, team size, funding status, named customers, or flight-proven case studies.
7. **Legal & Governance Policies:** Publishes no Privacy Policy, Terms of Service, or Security Whitepaper.
