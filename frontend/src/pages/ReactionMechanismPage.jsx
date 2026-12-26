import { useRef, useState } from 'react';
import { ChemicalEditor } from '../components/ChemicalEditor.jsx';

const STEPS = [
  {
    title: '1 · Base removes the N–H proton',
    detail: 'Hydroxide acts as a Brønsted base and removes the proton from the hydroxamate nitrogen. Draw the N–H bond electrons onto nitrogen to give the N-centred anion.',
    arrows: ' :OH⁻ → H–N  ;  N–H bond → N',
    intermediate: 'R–C(=O)–N⁻–O–C(=O)–R′',
  },
  {
    title: '2 · 1,2-Migration and loss of carboxylate',
    detail: 'The R group attached to the original acyl carbon migrates from carbon to nitrogen as the N–C bond order increases. At the same time, the N–O bond cleaves and the O-acyl fragment leaves as carboxylate (R′CO₂⁻). These bond changes are coupled in the rearrangement.',
    arrows: ' C(acyl)–R bond → N–R  ;  N lone pair → N=C  ;  N–O bond → O',
    intermediate: 'R–N=C=O  +  R′CO₂⁻',
  },
  {
    title: '3 · Isocyanate product',
    detail: 'The rearrangement product is an isocyanate, R–N=C=O. This is the product shown in your reference image. It is not yet the primary amine.',
    arrows: 'The N=C=O unit is the isocyanate functional group.',
    intermediate: 'R–N=C=O',
  },
  {
    title: '4 · Optional hydrolysis work-up',
    detail: 'If water is present, the isocyanate can hydrolyse to a carbamic acid, which loses CO₂ to give the primary amine R–NH₂. This is a follow-on reaction, not the isocyanate-forming rearrangement itself.',
    arrows: 'H₂O addition → carbamic acid → −CO₂',
    intermediate: 'R–NH₂  +  CO₂',
  },
];

export function ReactionMechanismPage() {
  const editorRef = useRef(null);
  const [reagent, setReagent] = useState('OH⁻');
  const [catalyst, setCatalyst] = useState('');
  const [conditions, setConditions] = useState('Aqueous base or heat (Δ)');
  const [activeStep, setActiveStep] = useState(0);
  const [scheme, setScheme] = useState('');
  const [error, setError] = useState('');

  const readSubstrate = async () => {
    if (!editorRef.current) {
      setError('Wait for the chemical editor to finish loading.');
      return;
    }
    try {
      const smiles = (await editorRef.current.getSmiles()).trim();
      if (!smiles) {
        setError('Draw the substrate in the editor first.');
        return;
      }
      setScheme(smiles);
      setError('');
    } catch {
      setError('Could not read the drawn structure. Check that the structure is chemically valid.');
    }
  };

  return (
    <div className="docs-page rxn-mechanism-page">
      <div className="docs-card">
        <header className="docs-header dash-header">
          <div>
            <h1 className="docs-title">Reaction Mechanism</h1>
            <p className="docs-lead">Draw a substrate, annotate the reaction arrow with reagents/catalysts and study a curated, stepwise electron-pushing mechanism.</p>
          </div>
          <span className="saved-type">Mechanism workspace · Preview</span>
        </header>

        <section className="panel-section" style={{ paddingTop: 16 }}>
          <h2>Reaction setup</h2>
          <p className="muted-note">The editor below is for the substrate structure. Reagents and conditions are displayed above the reaction arrow, as in a conventional organic reaction scheme.</p>
          <div className="rxn-mech-editor" style={{ height: 390, position: 'relative', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', marginTop: 12 }}>
            <ChemicalEditor onReady={(ketcher) => { editorRef.current = ketcher; }} onError={setError} />
          </div>
          <div className="coord-form" style={{ marginTop: 14 }}>
            <label className="field"><span>Reagent (above arrow)</span><input className="text-input" value={reagent} onChange={(e) => setReagent(e.target.value)} placeholder="e.g. OH⁻, H₂O, NaBH₄" /></label>
            <label className="field"><span>Catalyst (above arrow)</span><input className="text-input" value={catalyst} onChange={(e) => setCatalyst(e.target.value)} placeholder="e.g. acid/base catalyst (optional)" /></label>
            <label className="field"><span>Solvent / temperature / conditions</span><input className="text-input" value={conditions} onChange={(e) => setConditions(e.target.value)} /></label>
          </div>
          <div className="rxn-equation" style={{ margin: '18px 0', padding: 16, background: 'var(--canvas-bg)', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
            <strong>Substrate</strong>
            <span className="rxn-arrow"><small>{[reagent, catalyst].filter(Boolean).join(' · ') || 'Reagents'}</small><strong>→</strong><small>{conditions}</small></span>
            <strong>Product</strong>
          </div>
          <button className="btn btn-primary" type="button" onClick={readSubstrate}>Read drawn substrate</button>
          {scheme && <p className="muted-note" style={{ marginTop: 10 }}>Captured substrate SMILES: <code>{scheme}</code></p>}
          {error && <p className="analysis-alert" role="alert" style={{ marginTop: 10 }}>{error}</p>}
        </section>

        <section className="panel-section" style={{ paddingTop: 20 }}>
          <div className="section-head"><h2>Worked mechanism: Lossen rearrangement</h2><span className="saved-type">Curated example</span></div>
          <p className="muted-note">This matches your reference: an O-acyl hydroxamic acid rearranges to an isocyanate under base or heat. The generic R and R′ groups are retained to make the atom migration clear.</p>
          <div className="rxn-equation" style={{ padding: 18, margin: '12px 0', background: 'var(--canvas-bg)', border: '1px solid var(--border-subtle)', borderRadius: 8, textAlign: 'center', fontSize: 17 }}>
            <strong>R–C(=O)–NH–O–C(=O)–R′</strong>
            <span className="rxn-arrow"><small>{reagent}{catalyst ? ' · ' + catalyst : ''}</small><strong>→</strong><small>{conditions}</small></span>
            <strong>R–N=C=O</strong>
          </div>
          <div className="chip-row" style={{ margin: '12px 0' }}>
            {STEPS.map((step, index) => <button key={step.title} type="button" className={`filter-chip ${activeStep === index ? 'active' : ''}`} onClick={() => setActiveStep(index)}>{index + 1}</button>)}
          </div>
          <article className="rxn-card">
            <h3>{STEPS[activeStep].title}</h3>
            <p>{STEPS[activeStep].detail}</p>
            <div className="smiles-box" style={{ marginTop: 10, whiteSpace: 'normal' }}><strong>Electron movement:</strong> {STEPS[activeStep].arrows}</div>
            <div className="metric-card" style={{ marginTop: 10 }}><span className="metric-label">Intermediate / outcome</span><div className="metric-primary" style={{ fontSize: 20 }}>{STEPS[activeStep].intermediate}</div></div>
            <div className="toolbar-group" style={{ marginTop: 14, justifyContent: 'space-between' }}>
              <button className="btn btn-secondary" type="button" disabled={activeStep === 0} onClick={() => setActiveStep((s) => s - 1)}>Previous step</button>
              <span className="muted-note">Step {activeStep + 1} of {STEPS.length}</span>
              <button className="btn btn-primary" type="button" disabled={activeStep === STEPS.length - 1} onClick={() => setActiveStep((s) => s + 1)}>Next step</button>
            </div>
          </article>
          <div className="panel-section" style={{ marginTop: 16 }}>
            <h3>References used for this worked example</h3>
            <ul className="docs-list">
              <li><a href="https://archive.nptel.ac.in/content/storage2/courses/104103022/download/module8.pdf" target="_blank" rel="noreferrer">NPTEL / IITs & IISc — Principles of Organic Synthesis, Lossen rearrangement</a></li>
              <li><a href="https://onlinelibrary.wiley.com/doi/10.1002/9780470638859.conrr398" target="_blank" rel="noreferrer">Wiley — Lossen Rearrangement (reaction overview and mechanism)</a></li>
              <li><a href="https://www.rdkit.org/docs/GettingStartedInPython.html#chemical-reactions" target="_blank" rel="noreferrer">RDKit documentation — reaction SMARTS and reaction drawing (for the planned product engine)</a></li>
            </ul>
          </div>
          <p className="muted-note" style={{ marginTop: 12 }}>Scientific note: the exact arrow-pushing is best interpreted as a coupled rearrangement/elimination after deprotonation; avoid treating the displayed generic intermediate formulas as a complete atom-mapped transition-state calculation.</p>
        </section>
      </div>
    </div>
  );
}
