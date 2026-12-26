import { useCallback, useEffect, useState } from 'react';
import {
  createProject,
  deleteSavedItem,
  listProjects,
  listSavedItems,
} from '../services/api.js';
import { TrashIcon } from '../components/Icons.jsx';

export function DashboardPage({ user, onOpenAuth, onLoadSavedItem }) {
  const [projects, setProjects] = useState([]);
  const [items, setItems] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [projList, itemList] = await Promise.all([
        listProjects(),
        listSavedItems(selectedProjectId),
      ]);
      setProjects(projList);
      setItems(itemList);
    } catch (err) {
      setError(err.message || 'Could not load your saved workspace.');
    } finally {
      setLoading(false);
    }
  }, [user, selectedProjectId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (!user) {
    return (
      <div className="docs-page">
        <section className="docs-card empty-dashboard">
          <h1>Saved Projects &amp; Structures</h1>
          <p className="docs-lead">
            Sign in or create a free ChemStudio account to save molecules, reaction schemes, and
            research notes to your personal projects. Drawing and analysis always work without an
            account.
          </p>
          <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
            Sign in / Register
          </button>
        </section>
      </div>
    );
  }

  const handleCreateProject = async (e) => {
    e.preventDefault();
    const name = newProjectName.trim();
    if (!name) return;
    try {
      await createProject({ name });
      setNewProjectName('');
      await refresh();
    } catch (err) {
      setError(err.message || 'Could not create project.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteSavedItem(id);
      await refresh();
    } catch (err) {
      setError(err.message || 'Could not delete item.');
    }
  };

  return (
    <div className="docs-page">
      <div className="docs-card">
        <header className="docs-header dash-header">
          <div>
            <h1 className="docs-title">My Projects</h1>
            <p className="docs-lead">Signed in as {user.full_name} ({user.email})</p>
          </div>
          <form className="inline-form" onSubmit={handleCreateProject}>
            <input
              type="text"
              className="text-input"
              placeholder="New project name…"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm">
              Create
            </button>
          </form>
        </header>

        {error && <p className="inline-error">{error}</p>}

        <div className="chip-row dash-chips">
          <button
            type="button"
            className={`filter-chip ${selectedProjectId === null ? 'active' : ''}`}
            onClick={() => setSelectedProjectId(null)}
          >
            All projects
          </button>
          {projects.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`filter-chip ${selectedProjectId === p.id ? 'active' : ''}`}
              onClick={() => setSelectedProjectId(p.id)}
            >
              {p.name} ({p.item_count})
            </button>
          ))}
        </div>

        {loading ? (
          <p className="muted-note">Loading saved items…</p>
        ) : items.length === 0 ? (
          <p className="muted-note">
            No saved structures or reactions yet. Open the Workspace, draw something, and click{' '}
            <strong>Save</strong>.
          </p>
        ) : (
          <div className="saved-grid">
            {items.map((item) => (
              <div key={item.id} className="saved-card">
                <div className="saved-card-head">
                  <div>
                    <strong>{item.title}</strong>
                    <span className="saved-type">{item.item_type}</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-icon"
                    title="Delete saved item"
                    aria-label={`Delete ${item.title}`}
                    onClick={() => handleDelete(item.id)}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>

                <div className="saved-meta">
                  {item.molecular_formula && <span>{item.molecular_formula}</span>}
                  {item.molecular_weight && <span>{item.molecular_weight.toFixed(2)} g/mol</span>}
                  <span>{item.format.toUpperCase()}</span>
                </div>

                {item.canonical_smiles && (
                  <code className="saved-smiles">{item.canonical_smiles}</code>
                )}

                {item.item_type === 'reaction' && item.metadata && (
                  <p className="saved-conditions">
                    {[
                      item.metadata.catalyst && `Catalyst: ${item.metadata.catalyst}`,
                      item.metadata.solvent && `Solvent: ${item.metadata.solvent}`,
                      item.metadata.temperature && `Temp: ${item.metadata.temperature}`,
                      item.metadata.yield && `Yield: ${item.metadata.yield}`,
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'No reaction conditions recorded'}
                  </p>
                )}

                <div className="saved-card-foot">
                  <span>Updated {new Date(item.updated_at).toLocaleDateString()}</span>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onLoadSavedItem(item)}
                  >
                    Open in editor
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
