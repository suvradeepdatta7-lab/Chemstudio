import { useEffect, useRef, useState } from 'react';

const ATOMS = [
  { id: 'H', name: 'Hydrogen', z: 1, neutrons: 0, config: '1s¹', shells: [1], hasP: [] },
  { id: 'He', name: 'Helium', z: 2, neutrons: 2, config: '1s²', shells: [2], hasP: [] },
  { id: 'C', name: 'Carbon', z: 6, neutrons: 6, config: '1s² 2s² 2p²', shells: [2, 4], hasP: ['x', 'y'] },
  { id: 'N', name: 'Nitrogen', z: 7, neutrons: 7, config: '1s² 2s² 2p³', shells: [2, 5], hasP: ['x', 'y', 'z'] },
  { id: 'O', name: 'Oxygen', z: 8, neutrons: 8, config: '1s² 2s² 2p⁴', shells: [2, 6], hasP: ['x', 'y', 'z'] },
  { id: 'Ne', name: 'Neon', z: 10, neutrons: 10, config: '1s² 2s² 2p⁶', shells: [2, 8], hasP: ['x', 'y', 'z'] },
];

function project3D(x, y, z, rx, ry, cx, cy, scale = 1) {
  // Rotate around Y then X
  const cosY = Math.cos(ry);
  const sinY = Math.sin(ry);
  const x1 = x * cosY - z * sinY;
  const z1 = x * sinY + z * cosY;

  const cosX = Math.cos(rx);
  const sinX = Math.sin(rx);
  const y2 = y * cosX - z1 * sinX;
  const z2 = y * sinX + z1 * cosX;

  const fov = 420;
  const factor = (fov / (fov + z2)) * scale;
  return { x: cx + x1 * factor, y: cy + y2 * factor, z: z2, factor };
}

function Atom3DCanvas({ atom, playing, speed, showOrbitals }) {
  const canvasRef = useRef(null);
  const rotRef = useRef({ rx: 0.42, ry: 0.65, dragging: false, lx: 0, ly: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let raf = 0;
    let t = 0;

    const drawLobe = (dirX, dirY, dirZ, colorPlus, colorMinus) => {
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const { rx, ry } = rotRef.current;
      const p1 = project3D(dirX * 68, dirY * 68, dirZ * 68, rx, ry, cx, cy);
      const p2 = project3D(-dirX * 68, -dirY * 68, -dirZ * 68, rx, ry, cx, cy);

      const drawHalf = (p, color) => {
        const r = Math.max(8, 36 * p.factor);
        const grad = ctx.createRadialGradient(p.x - r * 0.25, p.y - r * 0.25, 2, p.x, p.y, r);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(14,116,144,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
        ctx.fill();
      };

      if (p1.z > p2.z) {
        drawHalf(p1, colorPlus);
        drawHalf(p2, colorMinus);
      } else {
        drawHalf(p2, colorMinus);
        drawHalf(p1, colorPlus);
      }
    };

    const frame = () => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const w = canvas.width;
      const h = canvas.height;
      const cx = w / 2;
      const cy = h / 2;

      ctx.clearRect(0, 0, w, h);
      ctx.fillStyle = isDark ? '#111a2b' : '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      if (playing && !rotRef.current.dragging) {
        rotRef.current.ry += 0.008 * speed;
      }
      t += 0.025 * speed;

      const { rx, ry } = rotRef.current;

      // Subtle 3D Cartesian axes (x, y, z)
      const axisLen = 135;
      const axes = [
        { v: [axisLen, 0, 0], label: 'x', color: '#ef4444' },
        { v: [0, -axisLen, 0], label: 'y', color: '#10b981' },
        { v: [0, 0, axisLen], label: 'z', color: '#3b82f6' },
      ];
      axes.forEach((ax) => {
        const a = project3D(-ax.v[0], -ax.v[1], -ax.v[2], rx, ry, cx, cy);
        const b = project3D(ax.v[0], ax.v[1], ax.v[2], rx, ry, cx, cy);
        ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(71,85,105,0.25)';
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = ax.color;
        ctx.font = '600 12px ui-monospace, monospace';
        ctx.fillText(ax.label, b.x + 6, b.y + 4);
      });

      // Spherical s orbital clouds
      if (showOrbitals) {
        const s1Grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 48);
        s1Grad.addColorStop(0, 'rgba(14,116,144,0.34)');
        s1Grad.addColorStop(1, 'rgba(14,116,144,0.0)');
        ctx.fillStyle = s1Grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 48, 0, Math.PI * 2);
        ctx.fill();

        if (atom.shells.length > 1) {
          const s2Grad = ctx.createRadialGradient(cx, cy, 38, cx, cy, 108);
          s2Grad.addColorStop(0, 'rgba(34,184,207,0.16)');
          s2Grad.addColorStop(1, 'rgba(34,184,207,0.0)');
          ctx.fillStyle = s2Grad;
          ctx.beginPath();
          ctx.arc(cx, cy, 108, 0, Math.PI * 2);
          ctx.fill();
        }

        // Draw 2p orbital lobes (px, py, pz)
        if (atom.hasP.includes('x')) drawLobe(1, 0, 0, 'rgba(14,116,144,0.45)', 'rgba(234,88,12,0.40)');
        if (atom.hasP.includes('y')) drawLobe(0, 1, 0, 'rgba(14,116,144,0.45)', 'rgba(234,88,12,0.40)');
        if (atom.hasP.includes('z')) drawLobe(0, 0, 1, 'rgba(14,116,144,0.45)', 'rgba(234,88,12,0.40)');
      }

      // Electron orbital paths and moving electrons
      const electronsToDraw = [];
      atom.shells.forEach((count, shellIdx) => {
        const radius = shellIdx === 0 ? 52 : 108;
        const tiltBase = shellIdx === 0 ? [0.6, -0.5] : [0.35, 1.05];

        for (let e = 0; e < count; e++) {
          const planeRot = (e / count) * Math.PI + shellIdx * 0.4;
          const angle = t * (shellIdx === 0 ? 1.8 : 1.0) + (e * Math.PI * 2) / count;

          // Trace thin orbit ring
          ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.22)' : 'rgba(14,116,144,0.18)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (let s = 0; s <= 40; s++) {
            const ang = (s / 40) * Math.PI * 2;
            const lx = radius * Math.cos(ang);
            const ly = radius * Math.sin(ang) * Math.cos(tiltBase[0] + planeRot * 0.4);
            const lz = radius * Math.sin(ang) * Math.sin(tiltBase[1] + planeRot);
            const p = project3D(lx, ly, lz, rx, ry, cx, cy);
            if (s === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          }
          ctx.stroke();

          const ex = radius * Math.cos(angle);
          const ey = radius * Math.sin(angle) * Math.cos(tiltBase[0] + planeRot * 0.4);
          const ez = radius * Math.sin(angle) * Math.sin(tiltBase[1] + planeRot);
          electronsToDraw.push({ p: project3D(ex, ey, ez, rx, ry, cx, cy), shellIdx });
        }
      });

      // Nucleus (cluster of protons + neutrons)
      const drawNucleus = () => {
        const nucR = Math.min(22, 10 + Math.sqrt(atom.z) * 2.5);
        const total = Math.min(18, Math.max(1, atom.z + atom.neutrons));
        for (let i = 0; i < total; i++) {
          const phi = Math.acos(1 - (2 * (i + 0.5)) / total);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i;
          const r = total === 1 ? 0 : nucR * 0.58;
          const p = project3D(
            r * Math.sin(phi) * Math.cos(theta),
            r * Math.sin(phi) * Math.sin(theta),
            r * Math.cos(phi),
            rx,
            ry,
            cx,
            cy
          );
          ctx.fillStyle = i % 2 === 0 || atom.neutrons === 0 ? '#dc2626' : '#64748b';
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.2, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // Painter's depth sorting: back electrons -> nucleus -> front electrons
      electronsToDraw.filter((e) => e.p.z > 0).forEach((e) => {
        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(e.p.x, e.p.y, Math.max(3.5, 5.5 * e.p.factor), 0, Math.PI * 2);
        ctx.fill();
      });

      drawNucleus();

      electronsToDraw.filter((e) => e.p.z <= 0).forEach((e) => {
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(e.p.x, e.p.y, Math.max(4, 6 * e.p.factor), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.beginPath();
        ctx.arc(e.p.x - 1.5, e.p.y - 1.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      });

      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [atom, playing, speed, showOrbitals]);

  return (
    <canvas
      ref={canvasRef}
      width={680}
      height={360}
      className="orbital-canvas"
      onPointerDown={(e) => {
        rotRef.current.dragging = true;
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!rotRef.current.dragging) return;
        const dx = e.clientX - rotRef.current.lx;
        const dy = e.clientY - rotRef.current.ly;
        rotRef.current.ry += dx * 0.01;
        rotRef.current.rx = Math.max(-1.3, Math.min(1.3, rotRef.current.rx + dy * 0.01));
        rotRef.current.lx = e.clientX;
        rotRef.current.ly = e.clientY;
      }}
      onPointerUp={() => {
        rotRef.current.dragging = false;
      }}
    />
  );
}

function BondFormationCanvas({ mode, subMode, progress }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;

    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = isDark ? '#111a2b' : '#f8fafc';
    ctx.fillRect(0, 0, w, h);

    // Distance shrinks smoothly as progress goes 0 -> 1
    const maxSep = 195;
    const minSep = mode === 'sigma' ? 68 : 78;
    const halfDist = maxSep - (maxSep - minSep) * progress;
    const xL = cx - halfDist;
    const xR = cx + halfDist;
    const overlap = Math.max(0, (progress - 0.35) / 0.65);

    // Internuclear axis / nodal plane guide
    ctx.save();
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.38)' : 'rgba(71,85,105,0.35)';
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(40, cy);
    ctx.lineTo(w - 40, cy);
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
    ctx.font = '500 12px Segoe UI, system-ui, sans-serif';
    ctx.fillText(
      mode === 'sigma'
        ? 'Internuclear axis (head-on σ overlap)'
        : mode === 'pi'
          ? 'Nodal plane (1 plane — sideways p–p overlap)'
          : mode === 'delta'
            ? '2 Nodal planes (face-to-face d–d overlap)'
            : '3 Nodal planes (face-to-face f–f overlap)',
      46,
      cy - 12
    );

    const drawSphereOrbital = (x, y, r, color) => {
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, color);
      g.addColorStop(1, 'rgba(14,116,144,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawPOrbitalHoriz = (x, y, leftColor, rightColor) => {
      ctx.fillStyle = leftColor;
      ctx.beginPath();
      ctx.ellipse(x - 42, y, 46, 26, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = rightColor;
      ctx.beginPath();
      ctx.ellipse(x + 42, y, 46, 26, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const drawPOrbitalVert = (x, y, topColor, botColor) => {
      ctx.fillStyle = topColor;
      ctx.beginPath();
      ctx.ellipse(x, y - 50, 28, 52, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = botColor;
      ctx.beginPath();
      ctx.ellipse(x, y + 50, 28, 52, 0, 0, Math.PI * 2);
      ctx.fill();
    };

    const teal = 'rgba(14,116,144,0.52)';
    const coral = 'rgba(234,88,12,0.46)';
    const tealBright = `rgba(14,165,233,${0.25 + overlap * 0.52})`;
    const coralBright = `rgba(249,115,22,${0.25 + overlap * 0.48})`;

    if (mode === 'sigma') {
      if (subMode === 'ss') {
        drawSphereOrbital(xL, cy, 70, teal);
        drawSphereOrbital(xR, cy, 70, teal);
      } else if (subMode === 'sp') {
        drawSphereOrbital(xL, cy, 68, teal);
        drawPOrbitalHoriz(xR, cy, teal, coral);
      } else {
        drawPOrbitalHoriz(xL, cy, coral, teal);
        drawPOrbitalHoriz(xR, cy, teal, coral);
      }

      if (overlap > 0.05) {
        // Highlight bonding electron density directly on the internuclear axis.
        ctx.fillStyle = tealBright;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 42 + overlap * 26, 26 + overlap * 12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 13px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('σ bonding density', cx, cy + 56);
        ctx.textAlign = 'left';
      }
    } else if (mode === 'pi') {
      // PI BOND: sideways overlap above and below nodal plane
      drawPOrbitalVert(xL, cy, teal, coral);
      drawPOrbitalVert(xR, cy, teal, coral);

      if (subMode === 'triple') {
        ctx.save();
        ctx.globalAlpha = 0.45;
        ctx.fillStyle = 'rgba(139,92,246,0.5)';
        ctx.beginPath();
        ctx.ellipse(xL, cy, 38, 16, -0.35, 0, Math.PI * 2);
        ctx.ellipse(xR, cy, 38, 16, -0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (overlap > 0.05) {
        ctx.fillStyle = tealBright;
        ctx.beginPath();
        ctx.ellipse(cx, cy - 52, 42 + overlap * 42, 26 + overlap * 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = coralBright;
        ctx.beginPath();
        ctx.ellipse(cx, cy + 52, 42 + overlap * 42, 26 + overlap * 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = isDark ? '#e2e8f0' : '#0f172a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(xL, cy);
        ctx.lineTo(xR, cy);
        ctx.stroke();

        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 12.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('π lobe (+)', cx, cy - 90);
        ctx.fillText('π lobe (−)', cx, cy + 100);
        ctx.textAlign = 'left';
      }
    } else if (mode === 'delta') {
      // DELTA BOND: face-to-face overlap of two parallel d orbitals (4 lobes each, 2 nodal planes)
      const drawDOrbital = (x) => {
        const offsets = [
          { dx: -26, dy: -46, color: teal, ang: -0.5 },
          { dx: 26, dy: -46, color: coral, ang: 0.5 },
          { dx: -26, dy: 46, color: coral, ang: 0.5 },
          { dx: 26, dy: 46, color: teal, ang: -0.5 },
        ];
        offsets.forEach((o) => {
          ctx.fillStyle = o.color;
          ctx.beginPath();
          ctx.ellipse(x + o.dx, cy + o.dy, 22, 34, o.ang, 0, Math.PI * 2);
          ctx.fill();
        });
      };

      // Second orthogonal nodal plane hint
      ctx.save();
      ctx.strokeStyle = isDark ? 'rgba(251,191,36,0.35)' : 'rgba(180,83,9,0.28)';
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, 28);
      ctx.lineTo(cx, h - 28);
      ctx.stroke();
      ctx.restore();

      drawDOrbital(xL);
      drawDOrbital(xR);

      if (overlap > 0.05) {
        const bridgeOffsets = [
          { dy: -52, color: tealBright },
          { dy: -22, color: coralBright },
          { dy: 22, color: coralBright },
          { dy: 52, color: tealBright },
        ];
        bridgeOffsets.forEach((bo) => {
          ctx.fillStyle = bo.color;
          ctx.beginPath();
          ctx.ellipse(cx, cy + bo.dy, 36 + overlap * 34, 13 + overlap * 6, 0, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 12.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('δ overlap: 4 d-lobes, 2 nodal planes', cx, h - 24);
        ctx.textAlign = 'left';
      }
    } else {
      // PHI BOND: face-to-face overlap of two parallel f orbitals (6 lobes each, 3 nodal planes)
      const drawFOrbital = (x) => {
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 + Math.PI / 6;
          const lx = x + Math.cos(ang) * 52;
          const ly = cy + Math.sin(ang) * 58;
          ctx.fillStyle = k % 2 === 0 ? teal : coral;
          ctx.beginPath();
          ctx.ellipse(lx, ly, 18, 28, ang + Math.PI / 2, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      // 3 nodal planes hint (angled dashed lines through center)
      [0, Math.PI / 3, (2 * Math.PI) / 3].forEach((a) => {
        ctx.save();
        ctx.strokeStyle = isDark ? 'rgba(251,191,36,0.28)' : 'rgba(180,83,9,0.24)';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cx - Math.cos(a) * 115, cy - Math.sin(a) * 115);
        ctx.lineTo(cx + Math.cos(a) * 115, cy + Math.sin(a) * 115);
        ctx.stroke();
        ctx.restore();
      });

      drawFOrbital(xL);
      drawFOrbital(xR);

      if (overlap > 0.05) {
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 + Math.PI / 6;
          const by = cy + Math.sin(ang) * 56;
          ctx.fillStyle = k % 2 === 0 ? tealBright : coralBright;
          ctx.beginPath();
          ctx.ellipse(cx, by, 30 + overlap * 32, 11 + overlap * 4, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
        ctx.font = '700 12.5px ui-monospace, monospace';
        ctx.textAlign = 'center';
        ctx.fillText('φ overlap: 6 f-lobes, 3 nodal planes', cx, h - 22);
        ctx.textAlign = 'left';
      }
    }

    // Nuclei markers
    const drawNucleus = (x, label) => {
      ctx.fillStyle = '#0f172a';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, cy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, cy + 3.5);
      ctx.textAlign = 'left';
    };

    const leftAtom =
      mode === 'sigma' && subMode === 'ss'
        ? 'H'
        : mode === 'sigma' && subMode === 'sp'
          ? 'H'
          : mode === 'delta'
            ? 'Re'
            : mode === 'phi'
              ? 'U'
              : 'C';
    const rightAtom =
      mode === 'sigma' && subMode === 'ss'
        ? 'H'
        : mode === 'sigma' && subMode === 'sp'
          ? 'Cl'
          : mode === 'delta'
            ? 'Re'
            : mode === 'phi'
              ? 'U'
              : 'C';
    drawNucleus(xL, leftAtom);
    drawNucleus(xR, rightAtom);
  }, [mode, subMode, progress]);

  return <canvas ref={canvasRef} width={680} height={330} className="orbital-canvas" />;
}

export function OrbitalsLabPage() {
  const [section, setSection] = useState('atom'); // atom | sigma | pi
  const [atomId, setAtomId] = useState('C');
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [showOrbitals, setShowOrbitals] = useState(true);

  const [sigmaType, setSigmaType] = useState('ss'); // ss | sp | pp
  const [piType, setPiType] = useState('double'); // double | triple
  const [bondPlaying, setBondPlaying] = useState(true);
  const [bondProgress, setBondProgress] = useState(0);
  const dirRef = useRef(1);

  useEffect(() => {
    if (section === 'atom' || !bondPlaying) return;
    const timer = setInterval(() => {
      setBondProgress((prev) => {
        let next = prev + 0.015 * dirRef.current;
        if (next >= 1) {
          next = 1;
          dirRef.current = -1;
        } else if (next <= 0) {
          next = 0;
          dirRef.current = 1;
        }
        return next;
      });
    }, 35);
    return () => clearInterval(timer);
  }, [section, bondPlaying]);

  const atom = ATOMS.find((a) => a.id === atomId) || ATOMS[2];

  return (
    <div className="docs-page">
      <div className="docs-card orbitals-card">
        <header className="docs-header">
          <h1 className="docs-title">3D Atomic Structure &amp; Bonding Lab</h1>
          <p className="docs-lead">
            Explore how atoms occupy 3D space (s and p orbitals) and animate how σ (head-on) and π
            (sideways) covalent bonds form.
          </p>
        </header>

        <div className="chip-row" style={{ marginTop: 14, marginBottom: 14 }}>
          <button type="button" className={`filter-chip ${section === 'atom' ? 'active' : ''}`} onClick={() => setSection('atom')}>
            3D Atom in Space
          </button>
          <button type="button" className={`filter-chip ${section === 'sigma' ? 'active' : ''}`} onClick={() => setSection('sigma')}>
            σ (Sigma) Bond
          </button>
          <button type="button" className={`filter-chip ${section === 'pi' ? 'active' : ''}`} onClick={() => setSection('pi')}>
            π (Pi) Bond
          </button>
          <button type="button" className={`filter-chip ${section === 'delta' ? 'active' : ''}`} onClick={() => setSection('delta')}>
            δ (Delta) Bond
          </button>
          <button type="button" className={`filter-chip ${section === 'phi' ? 'active' : ''}`} onClick={() => setSection('phi')}>
            φ (Phi) Bond
          </button>
        </div>

        {section === 'atom' && (
          <div>
            <div className="orbital-controls">
              <div className="chip-row">
                {ATOMS.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className={`filter-chip ${atomId === a.id ? 'active' : ''}`}
                    onClick={() => setAtomId(a.id)}
                  >
                    {a.name} ({a.id})
                  </button>
                ))}
              </div>
              <div className="orbital-toggles">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPlaying((p) => !p)}>
                  {playing ? 'Pause' : 'Play'}
                </button>
                <label className="auto-toggle">
                  <input type="checkbox" checked={showOrbitals} onChange={(e) => setShowOrbitals(e.target.checked)} />
                  <span>Show s/p clouds</span>
                </label>
                <label className="speed-control">
                  <span>Speed</span>
                  <input type="range" min="0.2" max="2.5" step="0.1" value={speed} onChange={(e) => setSpeed(Number(e.target.value))} />
                </label>
              </div>
            </div>

            <Atom3DCanvas atom={atom} playing={playing} speed={speed} showOrbitals={showOrbitals} />

            <div className="orbital-info">
              <span><strong>Element:</strong> {atom.name} (Z = {atom.z}, {atom.neutrons} neutrons)</span>
              <span><strong>Electron config:</strong> <code>{atom.config}</code></span>
              <span><strong>Tip:</strong> Drag directly on the canvas to rotate in 3D space.</span>
            </div>
          </div>
        )}

        {(section === 'sigma' || section === 'pi' || section === 'delta' || section === 'phi') && (
          <div>
            <div className="orbital-controls">
              {section === 'sigma' && (
                <div className="chip-row">
                  <button type="button" className={`filter-chip ${sigmaType === 'ss' ? 'active' : ''}`} onClick={() => setSigmaType('ss')}>s–s (H₂)</button>
                  <button type="button" className={`filter-chip ${sigmaType === 'sp' ? 'active' : ''}`} onClick={() => setSigmaType('sp')}>s–p (HCl)</button>
                  <button type="button" className={`filter-chip ${sigmaType === 'pp' ? 'active' : ''}`} onClick={() => setSigmaType('pp')}>p–p (C–C)</button>
                </div>
              )}
              {section === 'pi' && (
                <div className="chip-row">
                  <button type="button" className={`filter-chip ${piType === 'double' ? 'active' : ''}`} onClick={() => setPiType('double')}>Double bond (1σ + 1π)</button>
                  <button type="button" className={`filter-chip ${piType === 'triple' ? 'active' : ''}`} onClick={() => setPiType('triple')}>Triple bond (1σ + 2π)</button>
                </div>
              )}
              {section === 'delta' && (
                <span className="muted-note">Example: [Re₂Cl₈]²⁻ quadruple bond (1σ + 2π + 1δ) — dₓᵧ–dₓᵧ face-to-face overlap</span>
              )}
              {section === 'phi' && (
                <span className="muted-note">Example: Actinide dimers such as U₂ (theoretical/gas-phase) — f–f face-to-face overlap</span>
              )}

              <div className="orbital-toggles">
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setBondPlaying((p) => !p)}>
                  {bondPlaying ? 'Pause' : 'Play'}
                </button>
                <label className="speed-control">
                  <span>Overlap: {Math.round(bondProgress * 100)}%</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={bondProgress}
                    onChange={(e) => {
                      setBondPlaying(false);
                      setBondProgress(Number(e.target.value));
                    }}
                  />
                </label>
              </div>
            </div>

            <BondFormationCanvas
              mode={section}
              subMode={section === 'sigma' ? sigmaType : piType}
              progress={bondProgress}
            />

            <div className="orbital-info">
              {section === 'sigma' && (
                <p>
                  <strong>Sigma (σ) bond:</strong> Formed by <strong>head-on (end-to-end)</strong> orbital overlap along the internuclear axis. Maximum electron density sits directly between the two nuclei, making σ bonds strong and allowing <strong>free bond rotation</strong>.
                </p>
              )}
              {section === 'pi' && (
                <p>
                  <strong>Pi (π) bond:</strong> Formed by <strong>sideways (lateral)</strong> overlap of parallel unhybridized <code>p</code> orbitals above and below <strong>1 nodal plane</strong>. Twisting breaks lateral overlap, so π bonds <strong>restrict bond rotation</strong>.
                </p>
              )}
              {section === 'delta' && (
                <p>
                  <strong>Delta (δ) bond:</strong> Formed by <strong>face-to-face overlap of four lobes</strong> from two parallel <code>d</code> orbitals (<code>dₓᵧ–dₓᵧ</code> or <code>dₓ²₋ᵧ²–dₓ²₋ᵧ²</code>). Contains <strong>2 nodal planes</strong> containing the internuclear axis; occurs in transition-metal quadruple and quintuple bonds like <code>[Re₂Cl₈]²⁻</code>.
                </p>
              )}
              {section === 'phi' && (
                <p>
                  <strong>Phi (φ) bond:</strong> Formed by <strong>face-to-face overlap of six lobes</strong> from two parallel <code>f</code> orbitals. Contains <strong>3 nodal planes</strong> containing the internuclear axis; predicted in lanthanide/actinide metal–metal multiple bonds (such as gas-phase <code>U₂</code>).
                </p>
              )}
              <div className="phase-legend">
                <span><i className="dot-teal" /> + wavefunction phase</span>
                <span><i className="dot-coral" /> − wavefunction phase</span>
                <span><i className="dot-nuc" /> atomic nucleus</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
