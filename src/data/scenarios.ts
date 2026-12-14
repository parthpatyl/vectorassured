// Simulated DR-2210 quadrotor engineering change scenarios, guided workflow steps, industry profiles, and FAQs.
// TODO: Replace static DR-2210 scenario dataset with live BOM/CAD/datasheet ingestion from customer PLM connectors.
export type PartId =
  | 'bracket'
  | 'motor'
  | 'arm'
  | 'propeller'
  | 'gimbal'
  | 'controller'
  | 'frame'
  | 'battery'
  | 'canopy'
  | 'landing';

export type RiskLevel = 'high' | 'medium' | 'low' | 'none';
export type CheckStatus = 'pass' | 'fail' | 'warn';

export interface PartSpec {
  id: PartId;
  name: string;
  shortLabel: string;
  partNumber: string;
  qty: string;
  subsystem: string;
  defaultNote: string;
}

export interface EngineeringCheck {
  status: CheckStatus;
  title: string;
  detail: string;
}

export interface ImpactEdge {
  target: PartId;
  label: string;
  mechanism: string;
}

export interface PartAssessment {
  partId: PartId;
  score: number;
  risk: RiskLevel;
  isChanged?: boolean;
  likelihood: number; // 1..5
  severity: number; // 1..5
  note: string;
  stressModel: {
    beta: string;
    pFailureAfter: string;
    pFailureBefore: string;
    multiplier: string;
    // Curve parameters for visual Weibull/normal interference plot
    loadMeanAfter: number;
    loadMeanBefore: number;
    loadStd: number;
    strengthMean: number;
    strengthStd: number;
  };
  checks: EngineeringCheck[];
  costAndEffort: string;
  edges: ImpactEdge[];
}

export interface ScenarioData {
  id: string;
  code: string;
  label: string;
  chipLabel: string;
  changedPart: PartId;
  overallRisk: RiskLevel;
  affectedCount: number;
  headlineStat: {
    marginLabel: string;
    marginValue: string;
    marginDetail: string;
    probValue: string;
    probDetail: string;
    reachValue: string;
    reachDetail: string;
  };
  verdict: {
    badge: string;
    risk: RiskLevel;
    summary: string;
    mitigations: string[];
  };
  assessments: Record<PartId, PartAssessment>;
}

export const PARTS: Record<PartId, PartSpec> = {
  bracket: {
    id: 'bracket',
    name: 'Motor mount bracket',
    shortLabel: 'Bracket',
    partNumber: 'DR-2210-MB',
    qty: '×4',
    subsystem: 'Propulsion Structure',
    defaultNote: 'Machined 7075-T6 clamp interface linking carbon arm tubes to stator base.',
  },
  motor: {
    id: 'motor',
    name: 'Brushless motor',
    shortLabel: 'Motor',
    partNumber: 'DR-2807-KV',
    qty: '×4',
    subsystem: 'Propulsion',
    defaultNote: '2807 1300KV outrunner driving 7-inch tri-blade rotors.',
  },
  arm: {
    id: 'arm',
    name: 'Carbon arm tube',
    shortLabel: 'Arm',
    partNumber: 'DR-1614-CA',
    qty: '×4',
    subsystem: 'Airframe',
    defaultNote: '16 mm OD filament-wound carbon spar carrying bending and torsion loads.',
  },
  propeller: {
    id: 'propeller',
    name: 'Propeller',
    shortLabel: 'Propeller',
    partNumber: 'DR-7040-PR',
    qty: '×4',
    subsystem: 'Aerodynamics',
    defaultNote: '7×4×3 glass-reinforced nylon rotor assembly.',
  },
  gimbal: {
    id: 'gimbal',
    name: 'Camera gimbal',
    shortLabel: 'Gimbal',
    partNumber: 'DR-3AX-GB',
    qty: '×1',
    subsystem: 'Payload',
    defaultNote: '3-axis stabilized payload mount isolated via silicone dampers.',
  },
  controller: {
    id: 'controller',
    name: 'Flight controller',
    shortLabel: 'Controller',
    partNumber: 'DR-H743-FC',
    qty: '×1',
    subsystem: 'Avionics',
    defaultNote: 'Dual-IMU autopilot stack sensitive to 150–240 Hz frame harmonics.',
  },
  frame: {
    id: 'frame',
    name: 'Centre frame plate',
    shortLabel: 'Frame',
    partNumber: 'DR-3000-CF',
    qty: '×2',
    subsystem: 'Airframe',
    defaultNote: '3.0 mm quasi-isotropic carbon deck anchoring arms, avionics, and battery.',
  },
  battery: {
    id: 'battery',
    name: 'Battery pack',
    shortLabel: 'Battery',
    partNumber: 'DR-6S52-BP',
    qty: '×1',
    subsystem: 'Power',
    defaultNote: '6S 5200 mAh LiPo pack underslung on quick-release rails.',
  },
  canopy: {
    id: 'canopy',
    name: 'Canopy',
    shortLabel: 'Canopy',
    partNumber: 'DR-SHD-CN',
    qty: '×1',
    subsystem: 'Enclosure',
    defaultNote: 'Polycarbonate avionics shroud with forward pitot intake.',
  },
  landing: {
    id: 'landing',
    name: 'Landing gear',
    shortLabel: 'Landing',
    partNumber: 'DR-LG-SK',
    qty: '×2',
    subsystem: 'Undercarriage',
    defaultNote: 'Tubular carbon skids sized for 3.2 g hard-touchdown absorption.',
  },
};

export const PART_ORDER: PartId[] = [
  'bracket',
  'motor',
  'arm',
  'propeller',
  'gimbal',
  'controller',
  'frame',
  'battery',
  'canopy',
  'landing',
];

function unaffected(partId: PartId, note?: string): PartAssessment {
  const spec = PARTS[partId];
  return {
    partId,
    score: 8,
    risk: 'none',
    likelihood: 1,
    severity: 1,
    note: note ?? `${spec.defaultNote} No load-path or interface deltas detected for this change.`,
    stressModel: {
      beta: '3.12',
      pFailureAfter: '1.2 × 10⁻⁵',
      pFailureBefore: '1.2 × 10⁻⁵',
      multiplier: '1.0× (unchanged)',
      loadMeanAfter: 28,
      loadMeanBefore: 28,
      loadStd: 7,
      strengthMean: 82,
      strengthStd: 8,
    },
    checks: [
      { status: 'pass', title: 'Interface & envelope check', detail: 'Zero geometric or thermal interference' },
      { status: 'pass', title: 'Baseline load margin', detail: 'Within nominal safety factor (> 2.4)' },
    ],
    costAndEffort: '$0.00 delta · 0 g mass change',
    edges: [],
  };
}

export const SCENARIOS: ScenarioData[] = [
  {
    id: 'thinner-bracket',
    code: 'CR-0042',
    label: 'Thinner motor mount',
    chipLabel: 'CR-0042 · Thinner motor mount',
    changedPart: 'bracket',
    overallRisk: 'high',
    affectedCount: 6,
    headlineStat: {
      marginLabel: 'MARGIN',
      marginValue: '1.38 / 1.50',
      marginDetail: 'Fatigue margin falls below the required factor. Static strength, natural frequency, and clearances are checked too.',
      probValue: '12×',
      probDetail: 'Higher chance of bracket failure, from a stress–strength model of load and fatigue strength.',
      reachValue: '6 parts',
      reachDetail: 'Motors, arms, gimbal, flight controller, frame, and propellers, each traced and checked.',
    },
    verdict: {
      badge: 'HOLD · HIGH RISK',
      risk: 'high',
      summary:
        'Fatigue margin 1.38 is below the required 1.50, and bracket failure probability rises from 6.9 × 10⁻⁴ to 8.5 × 10⁻³ across 6 affected parts.',
      mitigations: [
        'Keep the 3.0 mm wall (margin 2.60)',
        'Use 2.6 mm wall with an R1.5 fillet',
      ],
    },
    assessments: {
      bracket: {
        partId: 'bracket',
        score: 68,
        risk: 'high',
        isChanged: true,
        likelihood: 4,
        severity: 4,
        note: '7075-T6 is stronger, but the wall drops from 3.0 to 2.2 mm to save weight. Stress per vibration cycle nearly doubles.',
        stressModel: {
          beta: '2.39',
          pFailureAfter: '8.5 × 10⁻³',
          pFailureBefore: '6.9 × 10⁻⁴',
          multiplier: '12× higher',
          loadMeanAfter: 61,
          loadMeanBefore: 36,
          loadStd: 10.5,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Static yield', detail: '503 MPa vs 160 MPa peak, margin 3.1' },
          { status: 'fail', title: 'Fatigue margin at 180 Hz', detail: '1.38, required 1.50' },
          { status: 'warn', title: 'Stress corrosion (7075-T6)', detail: 'Anodise and seal for humid operation' },
        ],
        costAndEffort: '+$1.50 material per bracket · −18 g each (−72 g per drone)',
        edges: [
          { target: 'motor', label: 'stiffness', mechanism: 'Mounting flange compliance drops 31%' },
          { target: 'arm', label: 'clamp load', mechanism: 'Bending moment transfers into tube root' },
          { target: 'propeller', label: 'clearance', mechanism: 'Tip deflection +1.4 mm at peak thrust' },
          { target: 'gimbal', label: 'vibration', mechanism: '180 Hz harmonic spills into isolator' },
          { target: 'frame', label: 'mass / CG', mechanism: '−72 g outboard shifts CG aft 2.1 mm' },
          { target: 'controller', label: 'vibration', mechanism: 'IMU notch filter margin narrows' },
        ],
      },
      motor: {
        partId: 'motor',
        score: 64,
        risk: 'high',
        likelihood: 4,
        severity: 4,
        note: 'Lower mount stiffness drops the first cantilevered motor mode into the 175–190 Hz cruise band.',
        stressModel: {
          beta: '2.21',
          pFailureAfter: '5.1 × 10⁻³',
          pFailureBefore: '5.8 × 10⁻⁴',
          multiplier: '8.8× higher',
          loadMeanAfter: 56,
          loadMeanBefore: 35,
          loadStd: 9.5,
          strengthMean: 82,
          strengthStd: 8,
        },
        checks: [
          { status: 'fail', title: 'Resonance separation', detail: '182 Hz mode overlaps 180 Hz cruise RPM' },
          { status: 'warn', title: 'Bearing radial load', detail: '+22% cyclic radial load on upper race' },
          { status: 'pass', title: 'Winding thermal limit', detail: '84 °C steady vs 130 °C rating' },
        ],
        costAndEffort: '$0.00 part delta · Bearing inspection interval halved',
        edges: [
          { target: 'bracket', label: 'excitation', mechanism: '1P rotor imbalance drives mount fatigue' },
          { target: 'propeller', label: 'tracking', detail: 'Shaft tilt +0.4° under 80% throttle' } as never,
        ].map((e) => ({ target: e.target as PartId, label: e.label, mechanism: (e as { mechanism?: string; detail?: string }).mechanism ?? (e as { detail?: string }).detail ?? '' })),
      },
      arm: {
        partId: 'arm',
        score: 46,
        risk: 'medium',
        likelihood: 3,
        severity: 3,
        note: 'Thinner clamp saddle concentrates hoop stress on the outer carbon ply at the M3 bolt holes.',
        stressModel: {
          beta: '2.58',
          pFailureAfter: '1.9 × 10⁻³',
          pFailureBefore: '4.2 × 10⁻⁴',
          multiplier: '4.5× higher',
          loadMeanAfter: 48,
          loadMeanBefore: 34,
          loadStd: 8.5,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'Bolt bearing crush', detail: '112 MPa vs 125 MPa laminate limit' },
          { status: 'pass', title: 'Cantilever bending', detail: 'Margin 2.15 under 4 g pull-up' },
        ],
        costAndEffort: '$0.00 part delta · Add 0.5 mm stainless washer under bolt head',
        edges: [
          { target: 'bracket', label: 'clamp load', mechanism: 'Reduced footprint raises edge pressure' },
          { target: 'frame', label: 'root shear', mechanism: 'Transmits attenuated 180 Hz vibration' },
        ],
      },
      gimbal: {
        partId: 'gimbal',
        score: 44,
        risk: 'medium',
        likelihood: 3,
        severity: 3,
        note: 'Damper transmissibility peaks near 180 Hz, risking rolling-shutter jello on optical payload.',
        stressModel: {
          beta: '2.45',
          pFailureAfter: '1.4 × 10⁻³',
          pFailureBefore: '3.9 × 10⁻⁴',
          multiplier: '3.6× higher',
          loadMeanAfter: 44,
          loadMeanBefore: 31,
          loadStd: 8,
          strengthMean: 80,
          strengthStd: 8,
        },
        checks: [
          { status: 'warn', title: 'Payload RMS jitter', detail: '0.19° vs 0.15° optical stabilization target' },
          { status: 'pass', title: 'Isolator tear strength', detail: 'Margin 2.8 at 5 g shock' },
        ],
        costAndEffort: '+$4.00 if switching to 40A silicone balls',
        edges: [
          { target: 'frame', label: 'isolator base', mechanism: 'Receives chassis vibration spectrum' },
        ],
      },
      controller: {
        partId: 'controller',
        score: 38,
        risk: 'medium',
        likelihood: 3,
        severity: 2,
        note: 'Dynamic notch filter tracks 180 Hz shift; raw gyro noise floor increases by +4.2 dB.',
        stressModel: {
          beta: '2.65',
          pFailureAfter: '9.1 × 10⁻⁴',
          pFailureBefore: '3.1 × 10⁻⁴',
          multiplier: '2.9× higher',
          loadMeanAfter: 41,
          loadMeanBefore: 30,
          loadStd: 7.5,
          strengthMean: 81,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'IMU saturation margin', detail: '+4.2 dB vibration at 180 Hz' },
          { status: 'pass', title: 'Board standoff shear', detail: 'Margin 3.4' },
        ],
        costAndEffort: 'Software retune only · 2 hr flight-test re-validation',
        edges: [
          { target: 'frame', label: 'standoffs', mechanism: 'Coupled to centre plate modal response' },
        ],
      },
      frame: {
        partId: 'frame',
        score: 26,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: '72 g outboard mass reduction shifts centre of gravity 2.1 mm aft; trim stays inside 4% authority.',
        stressModel: {
          beta: '2.91',
          pFailureAfter: '3.4 × 10⁻⁴',
          pFailureBefore: '2.8 × 10⁻⁴',
          multiplier: '1.2× higher',
          loadMeanAfter: 34,
          loadMeanBefore: 31,
          loadStd: 7,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'CG envelope', detail: '2.1 mm aft shift within ±6 mm limit' },
          { status: 'pass', title: 'Plate interlaminar shear', detail: 'Margin 2.9' },
        ],
        costAndEffort: '$0.00 delta · Update trim table',
        edges: [
          { target: 'arm', label: 'arm socket', mechanism: 'Anchors all four arm tubes' },
          { target: 'controller', label: 'deck', mechanism: 'Transfers arm harmonic spectrum' },
        ],
      },
      propeller: {
        partId: 'propeller',
        score: 24,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Bracket deflection reduces blade-to-canopy clearance from 14.0 mm to 12.6 mm under max climb.',
        stressModel: {
          beta: '2.88',
          pFailureAfter: '4.1 × 10⁻⁴',
          pFailureBefore: '2.7 × 10⁻⁴',
          multiplier: '1.5× higher',
          loadMeanAfter: 35,
          loadMeanBefore: 30,
          loadStd: 7,
          strengthMean: 83,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Tip clearance', detail: '12.6 mm remaining (min required 10.0 mm)' },
          { status: 'pass', title: 'Blade root bending', detail: 'Unchanged' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [
          { target: 'bracket', label: 'deflection', mechanism: 'Tracks mount angular stiffness' },
        ],
      },
      battery: unaffected('battery'),
      canopy: unaffected('canopy'),
      landing: unaffected('landing'),
    },
  },
  {
    id: 'bigger-battery',
    code: 'CR-0047',
    label: 'Bigger battery',
    chipLabel: 'CR-0047 · Bigger battery',
    changedPart: 'battery',
    overallRisk: 'medium',
    affectedCount: 5,
    headlineStat: {
      marginLabel: 'TOUCHDOWN MARGIN',
      marginValue: '1.42 / 1.50',
      marginDetail: '+340 g pack mass raises hard-landing energy by 21%, narrowing skid buckling and arm root margins.',
      probValue: '4.6×',
      probDetail: 'Higher undercarriage overload risk during 3.2 g autorotation or gusted landings.',
      reachValue: '5 parts',
      reachDetail: 'Landing gear, centre frame, motors, propellers, and carbon arms experience elevated flight loads.',
    },
    verdict: {
      badge: 'REVIEW · MEDIUM RISK',
      risk: 'medium',
      summary:
        '6S 7000 mAh pack adds +340 g (+14% AUW). Landing gear buckling margin drops to 1.42 and hover throttle rises from 48% to 56%.',
      mitigations: [
        'Upgrade landing skid wall from 1.0 to 1.5 mm',
        'Reinforce battery tray strap anchors with M3 steel inserts',
      ],
    },
    assessments: {
      battery: {
        partId: 'battery',
        score: 52,
        risk: 'medium',
        isChanged: true,
        likelihood: 3,
        severity: 4,
        note: 'Upgrading 5200 mAh → 7000 mAh adds 340 g and 14 mm pack height, altering retention strap angle and CG.',
        stressModel: {
          beta: '2.51',
          pFailureAfter: '2.7 × 10⁻³',
          pFailureBefore: '5.9 × 10⁻⁴',
          multiplier: '4.6× higher',
          loadMeanAfter: 51,
          loadMeanBefore: 35,
          loadStd: 8.5,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Ground clearance', detail: '38 mm clearance with skids compressed' },
          { status: 'warn', title: 'Strap shear under 4 g', detail: 'Margin 1.52; replace single Velcro with dual buckle' },
          { status: 'pass', title: 'C-rate thermal headroom', detail: 'Peak draw 2.1C vs 15C continuous rating' },
        ],
        costAndEffort: '+$46.00 BOM per pack · +340 g AUW · +9 min flight endurance',
        edges: [
          { target: 'frame', label: 'tray load', mechanism: '+340 g inertial load on lower plate' },
          { target: 'landing', label: 'impact energy', mechanism: '+21% kinetic energy at 2.4 m/s sink' },
          { target: 'motor', label: 'hover thrust', mechanism: 'Hover throttle rises 48% → 56%' },
          { target: 'arm', label: 'bend load', mechanism: 'Higher thrust increases root bending' },
          { target: 'propeller', label: 'disc loading', mechanism: 'Higher tip speed for climb authority' },
        ],
      },
      landing: {
        partId: 'landing',
        score: 58,
        risk: 'high',
        likelihood: 3,
        severity: 4,
        note: 'Hard touchdown at 2.4 m/s pushes carbon skid elbow past 1.50 Euler buckling target.',
        stressModel: {
          beta: '2.32',
          pFailureAfter: '4.8 × 10⁻³',
          pFailureBefore: '9.1 × 10⁻⁴',
          multiplier: '5.3× higher',
          loadMeanAfter: 55,
          loadMeanBefore: 37,
          loadStd: 9,
          strengthMean: 81,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'fail', title: 'Skid buckling (3.2 g)', detail: 'Margin 1.42, required 1.50' },
          { status: 'pass', title: 'Bolt shear at mount', detail: 'Margin 2.1' },
        ],
        costAndEffort: '+$6.50 for 1.5 mm wall carbon skids (+24 g)',
        edges: [
          { target: 'frame', label: 'shock path', mechanism: 'Transmits landing impulse into lower deck' },
        ],
      },
      frame: {
        partId: 'frame',
        score: 41,
        risk: 'medium',
        likelihood: 3,
        severity: 3,
        note: 'Underslung battery slot cutouts experience +18% peel stress around M3 standoffs.',
        stressModel: {
          beta: '2.69',
          pFailureAfter: '1.1 × 10⁻³',
          pFailureBefore: '4.1 × 10⁻⁴',
          multiplier: '2.7× higher',
          loadMeanAfter: 42,
          loadMeanBefore: 32,
          loadStd: 7.5,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'Tray slot pull-out', detail: 'Margin 1.62 under 5 g deceleration' },
          { status: 'pass', title: 'Vertical CG offset', detail: '11 mm lower CG improves roll stability' },
        ],
        costAndEffort: '+$1.80 steel threaded inserts',
        edges: [
          { target: 'arm', label: 'root load', mechanism: 'Carries increased hover lift' },
        ],
      },
      motor: {
        partId: 'motor',
        score: 36,
        risk: 'medium',
        likelihood: 2,
        severity: 3,
        note: 'Continuous hover current rises from 11.2 A to 13.8 A per motor; copper temp +11 °C.',
        stressModel: {
          beta: '2.74',
          pFailureAfter: '8.4 × 10⁻⁴',
          pFailureBefore: '4.0 × 10⁻⁴',
          multiplier: '2.1× higher',
          loadMeanAfter: 39,
          loadMeanBefore: 32,
          loadStd: 7.5,
          strengthMean: 83,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Stator thermal at 35 °C', detail: '95 °C steady vs 130 °C rating' },
          { status: 'warn', title: 'Thrust-to-weight ratio', detail: 'Drops from 2.8:1 to 2.4:1' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [
          { target: 'propeller', label: 'RPM rise', mechanism: '+8% hover RPM' },
        ],
      },
      arm: {
        partId: 'arm',
        score: 29,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Higher hover lift adds 14% steady bending moment at the inner frame clamp.',
        stressModel: {
          beta: '2.85',
          pFailureAfter: '5.1 × 10⁻⁴',
          pFailureBefore: '3.2 × 10⁻⁴',
          multiplier: '1.6× higher',
          loadMeanAfter: 36,
          loadMeanBefore: 31,
          loadStd: 7,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: '3.5 g manoeuvre bend', detail: 'Margin 1.98' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [],
      },
      propeller: {
        partId: 'propeller',
        score: 22,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Higher RPM raises blade root centrifugal tension by 16%, still comfortably inside nylon limit.',
        stressModel: {
          beta: '2.92',
          pFailureAfter: '3.8 × 10⁻⁴',
          pFailureBefore: '2.7 × 10⁻⁴',
          multiplier: '1.4× higher',
          loadMeanAfter: 34,
          loadMeanBefore: 30,
          loadStd: 7,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Blade root tension', detail: 'Margin 2.7' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [],
      },
      bracket: unaffected('bracket'),
      gimbal: unaffected('gimbal'),
      controller: unaffected('controller'),
      canopy: unaffected('canopy'),
    },
  },
  {
    id: 'higher-pitch-prop',
    code: 'CR-0051',
    label: 'Higher-pitch propeller',
    chipLabel: 'CR-0051 · Higher-pitch propeller',
    changedPart: 'propeller',
    overallRisk: 'high',
    affectedCount: 5,
    headlineStat: {
      marginLabel: 'ESC THERMAL',
      marginValue: '108 °C / 100 °C',
      marginDetail: 'Stepping from 7×4 to 7×5.5 pitch increases peak current 31%, pushing motor windings and ESC FETs above rated temperature.',
      probValue: '9.4×',
      probDetail: 'Elevated motor phase and battery discharge failure probability in high-ambient climb.',
      reachValue: '5 parts',
      reachDetail: 'Propellers, brushless motors, motor mounts, battery pack, and flight controller current bus.',
    },
    verdict: {
      badge: 'HOLD · THERMAL OVERLOAD',
      risk: 'high',
      summary:
        '7×5.5×3 rotor pulls 46 A peak per corner (+31%), driving ESC FET junction past 108 °C (limit 100 °C) and cutting hover efficiency by 12%.',
      mitigations: [
        'Cap pitch at 7×4.5×3 to keep ESC below 92 °C',
        'Upgrade 4-in-1 ESC heatsink and open canopy exhaust vents',
      ],
    },
    assessments: {
      propeller: {
        partId: 'propeller',
        score: 71,
        risk: 'high',
        isChanged: true,
        likelihood: 4,
        severity: 4,
        note: '7×5.5×3 rotor boosts top speed 18% but stalls root blade sections in static hover and spikes torque.',
        stressModel: {
          beta: '2.35',
          pFailureAfter: '6.8 × 10⁻³',
          pFailureBefore: '7.2 × 10⁻⁴',
          multiplier: '9.4× higher',
          loadMeanAfter: 60,
          loadMeanBefore: 36,
          loadStd: 10,
          strengthMean: 83,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'fail', title: 'Torque demand vs ESC rating', detail: '46 A peak per corner vs 40 A rated' },
          { status: 'warn', title: 'Acoustic SPL at 3 m', detail: '79 dBA (+5 dBA above fleet spec)' },
          { status: 'pass', title: 'Hub burst RPM', detail: 'Margin 2.3 at 22,000 RPM' },
        ],
        costAndEffort: '+$2.20 per rotor set · −4.5 min hover endurance',
        edges: [
          { target: 'motor', label: 'torque load', mechanism: '+31% stator phase current' },
          { target: 'bracket', label: 'torsion', mechanism: 'Higher reaction torque at arm tip' },
          { target: 'controller', label: 'ESC bus', mechanism: '4-in-1 ESC exceeds 100 °C thermal limit' },
          { target: 'battery', label: 'C-rate', mechanism: 'Burst draw hits 184 A total' },
          { target: 'canopy', label: 'airflow', mechanism: 'Requires forward vent area for ESC cooling' },
        ],
      },
      motor: {
        partId: 'motor',
        score: 66,
        risk: 'high',
        likelihood: 4,
        severity: 4,
        note: 'Copper I²R losses jump 71% during sustained climb, approaching 130 °C magnet demagnetisation threshold.',
        stressModel: {
          beta: '2.28',
          pFailureAfter: '6.1 × 10⁻³',
          pFailureBefore: '6.5 × 10⁻⁴',
          multiplier: '9.4× higher',
          loadMeanAfter: 59,
          loadMeanBefore: 35,
          loadStd: 9.8,
          strengthMean: 83,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'fail', title: 'Winding thermal (38 °C amb)', detail: '134 °C predicted vs 130 °C limit' },
          { status: 'pass', title: 'Shaft shear', detail: 'Margin 2.6' },
        ],
        costAndEffort: 'Requires lower 1150KV stator if keeping 7×5.5 pitch',
        edges: [
          { target: 'bracket', label: 'heat soak', mechanism: 'Conducts +14 °C into aluminum mount' },
        ],
      },
      controller: {
        partId: 'controller',
        score: 62,
        risk: 'high',
        likelihood: 4,
        severity: 4,
        note: 'Integrated 4-in-1 ESC stack reaches 108 °C after 90 s climb, triggering thermal throttle risk.',
        stressModel: {
          beta: '2.40',
          pFailureAfter: '4.9 × 10⁻³',
          pFailureBefore: '6.0 × 10⁻⁴',
          multiplier: '8.2× higher',
          loadMeanAfter: 56,
          loadMeanBefore: 34,
          loadStd: 9.5,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'fail', title: 'MOSFET junction temp', detail: '108 °C vs 100 °C derating ceiling' },
          { status: 'warn', title: 'Voltage ripple', detail: '1.4 Vpp across 6S bus (add 1000 µF cap)' },
        ],
        costAndEffort: '+$3.50 low-ESR capacitor & thermal pad',
        edges: [
          { target: 'battery', label: 'bus ripple', mechanism: 'Back-EMF spikes draw peak capacitor current' },
        ],
      },
      battery: {
        partId: 'battery',
        score: 43,
        risk: 'medium',
        likelihood: 3,
        severity: 3,
        note: 'Higher peak discharge voltage sag cuts low-battery return margin by 19%.',
        stressModel: {
          beta: '2.62',
          pFailureAfter: '1.5 × 10⁻³',
          pFailureBefore: '4.5 × 10⁻⁴',
          multiplier: '3.3× higher',
          loadMeanAfter: 45,
          loadMeanBefore: 33,
          loadStd: 8,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'Cell sag at 184 A', detail: 'Drops to 3.38 V/cell at 40% SoC' },
          { status: 'pass', title: 'XT60 connector rating', detail: 'Within 60 A continuous / 180 A burst? Upgrade to XT90' },
        ],
        costAndEffort: '+$2.10 XT90 harness swap',
        edges: [],
      },
      bracket: {
        partId: 'bracket',
        score: 28,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Reaction torque increases 24%, still well within 3.0 mm bracket yield and fatigue margins.',
        stressModel: {
          beta: '2.89',
          pFailureAfter: '4.6 × 10⁻⁴',
          pFailureBefore: '3.4 × 10⁻⁴',
          multiplier: '1.3× higher',
          loadMeanAfter: 35,
          loadMeanBefore: 31,
          loadStd: 7,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Torsional clamp slip', detail: 'Margin 2.2' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [],
      },
      canopy: {
        partId: 'canopy',
        score: 24,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Current side louvers trap warm air over the ESC stack during climb.',
        stressModel: {
          beta: '2.95',
          pFailureAfter: '2.9 × 10⁻⁴',
          pFailureBefore: '2.1 × 10⁻⁴',
          multiplier: '1.4× higher',
          loadMeanAfter: 32,
          loadMeanBefore: 29,
          loadStd: 7,
          strengthMean: 83,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'Exhaust vent area', detail: 'Needs +40% rear slot opening' },
        ],
        costAndEffort: '$0.00 tooling change in next print batch',
        edges: [],
      },
      arm: unaffected('arm'),
      gimbal: unaffected('gimbal'),
      frame: unaffected('frame'),
      landing: unaffected('landing'),
    },
  },
  {
    id: 'camera-upgrade',
    code: 'CR-0058',
    label: '6K camera upgrade',
    chipLabel: 'CR-0058 · 6K camera upgrade',
    changedPart: 'gimbal',
    overallRisk: 'medium',
    affectedCount: 4,
    headlineStat: {
      marginLabel: 'CG OFFSET',
      marginValue: '+14.2 mm / 10 mm',
      marginDetail: 'Larger 6K optical core adds +115 g forward of datum, shifting CG past the nominal trim limit.',
      probValue: '3.8×',
      probDetail: 'Higher isolator bottoming and pitch-motor saturation risk in forward gusting flight.',
      reachValue: '4 parts',
      reachDetail: 'Camera gimbal, centre frame plate, battery pack position, and flight controller PID limits.',
    },
    verdict: {
      badge: 'CONDITIONAL · MEDIUM RISK',
      risk: 'medium',
      summary:
        '6K payload adds +115 g and shifts CG +14.2 mm forward (limit +10.0 mm). Sliding battery rails aft 18 mm restores neutral CG balance.',
      mitigations: [
        'Shift battery rail mount 18 mm aft on centre frame plate',
        'Swap gimbal isolators from 30A to 40A durometer',
      ],
    },
    assessments: {
      gimbal: {
        partId: 'gimbal',
        score: 54,
        risk: 'medium',
        isChanged: true,
        likelihood: 3,
        severity: 4,
        note: '6K sensor housing adds +115 g and +18% pitch inertia; 30A silicone dampers sag 2.6 mm at rest.',
        stressModel: {
          beta: '2.48',
          pFailureAfter: '2.3 × 10⁻³',
          pFailureBefore: '6.1 × 10⁻⁴',
          multiplier: '3.8× higher',
          loadMeanAfter: 49,
          loadMeanBefore: 34,
          loadStd: 8.5,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'Isolator static sag', detail: '2.6 mm vs 1.8 mm recommended' },
          { status: 'pass', title: '24V power bus draw', detail: '1.1 A peak vs 2.5 A BEC limit' },
          { status: 'pass', title: 'Lens pitch clearance', detail: '9.5 mm to landing cross-brace' },
        ],
        costAndEffort: '+$480.00 payload BOM · +115 g front mass',
        edges: [
          { target: 'frame', label: 'CG shift', mechanism: '+14.2 mm forward CG offset' },
          { target: 'battery', label: 'counterweight', mechanism: 'Rail must slide 18 mm aft' },
          { target: 'controller', label: 'pitch trim', mechanism: 'Front motors run +11% duty cycle if uncompensated' },
          { target: 'landing', label: 'clearance', mechanism: 'Forward lens overhang −4 mm near ground' },
        ],
      },
      frame: {
        partId: 'frame',
        score: 48,
        risk: 'medium',
        likelihood: 3,
        severity: 3,
        note: 'Forward CG requires sliding battery rail slot pattern 18 mm aft on the lower carbon deck.',
        stressModel: {
          beta: '2.61',
          pFailureAfter: '1.4 × 10⁻³',
          pFailureBefore: '4.1 × 10⁻⁴',
          multiplier: '3.4× higher',
          loadMeanAfter: 44,
          loadMeanBefore: 32,
          loadStd: 8,
          strengthMean: 83,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'fail', title: 'Nominal CG window', detail: '+14.2 mm forward vs ±10.0 mm spec' },
          { status: 'pass', title: 'Gimbal mount shear', detail: 'Margin 2.5' },
        ],
        costAndEffort: '1 CNC slot revision on lower deck',
        edges: [
          { target: 'battery', label: 'rail index', mechanism: 'Aft shift restores CG to +1.8 mm' },
        ],
      },
      controller: {
        partId: 'controller',
        score: 39,
        risk: 'medium',
        likelihood: 3,
        severity: 2,
        note: 'Uncompensated forward CG forces front ESC channels +11% higher in steady hover.',
        stressModel: {
          beta: '2.71',
          pFailureAfter: '9.5 × 10⁻⁴',
          pFailureBefore: '3.9 × 10⁻⁴',
          multiplier: '2.4× higher',
          loadMeanAfter: 40,
          loadMeanBefore: 31,
          loadStd: 7.5,
          strengthMean: 82,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'warn', title: 'Pitch authority headroom', detail: 'Drops 9% until battery CG is rebalanced' },
        ],
        costAndEffort: 'Resolved automatically when battery rail shifts 18 mm aft',
        edges: [],
      },
      battery: {
        partId: 'battery',
        score: 26,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Shifting pack 18 mm aft balances 6K payload and keeps rear propeller wash clear of connectors.',
        stressModel: {
          beta: '2.91',
          pFailureAfter: '3.6 × 10⁻⁴',
          pFailureBefore: '2.9 × 10⁻⁴',
          multiplier: '1.2× higher',
          loadMeanAfter: 33,
          loadMeanBefore: 30,
          loadStd: 7,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Connector clearance', detail: '16 mm to rear motor leads' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [],
      },
      landing: {
        partId: 'landing',
        score: 24,
        risk: 'low',
        likelihood: 2,
        severity: 2,
        note: 'Longer 6K lens hood sits 32 mm above ground plane; within safe skid deflection.',
        stressModel: {
          beta: '2.90',
          pFailureAfter: '3.9 × 10⁻⁴',
          pFailureBefore: '3.0 × 10⁻⁴',
          multiplier: '1.3× higher',
          loadMeanAfter: 34,
          loadMeanBefore: 30,
          loadStd: 7,
          strengthMean: 84,
          strengthStd: 7.5,
        },
        checks: [
          { status: 'pass', title: 'Nose-down pitch clearance', detail: '32 mm at 12° flare' },
        ],
        costAndEffort: '$0.00 delta',
        edges: [],
      },
      bracket: unaffected('bracket'),
      motor: unaffected('motor'),
      arm: unaffected('arm'),
      propeller: unaffected('propeller'),
      canopy: unaffected('canopy'),
    },
  },
];

export interface StepDefinition {
  num: string;
  title: string;
  description: string;
  explodeFactor: number;
  statusText: string;
  mode: 'assembled' | 'audit' | 'baseline-risk' | 'change' | 'impact' | 'checks';
}

export const CONSOLE_STEPS: StepDefinition[] = [
  {
    num: '01',
    title: 'Assembly loaded',
    description: 'Your assembly comes in from PLM with every part, part number, and interface.',
    explodeFactor: 0.08,
    statusText: 'Assembly synced from PLM · 10 part numbers · 18 interfaces',
    mode: 'assembled',
  },
  {
    num: '02',
    title: 'Baseline audit',
    description: 'Materials, bolt patterns, and datasheet limits are mapped across every subsystem.',
    explodeFactor: 0.55,
    statusText: 'Baseline rules verified · 10 parts · 0 unlinked datasheets',
    mode: 'audit',
  },
  {
    num: '03',
    title: 'Current risk detected',
    description: 'Pre-change stress–strength baselines are computed before any revision is applied.',
    explodeFactor: 0.72,
    statusText: 'Baseline failure rates locked · nominal margins > 1.50',
    mode: 'baseline-risk',
  },
  {
    num: '04',
    title: 'Change added',
    description: 'The proposed part swap or geometry edit is injected at the target node.',
    explodeFactor: 0.92,
    statusText: 'Change injected · recalculating load paths and thermal limits',
    mode: 'change',
  },
  {
    num: '05',
    title: 'Impact graph generated',
    description: 'The change spreads through load paths and interfaces. Every reached part gets a risk score.',
    explodeFactor: 1.0,
    statusText: 'Impact propagation active · tracing downstream dependencies',
    mode: 'impact',
  },
  {
    num: '06',
    title: 'Checks suggested',
    description: 'Failed margins and candidate design fixes are surfaced for engineer sign-off.',
    explodeFactor: 0.85,
    statusText: 'Assessment complete · review checks and mitigations',
    mode: 'checks',
  },
];

export interface HowStepData {
  num: string;
  title: string;
  copy: string;
  artifactTitle: string;
  artifactRows: { key: string; value: string; badge?: string }[];
}

export const HOW_STEPS: HowStepData[] = [
  {
    num: '01',
    title: 'Connect your PLM',
    copy: 'Connect read-only via REST or upload BOMs, STEP AP242 assemblies, and vendor datasheets exported from Windchill, Arena, Teamcenter, or SolidWorks PDM. Source revisions, lifecycles, and release states stay untouched inside your PLM.',
    artifactTitle: 'READ-ONLY PLM SNAPSHOT · REV C.4',
    artifactRows: [
      { key: 'Source mode', value: 'Read-only REST / STEP + BOM CSV import', badge: 'NO WRITEBACK' },
      { key: 'Nodes ingested', value: '10 part numbers · 18 mating interfaces' },
      { key: 'Datasheets linked', value: '7075-T6 AMS 4045 · 2807 Stator Spec · LiPo 6S' },
      { key: 'PLM mutation', value: '0 records altered in system of record' },
    ],
  },
  {
    num: '02',
    title: 'Describe the change',
    copy: 'Select the affected part revision and replacement geometry, or let the parser extract dimensional, alloy temper, mass, and rating deltas directly from an engineering change note or supplier PCN.',
    artifactTitle: 'EXTRACTED CHANGE DELTA · CR-0042',
    artifactRows: [
      { key: 'Target part', value: 'DR-2210-MB · Motor mount bracket (×4)', badge: 'PARSED' },
      { key: 'Material delta', value: '6061-T6 (310 MPa) → 7075-T6 (503 MPa)' },
      { key: 'Geometry delta', value: 'Wall thickness 3.0 mm → 2.2 mm (−26.7%)' },
      { key: 'Unit mass / cost', value: '−18 g per bracket · +$1.50 material' },
    ],
  },
  {
    num: '03',
    title: 'Model the impact',
    copy: 'Propagation follows bolted joints, harmonic vibration paths, thermal boundaries, and electrical buses across every linked assembly. Deterministic engineering rules and stress–strength distributions compute exact safety margins and failure probability shifts per part.',
    artifactTitle: 'PROPAGATION & STRESS–STRENGTH RUN',
    artifactRows: [
      { key: 'Where-used + CAD', value: '6 downstream parts across 4 subsystems', badge: 'HOLD' },
      { key: 'Static yield', value: '503 MPa vs 160 MPa peak (margin 3.10 · PASS)' },
      { key: 'Fatigue @ 180 Hz', value: 'Margin 1.38 vs 1.50 required (FAIL)', badge: 'FAIL' },
      { key: 'P(failure) shift', value: '6.9 × 10⁻⁴ → 8.5 × 10⁻³ (12× higher, β 2.39)' },
    ],
  },
  {
    num: '04',
    title: 'Decide and sign',
    copy: 'Change Control Board reviewers read cited margins, failed constraints, and candidate fixes without hunting through folders. Password re-authentication seals the evidence bundle and calculation snapshot with a SHA-256 digest.',
    artifactTitle: 'E-SIGNATURE & EVIDENCE FREEZE',
    artifactRows: [
      { key: 'Signer verification', value: 'Password re-authentication + Entra ID SSO', badge: 'FROZEN' },
      { key: 'Decision recorded', value: 'HOLD — revert to 3.0 mm or 2.6 mm + R1.5 fillet' },
      { key: 'Evidence hash', value: 'SHA-256 bundle locked with CR-0042 Rev 2' },
      { key: 'Audit entry', value: 'Signed timestamp + reviewer identity archived' },
    ],
  },
];

export interface IndustryProfile {
  id: string;
  name: string;
  tag: string;
  copy: string;
  rules: string[];
  deployment: string;
}

export const INDUSTRIES: IndustryProfile[] = [
  {
    id: 'space',
    name: 'Space',
    tag: 'FLIGHT HARDWARE',
    copy: 'Qualification units tolerate zero late surprises from CTE mismatch, fastener relaxation, or coupled launch loads. VectorAssured freezes cited material margins and MRB/CCB disposition packets before hardware enters vibration or TVAC.',
    rules: [
      'Combined thermal-structural stress margins across launch random vibration and cryo-cycles',
      'Outgassing (ASTM E595) & fastener preload checks linked directly to mill certificates',
      'Frozen evidence packets structured for CDR, MRR, and MRB sign-off',
    ],
    deployment: 'Single-tenant cloud or on-premise vault',
  },
  {
    id: 'drones',
    name: 'Drones',
    tag: 'UAV FLEETS',
    copy: 'Propulsion, airframe, and battery revisions ship weekly across field variants, where saving 20 grams on a clamp can drop stiffness below rotor excitation harmonics. Every swap is checked against IMU resonance, hover draw, and landing impact before cutting metal.',
    rules: [
      'Rotor blade-pass harmonic resonance vs. carbon boom and IMU natural frequencies',
      'Battery and payload swap CG migration, thrust-to-weight drop, and skid buckling',
      'ESC continuous current headroom and motor stator winding temperature limits',
    ],
    deployment: 'Live connector or rapid BOM/STEP import',
  },
  {
    id: 'robotics',
    name: 'Robotics',
    tag: 'ELECTROMECHANICAL',
    copy: 'Actuator, gearbox, and harness revisions span mechanical, thermal, and power domains that rarely sit in one spreadsheet. Tracing CAD mates alongside electrical ratings catches shaft deflection, connector derating, and bend-radius fatigue early.',
    rules: [
      'Harmonic drive peak torque, joint shaft deflection, and dynamic cable carrier bend radius',
      '48V transient voltage droop and MOS junction temperature headroom under stall loads',
      'Cross-platform where-used propagation across shared wrist, shoulder, and wheel modules',
    ],
    deployment: 'Isolated VPC with Entra ID / Okta SSO',
  },
  {
    id: 'defense',
    name: 'Defense tech',
    tag: 'REGULATED & AIR-GAPPED',
    copy: 'Controlled programs require configuration baselines that survive DCMA and prime contractor audits without sending ITAR or proprietary CAD outside the boundary. Deploy the entire stack on your own servers with self-hosted inference and password-bound e-signatures.',
    rules: [
      'Password-reauthenticated e-signatures aligned with AS9100 and 21 CFR Part 11 traceability',
      'Self-hosted model inference with zero external network egress or telemetry beacons',
      'Clause-pinned datasheet citations linking every pass/fail rule back to source PDFs',
    ],
    deployment: 'On-premise servers + self-hosted model',
  },
];

export const FAQ_ITEMS = [
  {
    q: 'Does VectorAssured replace our PLM?',
    a: 'No. Windchill, Arena, Teamcenter, or your existing PDM remains the system of record for part numbers, lifecycle states, and release sign-offs. VectorAssured reads exports or connects via read-only API and layers the physical impact graph, rule checks, and frozen evidence record on top.',
  },
  {
    q: 'Which PLM systems and CAD formats do you support?',
    a: 'Any PLM that exports multi-level CSV/Excel BOMs, PDF datasheets, and STEP AP242 assemblies works on day one. Live read-only connectors for Arena, Windchill, and SolidWorks PDM are deployed during pilot onboarding.',
  },
  {
    q: 'Where do the failure probability and margin numbers come from?',
    a: 'From deterministic engineering rules and stress–strength interference equations parameterized by your load cases, alloy tempers, and vendor datasheets. Every calculated factor displays its inputs, units, and source clause—nothing comes from a black-box guess.',
  },
  {
    q: 'Can the AI approve or reject an engineering change on its own?',
    a: 'Never. Language models only extract tolerances, materials, and deltas from PDFs and ECR notes; deterministic rules compute margins, and a named human reviewer verifies the cited evidence and enters their password to sign.',
  },
  {
    q: 'Where does our CAD and datasheet data go?',
    a: 'Into a dedicated, single-tenant installation inside your own cloud VPC or on your on-premise servers. We do not pool customer data or train shared models on proprietary assemblies, and air-gapped deployments send zero outbound requests.',
  },
  {
    q: 'How quickly can we test VectorAssured on a real ECO?',
    a: 'During week one of a 12-week pilot, teams typically export two closed or active ECO packages (BOM CSV, STEP assembly, and linked datasheets) so VectorAssured can run read-only impact traces before connecting live PLM APIs.',
  },
  {
    q: 'Can we include our internal design standards and safety factors?',
    a: 'Yes. Organization rules such as minimum fatigue safety factor (e.g., 1.50 vs 1.25), fastener thread engagement ratios, and thermal derating ceilings are versioned per program so checks enforce your release bar rather than generic defaults.',
  },
];
