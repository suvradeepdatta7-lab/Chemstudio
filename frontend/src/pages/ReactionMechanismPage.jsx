import { useEffect, useRef, useState } from 'react';
import { ChemicalEditor } from '../components/ChemicalEditor.jsx';
import { fetchReactionEngineStatus, predictReactionWithModel, predictReactionProduct, mapReactionAtoms } from '../services/api.js';

const LOSSEN_STEPS = [
  { title: '1 · Deprotonation', detail: 'Hydroxide removes the hydroxamate N–H proton. This activates the substrate for rearrangement.', arrows: ' :OH⁻ → H–N ; N–H bond electrons → N', intermediate: 'R–C(=O)–N⁻–O–C(=O)–R′' },
  { title: '2 · Migration and leaving-group departure', detail: 'The acyl substituent R migrates from carbon to nitrogen while the N–O bond cleaves and the O-acyl fragment departs as carboxylate. These changes are coupled in the rearrangement.', arrows: 'C(acyl)–R bond → N–R ; N–C bond order increases ; N–O bond → O', intermediate: 'R–N=C=O + R′CO₂⁻' },
  { title: '3 · Isocyanate formation', detail: 'The rearrangement produces an isocyanate. This is the product in the reference scheme, not yet the primary amine.', arrows: 'Formation of the N=C=O functional group', intermediate: 'R–N=C=O' },
  { title: '4 · Optional hydrolysis', detail: 'In aqueous work-up, the isocyanate can hydrolyse to a carbamic acid, which then loses carbon dioxide to form a primary amine.', arrows: 'H₂O addition → carbamic acid → CO₂ loss', intermediate: 'R–NH₂ + CO₂' },
];

export function ReactionMechanismPage() {
  const editorRef = useRef(null);
  const [reagent, setReagent] = useState('');
  const [conditions, setConditions] = useState('');
  const [reagentSmiles, setReagentSmiles] = useState('');
  const [topN, setTopN] = useState(5);
  const [status, setStatus] = useState(null);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [substrateSmiles, setSubstrateSmiles] = useState('');
  const [atomMaps, setAtomMaps] = useState({});
  const [mappingBusy, setMappingBusy] = useState('');
  const [showExample, setShowExample] = useState(false);
  const [exampleStep, setExampleStep] = useState(0);

  useEffect(() => {
    fetchReactionEngineStatus().then(setStatus).catch(() => setStatus(null));
  }, []);

  const mapCandidate = async (candidate) => {
    setMappingBusy(candidate.smiles);
    setError('');
    try {
      const mapped = await mapReactionAtoms({
        reactants_smiles: [substrateSmiles, reagentSmiles].filter(Boolean).join('.'),
        products_smiles: candidate.smiles,
      });
      setAtomMaps((current) => ({ ...current, [candidate.smiles]: mapped }));
    } catch (err) {
      setError(err.message || 'Atom mapping is unavailable.');
    } finally {
      setMappingBusy('');
    }
  };

  const predict = async () => {
    setError('');
    setResult(null);
    if (!editorRef.current) {
      setError('The structure editor is still loading.');
      return;
    }
    setBusy(true);
    try {
      const smiles = (await editorRef.current.getSmiles()).trim();
      if (!smiles) throw new Error('Draw at least one substrate first.');
      setSubstrateSmiles(smiles);
      let response;
      if (status?.transformer?.available) {
        response = await predictReactionWithModel({
          reactants_smiles: smiles,
          reagent_smiles: reagentSmiles.trim(),
          conditions: [reagent, conditions].filter(Boolean).join('; '),
          top_n: topN,
        });
      } else {
        response = await predictReactionProduct({
          reactants: smiles,
          reagents: [reagent, reagentSmiles].filter(Boolean).join('; '),
          conditions,
          category: 'organic',
        });
        response = { ...response, engine: 'curated_rules', provider: 'ChemStudio RDKit rule engine' };
      }
      setResult(response);
      if (response.engine === 'curated_rules' && !response.matched) setError(response.message || 'No supported curated rule matched this input.');
      else if (response.engine !== 'curated_rules' && !response.predictions?.length) setError('The prediction model returned no valid product candidates for this input.');
    } catch (err) {
      setError(err.message || 'Reaction prediction failed.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="docs-page rxn-mechanism-page">
      <div className="docs-card">
        <header className="docs-header dash-header">
          <div>
            <h1 className="docs-title">Reaction Mechanism & Product Prediction</h1>
            <p className="docs-lead">Draw starting materials, add reagents and conditions, and use built-in curated RDKit rules, with an optional transformer when configured.</p>
          </div>
          <span className="saved-type">Organic reaction workspace</span>
        </header>

        <section className="panel-section" style={{ paddingTop: 16 }}>
          <div className="section-head">
            <h2>Reaction setup</h2>
            <span className="saved-type">
              {status?.transformer?.available ? 'Transformer endpoint configured' : 'Built-in rules available'}
            </span>
          </div>
          <p className="muted-note">Draw the substrate(s) in the editor. Add any reagent as a structure using SMILES as well as its familiar name. Separate multiple reagent SMILES with dots. Solvent, catalyst and temperature can be entered as conditions.</p>
          <div className="rxn-mech-editor" style={{ height: 390, position: 'relative', border: '1px solid var(--border)', borderRadius: 8, overflow: 'hidden', marginTop: 12 }}>
            <ChemicalEditor onReady={(ketcher) => { editorRef.current = ketcher; }} onError={setError} />
          </div>
          <div className="coord-form" style={{ marginTop: 14 }}>
            <label className="field"><span>Reagent / catalyst names</span><input className="text-input" value={reagent} onChange={(e) => setReagent(e.target.value)} placeholder="e.g. NaBH₄, catalytic H₂SO₄, Pd/C" /></label>
            <label className="field"><span>Reagent / co-reactant SMILES (optional)</span><input className="text-input" value={reagentSmiles} onChange={(e) => setReagentSmiles(e.target.value)} placeholder="e.g. O.O or [BH4-].[Na+]" /></label>
            <label className="field"><span>Solvent / temperature / work-up</span><input className="text-input" value={conditions} onChange={(e) => setConditions(e.target.value)} placeholder="e.g. MeOH, 0 °C; then aqueous work-up" /></label>
            <label className="field"><span>Number of product candidates</span><select className="text-input" value={topN} onChange={(e) => setTopN(Number(e.target.value))}><option value={3}>3 candidates</option><option value={5}>5 candidates</option><option value={10}>10 candidates</option></select></label>
          </div>
          <div className="rxn-equation" style={{ margin: '18px 0', padding: 16, background: 'var(--canvas-bg)', border: '1px solid var(--border-subtle)', borderRadius: 8 }}>
            <strong>Substrate(s)</strong>
            <span className="rxn-arrow"><small>{[reagent, reagentSmiles].filter(Boolean).join(' · ') || 'Reagent / catalyst'}</small><strong>→</strong><small>{conditions || 'Conditions'}</small></span>
            <strong>Predicted products</strong>
          </div>
          <button className="btn btn-primary" type="button" disabled={busy} onClick={predict}>{busy ? 'Predicting products…' : 'Predict possible products'}</button>
          {substrateSmiles && <p className="muted-note" style={{ marginTop: 10 }}>Substrate SMILES: <code>{substrateSmiles}</code></p>}
          {error && <p className="analysis-alert" role="alert" style={{ marginTop: 10 }}>{error}</p>}
          {!status?.transformer?.available && (
            <div className="rxn-card" style={{ marginTop: 14 }}>
              <strong>Prediction service setup required</strong>
              <p className="muted-note">{status?.transformer?.message || 'The transformer service status could not be loaded.'} The Vercel app is not a suitable place to host the model weights and inference worker; the model must run as a separate service.</p>
              <p className="muted-note">See <code>docs/reaction-prediction-engine.md</code> for the RXN-Sandbox deployment architecture and required environment variable.</p>
            </div>
          )}
        </section>

        {result && (
          <section className="panel-section" style={{ paddingTop: 20 }}>
            <div className="section-head"><h2>Predicted product candidates</h2><span className="saved-type">{result.provider || 'Transformer'}</span></div>
            <p className="muted-note">Ranked model outputs. A score is shown only when the inference provider returns one; it is not automatically a calibrated probability.</p>
            {result.engine === 'curated_rules' && <article className="rxn-card" style={{ marginBottom: 14 }}><h3>{result.rule_name || 'No rule matched'}</h3><p><strong>Products:</strong> {result.products || result.message}</p>{result.balanced_equation && <p><strong>Equation:</strong> {result.balanced_equation}</p>}{result.product_smiles && <p className="smiles-box"><strong>RDKit product SMILES:</strong> <code>{result.product_smiles}</code></p>}{result.conditions && <p><strong>Typical conditions:</strong> {result.conditions}</p>}{result.reference && <p><strong>Reference:</strong> {result.reference}</p>}<p className="muted-note">{result.disclaimer}</p></article>}
            <div className="rxn-card-grid" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 14 }}>
              {(result.predictions || []).map((candidate) => (
                <article className="rxn-card" key={candidate.smiles}>
                  <div className="section-head"><h3>Candidate {candidate.rank}</h3>{candidate.model_score != null && <span className="saved-type">Model score: {candidate.model_score.toFixed(3)}</span>}</div>
                  <img alt={`Predicted product candidate ${candidate.rank}`} src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(candidate.svg)}`} style={{ width: '100%', maxWidth: 420, background: '#fff', borderRadius: 8 }} />
                  <p><strong>Formula:</strong> {candidate.formula}</p>
                  <p><strong>Molecular weight:</strong> {candidate.molecular_weight} g/mol</p>
                  <p className="smiles-box"><code>{candidate.smiles}</code></p>
                  <button className="btn btn-secondary" type="button" disabled={mappingBusy === candidate.smiles} onClick={() => mapCandidate(candidate)}>
                    {mappingBusy === candidate.smiles ? 'Mapping atoms…' : 'Map atoms (RXNMapper)'}
                  </button>
                  {atomMaps[candidate.smiles] && <div className="smiles-box" style={{ marginTop: 10 }}>
                    <strong>Atom-mapped reaction:</strong><br /><code>{atomMaps[candidate.smiles].mapped_reaction_smiles}</code>
                    {atomMaps[candidate.smiles].mapping_confidence != null && <p>Mapping confidence: {atomMaps[candidate.smiles].mapping_confidence.toFixed(3)}</p>}
                    <p className="muted-note">{atomMaps[candidate.smiles].note}</p>
                  </div>}
                </article>
              ))}
            </div>
            <p className="muted-note" style={{ marginTop: 12 }}>{result.disclaimer}</p>
          </section>
        )}

        <section className="panel-section" style={{ paddingTop: 20 }}>
          <button className="btn btn-secondary" type="button" onClick={() => setShowExample((v) => !v)}>{showExample ? 'Hide' : 'Show'} worked mechanism example: Lossen rearrangement</button>
          {showExample && <>
            <p className="muted-note" style={{ marginTop: 12 }}>A curated teaching example matching your reference image. This example is separate from the general transformer product predictor.</p>
            <div className="rxn-equation" style={{ padding: 18, margin: '12px 0', background: 'var(--canvas-bg)', border: '1px solid var(--border-subtle)', borderRadius: 8, textAlign: 'center', fontSize: 17 }}>
              <strong>R–C(=O)–NH–O–C(=O)–R′</strong><span className="rxn-arrow"><small>OH⁻ or Δ</small><strong>→</strong></span><strong>R–N=C=O</strong>
            </div>
            <div className="chip-row" style={{ margin: '12px 0' }}>{LOSSEN_STEPS.map((step, index) => <button key={step.title} type="button" className={`filter-chip ${exampleStep === index ? 'active' : ''}`} onClick={() => setExampleStep(index)}>{index + 1}</button>)}</div>
            <article className="rxn-card"><h3>{LOSSEN_STEPS[exampleStep].title}</h3><p>{LOSSEN_STEPS[exampleStep].detail}</p><div className="smiles-box" style={{ marginTop: 10, whiteSpace: 'normal' }}><strong>Electron movement:</strong> {LOSSEN_STEPS[exampleStep].arrows}</div><div className="metric-card" style={{ marginTop: 10 }}><span className="metric-label">Intermediate / outcome</span><div className="metric-primary" style={{ fontSize: 20 }}>{LOSSEN_STEPS[exampleStep].intermediate}</div></div><div className="toolbar-group" style={{ marginTop: 14, justifyContent: 'space-between' }}><button className="btn btn-secondary" disabled={exampleStep === 0} onClick={() => setExampleStep((s) => s - 1)}>Previous</button><span className="muted-note">Step {exampleStep + 1} of {LOSSEN_STEPS.length}</span><button className="btn btn-primary" disabled={exampleStep === LOSSEN_STEPS.length - 1} onClick={() => setExampleStep((s) => s + 1)}>Next</button></div></article>
          </>}
        </section>
      </div>
    </div>
  );
}
