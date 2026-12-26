import { useEffect, useRef, useState } from 'react';
import { XIcon } from './Icons.jsx';

/**
 * Interactive 3D molecular viewer powered by open-source 3Dmol.js (BSD-3-Clause).
 * Displays RDKit ETKDGv3 computational conformers with explicit non-experimental disclaimer.
 */
export function Viewer3DModal({ isOpen, onClose, conformer, loading, error }) {
  const hostRef = useRef(null);
  const viewerRef = useRef(null);
  const [styleMode, setStyleMode] = useState('ballstick');

  useEffect(() => {
    if (!isOpen || !conformer?.molblock_3d || !hostRef.current) return;

    let cancelled = false;
    import('3dmol')
      .then(($3Dmol) => {
        if (cancelled || !hostRef.current) return;
        const api = $3Dmol.default || $3Dmol;
        hostRef.current.innerHTML = '';

        const viewer = api.createViewer(hostRef.current, {
          backgroundColor: '#f8fafc',
        });
        viewerRef.current = viewer;

        viewer.addModel(conformer.molblock_3d, 'mol');
        applyStyle(viewer, styleMode);
        viewer.zoomTo();
        viewer.render();
      })
      .catch(() => {
        // Handled cleanly if WebGL is unavailable.
      });

    return () => {
      cancelled = true;
      viewerRef.current = null;
    };
  }, [isOpen, conformer, styleMode]);

  function applyStyle(viewer, mode) {
    if (!viewer) return;
    if (mode === 'stick') {
      viewer.setStyle({}, { stick: { radius: 0.18, colorscheme: 'Jmol' } });
    } else if (mode === 'sphere') {
      viewer.setStyle({}, { sphere: { scale: 0.85, colorscheme: 'Jmol' } });
    } else {
      viewer.setStyle(
        {},
        {
          stick: { radius: 0.14, colorscheme: 'Jmol' },
          sphere: { scale: 0.28, colorscheme: 'Jmol' },
        }
      );
    }
    viewer.render();
  }

  const handleReset = () => {
    viewerRef.current?.zoomTo();
    viewerRef.current?.render();
  };

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="3D Molecular Viewer">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <div>
            <h2>
              3D Conformer Viewer {conformer?.molecular_formula ? `— ${conformer.molecular_formula}` : ''}
            </h2>
            <p>Drag to rotate, scroll to zoom. Generated with RDKit ETKDGv3.</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close 3D viewer">
            <XIcon size={16} />
          </button>
        </div>

        <div className="modal-body">
          {loading && <p className="muted-note">Generating 3D conformer with RDKit…</p>}
          {error && <p className="inline-error">{error}</p>}

          {!loading && !error && conformer && (
            <>
              <div className="viewer3d-toolbar">
                <div className="chip-row">
                  <button
                    type="button"
                    className={`filter-chip ${styleMode === 'ballstick' ? 'active' : ''}`}
                    onClick={() => setStyleMode('ballstick')}
                  >
                    Ball &amp; stick
                  </button>
                  <button
                    type="button"
                    className={`filter-chip ${styleMode === 'stick' ? 'active' : ''}`}
                    onClick={() => setStyleMode('stick')}
                  >
                    Stick
                  </button>
                  <button
                    type="button"
                    className={`filter-chip ${styleMode === 'sphere' ? 'active' : ''}`}
                    onClick={() => setStyleMode('sphere')}
                  >
                    Spacefill
                  </button>
                </div>

                <button type="button" className="btn btn-secondary btn-sm" onClick={handleReset}>
                  Reset view
                </button>
              </div>

              <div ref={hostRef} className="viewer3d-canvas" />

              <div className="viewer3d-meta">
                <span>
                  Method: <strong>{conformer.method}</strong> · Force field:{' '}
                  <strong>{conformer.force_field}</strong>
                  {conformer.energy_kcal_mol !== null && conformer.energy_kcal_mol !== undefined && (
                    <> · Energy: <strong>{conformer.energy_kcal_mol} kcal/mol</strong></>
                  )}
                </span>
                <p className="viewer3d-disclaimer">{conformer.disclaimer}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
