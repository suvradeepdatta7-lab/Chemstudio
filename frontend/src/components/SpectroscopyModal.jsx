import { useMemo, useState } from 'react';
import { XIcon } from './Icons.jsx';

function buildIrPath(bands, width = 660, height = 210) {
  const padL = 42;
  const padR = 16;
  const padT = 18;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const minW = 400;
  const maxW = 4000;

  const xOf = (wn) => padL + ((maxW - wn) / (maxW - minW)) * plotW;
  const samples = 360;
  const pts = [];

  for (let i = 0; i <= samples; i++) {
    const wn = maxW - (i / samples) * (maxW - minW);
    let absorbance = 0.02;
    for (const b of bands) {
      const gamma = b.width || 30;
      const dist = wn - b.center_cm;
      // Lorentzian line shape typical of IR vibrational bands.
      const contrib = b.depth * (gamma * gamma) / (dist * dist + gamma * gamma);
      absorbance += contrib;
    }
    const transmittance = Math.max(0.06, Math.min(0.98, 0.96 - Math.min(0.90, absorbance)));
    const x = xOf(wn);
    const y = padT + (1 - transmittance) * plotH;
    pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
  }

  return { d: pts.join(' '), xOf, padL, padR, padT, padB, plotW, plotH };
}

function IrChart({ bands }) {
  const width = 660;
  const height = 210;
  const { d, xOf, padL, padT, plotW, plotH } = useMemo(() => buildIrPath(bands, width, height), [bands]);
  const ticks = [4000, 3500, 3000, 2500, 2000, 1500, 1000, 500];

  return (
    <svg className="spectrum-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Estimated IR transmittance spectrum">
      <line x1={padL} y1={padT} x2={padL} y2={padT + plotH} className="spec-axis" />
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} className="spec-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xOf(t)} y1={padT} x2={xOf(t)} y2={padT + plotH} className="spec-grid" />
          <text x={xOf(t)} y={padT + plotH + 16} textAnchor="middle" className="spec-tick">{t}</text>
        </g>
      ))}
      <text x={padL + plotW / 2} y={height - 4} textAnchor="middle" className="spec-label">Wavenumber (cm⁻¹)</text>
      <text x={14} y={padT + plotH / 2} textAnchor="middle" transform={`rotate(-90 14 ${padT + plotH / 2})`} className="spec-label">% T</text>
      <path d={d} className="spec-curve" fill="none" />
      {bands.slice(0, 8).map((b, i) => (
        <line
          key={`${b.bond}-${i}`}
          x1={xOf(b.center_cm)}
          y1={padT + 4}
          x2={xOf(b.center_cm)}
          y2={padT + 14}
          className="spec-marker"
        >
          <title>{`${b.bond}: ${b.min_cm}–${b.max_cm} cm⁻¹ (${b.intensity})`}</title>
        </line>
      ))}
    </svg>
  );
}

function NmrStickChart({ signals, maxPpm, countKey, unitLabel }) {
  const width = 660;
  const height = 200;
  const padL = 42;
  const padR = 16;
  const padT = 22;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;
  const xOf = (ppm) => padL + ((maxPpm - Math.min(maxPpm, Math.max(0, ppm))) / maxPpm) * plotW;
  const maxCount = Math.max(1, ...signals.map((s) => s[countKey] || 1));

  const ticks = [];
  const step = maxPpm > 30 ? 20 : 1;
  for (let t = 0; t <= maxPpm; t += step) ticks.push(t);

  return (
    <svg className="spectrum-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Estimated ${unitLabel} NMR spectrum`}>
      <line x1={padL} y1={padT + plotH} x2={padL + plotW} y2={padT + plotH} className="spec-axis" />
      {ticks.map((t) => (
        <g key={t}>
          <line x1={xOf(t)} y1={padT} x2={xOf(t)} y2={padT + plotH} className="spec-grid" />
          <text x={xOf(t)} y={padT + plotH + 16} textAnchor="middle" className="spec-tick">{t}</text>
        </g>
      ))}
      <text x={padL + plotW / 2} y={height - 4} textAnchor="middle" className="spec-label">Chemical shift δ (ppm)</text>

      {signals.map((sig) => {
        const x1 = xOf(sig.max_ppm);
        const x2 = xOf(sig.min_ppm);
        const cx = xOf(sig.shift_ppm);
        const peakH = ((sig[countKey] || 1) / maxCount) * (plotH - 18) + 14;
        return (
          <g key={sig.environment}>
            <rect
              x={Math.min(x1, x2)}
              y={padT + plotH - peakH}
              width={Math.max(3, Math.abs(x2 - x1))}
              height={peakH}
              className="spec-range"
              rx="2"
            >
              <title>{`${sig.environment}: ${sig.min_ppm}–${sig.max_ppm} ppm (${sig[countKey]} ${countKey === 'protons' ? 'H' : 'C'})`}</title>
            </rect>
            <line
              x1={cx}
              y1={padT + plotH}
              x2={cx}
              y2={padT + plotH - peakH}
              className="spec-peak"
            />
            <text x={cx} y={padT + plotH - peakH - 5} textAnchor="middle" className="spec-peak-label">
              {sig[countKey]}{countKey === 'protons' ? 'H' : 'C'}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export function SpectroscopyModal({ isOpen, onClose, data, loading, error, formula }) {
  const [tab, setTab] = useState('ir');

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Spectroscopy Estimator">
      <div className="modal-card modal-wide">
        <div className="modal-header">
          <div>
            <h2>Spectroscopy Reference Estimator {formula ? `— ${formula}` : ''}</h2>
            <p>IR characteristic bands, ¹H NMR, and ¹³C NMR shift regions estimated from RDKit.</p>
          </div>
          <button type="button" className="btn btn-icon" onClick={onClose} aria-label="Close spectroscopy modal">
            <XIcon size={16} />
          </button>
        </div>

        <div className="modal-controls">
          <div className="chip-row">
            <button type="button" className={`filter-chip ${tab === 'ir' ? 'active' : ''}`} onClick={() => setTab('ir')}>
              IR Spectrum
            </button>
            <button type="button" className={`filter-chip ${tab === '1h' ? 'active' : ''}`} onClick={() => setTab('1h')}>
              ¹H NMR ({data?.nmr_1h?.total_protons ?? 0} H)
            </button>
            <button type="button" className={`filter-chip ${tab === '13c' ? 'active' : ''}`} onClick={() => setTab('13c')}>
              ¹³C NMR ({data?.nmr_13c?.total_carbons ?? 0} C)
            </button>
          </div>
        </div>

        <div className="modal-body">
          {loading && <p className="muted-note">Computing spectroscopy estimates from RDKit environments…</p>}
          {error && <p className="inline-error">{error}</p>}

          {!loading && !error && data && (
            <>
              <div className="viewer3d-disclaimer" style={{ marginTop: 0, marginBottom: 12 }}>
                {data.disclaimer}
              </div>

              {tab === 'ir' && (
                <>
                  <IrChart bands={data.ir.bands || []} />
                  <table className="spec-table">
                    <thead>
                      <tr>
                        <th>Bond / Vibration</th>
                        <th>Range (cm⁻¹)</th>
                        <th>Intensity</th>
                        <th>Source</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.ir.bands || []).map((b, i) => (
                        <tr key={`${b.bond}-${i}`}>
                          <td>{b.bond}</td>
                          <td className="mono">{b.min_cm}–{b.max_cm}</td>
                          <td>{b.intensity}</td>
                          <td>{b.source_group}</td>
                        </tr>
                      ))}
                      {(data.ir.bands || []).length === 0 && (
                        <tr><td colSpan={4} className="muted-note">No characteristic IR bands matched.</td></tr>
                      )}
                    </tbody>
                  </table>
                </>
              )}

              {tab === '1h' && (
                <>
                  <NmrStickChart
                    signals={data.nmr_1h.signals || []}
                    maxPpm={13}
                    countKey="protons"
                    unitLabel="¹H"
                  />
                  <table className="spec-table">
                    <thead>
                      <tr>
                        <th>Proton Environment</th>
                        <th>Est. Range (ppm)</th>
                        <th>Center (δ)</th>
                        <th>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.nmr_1h.signals || []).map((s) => (
                        <tr key={s.environment}>
                          <td>{s.environment}</td>
                          <td className="mono">{s.min_ppm.toFixed(1)}–{s.max_ppm.toFixed(1)}</td>
                          <td className="mono">{s.shift_ppm.toFixed(2)}</td>
                          <td className="mono">{s.protons} H</td>
                        </tr>
                      ))}
                      {(data.nmr_1h.signals || []).length === 0 && (
                        <tr><td colSpan={4} className="muted-note">No protons present in this structure.</td></tr>
                      )}
                    </tbody>
                  </table>
                </>
              )}

              {tab === '13c' && (
                <>
                  <NmrStickChart
                    signals={data.nmr_13c.signals || []}
                    maxPpm={220}
                    countKey="carbons"
                    unitLabel="¹³C"
                  />
                  <table className="spec-table">
                    <thead>
                      <tr>
                        <th>Carbon Environment</th>
                        <th>Est. Range (ppm)</th>
                        <th>Center (δ)</th>
                        <th>Count</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(data.nmr_13c.signals || []).map((s) => (
                        <tr key={s.environment}>
                          <td>{s.environment}</td>
                          <td className="mono">{s.min_ppm.toFixed(0)}–{s.max_ppm.toFixed(0)}</td>
                          <td className="mono">{s.shift_ppm.toFixed(1)}</td>
                          <td className="mono">{s.carbons} C</td>
                        </tr>
                      ))}
                      {(data.nmr_13c.signals || []).length === 0 && (
                        <tr><td colSpan={4} className="muted-note">No carbon atoms present in this structure.</td></tr>
                      )}
                    </tbody>
                  </table>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
