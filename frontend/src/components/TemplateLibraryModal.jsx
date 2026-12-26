import { useEffect, useMemo, useState } from 'react';
import { fetchTemplates } from '../services/api.js';
import { parseFormulaParts } from '../utils/chemistry.js';
import { XIcon } from './Icons.jsx';

function FormulaText({ formula }) {
  const parts = parseFormulaParts(formula);
  return (
    <span>
      {parts.map((p) => (p.isSub ? <sub key={p.key}>{p.text}</sub> : <span key={p.key}>{p.text}</span>))}
    </span>
  );
}

export function TemplateLibraryModal({ isOpen, onClose, onSelectTemplate }) {
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');

  useEffect(() => {
    if (!isOpen || templates.length > 0) return;
    let active = true;
    setLoading(true);
    setError(null);
    fetchTemplates()
      .then((res) => {
        if (active) setTemplates(res.templates || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Could not load template library.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, templates.length]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(templates.map((t) => t.category)));
    return ['All', ...unique];
  }, [templates]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return templates.filter((t) => {
      const catOk = category === 'All' || t.category === category;
      const qOk = !q || t.name.toLowerCase().includes(q) || t.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [templates, query, category]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Structure template library">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <div>
            <h2>Structure Template Library</h2>
            <p>Insert common aromatics, heterocycles, cycloalkanes, amino acids, or sugars directly into Ketcher.</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close templates">
            <XIcon size={16} />
          </button>
        </div>

        <div className="modal-controls">
          <input
            type="search"
            className="text-input"
            placeholder="Search templates (e.g. Indole, Glucose, Alanine)…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <div className="chip-row">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`filter-chip ${category === cat ? 'active' : ''}`}
                onClick={() => setCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="modal-body">
          {loading && <p className="muted-note">Loading RDKit templates…</p>}
          {error && <p className="inline-error">{error}</p>}
          {!loading && !error && (
            <div className="template-grid">
              {filtered.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="template-item"
                  onClick={() => {
                    onSelectTemplate(tpl);
                    onClose();
                  }}
                >
                  <div className="template-item-top">
                    <strong>{tpl.name}</strong>
                    <span className="template-formula">
                      <FormulaText formula={tpl.formula} />
                    </span>
                  </div>
                  <span className="template-category">{tpl.category}</span>
                </button>
              ))}
              {filtered.length === 0 && (
                <p className="muted-note">No templates match your search.</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
