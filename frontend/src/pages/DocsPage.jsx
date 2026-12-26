export function DocsPage({ apiStatus }) {
  return (
    <div className="docs-page">
      <article className="docs-card">
        <header className="docs-header">
          <h1 className="docs-title">ChemStudio Documentation</h1>
          <p className="docs-lead">
            Open-source chemical drawing and molecular analysis powered by Ketcher, React,
            FastAPI, and RDKit.
          </p>
        </header>

        <section className="docs-section">
          <h2>Architecture</h2>
          <dl className="docs-stack">
            <div>
              <dt>Frontend</dt>
              <dd>React 18, JavaScript, Vite 6, Ketcher 3.21 (standalone WASM)</dd>
            </div>
            <div>
              <dt>Backend</dt>
              <dd>
                Python 3.12, FastAPI, Pydantic, Uvicorn (
                <strong>{apiStatus.state === 'online' ? 'online' : 'offline'}</strong>)
              </dd>
            </div>
            <div>
              <dt>Cheminformatics</dt>
              <dd>
                RDKit{' '}
                {apiStatus.rdkitVersion ? `v${apiStatus.rdkitVersion}` : '(check backend status)'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="docs-section">
          <h2>REST API endpoints</h2>
          <ul className="endpoint-list">
            <li>
              <code>GET /api/health</code> — Backend health and RDKit version
            </li>
            <li>
              <code>GET /api/capabilities</code> — Active and planned ChemStudio modules
            </li>
            <li>
              <code>POST /api/chemistry/structure</code> — Standardize SMILES, MOL, or SDF
            </li>
            <li>
              <code>POST /api/chemistry/smiles</code> — Convert SMILES to canonical form and 2D MOL
            </li>
            <li>
              <code>POST /api/chemistry/validate</code> — Validate syntax, connectivity, and valence
            </li>
            <li>
              <code>POST /api/chemistry/analyze</code> — Full formula, masses, composition, and descriptors
            </li>
            <li>
              <code>POST /api/chemistry/convert</code> — Convert between SMILES, MOL V2000/V3000, and SDF
            </li>
          </ul>
          <p>
            Interactive Swagger docs are served at <code>http://127.0.0.1:8000/docs</code> when the
            backend is running.
          </p>
        </section>

        <section className="docs-section">
          <h2>Running locally</h2>
          <h3>Backend (Terminal 1)</h3>
          <pre className="code-block">
            <code>{`cd backend\n.\\.venv\\Scripts\\python.exe -m uvicorn main:app --reload --port 8000`}</code>
          </pre>

          <h3>Frontend (Terminal 2)</h3>
          <pre className="code-block">
            <code>{`cd frontend\nnpm run dev`}</code>
          </pre>
        </section>
      </article>
    </div>
  );
}
