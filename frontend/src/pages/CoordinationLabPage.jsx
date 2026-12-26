import { useEffect, useRef, useState } from 'react';
import {
  analyzeCoordinationComplex,
  fetchCoordinationMetadata,
} from '../services/api.js';

function projectPt([x, y, z], rx, ry, cx, cy, scale) {
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const fov = 4.6;
  const f = (fov / (fov + z2)) * scale;
  return { x: cx + x1 * f, y: cy - y2 * f, z: z2, f };
}

function Geometry3DCanvas({ geometry, metalLabel = 'M' }) {
  const canvasRef = useRef(null);
  const rotRef = useRef({ rx: 0.4, ry: 0.6, dragging: false, lx: 0, ly: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !geometry) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;

    const render = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.34;

      if (!rotRef.current.dragging) rotRef.current.ry += 0.008;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = isDark ? '#111a2b' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      const { rx, ry } = rotRef.current;
      const center = projectPt([0, 0, 0], rx, ry, cx, cy, scale);
      const pts = geometry.coords.map((c, idx) => ({ idx, ...projectPt(c, rx, ry, cx, cy, scale) }));

      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.3)' : 'rgba(71,85,105,0.28)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.2;
      (geometry.edges || []).forEach(([a, b]) => {
        if (!pts[a] || !pts[b]) return;
        ctx.beginPath();
        ctx.moveTo(pts[a].x, pts[a].y);
        ctx.lineTo(pts[b].x, pts[b].y);
        ctx.stroke();
      });
      ctx.restore();

      pts.forEach((p) => {
        ctx.strokeStyle = isDark ? '#64748b' : '#475569';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(center.x, center.y);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      });

      const items = [...pts.map((p) => ({ kind: 'ligand', p })), { kind: 'metal', p: center }];
      items.sort((a, b) => b.p.z - a.p.z);

      items.forEach(({ kind, p }) => {
        if (kind === 'metal') {
          const r = 17;
          const g = ctx.createRadialGradient(p.x - 5, p.y - 5, 2, p.x, p.y, r);
          g.addColorStop(0, '#fb923c');
          g.addColorStop(1, '#c2410c');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 11.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(metalLabel, p.x, p.y + 4);
        } else {
          const r = Math.max(8, 11.5 * (p.f / scale));
          const g = ctx.createRadialGradient(p.x - 3, p.y - 3, 1, p.x, p.y, r);
          g.addColorStop(0, '#38bdf8');
          g.addColorStop(1, '#0e7490');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 9.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('L', p.x, p.y + 3);
        }
      });

      ctx.textAlign = 'left';
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [geometry, metalLabel]);

  return (
    <canvas
      ref={canvasRef}
      width={460}
      height={275}
      className="orbital-canvas"
      onPointerDown={(e) => {
        rotRef.current.dragging = true;
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!rotRef.current.dragging) return;
        rotRef.current.ry += (e.clientX - rotRef.current.lx) * 0.012;
        rotRef.current.rx = Math.max(-1.4, Math.min(1.4, rotRef.current.rx + (e.clientY - rotRef.current.ly) * 0.012));
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
      }}
      onPointerUp={() => {
        rotRef.current.dragging = false;
      }}
    />
  );
}

function Cluster3DCanvas({ cluster }) {
  const canvasRef = useRef(null);
  const rotRef = useRef({ rx: 0.36, ry: 0.52, dragging: false, lx: 0, ly: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !cluster) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;

    const render = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;
      const scale = Math.min(w, h) * 0.25;

      if (!rotRef.current.dragging) rotRef.current.ry += 0.007;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = isDark ? '#111a2b' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      const { rx, ry } = rotRef.current;
      const mPts = cluster.metals.map((c) => projectPt(c, rx, ry, cx, cy, scale));
      const tPts = cluster.terminal.map((t) => ({ m: t.m, p: projectPt(t.pos, rx, ry, cx, cy, scale) }));
      const bPts = cluster.bridging.map((b) => ({ ms: b.ms, p: projectPt(b.pos, rx, ry, cx, cy, scale) }));

      // 1. Terminal M–CO sticks
      tPts.forEach((t) => {
        ctx.strokeStyle = isDark ? 'rgba(56,189,248,0.55)' : 'rgba(14,116,144,0.55)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(mPts[t.m].x, mPts[t.m].y);
        ctx.lineTo(t.p.x, t.p.y);
        ctx.stroke();
      });

      // 2. Bridging M–(μ₂-CO)–M dashed bonds
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#c026d3';
      ctx.lineWidth = 2.4;
      bPts.forEach((b) => {
        b.ms.forEach((mi) => {
          ctx.beginPath();
          ctx.moveTo(mPts[mi].x, mPts[mi].y);
          ctx.lineTo(b.p.x, b.p.y);
          ctx.stroke();
        });
      });
      ctx.restore();

      // 3. Thick metallic M–M bonds
      ctx.strokeStyle = isDark ? '#f59e0b' : '#b45309';
      ctx.lineWidth = 4.2;
      cluster.metal_bonds.forEach(([a, b]) => {
        ctx.beginPath();
        ctx.moveTo(mPts[a].x, mPts[a].y);
        ctx.lineTo(mPts[b].x, mPts[b].y);
        ctx.stroke();
      });

      // 4. Depth-sorted spheres
      const nodes = [
        ...mPts.map((p) => ({ kind: 'metal', p })),
        ...tPts.map((t) => ({ kind: 'terminal', p: t.p })),
        ...bPts.map((b) => ({ kind: 'bridging', p: b.p })),
      ];
      nodes.sort((a, b) => b.p.z - a.p.z);

      nodes.forEach(({ kind, p }) => {
        if (kind === 'metal') {
          const r = 16;
          const g = ctx.createRadialGradient(p.x - 4, p.y - 4, 2, p.x, p.y, r);
          g.addColorStop(0, '#fb923c');
          g.addColorStop(1, '#c2410c');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 10.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText(cluster.metal_symbol, p.x, p.y + 3.5);
        } else if (kind === 'terminal') {
          const r = 9.5;
          ctx.fillStyle = '#0284c7';
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 7.5px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('CO', p.x, p.y + 2.8);
        } else {
          const r = 12;
          ctx.fillStyle = '#a21caf';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#ffffff';
          ctx.font = '700 7px ui-monospace, monospace';
          ctx.textAlign = 'center';
          ctx.fillText('μ₂CO', p.x, p.y + 2.5);
        }
      });

      ctx.textAlign = 'left';
      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [cluster]);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={320}
      className="orbital-canvas"
      onPointerDown={(e) => {
        rotRef.current.dragging = true;
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!rotRef.current.dragging) return;
        rotRef.current.ry += (e.clientX - rotRef.current.lx) * 0.012;
        rotRef.current.rx = Math.max(-1.4, Math.min(1.4, rotRef.current.rx + (e.clientY - rotRef.current.ly) * 0.012));
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
      }}
      onPointerUp={() => {
        rotRef.current.dragging = false;
      }}
    />
  );
}

function OrbitalBoxes({ level }) {
  const boxes = [];
  let rem = level.e;
  const singles = [];
  const pairs = [];
  for (let i = 0; i < level.deg; i++) {
    singles.push(rem > 0);
    if (rem > 0) rem--;
  }
  for (let i = 0; i < level.deg; i++) {
    pairs.push(rem > 0);
    if (rem > 0) rem--;
  }
  for (let i = 0; i < level.deg; i++) {
    boxes.push(
      <span key={i} className="orbital-box">
        {singles[i] ? '↑' : ''}
        {pairs[i] ? '↓' : ''}
      </span>
    );
  }
  return (
    <div className="cft-level-row">
      <span className="cft-level-label">{level.label}</span>
      <div className="cft-boxes">{boxes}</div>
      <span className="cft-level-count">{level.e}e⁻</span>
    </div>
  );
}

export function CoordinationLabPage({ onLoadComplexInEditor }) {
  const [meta, setMeta] = useState({ metals: [], ligands: [], geometries: [], clusters: [] });
  const [metal, setMetal] = useState('Fe');
  const [oxState, setOxState] = useState(2);
  const [ligandId, setLigandId] = useState('CN');
  const [ligandCount, setLigandCount] = useState(6);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const [selectedCN, setSelectedCN] = useState(6);
  const [selectedGeomIdx, setSelectedGeomIdx] = useState(0);

  const [clusterFilter, setClusterFilter] = useState('All');
  const [selectedClusterId, setSelectedClusterId] = useState('fe2co9');

  useEffect(() => {
    fetchCoordinationMetadata()
      .then((data) => setMeta(data))
      .catch(() => setError('Could not load coordination chemistry metadata.'));
  }, []);

  const syncViewerToResult = (res, geometries) => {
    setSelectedCN(res.coordination_number);
    const matching = geometries.filter((g) => g.cn === res.coordination_number);
    const idx = matching.findIndex(
      (g) => g.name.toLowerCase().replace(/\s+/g, '_') === res.geometry.toLowerCase()
    );
    setSelectedGeomIdx(idx >= 0 ? idx : 0);
  };

  const runAnalysis = async (overrides = {}) => {
    setError(null);
    const payload = {
      metal: overrides.metal ?? metal,
      oxidation_state: Number(overrides.oxState ?? oxState),
      ligand_id: overrides.ligandId ?? ligandId,
      ligand_count: Number(overrides.ligandCount ?? ligandCount),
      geometry: 'auto', // Always auto-detect from textbook/literature rules!
    };
    try {
      const res = await analyzeCoordinationComplex(payload);
      setResult(res);
      if (meta.geometries.length > 0) {
        syncViewerToResult(res, meta.geometries);
      }
    } catch (err) {
      setResult(null);
      setError(err.message || 'Could not analyze complex.');
    }
  };

  useEffect(() => {
    if (meta.metals.length > 0) {
      runAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.metals.length]);

  const cnGeoms = meta.geometries.filter((g) => g.cn === selectedCN);
  const activeGeom = cnGeoms[selectedGeomIdx] || cnGeoms[0] || null;
  const cnNumbers = Array.from(new Set(meta.geometries.map((g) => g.cn))).sort((a, b) => a - b);

  const clusters = meta.clusters || [];
  const filteredClusters =
    clusterFilter === 'All'
      ? clusters
      : clusters.filter((c) => c.nuclearity === clusterFilter);
  const activeCluster =
    filteredClusters.find((c) => c.id === selectedClusterId) ||
    filteredClusters[0] ||
    null;

  return (
    <div className="coord-page">
      <div className="coord-grid">
        {/* LEFT: Auto-Detecting Complex Builder & Magnetism */}
        <section className="docs-card">
          <header className="docs-header">
            <h1 className="docs-title">Auto-Detect Complex &amp; Magnetism</h1>
            <p className="docs-lead">
              Geometry (square planar, tetrahedral, octahedral, etc.), spin state, and{' '}
              <strong>paramagnetic / diamagnetic</strong> behavior are automatically determined from
              textbook ligand-field rules.
            </p>
          </header>

          <div className="coord-form">
            <label className="field">
              <span>Metal (Periodic Table)</span>
              <select
                className="text-input"
                value={metal}
                onChange={(e) => {
                  const m = e.target.value;
                  setMetal(m);
                  const found = meta.metals.find((x) => x.symbol === m);
                  const nextOx = found?.common_ox?.[0] ?? oxState;
                  setOxState(nextOx);
                  runAnalysis({ metal: m, oxState: nextOx });
                }}
              >
                {meta.metals.map((m) => (
                  <option key={m.symbol} value={m.symbol}>
                    {m.symbol} — {m.name} (Z={m.z}, {m.series})
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Oxidation state</span>
              <input
                type="number"
                className="text-input"
                min={-2}
                max={8}
                value={oxState}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setOxState(v);
                  runAnalysis({ oxState: v });
                }}
              />
            </label>

            <label className="field">
              <span>Ligand (spectrochemical series)</span>
              <select
                className="text-input"
                value={ligandId}
                onChange={(e) => {
                  const lid = e.target.value;
                  setLigandId(lid);
                  runAnalysis({ ligandId: lid });
                }}
              >
                {meta.ligands.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.display} — {l.name} ({l.field} field, denticity {l.denticity})
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>Ligand count</span>
              <input
                type="number"
                className="text-input"
                min={1}
                max={12}
                value={ligandCount}
                onChange={(e) => {
                  const cnt = Number(e.target.value);
                  setLigandCount(cnt);
                  runAnalysis({ ligandCount: cnt });
                }}
              />
            </label>
          </div>

          {error && <p className="inline-error" style={{ marginTop: 10 }}>{error}</p>}

          {result && (
            <div className="coord-result">
              <div className="coord-result-head">
                <div>
                  <div className="coord-formula">{result.formula}</div>
                  <div className="muted-note">
                    {result.metal_name} ({result.series}) · d<sup>{result.d_electrons}</sup> · CN {result.coordination_number} ·{' '}
                    <strong style={{ textTransform: 'capitalize' }}>
                      {result.geometry.replace(/_/g, ' ')}
                    </strong>
                  </div>
                </div>
                <span className={`mag-badge ${result.magnetism === 'Paramagnetic' ? 'para' : 'dia'}`}>
                  {result.magnetism}
                </span>
              </div>

              {result.geometry_reason && (
                <p className="auto-geom-reason">{result.geometry_reason}</p>
              )}

              <div className="stat-strip" style={{ marginTop: 12 }}>
                <div>
                  <span>Unpaired e⁻</span>
                  <strong>{result.unpaired_electrons}</strong>
                </div>
                <div>
                  <span>μ (spin-only)</span>
                  <strong>{result.spin_only_moment_bm.toFixed(2)} BM</strong>
                </div>
                <div>
                  <span>Spin state</span>
                  <strong style={{ fontSize: 11 }}>{result.spin_state}</strong>
                </div>
              </div>

              <div className="cft-diagram">
                <span className="metric-label">CFT d-orbital filling ({result.orbital_config})</span>
                {[...(result.levels || [])].reverse().map((lvl) => (
                  <OrbitalBoxes key={lvl.label} level={lvl} />
                ))}
              </div>

              <p className="viewer3d-disclaimer" style={{ marginTop: 10 }}>{result.note}</p>

              <button
                type="button"
                className="btn btn-secondary"
                style={{ marginTop: 10 }}
                onClick={() => onLoadComplexInEditor(result)}
              >
                Open complex structure in Ketcher editor
              </button>
            </div>
          )}
        </section>

        {/* RIGHT: Coordination Geometries CN 2 through CN 12 (auto-synced!) */}
        <section className="docs-card">
          <header className="docs-header">
            <h2 className="docs-title">Auto-Synced 3D Geometry (CN 2 – CN 12)</h2>
            <p className="docs-lead">
              Automatically tracks your complex above, or click any coordination number (2–12) to
              explore its structure in 3D space.
            </p>
          </header>

          <div className="chip-row" style={{ marginTop: 12, marginBottom: 10 }}>
            {cnNumbers.map((cn) => (
              <button
                key={cn}
                type="button"
                className={`filter-chip ${selectedCN === cn ? 'active' : ''}`}
                onClick={() => {
                  setSelectedCN(cn);
                  setSelectedGeomIdx(0);
                }}
              >
                CN {cn}
              </button>
            ))}
          </div>

          {cnGeoms.length > 1 && (
            <div className="chip-row" style={{ marginBottom: 10 }}>
              {cnGeoms.map((g, idx) => (
                <button
                  key={g.name}
                  type="button"
                  className={`filter-chip ${selectedGeomIdx === idx ? 'active' : ''}`}
                  onClick={() => setSelectedGeomIdx(idx)}
                >
                  {g.name}
                </button>
              ))}
            </div>
          )}

          {activeGeom && (
            <>
              <Geometry3DCanvas geometry={activeGeom} metalLabel={metal || 'M'} />
              <div className="orbital-info" style={{ marginTop: 12 }}>
                <span><strong>Structure:</strong> {activeGeom.name} (CN {activeGeom.cn})</span>
                <span><strong>Point group:</strong> <code>{activeGeom.point_group}</code></span>
                <span><strong>Angles:</strong> {activeGeom.angles}</span>
                <span><strong>Examples:</strong> {activeGeom.examples.join(', ')}</span>
              </div>
            </>
          )}
        </section>
      </div>

      {/* FULL-WIDTH: Bi-, Tri-, and Tetra-nuclear Metal Carbonyl Clusters (Bridging & Terminal CO) */}
      <section className="docs-card" style={{ marginTop: 16 }}>
        <header className="docs-header dash-header">
          <div>
            <h2 className="docs-title">Bi-, Tri- &amp; Tetra-Metallic Carbonyl Clusters</h2>
            <p className="docs-lead">
              Textbook structures showing <strong>terminal CO</strong> ligands,{' '}
              <strong>bridging μ₂-CO</strong> ligands, and <strong>M–M bonds</strong> in 3D space.
            </p>
          </div>
          <div className="chip-row">
            {['All', 'Binuclear (2M)', 'Trinuclear (3M)', 'Tetranuclear (4M)'].map((lbl) => (
              <button
                key={lbl}
                type="button"
                className={`filter-chip ${clusterFilter === lbl ? 'active' : ''}`}
                onClick={() => setClusterFilter(lbl)}
              >
                {lbl}
              </button>
            ))}
          </div>
        </header>

        <div className="chip-row" style={{ marginTop: 12, marginBottom: 12 }}>
          {filteredClusters.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`filter-chip ${activeCluster?.id === c.id ? 'active' : ''}`}
              onClick={() => setSelectedClusterId(c.id)}
            >
              {c.formula} ({c.bridging_co} μ₂-CO / {c.terminal_co} t-CO)
            </button>
          ))}
        </div>

        {activeCluster && (
          <div className="cluster-layout">
            <Cluster3DCanvas cluster={activeCluster} />
            <div className="cluster-details">
              <div className="coord-formula">{activeCluster.formula}</div>
              <p className="muted-note" style={{ marginTop: 2 }}>{activeCluster.name} · {activeCluster.nuclearity}</p>

              <div className="stat-strip" style={{ marginTop: 10 }}>
                <div>
                  <span>Terminal CO</span>
                  <strong>{activeCluster.terminal_co}</strong>
                </div>
                <div>
                  <span>Bridging μ₂-CO</span>
                  <strong>{activeCluster.bridging_co}</strong>
                </div>
                <div>
                  <span>M–M bonds</span>
                  <strong>{activeCluster.mm_bonds}</strong>
                </div>
              </div>

              <dl className="kv-list" style={{ marginTop: 10 }}>
                <div className="kv-row">
                  <dt>Point group</dt>
                  <dd>{activeCluster.point_group}</dd>
                </div>
                <div className="kv-row">
                  <dt>Electron count</dt>
                  <dd>{activeCluster.electron_count}</dd>
                </div>
                <div className="kv-row">
                  <dt>Magnetism</dt>
                  <dd>{activeCluster.magnetism}</dd>
                </div>
              </dl>

              <p className="orbital-info" style={{ marginTop: 10 }}>{activeCluster.notes}</p>

              <div className="phase-legend" style={{ marginTop: 10 }}>
                <span><i style={{ background: '#ea580c' }} /> Metal ({activeCluster.metal_symbol})</span>
                <span><i style={{ background: '#0284c7' }} /> Terminal CO</span>
                <span><i style={{ background: '#a21caf' }} /> Bridging μ₂-CO</span>
                <span><i style={{ background: '#d97706' }} /> M–M bond</span>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
