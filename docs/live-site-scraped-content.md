# VectorAssured Live Website — Raw Scraped Content Archive

- **Target Domain:** `https://www.vectorassured.com/`
- **Apex Redirect Check:** `https://vectorassured.com/` → `200 OK` (redirects to `https://www.vectorassured.com/`)
- **Scrape Timestamp:** `2026-12-14`
- **Hosting / HTTP Headers (Observed):**
  - `Server`: `Vercel`
  - `Content-Type`: `text/html; charset=utf-8`
  - `Last-Modified`: `Tue, 08 Dec 2026 03:22:02 GMT`
  - `Cache-Control`: `public, max-age=0, must-revalidate`

---

## 1. Site Architecture & Endpoint Crawl Results

`https://www.vectorassured.com/` is a single-page site backed by `/styles.css` (33,106 bytes) and `/app.js` (52,286 bytes, using Three.js `0.160.0` via `cdn.jsdelivr.net`).

| Path | HTTP Status | Notes |
| --- | --- | --- |
| `/` | `200` | Main HTML document (21,786 bytes) |
| `/app.js` | `200` | Client-side interactive console, demo dataset, and Three.js scene (52,286 bytes) |
| `/styles.css` | `200` | Site stylesheet (33,106 bytes) |
| `/assets/logo-light.png` | `200` | Light theme logo (`image/png`, 92,000 bytes) |
| `/assets/logo-dark.png` | `200` | Dark theme logo (`image/png`, 100,905 bytes) |
| `/favicon.svg` | `200` | SVG favicon (`image/svg+xml`, 303 bytes) |
| `/robots.txt` | `404` | Not present |
| `/sitemap.xml` | `404` | Not present |
| `/llms.txt` | `404` | Not present |
| `/about`, `/privacy`, `/terms`, `/security`, `/pricing`, `/docs`, `/blog`, `/contact`, `/demo`, `/faq`, `/careers` | `404` | None of these routes exist |

---

## 2. HTML Metadata (`https://www.vectorassured.com/`)

- **`<title>`:** `VectorAssured — Engineering change assurance`
- **`<meta name="description">`:** `VectorAssured breaks every engineering change down to its parts, models the risk it carries and gives approvers an e-signed record. On top of the PLM you already use.`
- **`og:title`:** `VectorAssured — Engineering change assurance`
- **`og:description`:** `See what a change touches, how much risk it carries and whether it is safe to release — before it ships.`
- **`og:type`:** `website`
- **`og:url`:** `https://vectorassured.com/`
- **`og:image`:** `https://vectorassured.com/assets/logo-light.png`
- **External Fonts:** Google Fonts (`Inter`, `JetBrains Mono`, `Manrope`)

---

## 3. Verbatim Page Content (HTML Sections)

### 3.1 Header Navigation
- **Brand:** `VectorAssured` (links to `/`)
- **Nav links:**
  - `Live model` (`#console`)
  - `Risk model` (`#risk`)
  - `How it works` (`#how`)
  - `Industries` (`#industries`)
- **Controls:** Theme toggle (`Switch to dark mode` / `Switch to light mode`)
- **Primary CTA:** `Request a demo` (`#pilot`)

### 3.2 Hero Section
- **Badge:** `Engineering assurance platform · pilots open`
- **Headline (`<h1>`):** `See what a change breaks before it ships.`
- **Lead paragraph:**
  > VectorAssured takes an engineering change apart, part by part, traces everything it touches and models the risk it carries. Approvers get the evidence and an e-signed record. Your PLM stays as it is.
- **CTAs:**
  - `Request a demo` (`#pilot`)
  - `Explore the live model ↓` (`#console`)

### 3.3 Live Model Section (`#console`)
- **Initial status prompt:** `Scroll to load the assembly`
- **Scroll Story Rail (6 steps):**
  1. **01 — Assembly loaded:** `Your assembly comes in from PLM with every part, part number and interface.` (`[0–27] parts · 10 part numbers`)
  2. **02 — Baseline audit:** `Each part is checked against its requirements: loads, clearances, frequencies and thermal limits.` (`[0–40] / 40 checks run · 0 failed`)
  3. **03 — Current risk detected:** `Before anything changes, the assembly is healthy. Every part sits in the low-risk band.` (`Current risk · Low 22`)
  4. **04 — Change added:** `CR-0042 Motor mount bracket · 6061-T6 → 7075-T6 · wall 3.0 → 2.2 mm` — `The changed part is re-scored at once.`
  5. **05 — Impact graph generated:** `The change spreads through load paths and interfaces. Every part it reaches gets a risk score.` (`[0–n] of [n] parts reached · overall [level]`)
  6. **06 — Checks suggested:** Displays failing/warning checks + change selector (`Try another change`).
- **Stage Controls & Legend:**
  - Controls: `↻ Replay`, `Assemble` / `Explode`, `Affected only`, `+` / `−` Zoom
  - Legend: `High`, `Medium`, `Low`, `No impact`
  - Fallback message: `The 3D view needs WebGL. The risk analysis still works: pick a part below.`
- **Illustrative Disclaimer:**
  > Illustrative example with simulated data. In a pilot, the model runs on your parts, your documents and your PLM.

### 3.4 The Gap Section
- **Kicker:** `The gap`
- **Heading (`<h2>`):** `Your PLM records who approved a change. Nobody models what it risks.`
- **Body:**
  > Change workflows route a request and collect signatures. Whether the new part survives its loads, what else it shakes loose, what it costs and what happens if it fails are still answered by hand, in spreadsheets and email. A change that slips through can cost ten times more at every later stage.

### 3.5 Risk Model Section (`#risk`)
- **Kicker:** `Risk model`
- **Heading (`<h2>`):** `Risk, modelled from your data, not guessed`
- **Subheading:** `From change CR-0042 above: one thinner bracket.`
- **Stat Cards:**
  1. **Margin:** `1.38 / 1.50` — `Fatigue margin falls below the required factor. Static strength, natural frequency and clearances are checked too.`
  2. **Failure probability:** `[computed ratio]×` (`12×` fallback in HTML; dynamically populated from `CR-0042` mount interference ratio) — `Higher chance of bracket failure, from a stress–strength model of load and fatigue strength.`
  3. **Reach:** `6 parts` — `Motors, arms, gimbal, flight controller, frame and propellers, each traced and checked.`
- **Risk Matrix (`<h3>`):** `Risk matrix, built for you`
  > Every affected part of the change selected above is placed by likelihood and severity, so you see at a glance what needs a decision. Select a dot to open its assessment.

### 3.6 How It Works Section (`#how`)
- **Kicker:** `How it works`
- **Heading (`<h2>`):** `From change request to signed decision in four guided steps`
- **Steps:**
  1. **01 — Connect your PLM:** `A live connector, or an import of bills of materials, documents and CAD from any PLM. Nothing in your PLM is changed.`
  2. **02 — Describe the change:** `Pick the part and its replacement, or let the AI draft the change from a note or a supplier datasheet.`
  3. **03 — Model the impact:** `Where-used across products, physical rule checks, figures read from datasheets, and a risk score for every affected part.`
  4. **04 — Decide and sign:** `Approvers see the evidence in plain words and sign electronically. The report set is frozen with the change.`

### 3.7 Comparison Section (`Why VectorAssured`)
- **Kicker:** `Why VectorAssured`
- **Heading (`<h2>`):** `On top of your PLM, not instead of it`
- **Table:**

| Question | Typical PLM workflow | With VectorAssured |
| --- | --- | --- |
| Which parts are affected? | Where-used list | Where-used, plus CAD relationships |
| Is the replacement physically safe? | Checked by hand | Automatic rule checks |
| How likely is it to fail? | Engineering judgement | Modelled failure probability |
| What blocks a release? | Missing approvals | Failed checks and missing approvals |
| Which PLM? | Only its own | Any, by connector or file import |

### 3.8 Industries Section (`#industries`)
- **Kicker:** `Industries`
- **Heading (`<h2>`):** `For hardware where a wrong part is not an option`
- **Cards:**
  - **Space:** `Flight hardware with tight margins and thermal limits, and reviews that must show their evidence.`
  - **Drones:** `Fast design cycles and frequent component swaps, each one modelled before it reaches the fleet.`
  - **Robotics:** `Deep bills of materials across mechanics, electronics and actuators, with every dependency traced.`
  - **Defense tech:** `Traceable, e-signed decisions, an on-premise option and AI that can run inside your own network.`

### 3.9 Security and Deployment Section
- **Kicker:** `Security and deployment`
- **Heading (`<h2>`):** `Made for regulated engineering teams`
- **Capabilities list:**
  - **Isolated per customer.** `Each customer gets its own installation, never shared with anyone else.`
  - **Cloud or on your servers.** `The same package runs in a dedicated cloud account or on-premise.`
  - **Your AI, or ours.** `Use our hosted Claude connection, or your own self-hosted model so nothing leaves your network.`
  - **Full audit trail.** `Every change, signature and deletion is recorded with who and when.`
  - **E-signatures.** `Every approval asks for the signer's password again, and the reports are frozen at that moment.`
  - **Single sign-on.** `Microsoft Entra ID and Okta, set up as part of the pilot programme.`

### 3.10 Pilot Programme Section (`#pilot`)
- **Kicker:** `Pilot programme`
- **Heading (`<h2>`):** `Run it on your real changes for 12 weeks`
- **Body:**
  > We are working with a small number of hardware teams in 2027. We set VectorAssured up on your PLM, train your engineers and measure the hours saved on every change, so you decide on facts.
- **Included items:**
  - `Setup on your PLM or your exports`
  - `Cloud or on-premise installation`
  - `Training for engineers and approvers`
  - `Hours saved, measured per change`
- **CTA Link (`mailto:`):**
  - Email: `founders@vectorassured.com`
  - Subject: `VectorAssured demo`
  - Body template:
    ```text
    Company:
    Industry:
    PLM in use:
    Engineering changes per year (approx.):
    ```

### 3.11 FAQ Section
- **Kicker:** `Questions`
- **Heading (`<h2>`):** `Frequently asked`
- **Q&A:**
  1. **Does VectorAssured replace our PLM?**
     > No. Your PLM stays the system of record. VectorAssured reads from it and adds the impact model, the risk reports and the signed evidence on top.
  2. **Which PLM systems do you support?**
     > Any PLM through file import (bills of materials, documents and CAD exports), and live connectors for a growing list of systems. Tell us yours when you request a pilot.
  3. **Where do the risk numbers come from?**
     > From your data: loads, materials and ratings from your PLM and datasheets, checked against engineering rules. Every figure links back to its source, and the model shows its working.
  4. **Can the AI make the decision on its own?**
     > No. The AI reads documents and drafts; the rule checks and risk model show their working; a named person reviews the evidence and signs every approval.
  5. **Where does our data go?**
     > Into your own isolated installation, in a dedicated cloud account or on your servers. With your own self-hosted model, nothing leaves your network.

### 3.12 Footer
- **Tagline:** `Engineering assurance platform`
- **Contact & Copyright:** `founders@vectorassured.com · © 2026`

---

## 4. Extracted Interactive Demo Data (`/app.js`)

*(Explicitly labeled in `/app.js` and HTML as illustrative simulated data for a quadcopter assembly.)*

### 4.1 Demo Assembly BOM (`PARTS`, 10 part numbers, `PART_COUNT = 27`)
| Key | Name | Short | Part Number | Qty |
| --- | --- | --- | --- | --- |
| `mount` | Motor mount bracket | Bracket | `DR-2210-MB` | 4 |
| `motor` | Brushless motor | Motor | `MT-2807-1300KV` | 4 |
| `arm` | Carbon arm tube | Arm | `DR-2210-AR` | 4 |
| `props` | Propeller | Propeller | `PR-7040-CF` | 4 |
| `gimbal` | Camera gimbal | Gimbal | `GB-3AX-4K` | 1 |
| `fc` | Flight controller | Controller | `FC-H7-IMU` | 1 |
| `frame` | Centre frame plate | Frame | `DR-2210-FP` | 1 |
| `battery` | Battery pack | Battery | `BT-6S-5200` | 1 |
| `canopy` | Canopy | Canopy | `DR-2210-CN` | 1 |
| `legs` | Landing gear | Gear | `DR-2210-LG` | 1 |

### 4.2 Risk & Reliability Calculations in `/app.js`
- **Part Risk Score (`0–100`):** `round(likelihood * severity * 3 + (likelihood + severity) * 2.5)`, where `likelihood` and `severity` are on a `1–5` scale.
- **Risk Bands:** `High` (`>= 60`), `Medium` (`>= 30`), `Low` (`> 0`), `No impact` (`0`).
- **Stress–Strength Interference:**
  - `beta = (capacity_mean - demand_mean) / hypot(demand_sd, capacity_sd)`
  - `P(failure) = Phi(-beta)` (normal CDF approximation via Abramowitz & Stegun `7.1.26`).

### 4.3 Simulated Change Requests (`CHANGES`)
1. **`CR-0042` — Thinner motor mount** (`Motor mount bracket · 6061-T6 → 7075-T6 · wall 3.0 → 2.2 mm`)
   - Changed part: `mount` (`m=[4,4]`, stress amplitude vs. fatigue strength in `MPa`, fatigue margin `1.38` vs. `1.50` required, `+$1.50` material / `−18 g` each).
   - Affected parts (6): `motor` (via stiffness), `arm` (via clamp load), `props` (via clearance), `frame` (via mass · CG), `fc` (via vibration), `gimbal` (via vibration).
   - Verdict: `Hold · High risk`.
2. **`CR-0043` — Bigger battery** (`Battery pack · 5200 → 6000 mAh · new cell supplier`)
   - Changed part: `battery` (`m=[2,3]`, peak current vs. cell rating in `A`, `+$9` per pack).
   - Affected parts (6): `frame` (tray · strap), `motor` (thrust margin), `legs` (landing load), `fc` (power), `canopy` (clearance), `gimbal` (CG).
   - Verdict: `Proceed with conditions`.
3. **`CR-0044` — Higher-pitch propeller** (`Propeller · 7040 → 7050 · higher pitch`)
   - Changed part: `props` (`m=[3,3]`, `+$0.40` per propeller).
   - Affected parts (6): `motor` (torque — winding temp `138 °C` vs. `150 °C` limit), `battery` (current draw), `mount` (thrust), `arm` (thrust), `fc` (tuning), `frame` (vibration).
   - Verdict: `Hold · High risk`.
4. **`CR-0045` — 6K camera upgrade** (`Camera gimbal · 4K → 6K payload · +60 g`)
   - Changed part: `gimbal` (`m=[2,2]`, `+$120` per unit).
   - Affected parts (5): `frame` (CG), `legs` (ground clearance `8 mm` vs. `10 mm` required), `battery` (flight time), `motor` (thrust margin), `fc` (tuning).
   - Verdict: `Proceed with conditions`.
