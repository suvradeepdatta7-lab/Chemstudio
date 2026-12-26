import { useState } from 'react';
import { MechanismPanel } from '../components/MechanismPanel.jsx';
import { predictReactionProduct, saveItem } from '../services/api.js';

const ORGANIC_REACTIONS = [
  { name: 'Fischer Esterification', reactants: 'R–COOH + R′–OH', reagents: 'conc. H₂SO₄ (cat.)', conditions: 'Reflux (heat), remove H₂O', products: 'R–COOR′ + H₂O', reversible: true, notes: 'Acid-catalyzed condensation forming an ester.' },
  { name: 'Saponification (Ester Hydrolysis)', reactants: 'R–COOR′ + NaOH', reagents: 'Aqueous NaOH', conditions: 'Heat, then H₃O⁺ workup', products: 'R–COO⁻Na⁺ + R′–OH', reversible: false, notes: 'Irreversible base-promoted hydrolysis.' },
  { name: 'SN2 Nucleophilic Substitution', reactants: 'CH₃–Br + OH⁻', reagents: 'Polar aprotic solvent (DMSO/acetone)', conditions: 'Room temp', products: 'CH₃–OH + Br⁻', reversible: false, notes: 'Concerted backside attack with Walden inversion.' },
  { name: 'Friedel–Crafts Acylation', reactants: 'C₆H₆ + R–COCl', reagents: 'Anhydrous AlCl₃', conditions: 'Dry inert solvent (DCM), 0–25 °C', products: 'C₆H₅–CO–R + HCl', reversible: false, notes: 'Electrophilic aromatic substitution producing an aryl ketone.' },
  { name: 'Nitration of Benzene', reactants: 'C₆H₆ + HNO₃', reagents: 'conc. H₂SO₄', conditions: '50–60 °C', products: 'C₆H₅–NO₂ + H₂O', reversible: false, notes: 'Generates nitronium ion (NO₂⁺) electrophile.' },
  { name: 'Grignard Addition to Ketone', reactants: 'R₂C=O + R′–MgBr', reagents: '1. Dry Et₂O / THF   2. H₃O⁺', conditions: 'Anhydrous, 0 °C → RT', products: 'R₂R′C–OH', reversible: false, notes: 'Forms a new C–C bond yielding a tertiary alcohol.' },
  { name: 'Catalytic Hydrogenation', reactants: 'R–CH=CH–R′ + H₂', reagents: 'Pd/C, Pt, or Raney Ni', conditions: '1–5 atm H₂, EtOH/EtOAc', products: 'R–CH₂–CH₂–R′', reversible: false, notes: 'Syn addition of H₂ across alkenes or alkynes.' },
  { name: 'Diels–Alder Cycloaddition', reactants: '1,3-Butadiene + Ethene', reagents: 'Thermal', conditions: 'Heat (concerted [4+2])', products: 'Cyclohexene', reversible: true, notes: 'Stereospecific pericyclic ring-forming reaction.' },
];

const COORDINATION_REACTIONS = [
  { name: 'Ammine Ligand Substitution (Deep Blue Copper)', reactants: '[Cu(H₂O)₆]²⁺ (pale blue) + 4 NH₃', reagents: 'Excess aqueous NH₃', conditions: 'Room temp, aqueous', products: '[Cu(NH₃)₄(H₂O)₂]²⁺ (deep blue) + 4 H₂O', reversible: true, notes: 'Classic ligand exchange shifting λmax and color.' },
  { name: 'Cobalt Aqua / Chloro Equilibrium', reactants: '[Co(H₂O)₆]²⁺ (pink, Oct) + 4 Cl⁻', reagents: 'conc. HCl', conditions: 'Heat favors blue tetrahedral side', products: '[CoCl₄]²⁻ (blue, Tet) + 6 H₂O', reversible: true, notes: 'Switches geometry between CN 6 (Oh) and CN 4 (Td).' },
  { name: 'Chelate Effect (Ethylenediamine)', reactants: '[Ni(H₂O)₆]²⁺ + 3 en', reagents: 'Ethylenediamine (bidentate)', conditions: 'Aqueous, room temp', products: '[Ni(en)₃]²⁺ + 6 H₂O', reversible: true, notes: 'Thermodynamically favored by large positive ΔS (3 → 7 particles).' },
  { name: 'Trans-Effect Synthesis of Cisplatin', reactants: '[PtCl₄]²⁻ + 2 NH₃', reagents: 'Sequential substitution', conditions: 'Aqueous K₂[PtCl₄]', products: 'cis-[PtCl₂(NH₃)₂] + 2 Cl⁻', reversible: false, notes: 'Cl⁻ has stronger trans-directing power than NH₃, yielding the cis isomer.' },
  { name: 'Ferricyanide / Ferrocyanide Redox', reactants: '2 [Fe(CN)₆]⁴⁻ (d⁶, diamagnetic)', reagents: 'H₂O₂ / Cl₂ (oxidant)', conditions: 'Aqueous', products: '2 [Fe(CN)₆]³⁻ (d⁵, paramagnetic, low-spin)', reversible: true, notes: 'Outer-sphere electron transfer switching magnetism from diamagnetic to paramagnetic.' },
  { name: 'Iron(III) Thiocyanate Test', reactants: '[Fe(H₂O)₆]³⁺ + SCN⁻', reagents: 'KSCN', conditions: 'Acidic aqueous, RT', products: '[Fe(H₂O)₅(SCN)]²⁺ (blood red) + H₂O', reversible: true, notes: 'Strong ligand-to-metal charge transfer (LMCT) band.' },
];

export function ReactionsLabPage({ user, onOpenAuth, onOpenKetcherReaction }) {
  const [tab, setTab] = useState('builder'); // Default right on Auto-Detect Builder!
  const [custom, setCustom] = useState({
    category: 'auto',
    name: '',
    reactants: '',
    reagents: '',
    solvent: '',
    temperature: '',
    yield: '',
    products: '',
    reversible: false,
    notes: '',
  });
  const [detected, setDetected] = useState(null);
  const [detecting, setDetecting] = useState(false);
  const [notice, setNotice] = useState('');
  const [selectedMechId, setSelectedMechId] = useState('sn2');

  const arrow = custom.reversible ? '⇌' : '→';
  const equationText = `${custom.reactants || 'Reactants'}  ${arrow}[${[custom.reagents, custom.solvent, custom.temperature].filter(Boolean).join(', ') || 'conditions'}]  ${custom.products || 'Products'}${custom.yield ? ` (${custom.yield})` : ''}`;

  const handleAutoDetect = async () => {
    if (!custom.reactants.trim()) {
      setNotice('Enter reactants first (e.g. "salicylic acid + acetic anhydride" or "[Cu(H2O)6]2+ + NH3").');
      return;
    }
    setDetecting(true);
    setDetected(null);
    setNotice('');
    try {
      const res = await predictReactionProduct({
        reactants: custom.reactants,
        reagents: custom.reagents,
        conditions: `${custom.solvent} ${custom.temperature}`.trim(),
        category: custom.category,
      });
      setDetected(res);
      if (res.matched) {
        setCustom((prev) => ({
          ...prev,
          name: prev.name || res.rule_name,
          products: res.products,
          reversible: Boolean(res.reversible),
          notes: res.reference,
        }));
        setNotice(`Auto-detected: ${res.rule_name}`);
      } else {
        setNotice(res.message);
      }
    } catch (err) {
      setNotice(err.message || 'Auto-detection failed.');
    } finally {
      setDetecting(false);
    }
  };

  const handleCopyEquation = async () => {
    try {
      await navigator.clipboard.writeText(detected?.balanced_equation || equationText);
      setNotice('Equation copied to clipboard.');
    } catch {
      setNotice('Could not access clipboard.');
    }
  };

  const handleSaveCustom = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!custom.name.trim() || !custom.reactants.trim() || !custom.products.trim()) {
      setNotice('Enter a name, reactants, and products (or click Auto-Detect Product) before saving.');
      return;
    }
    try {
      await saveItem({
        title: `${custom.name.trim()} (${detected?.category || custom.category})`,
        item_type: 'reaction',
        structure_data: detected?.balanced_equation || equationText,
        format: 'txt',
        metadata: {
          category: detected?.category || custom.category,
          catalyst: custom.reagents,
          solvent: custom.solvent,
          temperature: custom.temperature,
          yield: custom.yield,
          reversible: custom.reversible,
          notes: custom.notes,
        },
      });
      setNotice(`Saved "${custom.name}" to My Projects.`);
    } catch (err) {
      setNotice(err.message || 'Could not save reaction.');
    }
  };

  const activeList = tab === 'organic' ? ORGANIC_REACTIONS : COORDINATION_REACTIONS;

  return (
    <div className="docs-page rxn-lab-page">
      <div className="docs-card">
        <header className="docs-header dash-header">
          <div>
            <h1 className="docs-title">Reactions Lab — Organic &amp; Coordination</h1>
            <p className="docs-lead">
              Enter reactants to <strong>auto-detect textbook products</strong>, browse curated
              organic &amp; coordination reactions, or draw schemes in Ketcher.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={onOpenKetcherReaction}>
            Draw in Ketcher Reaction Mode
          </button>
        </header>

        <div className="chip-row" style={{ marginTop: 14, marginBottom: 14 }}>
          <button type="button" className={`filter-chip ${tab === 'builder' ? 'active' : ''}`} onClick={() => setTab('builder')}>
            Auto-Detect Product Builder
          </button>
          <button type="button" className={`filter-chip ${tab === 'mechanisms' ? 'active' : ''}`} onClick={() => setTab('mechanisms')}>
            Mechanisms (Curved Arrows)
          </button>
          <button type="button" className={`filter-chip ${tab === 'organic' ? 'active' : ''}`} onClick={() => setTab('organic')}>
            Organic Reactions ({ORGANIC_REACTIONS.length})
          </button>
          <button type="button" className={`filter-chip ${tab === 'coordination' ? 'active' : ''}`} onClick={() => setTab('coordination')}>
            Coordination Reactions ({COORDINATION_REACTIONS.length})
          </button>
        </div>

        {tab === 'mechanisms' ? (
          <MechanismPanel key={selectedMechId} initialMechanismId={selectedMechId} />
        ) : tab !== 'builder' ? (
          <div className="rxn-grid">
            {activeList.map((r) => (
              <div key={r.name} className="rxn-card">
                <div className="rxn-card-head">
                  <h3>{r.name}</h3>
                  <span className="saved-type">{r.reversible ? 'Reversible' : 'Irreversible'}</span>
                </div>
                <div className="rxn-equation">
                  <span>{r.reactants}</span>
                  <span className="rxn-arrow">
                    <small>{r.reagents}</small>
                    <strong>{r.reversible ? '⇌' : '→'}</strong>
                    <small>{r.conditions}</small>
                  </span>
                  <span>{r.products}</span>
                </div>
                <p className="muted-note">{r.notes}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="rxn-builder">
            <div className="coord-form">
              <label className="field">
                <span>Reaction type</span>
                <select
                  className="text-input"
                  value={custom.category}
                  onChange={(e) => setCustom((p) => ({ ...p, category: e.target.value }))}
                >
                  <option value="auto">Auto-detect (Organic or Coordination)</option>
                  <option value="organic">Organic reaction</option>
                  <option value="coordination">Coordination compound reaction</option>
                </select>
              </label>
              <label className="field">
                <span>Reaction title (auto-filled)</span>
                <input type="text" className="text-input" placeholder="e.g. Aspirin Synthesis" value={custom.name} onChange={(e) => setCustom((p) => ({ ...p, name: e.target.value }))} />
              </label>
              <label className="field">
                <span>Reactants (names, formulas, or SMILES)</span>
                <input type="text" className="text-input" placeholder="e.g. salicylic acid + acetic anhydride" value={custom.reactants} onChange={(e) => setCustom((p) => ({ ...p, reactants: e.target.value }))} />
              </label>
              <label className="field">
                <span>Catalyst / Reagent</span>
                <input type="text" className="text-input" placeholder="e.g. H2SO4, NH3, AlCl3, hv" value={custom.reagents} onChange={(e) => setCustom((p) => ({ ...p, reagents: e.target.value }))} />
              </label>
              <label className="field">
                <span>Products (auto-detected)</span>
                <input type="text" className="text-input" placeholder="Click Auto-Detect Product →" value={custom.products} onChange={(e) => setCustom((p) => ({ ...p, products: e.target.value }))} />
              </label>
              <label className="field">
                <span>Solvent / Temp / Yield</span>
                <input type="text" className="text-input" placeholder="e.g. H2O, 60 °C, 86%" value={custom.solvent} onChange={(e) => setCustom((p) => ({ ...p, solvent: e.target.value }))} />
              </label>
            </div>

            <div className="toolbar-group" style={{ marginTop: 12 }}>
              <button type="button" className="btn btn-primary" onClick={handleAutoDetect} disabled={detecting}>
                {detecting ? 'Detecting…' : 'Auto-Detect Product'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleSaveCustom}>
                {user ? 'Save reaction' : 'Sign in to Save'}
              </button>
              <button type="button" className="btn btn-secondary" onClick={handleCopyEquation}>
                Copy equation
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCustom((p) => ({ ...p, reactants: 'CH3COOH + C2H5OH', reagents: 'conc. H2SO4', name: '', products: '' }))}
              >
                Try: CH₃COOH + EtOH
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCustom((p) => ({ ...p, reactants: 'CC=C', reagents: 'HBr', name: '', products: '' }))}
              >
                Try: SMILES Propene + HBr
              </button>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setCustom((p) => ({ ...p, reactants: 'acetone', reagents: 'NaBH4', name: '', products: '' }))}
              >
                Try: Acetone + NaBH₄
              </button>
            </div>

            {detected?.matched && (
              <div className="coord-result" style={{ marginTop: 14 }}>
                <div className="coord-result-head">
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 15 }}>{detected.rule_name}</div>
                    <div className="muted-note">Textbook reference: {detected.reference}</div>
                  </div>
                  <span className="mag-badge dia">{detected.category}</span>
                </div>
                <div className="rxn-equation" style={{ marginTop: 10 }}>
                  <strong>{detected.balanced_equation}</strong>
                </div>
                {detected.magnetism_change && (
                  <p className="muted-note" style={{ marginTop: 8 }}>
                    <strong>Magnetism / geometry:</strong> {detected.magnetism_change}
                  </p>
                )}
                {detected.mechanism_id && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    style={{ marginTop: 10 }}
                    onClick={() => {
                      setSelectedMechId(detected.mechanism_id);
                      setTab('mechanisms');
                    }}
                  >
                    View Curved-Arrow Mechanism →
                  </button>
                )}
                <p className="viewer3d-disclaimer" style={{ marginTop: 8 }}>{detected.disclaimer}</p>
              </div>
            )}

            {notice && <p className="muted-note" style={{ marginTop: 10 }}>{notice}</p>}
          </div>
        )}
      </div>
    </div>
  );
}
