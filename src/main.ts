// Entry point for the VectorAssured web application, orchestrating UI state, charts, 3D drone canvas, and forms.
import './style.css';
import {
  arrowDownIcon,
  arrowRightIcon,
  checkIcon,
  crossIcon,
  minusIcon,
  moonIcon,
  plusIcon,
  shieldIcon,
  sunIcon,
  warnIcon,
} from './components/icons';
import {
  CONSOLE_STEPS,
  FAQ_ITEMS,
  HOW_STEPS,
  INDUSTRIES,
  PARTS,
  PART_ORDER,
  SCENARIOS,
  type PartId,
} from './data/scenarios';
import { DroneConsoleScene } from './three/droneAssembly';
import { attachImpactGraphEvents, renderImpactGraphSvg } from './components/impactGraph';
import { renderStressInterferenceSvg } from './components/stressChart';
import {
  TELEMETRY_SECTIONS,
  computeScrollTargetY,
  computeStepFromProgress,
  createInitialConsoleUiState,
  getActiveSectionId,
  setInspectorTab,
  setMobileConsolePane,
  type InspectorTab,
  type MobileConsolePane,
} from './state/consoleState';
import {
  animateHeroEntrance,
  animateMatrixDots,
  animateSectionReveal,
  animateStatCards,
  animateTabTransition,
  animateWeibullPaths,
} from './motion/animations';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Missing #app mount point');

let isDark = false;
let activeScenarioIndex = 0;
let activeStepIndex = 0;
let currentScrollProgress = 0;
let selectedPart: PartId = SCENARIOS[0].changedPart;
let affectedOnly = false;
let forceAssembled = false;
let activeHowIndex = 2;
let activeIndustryId = 'drones';
let consoleUi = createInitialConsoleUiState();
let lastAnimatedScenarioId = '';
let lastAnimatedRiskPart: PartId | null = null;

app.innerHTML = `
  <header class="site-header">
    <div class="container nav-inner">
      <a class="brand" href="#top" aria-label="VectorAssured home">
        <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
          <rect width="32" height="32" rx="4" fill="#0f172a"/>
          <path d="M7 9l9 15 9-15" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="square" stroke-linejoin="miter"/>
          <rect x="14" y="9" width="4" height="4" fill="var(--accent)"/>
        </svg>
        <span>Vector<span class="brand-accent">Assured</span></span>
      </a>

      <nav class="nav-links" aria-label="Primary navigation">
        <a href="#console">Live model</a>
        <a href="#risk">Risk model</a>
        <a href="#how">How it works</a>
        <a href="#industries">Industries</a>
        <a href="#security">Security</a>
      </nav>

      <div class="nav-actions">
        <button id="theme-toggle" class="theme-btn" type="button" aria-label="Switch to dark mode" title="Toggle theme">
          <span id="theme-icon">${moonIcon(15)}</span>
        </button>
        <a class="btn btn-primary" href="mailto:founders@vectorassured.com?subject=VectorAssured%20Demo%20Request">
          <span>Request a demo</span>
          <span class="arrow">${arrowRightIcon(14)}</span>
        </a>
      </div>
    </div>
  </header>

  <nav id="telemetry-rail" class="telemetry-rail" aria-label="Page section telemetry">
    ${TELEMETRY_SECTIONS.map(
      (sec, idx) => `
      <a class="telemetry-link ${idx === 0 ? 'active' : ''}" href="#${sec.id}" data-section="${sec.id}" title="${sec.code} ${sec.label}">
        <span class="telemetry-dot" aria-hidden="true"></span>
        <span class="telemetry-text">${sec.code} ${sec.label}</span>
      </a>
    `,
    ).join('')}
  </nav>

  <main id="top">
    <!-- Centered Above-the-Fold Editorial Hero -->
    <section class="hero">
      <div class="container">
        <div class="hero-inner">
          <h1 class="hero-anim">See what a change <span class="brand-accent">breaks</span> before it ships.</h1>
          <p class="hero-sub hero-anim">
            VectorAssured breaks down an engineering change part by part, traces every load path and interface, and gives approvers an e-signed risk record while your PLM stays untouched.
          </p>
          <div class="hero-ctas hero-anim">
            <a class="btn btn-primary" href="mailto:founders@vectorassured.com?subject=VectorAssured%20Demo%20Request">
              <span>Request a demo</span>
              <span class="arrow">${arrowRightIcon(14)}</span>
            </a>
            <a class="scroll-cue" href="#console">
              <span>Trace CR-0042 in 3D</span>
              <span class="scroll-cue-arrow">${arrowDownIcon(13)}</span>
            </a>
          </div>
        </div>
      </div>
    </section>

    <!-- Full-Bleed Decluttered 3D Scroll Stage -->
    <section id="console" class="console-section">
      <div class="console-runway" id="console-runway">
        <div class="console-sticky">
          <div class="story-progress-track" aria-hidden="true">
            <div class="story-progress-fill" id="story-progress-fill"></div>
          </div>

          <div class="mobile-pane-bar" id="mobile-pane-bar" role="tablist" aria-label="Mobile console panes">
            <button type="button" class="mobile-pane-btn" data-pane="steps">Steps</button>
            <button type="button" class="mobile-pane-btn active" data-pane="stage">3D Stage</button>
            <button type="button" class="mobile-pane-btn" data-pane="inspector">Inspector</button>
          </div>

          <div class="console-stage-full" id="console-main" data-mobile-pane="stage">
            <!-- Full-bleed 3D WebGL Canvas -->
            <div class="stage-viewport">
              <div id="console-canvas" class="stage-canvas"></div>
              <div id="hud-tag" class="hud-tag" data-risk="high"></div>

              <!-- Single Floating Top Status Pill -->
              <div class="console-status-pill stage-top-status">
                <span class="dot" id="console-status-dot"></span>
                <span id="console-status-text"></span>
              </div>

              <!-- Bottom Controls + Subtle Dot Legend -->
              <div class="stage-bottom-bar">
                <div class="stage-legend">
                  <span class="legend-item"><span class="dot dot-high"></span> High</span>
                  <span class="legend-item"><span class="dot dot-medium"></span> Medium</span>
                  <span class="legend-item"><span class="dot dot-low"></span> Low</span>
                  <span class="legend-item"><span class="dot dot-none"></span> None</span>
                </div>
                <div class="stage-controls">
                  <button id="btn-zoom-in" class="mini-btn" type="button" aria-label="Zoom in">${plusIcon(13)}</button>
                  <button id="btn-zoom-out" class="mini-btn" type="button" aria-label="Zoom out">${minusIcon(13)}</button>
                  <button id="btn-reset-cam" class="mini-btn" type="button">Reset</button>
                </div>
              </div>
            </div>

            <!-- Floating Left Step & Scenario Card -->
            <aside class="step-rail">
              <div class="step-list" id="step-list"></div>

              <div class="rail-footer">
                <div class="scenario-compact" id="scenario-bar" role="tablist" aria-label="Engineering change scenarios"></div>
                <div class="rail-controls">
                  <button id="btn-assemble" class="mini-btn" type="button">Assemble</button>
                  <button id="btn-affected" class="mini-btn" type="button">Affected only</button>
                </div>
              </div>
            </aside>

            <!-- Floating Right Detail Inspector Card -->
            <aside class="detail-panel" id="detail-panel"></aside>
          </div>
        </div>
      </div>

      <div class="container">
        <div class="console-post-wrap">
          <div class="parts-bar" id="parts-bar" aria-label="Assembly parts"></div>
          <div class="verdict-banner" id="verdict-banner"></div>
        </div>
        <p class="disclaimer-note">
          Simulated DR-2210 assembly telemetry. In a 12-week pilot, calculations run on your parts, datasheets, and PLM exports.
        </p>
      </div>
    </section>

    <!-- The Gap -->
    <section class="section reveal">
      <div class="container">
        <h2>Your PLM records <span class="brand-accent">who</span> approved a change. Nobody models what it <span class="brand-accent">risks</span>.</h2>
        <p class="section-lead">
          Engineering change workflows route signatures and archive PDFs, while physical coupled effects still live inside side-channel spreadsheets. When wall thickness shrinks, battery chemistry changes, or rotor pitch climbs, flat BOM where-used lists miss load-path stiffness shifts, natural-frequency collisions, and thermal derating until test units fail on the stand.
        </p>

        <div class="gap-grid">
          <div class="gap-card">
            <h3>Load paths &amp; structural joints</h3>
            <p>Where-used trees show which assembly contains a bracket, not that its thinner bore drops bending stiffness near motor excitation harmonics or unseats a mating carbon spar clamp.</p>
          </div>
          <div class="gap-card">
            <h3>Thermal &amp; power buses</h3>
            <p>A battery swap or higher-pitch prop clears CAD clearance checks yet pushes continuous ESC draw and copper winding temperature past continuous datasheet ratings during hover.</p>
          </div>
          <div class="gap-card">
            <h3>Auditability before release</h3>
            <p>Change Control Boards often sign off from summary slides disconnected from the underlying calculations. VectorAssured freezes cited inputs, margins, and signer identity together per ECO.</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Risk Model & Matrix -->
    <section id="risk" class="section reveal">
      <div class="container">
        <h2>Risk, modelled from your data, not guessed</h2>
        <p class="section-lead" id="risk-subhead"></p>

        <div class="stats-grid" id="risk-stats"></div>

        <div id="matrix" class="risk-visual-grid">
          <div class="card">
            <h3 style="margin:0 0 0.4rem;font-family:var(--font-display)">Affected parts by likelihood and severity</h3>
            <p class="detail-note">
              Every affected part in the active change sits by likelihood and severity. Select any part tag to inspect its rule checks.
            </p>
            <div class="matrix-grid" id="matrix-grid"></div>
            <div class="matrix-x-axis"><span>LIKELIHOOD</span>${arrowRightIcon(11)}</div>
          </div>

          <div class="card">
            <h3 style="margin:0 0 0.4rem;font-family:var(--font-display)" id="stress-card-title"></h3>
            <p class="detail-note" id="stress-card-desc"></p>
            <div id="stress-chart-wrap"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- How It Works -->
    <section id="how" class="section reveal">
      <div class="container">
        <h2>From change request to signed decision in four guided steps</h2>
        <div class="how-grid">
          <div class="how-steps" id="how-steps"></div>
          <div class="artifact-card" id="how-artifact"></div>
        </div>
      </div>
    </section>

    <!-- Why VectorAssured -->
    <section id="why" class="section reveal">
      <div class="container">
        <h2>On top of your PLM, not instead of it</h2>
        <p class="section-lead">
          Keep Windchill, Arena, Teamcenter, or your PDM unchanged as the system of record. VectorAssured pulls a read-only revision snapshot, runs physics propagation, and archives a verifiable evidence record alongside your ECR.
        </p>
        <div class="table-wrap">
          <table class="cmp-table">
            <thead>
              <tr>
                <th>Question</th>
                <th>Typical PLM workflow</th>
                <th>With VectorAssured</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>Which parts are affected?</td>
                <td class="cmp-bad">Flat BOM where-used list</td>
                <td class="cmp-good">Where-used tree plus CAD mates &amp; physical load paths</td>
              </tr>
              <tr>
                <td>Is the replacement physically safe?</td>
                <td class="cmp-bad"><span class="cmp-cell-inner">${crossIcon(13)}<span>Manual spreadsheet review</span></span></td>
                <td class="cmp-good"><span class="cmp-cell-inner">${checkIcon(13)}<span>Automated structural, thermal &amp; frequency rule checks</span></span></td>
              </tr>
              <tr>
                <td>How likely is it to fail?</td>
                <td class="cmp-bad"><span class="cmp-cell-inner">${crossIcon(13)}<span>Qualitative engineering guess</span></span></td>
                <td class="cmp-good"><span class="cmp-cell-inner">${checkIcon(13)}<span>Modelled stress–strength failure probability shift</span></span></td>
              </tr>
              <tr>
                <td>Where do rating limits come from?</td>
                <td class="cmp-bad">Unparsed supplier PDF attachments</td>
                <td class="cmp-good">Clause-pinned alloy tempers &amp; vendor datasheet limits</td>
              </tr>
              <tr>
                <td>What blocks a release?</td>
                <td class="cmp-bad">Missing routing signatures only</td>
                <td class="cmp-good">Unresolved margin failures plus missing approvals</td>
              </tr>
              <tr>
                <td>What does the audit record freeze?</td>
                <td class="cmp-bad">Approval timestamps &amp; attached files</td>
                <td class="cmp-good">Exact calculation inputs, margins, rule version &amp; SHA-256 hash</td>
              </tr>
              <tr>
                <td>Which PLM?</td>
                <td class="cmp-bad">Locked to one vendor schema</td>
                <td class="cmp-good">Any PLM via read-only connector or BOM/STEP import</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Industries -->
    <section id="industries" class="section reveal">
      <div class="container">
        <h2>For hardware where a wrong part is not an option</h2>
        <div class="industries-grid" id="industries-grid"></div>
        <div class="industry-detail" id="industry-detail"></div>
      </div>
    </section>

    <!-- Security & Deployment -->
    <section id="security" class="section reveal">
      <div class="container">
        <div class="security-top">
          <div>
            <h2 style="margin-bottom:0">Made for regulated engineering teams</h2>
          </div>
          <div class="toggle-group" role="group" aria-label="Deployment mode preview">
            <button id="sec-cloud" class="toggle-pill" type="button">Dedicated Cloud</button>
            <button id="sec-onprem" class="toggle-pill active" type="button">On-Premise + Self-Hosted AI</button>
          </div>
        </div>

        <div class="security-grid">
          <div class="sec-item">
            <span class="diamond">${shieldIcon(15)}</span>
            <div><strong>Isolated per customer.</strong> Single-tenant compute, object store, and encrypted database volume per customer—never pooled across tenants.</div>
          </div>
          <div class="sec-item">
            <span class="diamond">${shieldIcon(15)}</span>
            <div><strong>Cloud or on your servers.</strong> Identical OCI/Helm release package deploys inside a dedicated cloud VPC or your own air-gapped datacenter.</div>
          </div>
          <div class="sec-item">
            <span class="diamond">${shieldIcon(15)}</span>
            <div>
              <strong>Your AI, or ours.</strong>
              <span id="sec-ai-copy">Attach a self-hosted model inside your corporate firewall so zero CAD or datasheet traffic leaves your network.</span>
            </div>
          </div>
          <div class="sec-item">
            <span class="diamond">${shieldIcon(15)}</span>
            <div><strong>Full audit trail.</strong> Every ingestion, rule evaluation, signature, and revocation writes to an append-only ledger recording actor, timestamp, and input hash.</div>
          </div>
          <div class="sec-item">
            <span class="diamond">${shieldIcon(15)}</span>
            <div><strong>E-signatures.</strong> Final ECO sign-off requires password re-authentication, binding the reviewer identity to a frozen calculation snapshot.</div>
          </div>
          <div class="sec-item">
            <span class="diamond">${shieldIcon(15)}</span>
            <div><strong>Single sign-on.</strong> Microsoft Entra ID and Okta SAML/OIDC role groups synchronize reviewer permissions during pilot onboarding.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- FAQ -->
    <section id="faq" class="section reveal">
      <div class="container">
        <h2>Questions engineering and security teams ask first</h2>
        <div class="faq-list" id="faq-list"></div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="container footer-inner">
      <div>
        <strong style="color:var(--ink-strong)">VectorAssured</strong>
        <span style="font-family:var(--font-mono);font-size:0.75rem;margin-left:0.6rem">Engineering change assurance</span>
      </div>
      <div style="font-family:var(--font-mono);font-size:0.78rem">
        <a href="mailto:founders@vectorassured.com" style="color:inherit;text-decoration:none">founders@vectorassured.com</a> · © 2026
      </div>
    </div>
  </footer>
`;

const consoleCanvas = document.getElementById('console-canvas')!;
const hudTag = document.getElementById('hud-tag')!;

const consoleScene = new DroneConsoleScene(
  consoleCanvas,
  hudTag,
  {
    onSelectPart: (partId) => {
      selectedPart = partId;
      renderAllDynamic();
    },
    onHoverPart: () => {
      // Handled smoothly inside DroneConsoleScene.updateHudCallout()
    },
  },
  isDark,
);

function renderScenarioBar(): void {
  const bar = document.getElementById('scenario-bar')!;
  bar.innerHTML = SCENARIOS.map(
    (s, i) => `
      <button
        type="button"
        class="scenario-pill ${i === activeScenarioIndex ? 'active' : ''}"
        data-idx="${i}"
        title="${s.chipLabel}"
      >${s.code} · ${s.label}</button>
    `,
  ).join('');

  bar.querySelectorAll<HTMLButtonElement>('.scenario-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeScenarioIndex = Number(btn.dataset.idx);
      selectedPart = SCENARIOS[activeScenarioIndex].changedPart;
      if (activeStepIndex < 4) {
        scrollToStep(5);
      } else {
        renderAllDynamic();
      }
    });
  });
}

function renderStepRail(): void {
  const scenario = SCENARIOS[activeScenarioIndex];
  const step = CONSOLE_STEPS[activeStepIndex];

  const statusDot = document.getElementById('console-status-dot')!;
  statusDot.className = `dot dot-${step.mode === 'impact' || step.mode === 'checks' ? scenario.overallRisk : 'low'}`;

  const statusText = document.getElementById('console-status-text')!;
  statusText.textContent =
    step.mode === 'checks'
      ? `${scenario.code} · Assessment complete · ${scenario.overallRisk.toUpperCase()} (${scenario.affectedCount} parts)`
      : `${scenario.code} · ${step.statusText}`;

  const list = document.getElementById('step-list')!;
  list.innerHTML = CONSOLE_STEPS.map((s, idx) => {
    const isActive = idx === activeStepIndex;
    const isDone = idx < activeStepIndex;
    return `
      <button type="button" class="step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}" data-step="${idx}">
        <div class="step-head">
          <span class="step-num">${s.num}</span>
          <span class="step-title">${s.title}</span>
        </div>
        ${isActive ? `<p class="step-desc">${s.description}</p>` : ''}
      </button>
    `;
  }).join('');

  list.querySelectorAll<HTMLButtonElement>('.step-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      scrollToStep(Number(btn.dataset.step));
    });
  });

  const assembleBtn = document.getElementById('btn-assemble')!;
  assembleBtn.classList.toggle('active', forceAssembled);
  assembleBtn.textContent = forceAssembled ? 'Exploded view' : 'Assemble';

  const affectedBtn = document.getElementById('btn-affected')!;
  affectedBtn.classList.toggle('active', affectedOnly);
}

function renderDetailPanel(animateTab = false): void {
  const scenario = SCENARIOS[activeScenarioIndex];
  const assessment = scenario.assessments[selectedPart];
  const spec = PARTS[selectedPart];

  const ringColor =
    assessment.risk === 'high'
      ? 'var(--risk-high)'
      : assessment.risk === 'medium'
        ? 'var(--risk-med)'
        : assessment.risk === 'low'
          ? 'var(--risk-low)'
          : 'var(--risk-none)';

  const riskLabel = assessment.risk === 'none' ? 'NONE' : assessment.risk.toUpperCase();
  const activeTab = consoleUi.inspectorTab;

  const overviewMarkup = `
    <div class="ls-bars">
      <div class="ls-row">
        <span>Likelihood</span>
        <div class="ls-track"><div class="ls-fill" style="width:${assessment.likelihood * 20}%;background:${ringColor}"></div></div>
        <span style="font-family:var(--font-mono)">${assessment.likelihood}/5</span>
      </div>
      <div class="ls-row">
        <span>Severity</span>
        <div class="ls-track"><div class="ls-fill" style="width:${assessment.severity * 20}%;background:${ringColor}"></div></div>
        <span style="font-family:var(--font-mono)">${assessment.severity}/5</span>
      </div>
    </div>

    <div class="detail-box">
      <div id="impact-graph-wrap">
        ${renderImpactGraphSvg(scenario, selectedPart, (id) => {
          selectedPart = id;
          renderAllDynamic();
        })}
      </div>
    </div>
  `;

  const checksMarkup = `
    <div class="detail-box">
      <div class="stress-line">
        β ${assessment.stressModel.beta} · P(failure) <strong>${assessment.stressModel.pFailureAfter}</strong> · before ${assessment.stressModel.pFailureBefore} · <strong>${assessment.stressModel.multiplier}</strong>
      </div>
    </div>

    <div class="detail-box">
      <div class="checks-list">
        ${assessment.checks
          .map(
            (c) => `
          <div class="check-row">
            <span class="check-icon ${c.status}">${c.status === 'pass' ? checkIcon(13) : c.status === 'fail' ? crossIcon(13) : warnIcon(13)}</span>
            <div><strong>${c.title}:</strong> <span style="color:var(--muted)">${c.detail}</span></div>
          </div>
        `,
          )
          .join('')}
      </div>
    </div>
  `;

  const panel = document.getElementById('detail-panel')!;
  panel.innerHTML = `
    <div class="detail-header">
      <div>
        <h3 class="detail-title">${spec.name}</h3>
        <div class="detail-pn">${spec.partNumber} · ${spec.qty} · ${spec.subsystem}</div>
      </div>
      <div class="score-ring" style="--score:${assessment.score};--ring-col:${ringColor}">
        <div class="score-ring-inner">
          <span class="score-val">${assessment.score}</span>
          <span class="score-lbl">${riskLabel}</span>
        </div>
      </div>
    </div>

    <p class="detail-note">${assessment.note}</p>

    <div class="inspector-tabs" role="tablist" aria-label="Part detail tabs">
      <button type="button" class="inspector-tab ${activeTab === 'overview' ? 'active' : ''}" data-tab="overview">
        Impact graph
      </button>
      <button type="button" class="inspector-tab ${activeTab === 'checks' ? 'active' : ''}" data-tab="checks">
        Checks &amp; stress (${assessment.checks.length})
      </button>
    </div>

    <div class="inspector-pane" id="inspector-pane">
      ${activeTab === 'overview' ? overviewMarkup : checksMarkup}
    </div>

    <div class="cost-line">${assessment.costAndEffort}</div>
  `;

  panel.querySelectorAll<HTMLButtonElement>('.inspector-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      const nextTab = btn.dataset.tab as InspectorTab;
      if (nextTab === consoleUi.inspectorTab) return;
      consoleUi = setInspectorTab(consoleUi, nextTab);
      renderDetailPanel(true);
    });
  });

  if (animateTab) {
    const paneEl = document.getElementById('inspector-pane');
    if (paneEl) animateTabTransition(paneEl);
  }

  const graphWrap = document.getElementById('impact-graph-wrap');
  if (graphWrap) {
    attachImpactGraphEvents(graphWrap, (partId) => {
      selectedPart = partId;
      renderAllDynamic();
    });
  }
}

function renderPartsBarAndVerdict(): void {
  const scenario = SCENARIOS[activeScenarioIndex];

  const bar = document.getElementById('parts-bar')!;
  bar.innerHTML = PART_ORDER.map((partId) => {
    const a = scenario.assessments[partId];
    return `
      <button type="button" class="part-chip ${partId === selectedPart ? 'active' : ''}" data-part="${partId}">
        <span class="dot dot-${a.risk}"></span>
        <span>${PARTS[partId].name}</span>
      </button>
    `;
  }).join('');

  bar.querySelectorAll<HTMLButtonElement>('.part-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedPart = btn.dataset.part as PartId;
      renderAllDynamic();
    });
  });

  const banner = document.getElementById('verdict-banner')!;
  banner.dataset.risk = scenario.verdict.risk;
  banner.innerHTML = `
    <div>
      <span class="verdict-badge">${scenario.verdict.badge}</span>
      <p class="verdict-text">${scenario.verdict.summary}</p>
    </div>
    <div style="font-family:var(--font-mono);font-size:0.78rem;color:var(--muted)">
      <strong style="color:var(--ink-strong)">Options:</strong> ${scenario.verdict.mitigations.join(' · ')}
    </div>
  `;
}

function renderRiskSection(): void {
  const scenario = SCENARIOS[activeScenarioIndex];
  const sub = document.getElementById('risk-subhead')!;
  sub.textContent = `From ${scenario.code} above: ${scenario.label.toLowerCase()}.`;

  const stats = document.getElementById('risk-stats')!;
  stats.innerHTML = `
    <div class="card">
      <div class="stat-label">${scenario.headlineStat.marginLabel}</div>
      <div class="stat-value">${scenario.headlineStat.marginValue}</div>
      <p class="detail-note">${scenario.headlineStat.marginDetail}</p>
    </div>
    <div class="card">
      <div class="stat-label">Failure probability</div>
      <div class="stat-value">${scenario.headlineStat.probValue}</div>
      <p class="detail-note">${scenario.headlineStat.probDetail}</p>
    </div>
    <div class="card">
      <div class="stat-label">Affected reach</div>
      <div class="stat-value">${scenario.headlineStat.reachValue}</div>
      <p class="detail-note">${scenario.headlineStat.reachDetail}</p>
    </div>
  `;

  const grid = document.getElementById('matrix-grid')!;
  const cells: string[] = [`<div class="matrix-y-label"><span>SEVERITY</span>${arrowDownIcon(11)}</div>`];

  for (let sev = 5; sev >= 1; sev--) {
    for (let lik = 1; lik <= 5; lik++) {
      const zoneClass =
        sev * lik >= 12 ? 'zone-high' : sev * lik >= 6 ? 'zone-med' : 'zone-low';
      const dots = PART_ORDER.filter((pid) => {
        const a = scenario.assessments[pid];
        return a.risk !== 'none' && a.severity === sev && a.likelihood === lik;
      })
        .map((pid) => {
          const a = scenario.assessments[pid];
          return `
            <button
              type="button"
              class="matrix-dot ${a.risk} ${pid === selectedPart ? 'selected' : ''}"
              data-part="${pid}"
              title="${PARTS[pid].name} (${a.score})"
            >${PARTS[pid].shortLabel.toLowerCase()}</button>
          `;
        })
        .join('');
      cells.push(`<div class="matrix-cell ${zoneClass}">${dots}</div>`);
    }
  }
  grid.innerHTML = cells.join('');

  grid.querySelectorAll<HTMLButtonElement>('.matrix-dot').forEach((dot) => {
    dot.addEventListener('click', () => {
      selectedPart = dot.dataset.part as PartId;
      renderAllDynamic();
    });
  });

  const activeAssessment = scenario.assessments[selectedPart];
  document.getElementById('stress-card-title')!.textContent =
    `${PARTS[selectedPart].name} (${PARTS[selectedPart].partNumber})`;
  document.getElementById('stress-card-desc')!.textContent =
    `Weibull β ${activeAssessment.stressModel.beta} · P(failure) shifts from ${activeAssessment.stressModel.pFailureBefore} to ${activeAssessment.stressModel.pFailureAfter} (${activeAssessment.stressModel.multiplier}).`;
  const stressWrap = document.getElementById('stress-chart-wrap')!;
  stressWrap.innerHTML = renderStressInterferenceSvg(activeAssessment);

  if (lastAnimatedScenarioId !== scenario.id) {
    lastAnimatedScenarioId = scenario.id;
    animateStatCards('#risk-stats .card');
    animateMatrixDots('#matrix-grid .matrix-dot');
  }
  if (lastAnimatedRiskPart !== selectedPart || lastAnimatedScenarioId === scenario.id) {
    lastAnimatedRiskPart = selectedPart;
    animateWeibullPaths(stressWrap);
  }
}

function renderHowItWorks(): void {
  const stepsEl = document.getElementById('how-steps')!;
  stepsEl.innerHTML = HOW_STEPS.map(
    (s, i) => `
      <button type="button" class="how-card ${i === activeHowIndex ? 'active' : ''}" data-how="${i}">
        <div class="how-card-head">
          <span class="how-num">${s.num}</span>
          <span class="how-title">${s.title}</span>
        </div>
        <p class="how-copy">${s.copy}</p>
      </button>
    `,
  ).join('');

  stepsEl.querySelectorAll<HTMLButtonElement>('.how-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeHowIndex = Number(btn.dataset.how);
      renderHowItWorks();
    });
  });

  const current = HOW_STEPS[activeHowIndex];
  const artEl = document.getElementById('how-artifact')!;
  artEl.innerHTML = `
    <h3 style="margin:0;font-family:var(--font-display)">${current.artifactTitle}</h3>
    <div class="artifact-rows">
      ${current.artifactRows
        .map(
          (row) => `
        <div class="artifact-row">
          <span class="artifact-key">${row.key}</span>
          <span class="artifact-val">${row.value}</span>
        </div>
      `,
        )
        .join('')}
    </div>
  `;
  animateTabTransition(artEl);
}

function renderIndustries(): void {
  const grid = document.getElementById('industries-grid')!;
  grid.innerHTML = INDUSTRIES.map(
    (ind) => `
      <button type="button" class="industry-card ${ind.id === activeIndustryId ? 'active' : ''}" data-ind="${ind.id}">
        <h3 style="margin:0 0 0.45rem;font-family:var(--font-display);font-size:1.2rem;color:var(--ink-strong)">${ind.name}</h3>
        <p class="detail-note">${ind.copy}</p>
      </button>
    `,
  ).join('');

  grid.querySelectorAll<HTMLButtonElement>('.industry-card').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeIndustryId = btn.dataset.ind!;
      renderIndustries();
    });
  });

  const selected = INDUSTRIES.find((i) => i.id === activeIndustryId) ?? INDUSTRIES[0];
  const indDetail = document.getElementById('industry-detail')!;
  indDetail.innerHTML = `
    <div>
      <strong style="display:block;margin-bottom:0.35rem;color:var(--ink-strong)">${selected.name} assurance checks</strong>
      <ul class="industry-rules">
        ${selected.rules.map((r) => `<li>${r}</li>`).join('')}
      </ul>
    </div>
    <div style="font-family:var(--font-mono);font-size:0.78rem;color:var(--accent)">
      Rollout: ${selected.deployment}
    </div>
  `;
  animateTabTransition(indDetail);
}

function renderFaq(): void {
  const list = document.getElementById('faq-list')!;
  list.innerHTML = FAQ_ITEMS.map(
    (item, idx) => `
      <div class="faq-item ${idx === 0 ? 'open' : ''}">
        <button type="button" class="faq-btn" aria-expanded="${idx === 0}">
          <span>${item.q}</span>
          <span class="faq-toggle-icon">${idx === 0 ? minusIcon(13) : plusIcon(13)}</span>
        </button>
        <div class="faq-body">${item.a}</div>
      </div>
    `,
  ).join('');

  list.querySelectorAll<HTMLDivElement>('.faq-item').forEach((item) => {
    const btn = item.querySelector<HTMLButtonElement>('.faq-btn')!;
    btn.addEventListener('click', () => {
      const opening = !item.classList.contains('open');
      item.classList.toggle('open', opening);
      btn.setAttribute('aria-expanded', String(opening));
      btn.querySelector<HTMLElement>('.faq-toggle-icon')!.innerHTML = opening ? minusIcon(13) : plusIcon(13);
    });
  });
}

function renderAllDynamic(): void {
  const scenario = SCENARIOS[activeScenarioIndex];
  const step = CONSOLE_STEPS[activeStepIndex];

  renderScenarioBar();
  renderStepRail();
  renderDetailPanel();
  renderPartsBarAndVerdict();
  renderRiskSection();

  consoleScene.updateState(
    scenario,
    step,
    selectedPart,
    affectedOnly,
    forceAssembled,
    currentScrollProgress,
  );
}

const runwayEl = document.getElementById('console-runway')!;
const storyProgressFill = document.getElementById('story-progress-fill')!;
const consoleMainEl = document.getElementById('console-main')!;

document.querySelectorAll<HTMLButtonElement>('#mobile-pane-bar .mobile-pane-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const pane = btn.dataset.pane as MobileConsolePane;
    consoleUi = setMobileConsolePane(consoleUi, pane);
    consoleMainEl.dataset.mobilePane = consoleUi.mobilePane;
    document.querySelectorAll<HTMLButtonElement>('#mobile-pane-bar .mobile-pane-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.pane === consoleUi.mobilePane);
    });
  });
});

// Scroll to the target vertical position inside the 3D console runway matching a given workflow step.
function scrollToStep(stepIdx: number): void {
  const clamped = Math.max(0, Math.min(CONSOLE_STEPS.length - 1, stepIdx));
  if (window.innerWidth <= 1120) {
    activeStepIndex = clamped;
    currentScrollProgress = clamped / (CONSOLE_STEPS.length - 1);
    storyProgressFill.style.width = `${(currentScrollProgress * 100).toFixed(1)}%`;
    renderAllDynamic();
    return;
  }

  const runwayTopDoc = runwayEl.getBoundingClientRect().top + window.scrollY;
  const targetY = computeScrollTargetY({
    stepIndex: clamped,
    totalSteps: CONSOLE_STEPS.length,
    runwayTopDoc,
    runwayHeight: runwayEl.offsetHeight,
    viewportHeight: window.innerHeight,
    headerOffset: 64,
  });
  window.scrollTo({ top: targetY, behavior: 'smooth' });
}

// Highlight whichever page section currently sits near the upper third of the viewport.
function updateTelemetryRail(): void {
  const positions = TELEMETRY_SECTIONS.map((sec) => {
    const el = document.getElementById(sec.id);
    return {
      id: sec.id,
      top: el ? el.getBoundingClientRect().top : 99999,
    };
  });
  const activeId = getActiveSectionId(positions, window.innerHeight * 0.35);
  document.querySelectorAll<HTMLAnchorElement>('#telemetry-rail .telemetry-link').forEach((link) => {
    link.classList.toggle('active', link.dataset.section === activeId);
  });
}

// Recompute normalized scroll progress inside the sticky console runway and update Three.js state.
let scrollRafPending = false;
function syncFromScroll(): void {
  scrollRafPending = false;
  updateTelemetryRail();

  if (window.innerWidth <= 1120) return;

  const rect = runwayEl.getBoundingClientRect();
  const stickyViewportH = Math.max(1, window.innerHeight - 64);
  const travel = Math.max(1, rect.height - stickyViewportH);
  const scrolled = Math.min(travel, Math.max(0, 64 - rect.top));
  const progress = scrolled / travel;

  currentScrollProgress = progress;
  storyProgressFill.style.width = `${(progress * 100).toFixed(1)}%`;

  const nextStep = computeStepFromProgress(progress, CONSOLE_STEPS.length);

  if (nextStep !== activeStepIndex) {
    activeStepIndex = nextStep;
    renderAllDynamic();
  } else {
    consoleScene.updateState(
      SCENARIOS[activeScenarioIndex],
      CONSOLE_STEPS[activeStepIndex],
      selectedPart,
      affectedOnly,
      forceAssembled,
      currentScrollProgress,
    );
  }
}

window.addEventListener(
  'scroll',
  () => {
    if (!scrollRafPending) {
      scrollRafPending = true;
      window.requestAnimationFrame(syncFromScroll);
    }
  },
  { passive: true },
);

document.getElementById('btn-assemble')!.addEventListener('click', () => {
  forceAssembled = !forceAssembled;
  renderAllDynamic();
});

document.getElementById('btn-affected')!.addEventListener('click', () => {
  affectedOnly = !affectedOnly;
  renderAllDynamic();
});

document.getElementById('btn-zoom-in')!.addEventListener('click', () => consoleScene.zoom(0.82));
document.getElementById('btn-zoom-out')!.addEventListener('click', () => consoleScene.zoom(1.22));
document.getElementById('btn-reset-cam')!.addEventListener('click', () => consoleScene.resetCamera());

document.getElementById('theme-toggle')!.addEventListener('click', () => {
  isDark = !isDark;
  document.documentElement.dataset.theme = isDark ? 'dark' : 'light';
  document.getElementById('theme-icon')!.innerHTML = isDark ? sunIcon(15) : moonIcon(15);
  document
    .getElementById('theme-toggle')!
    .setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
  consoleScene.setTheme(isDark);
});

const secCloudBtn = document.getElementById('sec-cloud')!;
const secOnpremBtn = document.getElementById('sec-onprem')!;
const secAiCopy = document.getElementById('sec-ai-copy')!;

const updateSecurityToggle = (mode: 'cloud' | 'onprem') => {
  secCloudBtn.classList.toggle('active', mode === 'cloud');
  secOnpremBtn.classList.toggle('active', mode === 'onprem');
  secAiCopy.textContent =
    mode === 'cloud'
      ? 'Use an isolated single-tenant model gateway inside your dedicated VPC with zero model training on customer artifacts.'
      : 'Attach a self-hosted model inside your corporate firewall so zero CAD or datasheet traffic leaves your network.';
};
secCloudBtn.addEventListener('click', () => updateSecurityToggle('cloud'));
secOnpremBtn.addEventListener('click', () => updateSecurityToggle('onprem'));

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateSectionReveal(entry.target as HTMLElement);
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 },
);
document.querySelectorAll('.reveal').forEach((el) => observer.observe(el));

renderAllDynamic();
renderHowItWorks();
renderIndustries();
renderFaq();
updateTelemetryRail();
animateHeroEntrance('.hero-anim');
