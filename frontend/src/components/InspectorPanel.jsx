const PLANNED_ANALYSIS = [
  'Molecular formula',
  'Molecular weight',
  'SMILES string',
  'Structure validation',
  'IUPAC name',
  'Functional groups',
  'Reaction drawing',
  'File export',
];

export function InspectorPanel({ documentName, loadedFile, apiStatus }) {
  const apiText =
    apiStatus.state === 'online'
      ? `Online (${apiStatus.version || 'v0.1.0'})`
      : apiStatus.state === 'checking'
        ? 'Checking…'
        : 'Not reachable';

  return (
    <aside className="inspector" aria-label="Workspace details">
      <div className="inspector-section">
        <h2 className="inspector-heading">Document</h2>
        <dl className="kv-list">
          <div className="kv-row">
            <dt>Name</dt>
            <dd>{documentName}</dd>
          </div>
          <div className="kv-row">
            <dt>Mode</dt>
            <dd>{loadedFile ? 'Local preview' : 'Blank draft'}</dd>
          </div>
          <div className="kv-row">
            <dt>Format</dt>
            <dd>{loadedFile ? loadedFile.format : 'None selected'}</dd>
          </div>
          <div className="kv-row">
            <dt>Size</dt>
            <dd>{loadedFile ? loadedFile.sizeLabel : '—'}</dd>
          </div>
        </dl>
      </div>

      <div className="inspector-section">
        <h2 className="inspector-heading">Engine status</h2>
        <dl className="kv-list">
          <div className="kv-row">
            <dt>FastAPI</dt>
            <dd className={apiStatus.state === 'online' ? 'text-ok' : 'text-muted'}>{apiText}</dd>
          </div>
          <div className="kv-row">
            <dt>RDKit</dt>
            <dd>{apiStatus.rdkitInstalled ? 'Installed' : 'Pending'}</dd>
          </div>
          <div className="kv-row">
            <dt>Editor</dt>
            <dd>Ketcher (planned)</dd>
          </div>
        </dl>
      </div>

      <div className="inspector-section">
        <h2 className="inspector-heading">Analysis roadmap</h2>
        <ul className="roadmap-list">
          {PLANNED_ANALYSIS.map((item) => (
            <li key={item} className="roadmap-item">
              <span>{item}</span>
              <span className="roadmap-status">Planned</span>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
