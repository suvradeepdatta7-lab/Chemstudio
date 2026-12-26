export function AboutPage({ onOpenWorkspace }) {
  return (
    <div className="docs-page">
      <article className="docs-card">
        <header className="docs-header about-hero">
          <h1 className="docs-title">ChemStudio — Open-Source Chemical Workbench</h1>
          <p className="docs-lead">
            A free, browser-based chemical structure editor, reaction drawing workspace, and RDKit
            molecular analysis suite built as an accessible alternative to desktop ChemDraw.
          </p>
          <div className="hero-actions">
            <button type="button" className="btn btn-primary" onClick={onOpenWorkspace}>
              Open Workspace
            </button>
          </div>
        </header>

        <section className="docs-section">
          <h2>Features</h2>
          <div className="feature-grid">
            <div>
              <h3>Chemical &amp; Reaction Drawing</h3>
              <p>
                Powered by Ketcher 3.21 standalone with atoms, bonds, wedges, rings, reversible
                reaction arrows, conditions notes, and RXN export.
              </p>
            </div>
            <div>
              <h3>RDKit Molecular Analysis</h3>
              <p>
                Molecular formula, average MW, exact mass, canonical SMILES, validation, LogP,
                TPSA, HBD/HBA, rotatable bonds, rings, and nonzero atom composition.
              </p>
            </div>
            <div>
              <h3>Functional Groups &amp; Templates</h3>
              <p>
                Identifies 20 organic functional groups using overlap-safe SMARTS rules and ships
                22 ready-to-insert aromatics, heterocycles, cycloalkanes, amino acids, and sugars.
              </p>
            </div>
            <div>
              <h3>OPSIN Name Import &amp; 3D Viewer</h3>
              <p>
                Convert systematic chemical names to 2D structures via OPSIN and inspect RDKit
                ETKDGv3 computational 3D conformers interactively with 3Dmol.js.
              </p>
            </div>
          </div>
        </section>

        <section className="docs-section">
          <h2>Open-source licenses</h2>
          <ul className="endpoint-list">
            <li>
              <strong>ChemStudio:</strong> MIT License (source hosted on GitHub).
            </li>
            <li>
              <strong>
                Ketcher (<code>ketcher-react</code>, <code>ketcher-core</code>,{' '}
                <code>ketcher-standalone</code>):
              </strong>{' '}
              Apache License 2.0 (EPAM Systems).
            </li>
            <li>
              <strong>RDKit:</strong> BSD 3-Clause License.
            </li>
            <li>
              <strong>3Dmol.js:</strong> BSD 3-Clause License.
            </li>
            <li>
              <strong>OPSIN:</strong> Apache License 2.0 (University of Cambridge open web service).
            </li>
            <li>
              <strong>React, Vite, FastAPI, SQLAlchemy, Alembic:</strong> MIT / permissive open-source licenses.
            </li>
          </ul>
        </section>

        <section className="docs-section">
          <h2>Privacy Policy &amp; Terms of Use</h2>
          <p>
            <strong>Privacy:</strong> Guest drawing and local file imports stay inside your browser
            unless you click Analyze, 3D View, Clean 2D, OPSIN Import, or Save. When signed in,
            only your account email, display name, salted-scrypt password hash, and saved projects
            are stored in the database. No paid tracking or advertising scripts are used.
          </p>
          <p>
            <strong>Terms &amp; Scientific Disclaimer:</strong> ChemStudio is provided as-is for
            education and research. RDKit validation checks syntax, connectivity, and valence—not
            experimental stability or safety. Generated 3D conformers are computational estimates,
            not crystal structures. Always verify critical chemical data independently.
          </p>
        </section>

        <section className="docs-section">
          <h2>Contact &amp; Repository</h2>
          <p>
            Open-source issue tracker and source repository:{' '}
            <code>https://github.com/suvradeepdatta7-lab/Chemstudio</code>
          </p>
        </section>
      </article>
    </div>
  );
}
