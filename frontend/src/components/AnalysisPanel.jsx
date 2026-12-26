import { useState } from 'react';
import { parseFormulaParts } from '../utils/chemistry.js';
import { AlertIcon, CheckIcon, CopyIcon, FlaskIcon } from './Icons.jsx';

function FormattedFormula({ formula }) {
  const parts = parseFormulaParts(formula);
  return (
    <span className="formula-value">
      {parts.map((part) =>
        part.isSub ? <sub key={part.key}>{part.text}</sub> : <span key={part.key}>{part.text}</span>
      )}
    </span>
  );
}

function getCompositionEntries(composition) {
  if (!composition) return [];

  const entries = [
    { key: 'C', label: 'Carbon (C)', value: composition.carbon },
    { key: 'H', label: 'Hydrogen (H)', value: composition.hydrogen },
    { key: 'N', label: 'Nitrogen (N)', value: composition.nitrogen },
    { key: 'O', label: 'Oxygen (O)', value: composition.oxygen },
    { key: 'S', label: 'Sulfur (S)', value: composition.sulfur },
    { key: 'P', label: 'Phosphorus (P)', value: composition.phosphorus },
    { key: 'F', label: 'Fluorine (F)', value: composition.fluorine },
    { key: 'Cl', label: 'Chlorine (Cl)', value: composition.chlorine },
    { key: 'Br', label: 'Bromine (Br)', value: composition.bromine },
    { key: 'I', label: 'Iodine (I)', value: composition.iodine },
  ];

  const nonZero = entries.filter((item) => item.value > 0);

  if (composition.other_elements && typeof composition.other_elements === 'object') {
    for (const [symbol, count] of Object.entries(composition.other_elements)) {
      if (count > 0) {
        nonZero.push({ key: symbol, label: symbol, value: count });
      }
    }
  }

  if (composition.halogens > 0) {
    nonZero.push({
      key: 'halogens',
      label: 'Halogens (total)',
      value: composition.halogens,
      highlight: true,
    });
  }

  return nonZero;
}

export function AnalysisPanel({
  analysis,
  isAnalyzing,
  error,
  validationIssues,
  autoAnalyze,
  onToggleAutoAnalyze,
  onAnalyze,
  editorReady,
  apiStatus,
  iupacInfo,
  iupacLoading,
  onOpenSpectroscopy,
}) {
  const [copied, setCopied] = useState(false);
  const [copiedIupac, setCopiedIupac] = useState(false);

  const handleCopySmiles = async () => {
    if (!analysis?.canonical_smiles) return;
    try {
      await navigator.clipboard.writeText(analysis.canonical_smiles);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleCopyIupac = async () => {
    if (!iupacInfo?.iupac_name) return;
    try {
      await navigator.clipboard.writeText(iupacInfo.iupac_name);
      setCopiedIupac(true);
      setTimeout(() => setCopiedIupac(false), 1800);
    } catch {
      setCopiedIupac(false);
    }
  };

  const compositionEntries = getCompositionEntries(analysis?.composition);
  const functionalGroups = analysis?.functional_groups || [];

  return (
    <aside className="analysis-panel" aria-label="Molecular analysis dashboard">
      <div className="analysis-header">
        <div>
          <h2 className="analysis-title">Molecular Analysis</h2>
          <p className="analysis-engine-meta">
            RDKit {apiStatus.rdkitVersion ? `v${apiStatus.rdkitVersion}` : 'backend'}
          </p>
        </div>

        <label className="auto-toggle" title="Automatically re-analyze after editing stops">
          <input
            type="checkbox"
            checked={autoAnalyze}
            onChange={(e) => onToggleAutoAnalyze(e.target.checked)}
          />
          <span>Auto</span>
        </label>
      </div>

      <div className="analysis-body">
        {isAnalyzing && (
          <div className="analysis-state state-loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>Analyzing structure with RDKit…</span>
          </div>
        )}

        {!isAnalyzing && error && (
          <div className="analysis-alert alert-error" role="alert">
            <div className="alert-head">
              <AlertIcon size={15} />
              <strong>Analysis error</strong>
            </div>
            <p>{error}</p>
            {validationIssues?.length > 1 && (
              <ul className="issue-list">
                {validationIssues.map((issue, idx) => (
                  <li key={`${issue.type}-${idx}`}>{issue.message}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {!isAnalyzing && !error && !analysis && (
          <div className="analysis-empty">
            <FlaskIcon size={24} />
            <h3>No molecule analyzed yet</h3>
            <p>
              Draw a structure in Ketcher, insert a template, import a SMILES/name via OPSIN, then
              click <strong>Analyze</strong>.
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={onAnalyze}
              disabled={!editorReady}
            >
              Analyze canvas
            </button>
          </div>
        )}

        {analysis && (
          <div className={`analysis-results ${isAnalyzing ? 'is-refreshing' : ''}`}>
            <div className="validation-banner valid">
              <div className="validation-head">
                <CheckIcon size={14} />
                <span>Valid structure ({analysis.input_format.toUpperCase()})</span>
              </div>
              {analysis.validation?.warnings?.length > 0 && (
                <p className="validation-warning">{analysis.validation.warnings[0]}</p>
              )}
              <p className="validation-note">
                Checked by RDKit for syntax, connectivity, and valence (not experimental stability).
              </p>
            </div>

            <div className="metric-grid">
              <div className="metric-card">
                <span className="metric-label">Molecular formula</span>
                <div className="metric-primary">
                  <FormattedFormula formula={analysis.molecular_formula} />
                </div>
              </div>

              <div className="metric-card">
                <span className="metric-label">Molecular weight</span>
                <div className="metric-primary">
                  {analysis.molecular_weight.toFixed(2)}
                  <span className="metric-unit"> g/mol</span>
                </div>
                <div className="metric-sub">
                  Exact: {analysis.exact_molecular_weight.toFixed(6)} Da
                </div>
              </div>
            </div>

            <section className="panel-section">
              <div className="section-head">
                <h3>Canonical SMILES</h3>
                <button
                  type="button"
                  className="btn-link"
                  onClick={handleCopySmiles}
                  title="Copy canonical SMILES to clipboard"
                >
                  {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
              <div className="smiles-box" title={analysis.canonical_smiles}>
                <code>{analysis.canonical_smiles}</code>
              </div>
            </section>

            {/* Phase 6.1 Functional Group Identification */}
            <section className="panel-section">
              <h3>Functional groups ({functionalGroups.length})</h3>
              {functionalGroups.length === 0 ? (
                <p className="muted-note">No listed organic functional groups matched.</p>
              ) : (
                <ul className="fg-list">
                  {functionalGroups.map((fg) => (
                    <li key={fg.id} className="fg-item" title={fg.note || fg.smarts}>
                      <div>
                        <span className="fg-name">{fg.name}</span>
                        <span className="fg-atoms">
                          atoms: {fg.atom_indices.join(', ')}
                        </span>
                      </div>
                      <span className="fg-count">×{fg.count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="panel-section">
              <h3>Structure &amp; atom composition</h3>
              <div className="stat-strip">
                <div>
                  <span>Total atoms</span>
                  <strong>{analysis.atom_count}</strong>
                </div>
                <div>
                  <span>Heavy atoms</span>
                  <strong>{analysis.heavy_atom_count}</strong>
                </div>
                <div>
                  <span>Bonds</span>
                  <strong>{analysis.bond_count}</strong>
                </div>
              </div>

              <dl className="kv-list">
                {compositionEntries.map((item) => (
                  <div
                    key={item.key}
                    className={`kv-row ${item.highlight ? 'kv-row-accent' : ''}`}
                  >
                    <dt>{item.label}</dt>
                    <dd>{item.value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className="panel-section">
              <h3>Physicochemical properties</h3>
              <dl className="kv-list">
                <div className="kv-row">
                  <dt>LogP (Crippen)</dt>
                  <dd>{analysis.logp.toFixed(3)}</dd>
                </div>
                <div className="kv-row">
                  <dt>TPSA</dt>
                  <dd>{analysis.tpsa.toFixed(2)} Å²</dd>
                </div>
                <div className="kv-row">
                  <dt>H-bond donors</dt>
                  <dd>{analysis.h_bond_donors}</dd>
                </div>
                <div className="kv-row">
                  <dt>H-bond acceptors</dt>
                  <dd>{analysis.h_bond_acceptors}</dd>
                </div>
                <div className="kv-row">
                  <dt>Rotatable bonds</dt>
                  <dd>{analysis.rotatable_bonds}</dd>
                </div>
                <div className="kv-row">
                  <dt>Ring count</dt>
                  <dd>{analysis.ring_count}</dd>
                </div>
              </dl>
            </section>

            <section className="panel-section">
              <div className="section-head">
                <h3>IUPAC name</h3>
                {iupacInfo?.iupac_name && (
                  <button
                    type="button"
                    className="btn-link"
                    onClick={handleCopyIupac}
                    title="Copy IUPAC name to clipboard"
                  >
                    {copiedIupac ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                    <span>{copiedIupac ? 'Copied' : 'Copy'}</span>
                  </button>
                )}
              </div>

              {iupacLoading ? (
                <p className="muted-note">Looking up IUPAC name in PubChem…</p>
              ) : iupacInfo?.found && iupacInfo?.iupac_name ? (
                <div className="iupac-box">
                  <div className="iupac-name">{iupacInfo.iupac_name}</div>
                  {iupacInfo.common_name &&
                    iupacInfo.common_name.toLowerCase() !== iupacInfo.iupac_name.toLowerCase() && (
                      <div className="iupac-common">Common: {iupacInfo.common_name}</div>
                    )}
                  <div className="iupac-source">
                    Source: {iupacInfo.source}
                    {iupacInfo.source_url && iupacInfo.pubchem_cid ? (
                      <>
                        {' · '}
                        <a
                          href={iupacInfo.source_url}
                          target="_blank"
                          rel="noreferrer"
                        >
                          CID {iupacInfo.pubchem_cid}
                        </a>
                      </>
                    ) : null}
                  </div>
                </div>
              ) : (
                <p className="muted-note">
                  {iupacInfo?.message || 'Not found in PubChem (novel or unlisted structure).'}
                </p>
              )}
            </section>

            <section className="panel-section">
              <div className="section-head">
                <h3>Spectroscopy (Est.)</h3>
                <button
                  type="button"
                  className="btn-link"
                  onClick={onOpenSpectroscopy}
                >
                  Open charts
                </button>
              </div>
              <dl className="kv-list">
                <div className="kv-row">
                  <dt>IR bands</dt>
                  <dd>Available</dd>
                </div>
                <div className="kv-row">
                  <dt>¹H &amp; ¹³C NMR</dt>
                  <dd>Available</dd>
                </div>
              </dl>
            </section>
          </div>
        )}
      </div>

      <div className="analysis-footer">
        <span>Name↔Structure: OPSIN &amp; PubChem · 3D: ETKDGv3</span>
      </div>
    </aside>
  );
}
