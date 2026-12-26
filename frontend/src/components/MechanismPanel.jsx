import { useState } from 'react';

/**
 * Pure visual Curved-Arrow Electron-Pushing Mechanism Studio.
 * Uses crisp chemical bond-line/Lewis SVG structures and smooth red curved arrows —
 * minimal labels, zero walls of prose.
 */

function CurvedArrow({ d, label }) {
  return (
    <g>
      <path
        d={d}
        fill="none"
        stroke="var(--mech-arrow)"
        strokeWidth="2.3"
        strokeLinecap="round"
        markerEnd="url(#mech-arrowhead)"
      />
      {label && (
        <text x={label.x} y={label.y} className="mech-arrow-label" textAnchor="middle">
          {label.text}
        </text>
      )}
    </g>
  );
}

function LonePair({ x, y, angle = 0 }) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad) * 4;
  const dy = Math.sin(rad) * 4;
  return (
    <g fill="var(--mech-arrow)">
      <circle cx={x - dx} cy={y - dy} r="2.1" />
      <circle cx={x + dx} cy={y + dy} r="2.1" />
    </g>
  );
}

function Atom({ x, y, text, charge, color }) {
  return (
    <g>
      <text
        x={x}
        y={y + 6}
        textAnchor="middle"
        className="mech-atom"
        style={color ? { fill: color } : undefined}
      >
        {text}
      </text>
      {charge && (
        <text x={x + 15} y={y - 7} className="mech-charge">
          {charge}
        </text>
      )}
    </g>
  );
}

function Bond({ x1, y1, x2, y2, order = 1, dashed = false }) {
  if (order === 2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 3.5;
    const ny = (dx / len) * 3.5;
    return (
      <g stroke="var(--ink)" strokeWidth="2.2">
        <line x1={x1 + nx} y1={y1 + ny} x2={x2 + nx} y2={y2 + ny} />
        <line x1={x1 - nx} y1={y1 - ny} x2={x2 - nx} y2={y2 - ny} />
      </g>
    );
  }
  return (
    <line
      x1={x1}
      y1={y1}
      x2={x2}
      y2={y2}
      stroke="var(--ink)"
      strokeWidth={dashed ? 1.9 : 2.3}
      strokeDasharray={dashed ? '5 4' : undefined}
    />
  );
}

const MECHANISMS = [
  {
    id: 'sn2',
    title: 'SN2 Substitution',
    tag: 'Concerted · 1 step',
    steps: [
      {
        label: '1. Backside attack & leaving group exit',
        render: () => (
          <>
            <Atom x={115} y={120} text="HO" charge="−" color="#dc2626" />
            <LonePair x={138} y={120} angle={90} />
            <Atom x={275} y={120} text="C" />
            <text x={275} y={96} className="mech-delta" textAnchor="middle">δ+</text>
            <Bond x1={275} y1={104} x2={275} y2={68} />
            <Atom x={275} y={55} text="H" />
            <Bond x1={262} y1={131} x2={236} y2={162} />
            <Atom x={228} y={175} text="H" />
            <Bond x1={288} y1={131} x2={314} y2={162} />
            <Atom x={322} y={175} text="H" />
            <Bond x1={292} y1={120} x2={380} y2={120} />
            <Atom x={398} y={120} text="Br" color="#92400e" />
            <text x={398} y={96} className="mech-delta" textAnchor="middle">δ−</text>
            <CurvedArrow d="M 145 113 Q 205 64 260 110" />
            <CurvedArrow d="M 336 116 Q 366 72 394 102" />
          </>
        ),
      },
      {
        label: '2. Transition state [HO···C···Br]‡',
        render: () => (
          <>
            <path d="M 118 42 L 104 42 L 104 196 L 118 196" fill="none" stroke="var(--ink-muted)" strokeWidth="2" />
            <path d="M 412 42 L 426 42 L 426 196 L 412 196" fill="none" stroke="var(--ink-muted)" strokeWidth="2" />
            <text x={436} y={48} className="mech-charge">‡ −</text>
            <Atom x={150} y={120} text="HO" color="#dc2626" />
            <Bond x1={174} y1={120} x2={248} y2={120} dashed />
            <Atom x={266} y={120} text="C" />
            <Bond x1={266} y1={104} x2={266} y2={68} />
            <Atom x={266} y={55} text="H" />
            <Bond x1={260} y1={134} x2={240} y2={166} />
            <Atom x={233} y={180} text="H" />
            <Bond x1={272} y1={134} x2={292} y2={166} />
            <Atom x={299} y={180} text="H" />
            <Bond x1={284} y1={120} x2={362} y2={120} dashed />
            <Atom x={382} y={120} text="Br" color="#92400e" />
            <text x={150} y={96} className="mech-delta" textAnchor="middle">δ−</text>
            <text x={382} y={96} className="mech-delta" textAnchor="middle">δ−</text>
          </>
        ),
      },
      {
        label: '3. Inverted alcohol product + Br⁻',
        render: () => (
          <>
            <Atom x={150} y={120} text="HO" color="#dc2626" />
            <Bond x1={174} y1={120} x2={236} y2={120} />
            <Atom x={253} y={120} text="C" />
            <Bond x1={253} y1={104} x2={253} y2={68} />
            <Atom x={253} y={55} text="H" />
            <Bond x1={242} y1={132} x2={218} y2={162} />
            <Atom x={210} y={176} text="H" />
            <Bond x1={266} y1={132} x2={290} y2={162} />
            <Atom x={298} y={176} text="H" />
            <text x={346} y={126} className="mech-atom">+</text>
            <Atom x={402} y={120} text="Br" charge="−" color="#92400e" />
            <LonePair x={382} y={120} angle={90} />
          </>
        ),
      },
    ],
  },
  {
    id: 'sn1',
    title: 'SN1 Substitution',
    tag: '2-step · Carbocation',
    steps: [
      {
        label: '1. Slow ionization (C–Br cleavage)',
        render: () => (
          <>
            <Atom x={215} y={120} text="C" />
            <Bond x1={215} y1={104} x2={215} y2={68} />
            <Atom x={215} y={54} text="CH₃" />
            <Bond x1={202} y1={131} x2={168} y2={160} />
            <Atom x={155} y={174} text="CH₃" />
            <Bond x1={228} y1={131} x2={262} y2={160} />
            <Atom x={275} y={174} text="CH₃" />
            <Bond x1={232} y1={120} x2={326} y2={120} />
            <Atom x={345} y={120} text="Br" color="#92400e" />
            <CurvedArrow d="M 278 115 Q 312 68 342 102" />
          </>
        ),
      },
      {
        label: '2. Planar carbocation attacked by H₂O',
        render: () => (
          <>
            <Atom x={125} y={120} text="H₂O" color="#0284c7" />
            <LonePair x={153} y={118} angle={90} />
            <Atom x={285} y={120} text="C" charge="+" />
            <Bond x1={285} y1={104} x2={285} y2={68} />
            <Atom x={285} y={54} text="CH₃" />
            <Bond x1={272} y1={131} x2={238} y2={160} />
            <Atom x={225} y={174} text="CH₃" />
            <Bond x1={298} y1={131} x2={332} y2={160} />
            <Atom x={345} y={174} text="CH₃" />
            <CurvedArrow d="M 160 112 Q 220 62 272 110" />
            <Atom x={432} y={120} text="Br" charge="−" color="#92400e" />
          </>
        ),
      },
      {
        label: '3. Proton transfer → t-butanol + HBr',
        render: () => (
          <>
            <Atom x={145} y={120} text="H₂O" color="#0284c7" />
            <LonePair x={170} y={118} angle={90} />
            <Atom x={240} y={120} text="H" />
            <Bond x1={254} y1={120} x2={286} y2={120} />
            <Atom x={305} y={120} text="O" charge="+" color="#dc2626" />
            <Bond x1={322} y1={120} x2={382} y2={120} />
            <Atom x={402} y={120} text="C(CH₃)₃" />
            <CurvedArrow d="M 176 112 Q 204 78 232 108" />
            <CurvedArrow d="M 270 115 Q 286 80 302 102" />
          </>
        ),
      },
    ],
  },
  {
    id: 'e2',
    title: 'E2 Elimination',
    tag: 'Anti-periplanar · 3 arrows',
    steps: [
      {
        label: '1. Concerted 3-arrow elimination',
        render: () => (
          <>
            <Atom x={95} y={66} text="B" charge="−" color="#dc2626" />
            <LonePair x={115} y={66} angle={90} />
            <Atom x={190} y={66} text="H" />
            <Bond x1={190} y1={80} x2={190} y2={126} />
            <Atom x={190} y={142} text="C" />
            <Bond x1={206} y1={142} x2={304} y2={142} />
            <Atom x={320} y={142} text="C" />
            <Bond x1={320} y1={156} x2={320} y2={192} />
            <Atom x={320} y={206} text="Br" color="#92400e" />
            <CurvedArrow d="M 122 64 Q 152 38 178 58" />
            <CurvedArrow d="M 192 106 Q 232 98 252 135" />
            <CurvedArrow d="M 326 174 Q 368 184 342 204" />
          </>
        ),
      },
      {
        label: '2. Alkene product + BH + Br⁻',
        render: () => (
          <>
            <Atom x={165} y={120} text="CH₂" />
            <Bond x1={194} y1={120} x2={278} y2={120} order={2} />
            <Atom x={306} y={120} text="CH₂" />
            <text x={352} y={126} className="mech-atom">+</text>
            <Atom x={392} y={120} text="BH" color="#dc2626" />
            <text x={428} y={126} className="mech-atom">+</text>
            <Atom x={464} y={120} text="Br" charge="−" color="#92400e" />
          </>
        ),
      },
    ],
  },
  {
    id: 'electrophilic_add',
    title: 'Alkene + HBr Addition',
    tag: 'Markovnikov · π attack',
    steps: [
      {
        label: '1. π bond attacks Hδ⁺ of H–Br',
        render: () => (
          <>
            <Atom x={145} y={128} text="H₂C" />
            <Bond x1={174} y1={128} x2={252} y2={128} order={2} />
            <Atom x={282} y={128} text="CH–R" />
            <Atom x={365} y={76} text="H" />
            <Bond x1={380} y1={76} x2={446} y2={76} />
            <Atom x={465} y={76} text="Br" color="#92400e" />
            <CurvedArrow d="M 213 122 Q 258 46 350 68" />
            <CurvedArrow d="M 412 72 Q 436 42 460 60" />
          </>
        ),
      },
      {
        label: '2. Carbocation trapped by Br⁻ lone pair',
        render: () => (
          <>
            <Atom x={155} y={132} text="CH₃" />
            <Bond x1={182} y1={132} x2={248} y2={132} />
            <Atom x={274} y={132} text="CH–R" charge="+" />
            <Atom x={392} y={84} text="Br" charge="−" color="#92400e" />
            <LonePair x={372} y={84} angle={90} />
            <CurvedArrow d="M 366 86 Q 320 68 286 116" />
          </>
        ),
      },
      {
        label: '3. Markovnikov bromoalkane',
        render: () => (
          <>
            <Atom x={180} y={130} text="CH₃" />
            <Bond x1={208} y1={130} x2={272} y2={130} />
            <Atom x={296} y={130} text="CH–R" />
            <Bond x1={296} y1={112} x2={296} y2={74} />
            <Atom x={296} y={58} text="Br" color="#92400e" />
          </>
        ),
      },
    ],
  },
  {
    id: 'eas_nitration',
    title: 'Benzene Nitration (EAS)',
    tag: 'Arenium ion · Rearomatize',
    steps: [
      {
        label: '1. Aromatic π bond attacks NO₂⁺',
        render: () => (
          <>
            <polygon points="180,74 226,100 226,154 180,180 134,154 134,100" fill="none" stroke="var(--ink)" strokeWidth="2.3" />
            <line x1="180" y1="84" x2="216" y2="105" stroke="var(--ink)" strokeWidth="2.1" />
            <line x1="216" y1="148" x2="180" y2="170" stroke="var(--ink)" strokeWidth="2.1" />
            <line x1="144" y1="105" x2="144" y2="148" stroke="var(--ink)" strokeWidth="2.1" />
            <Atom x={320} y={96} text="O=N=O" charge="+" color="#0284c7" />
            <CurvedArrow d="M 218 118 Q 252 68 308 86" />
          </>
        ),
      },
      {
        label: '2. Base removes H⁺ to restore aromaticity',
        render: () => (
          <>
            <polygon points="210,74 256,100 256,154 210,180 164,154 164,100" fill="none" stroke="var(--ink)" strokeWidth="2.3" />
            <line x1="210" y1="84" x2="174" y2="105" stroke="var(--ink)" strokeWidth="2.1" />
            <line x1="174" y1="148" x2="210" y2="170" stroke="var(--ink)" strokeWidth="2.1" />
            <text x={228} y={142} className="mech-charge">+</text>
            <Bond x1={256} y1={100} x2={304} y2={76} />
            <Atom x={318} y={70} text="NO₂" color="#0284c7" />
            <Bond x1={256} y1={100} x2={304} y2={126} />
            <Atom x={320} y={132} text="H" />
            <Atom x={402} y={132} text="HSO₄⁻" color="#dc2626" />
            <LonePair x={372} y={132} angle={90} />
            <CurvedArrow d="M 368 122 Q 348 96 330 120" />
            <CurvedArrow d="M 282 118 Q 246 146 244 128" />
          </>
        ),
      },
      {
        label: '3. Nitrobenzene + H₂SO₄ regenerated',
        render: () => (
          <>
            <polygon points="220,74 266,100 266,154 220,180 174,154 174,100" fill="none" stroke="var(--ink)" strokeWidth="2.3" />
            <circle cx="220" cy="127" r="28" fill="none" stroke="var(--ink)" strokeWidth="2" />
            <Bond x1={266} y1={100} x2={318} y2={76} />
            <Atom x={342} y={70} text="NO₂" color="#0284c7" />
            <text x={386} y={132} className="mech-atom">+</text>
            <Atom x={442} y={126} text="H₂SO₄" color="#dc2626" />
          </>
        ),
      },
    ],
  },
  {
    id: 'fischer',
    title: 'Fischer Esterification',
    tag: 'Acyl substitution',
    steps: [
      {
        label: '1. Alcohol attacks protonated carbonyl',
        render: () => (
          <>
            <Atom x={140} y={142} text="R" />
            <Bond x1={156} y1={142} x2={208} y2={142} />
            <Atom x={225} y={142} text="C" />
            <Bond x1={225} y1={124} x2={225} y2={78} order={2} />
            <Atom x={225} y={62} text="OH" charge="+" color="#dc2626" />
            <Bond x1={242} y1={142} x2={292} y2={142} />
            <Atom x={312} y={142} text="OH" color="#dc2626" />
            <Atom x={378} y={180} text="R′OH" color="#0284c7" />
            <LonePair x={352} y={176} angle={90} />
            <CurvedArrow d="M 346 168 Q 296 196 238 156" />
            <CurvedArrow d="M 232 98 Q 262 82 246 66" />
          </>
        ),
      },
      {
        label: '2. Collapse tetrahedral intermediate (−H₂O)',
        render: () => (
          <>
            <Atom x={135} y={142} text="R" />
            <Bond x1={152} y1={142} x2={206} y2={142} />
            <Atom x={224} y={142} text="C" />
            <Bond x1={224} y1={124} x2={224} y2={78} />
            <Atom x={224} y={62} text="OH" color="#dc2626" />
            <LonePair x={202} y={62} angle={90} />
            <Bond x1={242} y1={142} x2={296} y2={142} />
            <Atom x={320} y={142} text="OH₂" charge="+" color="#0284c7" />
            <Bond x1={224} y1={158} x2={224} y2={192} />
            <Atom x={224} y={208} text="OR′" color="#0284c7" />
            <CurvedArrow d="M 198 72 Q 190 100 212 104" />
            <CurvedArrow d="M 268 138 Q 290 102 316 126" />
          </>
        ),
      },
      {
        label: '3. Ester product + H₂O',
        render: () => (
          <>
            <Atom x={145} y={136} text="R" />
            <Bond x1={162} y1={136} x2={216} y2={136} />
            <Atom x={234} y={136} text="C" />
            <Bond x1={234} y1={118} x2={234} y2={74} order={2} />
            <Atom x={234} y={58} text="O" color="#dc2626" />
            <Bond x1={252} y1={136} x2={306} y2={136} />
            <Atom x={330} y={136} text="OR′" color="#0284c7" />
            <text x={378} y={142} className="mech-atom">+</text>
            <Atom x={428} y={136} text="H₂O" color="#0284c7" />
          </>
        ),
      },
    ],
  },
  {
    id: 'carbonyl_add',
    title: 'Nucleophilic Addition (C=O)',
    tag: 'NaBH₄ / Grignard',
    steps: [
      {
        label: '1. Hydride (H⁻) or R′⁻ attacks carbonyl carbon',
        render: () => (
          <>
            <Atom x={125} y={156} text="H / R′" charge="−" color="#0284c7" />
            <LonePair x={156} y={154} angle={90} />
            <Atom x={275} y={140} text="C" />
            <text x={275} y={168} className="mech-delta" textAnchor="middle">δ+</text>
            <Bond x1={275} y1={122} x2={275} y2={74} order={2} />
            <Atom x={275} y={58} text="O" color="#dc2626" />
            <text x={298} y={56} className="mech-delta">δ−</text>
            <Bond x1={292} y1={140} x2={346} y2={140} />
            <Atom x={365} y={140} text="R" />
            <Bond x1={258} y1={140} x2={220} y2={140} />
            <Atom x={202} y={140} text="R" />
            <CurvedArrow d="M 164 148 Q 204 102 260 134" />
            <CurvedArrow d="M 282 98 Q 312 80 292 64" />
          </>
        ),
      },
      {
        label: '2. Alkoxide protonated by H₃O⁺ / MeOH',
        render: () => (
          <>
            <Atom x={235} y={142} text="R₂C(H/R′)" />
            <Bond x1={235} y1={124} x2={235} y2={82} />
            <Atom x={235} y={66} text="O" charge="−" color="#dc2626" />
            <LonePair x={260} y={66} angle={90} />
            <Atom x={342} y={66} text="H" />
            <Bond x1={356} y1={66} x2={410} y2={66} />
            <Atom x={436} y={66} text="OH₂⁺" color="#0284c7" />
            <CurvedArrow d="M 268 62 Q 302 30 330 56" />
            <CurvedArrow d="M 382 62 Q 406 34 428 52" />
          </>
        ),
      },
    ],
  },
  {
    id: 'aldol',
    title: 'Aldol Addition',
    tag: 'Enolate C–C bond',
    steps: [
      {
        label: '1. OH⁻ deprotonates α-carbon → enolate',
        render: () => (
          <>
            <Atom x={98} y={76} text="HO" charge="−" color="#dc2626" />
            <LonePair x={122} y={76} angle={90} />
            <Atom x={196} y={76} text="H" />
            <Bond x1={196} y1={90} x2={196} y2={132} />
            <Atom x={196} y={148} text="CH₂" />
            <Bond x1={222} y1={148} x2={288} y2={148} />
            <Atom x={306} y={148} text="C" />
            <Bond x1={306} y1={130} x2={306} y2={84} order={2} />
            <Atom x={306} y={68} text="O" color="#dc2626" />
            <Bond x1={322} y1={148} x2={372} y2={148} />
            <Atom x={388} y={148} text="H" />
            <CurvedArrow d="M 128 72 Q 156 44 184 68" />
            <CurvedArrow d="M 198 112 Q 240 108 258 140" />
            <CurvedArrow d="M 314 106 Q 340 88 322 72" />
          </>
        ),
      },
      {
        label: '2. Enolate attacks second aldehyde carbonyl',
        render: () => (
          <>
            <Atom x={115} y={150} text="RCH=C(O⁻)" color="#0284c7" />
            <Bond x1={165} y1={150} x2={220} y2={150} />
            <Atom x={236} y={150} text="CH₂" charge="−" />
            <LonePair x={236} y={128} angle={0} />
            <Atom x={358} y={136} text="C" />
            <Bond x1={358} y1={118} x2={358} y2={74} order={2} />
            <Atom x={358} y={58} text="O" color="#dc2626" />
            <Bond x1={374} y1={136} x2={420} y2={136} />
            <Atom x={436} y={136} text="H" />
            <CurvedArrow d="M 244 122 Q 294 74 342 126" />
            <CurvedArrow d="M 365 96 Q 392 80 374 62" />
          </>
        ),
      },
    ],
  },
];

export function MechanismPanel({ initialMechanismId = 'sn2' }) {
  const [mechId, setMechId] = useState(initialMechanismId);
  const [stepIdx, setStepIdx] = useState(0);

  const mech = MECHANISMS.find((m) => m.id === mechId) || MECHANISMS[0];
  const safeIdx = Math.min(stepIdx, mech.steps.length - 1);
  const step = mech.steps[safeIdx];

  return (
    <div className="mechanism-studio">
      <div className="chip-row" style={{ marginBottom: 12 }}>
        {MECHANISMS.map((m) => (
          <button
            key={m.id}
            type="button"
            className={`filter-chip ${mech.id === m.id ? 'active' : ''}`}
            onClick={() => {
              setMechId(m.id);
              setStepIdx(0);
            }}
          >
            {m.title}
          </button>
        ))}
      </div>

      <div className="mech-stage">
        <div className="mech-stage-head">
          <div>
            <strong>{mech.title}</strong>
            <span className="saved-type" style={{ marginLeft: 8 }}>{mech.tag}</span>
          </div>
          <span className="mech-step-label">{step.label}</span>
        </div>

        <svg className="mech-svg" viewBox="0 0 540 240" role="img" aria-label={`${mech.title} — ${step.label}`}>
          <defs>
            <marker id="mech-arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
              <polygon points="0 0, 8 3, 0 6" fill="var(--mech-arrow)" />
            </marker>
          </defs>
          {step.render()}
        </svg>

        <div className="mech-stepper">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={safeIdx === 0}
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          >
            ← Prev step
          </button>
          <div className="chip-row">
            {mech.steps.map((s, idx) => (
              <button
                key={s.label}
                type="button"
                className={`filter-chip ${idx === safeIdx ? 'active' : ''}`}
                onClick={() => setStepIdx(idx)}
              >
                Step {idx + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={safeIdx === mech.steps.length - 1}
            onClick={() => setStepIdx((i) => Math.min(mech.steps.length - 1, i + 1))}
          >
            Next step →
          </button>
        </div>

        <div className="phase-legend" style={{ marginTop: 10 }}>
          <span><i style={{ background: 'var(--mech-arrow)' }} /> Curved arrow (2e⁻ pair movement)</span>
          <span><i style={{ background: '#0284c7' }} /> Nucleophile / solvent</span>
          <span><i style={{ background: '#92400e' }} /> Leaving group</span>
        </div>
      </div>
    </div>
  );
}
