import { useCallback, useEffect, useRef, useState } from 'react';
import { AnalysisPanel } from '../components/AnalysisPanel.jsx';
import { ChemicalEditor } from '../components/ChemicalEditor.jsx';
import {
  CopyIcon,
  DownloadIcon,
  FlaskIcon,
  FolderOpenIcon,
  ImageIcon,
  RedoIcon,
  TrashIcon,
  UndoIcon,
  XIcon,
  ZoomInIcon,
  ZoomOutIcon,
} from '../components/Icons.jsx';
import { SpectroscopyModal } from '../components/SpectroscopyModal.jsx';
import { TemplateLibraryModal } from '../components/TemplateLibraryModal.jsx';
import { Viewer3DModal } from '../components/Viewer3DModal.jsx';
import {
  analyzeStructure,
  clean2DStructure,
  convertStructure,
  generate3DConformer,
  nameToStructure,
  predictSpectroscopy,
  processSmiles,
  saveItem,
  structureToIupac,
} from '../services/api.js';
import {
  SAMPLE_MOLECULES,
  inferFileFormat,
  triggerDownload,
} from '../utils/chemistry.js';
import {
  copyStructureWithImage,
  renderStructurePngBlob,
  renderStructureSvgBlob,
  serializeStructureForCopy,
} from '../utils/clipboard.js';

const ACCEPTED_FILES = '.mol,.sdf,.smi,.smiles,.ket,.rxn,.json,.txt';

export function HomePage({
  apiStatus,
  user,
  onOpenAuth,
  analysis,
  setAnalysis,
  notice,
  setNotice,
  pendingLoadItem,
  onPendingItemLoaded,
}) {
  const ketcherRef = useRef(null);
  const fileInputRef = useRef(null);
  const debounceTimerRef = useRef(null);
  const suppressChangeRef = useRef(false);
  const analysisRequestIdRef = useRef(0);
  const lastObservedSmilesRef = useRef(null);
  const smilesPollInFlightRef = useRef(false);

  const [editorReady, setEditorReady] = useState(false);
  const [mode, setMode] = useState('structure'); // structure | reaction
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState(null);
  const [validationIssues, setValidationIssues] = useState([]);

  // Import popover state (SMILES or OPSIN Name)
  const [importMode, setImportMode] = useState(null); // null | 'smiles' | 'name'
  const [importText, setImportText] = useState('');
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [selectedSample, setSelectedSample] = useState('');

  // Phase 6 modals
  const [showTemplates, setShowTemplates] = useState(false);
  const [viewer3DOpen, setViewer3DOpen] = useState(false);
  const [conformer3D, setConformer3D] = useState(null);
  const [loading3D, setLoading3D] = useState(false);
  const [error3D, setError3D] = useState(null);
  const [specOpen, setSpecOpen] = useState(false);
  const [specData, setSpecData] = useState(null);
  const [specLoading, setSpecLoading] = useState(false);
  const [specError, setSpecError] = useState(null);
  const [iupacInfo, setIupacInfo] = useState(null);
  const [iupacLoading, setIupacLoading] = useState(false);
  const iupacReqIdRef = useRef(0);

  // Non-blocking PubChem IUPAC lookup keyed to the latest analyzed canonical SMILES.
  useEffect(() => {
    const smiles = analysis?.canonical_smiles;
    if (!smiles) {
      iupacReqIdRef.current += 1;
      setIupacInfo(null);
      setIupacLoading(false);
      return;
    }

    const reqId = ++iupacReqIdRef.current;
    setIupacLoading(true);
    setIupacInfo(null);
    structureToIupac(smiles, 'smiles')
      .then((res) => {
        if (iupacReqIdRef.current === reqId) setIupacInfo(res);
      })
      .catch(() => {
        if (iupacReqIdRef.current === reqId) {
          setIupacInfo({
            available: false,
            found: false,
            message: 'PubChem IUPAC lookup unavailable (offline or backend error).',
          });
        }
      })
      .finally(() => {
        if (iupacReqIdRef.current === reqId) setIupacLoading(false);
      });
  }, [analysis?.canonical_smiles]);

  // Reaction conditions annotations (Phase 6.3)
  const [rxnConditions, setRxnConditions] = useState({
    catalyst: '',
    solvent: '',
    temperature: '',
    yield: '',
    reversible: false,
  });

  const extractDrawnStructure = useCallback(async () => {
    const ketcher = ketcherRef.current;
    if (!ketcher) {
      throw new Error('The chemical editor is still loading. Please wait a moment.');
    }

    let molblock = '';
    try {
      molblock = await ketcher.getMolfile('v2000');
    } catch {
      molblock = '';
    }

    if (molblock && molblock.includes('M  END')) {
      const countsLine = molblock.split(/\r?\n/)[3] || '';
      const atomCount = parseInt(countsLine.slice(0, 3).trim(), 10);
      if (Number.isFinite(atomCount) && atomCount > 0) {
        return { structure: molblock, format: 'mol' };
      }
    }

    let smiles = '';
    try {
      smiles = (await ketcher.getSmiles()).trim();
    } catch {
      smiles = '';
    }

    if (smiles) {
      return { structure: smiles, format: 'smiles' };
    }

    return null;
  }, []);

  const handleAnalyze = useCallback(
    async ({ silentEmpty = false } = {}) => {
      if (!ketcherRef.current) return;

      const requestId = ++analysisRequestIdRef.current;
      setError(null);
      setValidationIssues([]);
      setIsAnalyzing(true);

      try {
        const extracted = await extractDrawnStructure();
        if (requestId !== analysisRequestIdRef.current) return;
        if (!extracted) {
          setAnalysis(null);
          if (!silentEmpty) {
            setError('The canvas is empty. Draw a molecule or load an example before analyzing.');
            setNotice('Canvas is empty — nothing to analyze yet.');
          }
          return;
        }

        const result = await analyzeStructure(extracted.structure, extracted.format);
        if (requestId !== analysisRequestIdRef.current) return;
        setAnalysis(result);
        const fgCount = result.functional_groups?.length || 0;
        setNotice(
          `Analyzed ${result.molecular_formula} (MW ${result.molecular_weight.toFixed(2)} g/mol, ${fgCount} functional group type${fgCount === 1 ? '' : 's'}).`
        );
      } catch (err) {
        if (requestId !== analysisRequestIdRef.current) return;
        setAnalysis(null);
        setError(err.message || 'Could not analyze the drawn structure.');
        setValidationIssues(err.issues || []);
        setNotice(`Analysis failed: ${err.message || 'Unknown error'}`);
      } finally {
        if (requestId === analysisRequestIdRef.current) setIsAnalyzing(false);
      }
    },
    [extractDrawnStructure, setAnalysis, setNotice]
  );

  // Always analyze the latest drawing automatically after the user pauses editing.
  // Invalidate in-flight requests immediately so an older structure cannot overwrite newer results.
  const handleEditorChange = useCallback(() => {
    if (suppressChangeRef.current || mode !== 'structure') return;
    // Hide the previous molecule's results immediately; never present stale chemistry
    // while the newly drawn structure is waiting for its debounced analysis.
    analysisRequestIdRef.current += 1;
    setAnalysis(null);
    setError(null);
    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    debounceTimerRef.current = setTimeout(() => {
      handleAnalyze({ silentEmpty: true });
    }, 650);
  }, [mode, handleAnalyze, setAnalysis]);

  // Ketcher's change subscription is the primary signal. This lightweight SMILES
  // watcher is a fallback for browsers/mobile WebViews where editor events can be
  // missed; it only schedules analysis when the actual molecular graph changes.
  useEffect(() => {
    if (!editorReady || mode !== 'structure') return undefined;
    let active = true;
    const pollStructure = async () => {
      const ketcher = ketcherRef.current;
      if (!active || !ketcher || smilesPollInFlightRef.current) return;
      smilesPollInFlightRef.current = true;
      try {
        const smiles = (await ketcher.getSmiles()).trim();
        if (!active) return;
        if (lastObservedSmilesRef.current === null) {
          lastObservedSmilesRef.current = smiles;
          if (smiles) handleEditorChange();
        } else if (smiles !== lastObservedSmilesRef.current) {
          lastObservedSmilesRef.current = smiles;
          handleEditorChange();
        }
      } catch {
        // Ketcher may be between editor operations; the next poll will retry.
      } finally {
        smilesPollInFlightRef.current = false;
      }
    };
    pollStructure();
    const timer = setInterval(pollStructure, 500);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [editorReady, mode, handleEditorChange]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);
    };
  }, []);

  const loadMoleculeIntoKetcher = useCallback(
    async (content, label, { analyzeAfter = true } = {}) => {
      const ketcher = ketcherRef.current;
      if (!ketcher) return;

      suppressChangeRef.current = true;
      setError(null);
      setValidationIssues([]);
      try {
        await ketcher.setMolecule(content);
        setNotice(`Loaded ${label} onto the canvas.`);
        if (analyzeAfter) {
          setTimeout(() => handleAnalyze({ silentEmpty: true }), 180);
        }
      } catch (err) {
        setError(`Could not load ${label} into Ketcher: ${err?.message || 'Invalid format.'}`);
      } finally {
        setTimeout(() => {
          suppressChangeRef.current = false;
        }, 400);
      }
    },
    [handleAnalyze, setNotice]
  );

  // Load saved item requested from User Dashboard
  useEffect(() => {
    if (!pendingLoadItem || !editorReady) return;
    if (pendingLoadItem.item_type === 'reaction') {
      setMode('reaction');
      if (pendingLoadItem.metadata) {
        setRxnConditions((prev) => ({ ...prev, ...pendingLoadItem.metadata }));
      }
    } else {
      setMode('structure');
    }
    loadMoleculeIntoKetcher(pendingLoadItem.structure_data, pendingLoadItem.title, {
      analyzeAfter: pendingLoadItem.item_type !== 'reaction',
    });
    onPendingItemLoaded();
  }, [pendingLoadItem, editorReady, loadMoleculeIntoKetcher, onPendingItemLoaded]);

  const handleEditorReady = useCallback(
    (ketcher) => {
      ketcherRef.current = ketcher;
      setEditorReady(true);
      setNotice('Ketcher ready. Draw a structure, open Templates, or import a SMILES / IUPAC name.');
    },
    [setNotice]
  );

  const handleLoadSample = async (sampleId) => {
    setSelectedSample(sampleId);
    const sample = SAMPLE_MOLECULES.find((m) => m.id === sampleId);
    if (!sample) return;

    setMode('structure');
    setError(null);
    setIsAnalyzing(true);
    try {
      const processed = await processSmiles(sample.smiles);
      await loadMoleculeIntoKetcher(processed.molblock, sample.name, { analyzeAfter: false });
      const analyzed = await analyzeStructure(processed.molblock, 'mol');
      setAnalysis(analyzed);
      setNotice(`Loaded ${sample.name} (${analyzed.molecular_formula}, MW ${analyzed.molecular_weight.toFixed(2)} g/mol).`);
    } catch (err) {
      setError(err.message || `Could not load ${sample.name}.`);
      setValidationIssues(err.issues || []);
    } finally {
      setIsAnalyzing(false);
      setSelectedSample('');
    }
  };

  const handleImportSubmit = async (e) => {
    e.preventDefault();
    const raw = importText.trim();
    if (!raw) {
      setError(
        importMode === 'name'
          ? 'Enter a systematic chemical name (e.g. 2-acetoxybenzoic acid).'
          : 'Enter a SMILES string (e.g. CCO or c1ccccc1).'
      );
      return;
    }

    setError(null);
    setValidationIssues([]);
    setIsAnalyzing(true);
    try {
      const resolved =
        importMode === 'name' ? await nameToStructure(raw) : await processSmiles(raw);
      await loadMoleculeIntoKetcher(
        resolved.molblock,
        importMode === 'name' ? `${raw} (OPSIN)` : resolved.canonical_smiles,
        { analyzeAfter: false }
      );
      const analyzed = await analyzeStructure(resolved.molblock, 'mol');
      setAnalysis(analyzed);
      setNotice(
        importMode === 'name'
          ? `OPSIN resolved "${raw}" → ${analyzed.molecular_formula} (${analyzed.canonical_smiles}).`
          : `Imported SMILES ${analyzed.canonical_smiles} (${analyzed.molecular_formula}).`
      );
      setImportMode(null);
      setImportText('');
    } catch (err) {
      setError(err.message || 'Import failed.');
      setValidationIssues(err.issues || []);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleOpenFileClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const fmt = inferFileFormat(file.name);
      if (!text.trim()) {
        setError(`"${file.name}" is empty.`);
        return;
      }
      if (fmt === 'smiles') {
        try {
          setError(null);
          const processed = await processSmiles(text.trim().split(/\r?\n/)[0]);
          await loadMoleculeIntoKetcher(processed.molblock, file.name, { analyzeAfter: true });
        } catch (err) {
          setError(err.message || `Could not parse SMILES file "${file.name}".`);
        }
        return;
      }
      const isRxn = file.name.toLowerCase().endsWith('.rxn');
      if (isRxn) setMode('reaction');
      await loadMoleculeIntoKetcher(text, file.name, { analyzeAfter: !isRxn });
    };
    reader.readAsText(file);
  };

  const handleClean2D = async () => {
    setError(null);
    try {
      const extracted = await extractDrawnStructure();
      if (!extracted) {
        setError('Canvas is empty. Draw a molecule before cleaning.');
        return;
      }
      const cleaned = await clean2DStructure(extracted.structure, extracted.format);
      await loadMoleculeIntoKetcher(cleaned.molblock, 'cleaned 2D structure', { analyzeAfter: false });
      setNotice(
        cleaned.connectivity_preserved
          ? 'Cleaned 2D layout (RDKit verified connectivity preserved).'
          : 'Cleaned 2D layout — please inspect stereochemistry/connectivity.'
      );
    } catch (err) {
      setError(err.message || 'Could not clean 2D layout.');
    }
  };

  const handleOpen3D = async () => {
    setViewer3DOpen(true);
    setLoading3D(true);
    setError3D(null);
    setConformer3D(null);
    try {
      const extracted = await extractDrawnStructure();
      if (!extracted) {
        setError3D('Canvas is empty. Draw a molecule or load a template first.');
        return;
      }
      const conf = await generate3DConformer(extracted.structure, extracted.format);
      setConformer3D(conf);
    } catch (err) {
      setError3D(err.message || '3D conformer generation failed.');
    } finally {
      setLoading3D(false);
    }
  };

  const handleOpenSpectroscopy = async () => {
    setSpecOpen(true);
    setSpecLoading(true);
    setSpecError(null);
    setSpecData(null);
    try {
      const extracted = await extractDrawnStructure();
      if (!extracted) {
        setSpecError('Canvas is empty. Draw a molecule or load a template first.');
        return;
      }
      const res = await predictSpectroscopy(extracted.structure, extracted.format);
      setSpecData(res);
    } catch (err) {
      setSpecError(err.message || 'Could not compute spectroscopy estimates.');
    } finally {
      setSpecLoading(false);
    }
  };

  const handleCopyImageForWord = async () => {
    const ketcher = ketcherRef.current;
    if (!ketcher) return;
    setError(null);
    try {
      const res = await copyStructureWithImage(ketcher, { preferSelection: false });
      if (res.status === 'empty') {
        setError('Canvas is empty. Draw a structure before copying an image.');
        return;
      }
      if (res.status === 'fallback-download' && res.pngBlob) {
        const baseName = analysis?.molecular_formula
          ? `chemstudio-${analysis.molecular_formula}`
          : 'chemstudio-structure';
        triggerDownload(res.pngBlob, `${baseName}.png`, 'image/png');
        setNotice('Clipboard image API unavailable in this browser — downloaded crisp PNG instead.');
        return;
      }
      setNotice(
        res.message || 'Image copied to clipboard! Press Ctrl+V inside Microsoft Word, PowerPoint, or Docs.'
      );
    } catch (err) {
      setError(`Could not copy image: ${err?.message || 'Try Export → PNG.'}`);
    }
  };

  const handleSave = async () => {
    if (!user) {
      onOpenAuth();
      return;
    }
    const ketcher = ketcherRef.current;
    if (!ketcher) return;

    try {
      let data = '';
      let format = mode === 'reaction' ? 'rxn' : 'mol';
      if (mode === 'reaction') {
        try {
          data = await ketcher.getRxn('v2000');
        } catch {
          data = await ketcher.getKet();
          format = 'ket';
        }
      } else {
        const extracted = await extractDrawnStructure();
        if (!extracted) {
          setError('Canvas is empty — nothing to save.');
          return;
        }
        data = extracted.structure;
        format = extracted.format;
      }

      const defaultTitle =
        mode === 'reaction'
          ? 'Reaction scheme'
          : analysis?.molecular_formula
            ? `Structure ${analysis.molecular_formula}`
            : 'Saved structure';
      const title = window.prompt('Name for this saved item:', defaultTitle);
      if (!title) return;

      await saveItem({
        title,
        item_type: mode,
        structure_data: data,
        format,
        canonical_smiles: mode === 'structure' ? analysis?.canonical_smiles || null : null,
        molecular_formula: mode === 'structure' ? analysis?.molecular_formula || null : null,
        molecular_weight: mode === 'structure' ? analysis?.molecular_weight || null : null,
        metadata: mode === 'reaction' ? rxnConditions : {},
      });
      setNotice(`Saved "${title}" to My Projects.`);
    } catch (err) {
      setError(err.message || 'Could not save item.');
    }
  };

  const handleCopySmiles = async () => {
    try {
      const extracted = await extractDrawnStructure();
      if (!extracted) {
        setNotice('Canvas is empty — nothing to copy.');
        return;
      }
      const smiles = (await ketcherRef.current.getSmiles()).trim() || analysis?.canonical_smiles;
      if (!smiles) return;
      await navigator.clipboard.writeText(smiles);
      setNotice(`Copied SMILES: ${smiles}`);
    } catch (err) {
      setError(`Could not copy SMILES: ${err?.message || 'Clipboard unavailable.'}`);
    }
  };

  const handleExport = async (format) => {
    setShowExportMenu(false);
    const ketcher = ketcherRef.current;
    if (!ketcher) return;

    try {
      const baseName =
        mode === 'reaction'
          ? 'chemstudio-reaction'
          : analysis?.molecular_formula
            ? `chemstudio-${analysis.molecular_formula}`
            : 'chemstudio-structure';

      if (format === 'rxn') {
        const rxn = await ketcher.getRxn('v2000');
        triggerDownload(rxn, `${baseName}.rxn`, 'chemical/x-mdl-rxnfile');
        setNotice(`Exported ${baseName}.rxn`);
        return;
      }

      if (format === 'ket') {
        const ket = await ketcher.getKet();
        triggerDownload(ket, `${baseName}.ket`, 'application/json');
        setNotice(`Exported ${baseName}.ket`);
        return;
      }

      if (format === 'cdxml') {
        const cdxml = await ketcher.getCDXml();
        triggerDownload(cdxml, `${baseName}.cdxml`, 'chemical/x-cdxml');
        setNotice(`Exported ${baseName}.cdxml (experimental Ketcher export).`);
        return;
      }

      if (format === 'svg' || format === 'png') {
        const { ket, hasContent } = await serializeStructureForCopy(ketcher, {
          preferSelection: false,
        });
        if (!hasContent) {
          setError('Canvas is empty. Draw a structure before exporting.');
          return;
        }
        const blob =
          format === 'png'
            ? await renderStructurePngBlob(ketcher, ket, { transparent: true })
            : await renderStructureSvgBlob(ketcher, ket, { transparent: true });
        triggerDownload(
          blob,
          `${baseName}.${format}`,
          format === 'svg' ? 'image/svg+xml' : 'image/png'
        );
        setNotice(`Exported ${baseName}.${format}`);
        return;
      }

      const extracted = await extractDrawnStructure();
      if (!extracted) {
        setError('Canvas is empty. Draw a structure before exporting.');
        return;
      }

      if (format === 'mol') {
        let out = '';
        try {
          out = await ketcher.getMolfile('v2000');
        } catch {
          out = (await convertStructure(extracted.structure, extracted.format, 'mol')).output;
        }
        triggerDownload(out, `${baseName}.mol`, 'chemical/x-mdl-molfile');
      } else if (format === 'sdf') {
        let out = '';
        try {
          out = await ketcher.getSdf('v2000');
        } catch {
          out = (await convertStructure(extracted.structure, extracted.format, 'sdf')).output;
        }
        triggerDownload(out, `${baseName}.sdf`, 'chemical/x-mdl-sdfile');
      } else if (format === 'smiles') {
        let out = '';
        try {
          out = (await ketcher.getSmiles()).trim();
        } catch {
          out = (await convertStructure(extracted.structure, extracted.format, 'smiles')).output;
        }
        triggerDownload(`${out}\n`, `${baseName}.smi`, 'chemical/x-daylight-smiles');
      }
      setNotice(`Exported ${baseName}.${format === 'smiles' ? 'smi' : format}`);
    } catch (err) {
      setError(`Export (${format.toUpperCase()}) failed: ${err?.message || 'Unsupported content for this format.'}`);
    }
  };

  const handleUndo = () => ketcherRef.current?.editor?.undo?.();
  const handleRedo = () => ketcherRef.current?.editor?.redo?.();
  const handleZoom = (delta) => {
    const ed = ketcherRef.current?.editor;
    if (!ed || typeof ed.zoom !== 'function') return;
    const next = Math.min(4, Math.max(0.25, Number((ed.zoom() + delta).toFixed(2))));
    ed.zoom(next);
  };
  const handleClear = async () => {
    if (!ketcherRef.current) return;
    suppressChangeRef.current = true;
    try {
      await ketcherRef.current.setMolecule('');
      setAnalysis(null);
      setError(null);
      setValidationIssues([]);
      setNotice('Canvas cleared.');
    } finally {
      setTimeout(() => {
        suppressChangeRef.current = false;
      }, 300);
    }
  };

  return (
    <div className="workbench-page">
      <div className="workbench-layout">
        <section className="editor-pane" aria-label="Chemical structure and reaction editor">
          <div className="editor-toolbar">
            <div className="toolbar-group">
              <div className="mode-toggle" role="group" aria-label="Editor mode">
                <button
                  type="button"
                  className={mode === 'structure' ? 'active' : ''}
                  onClick={() => setMode('structure')}
                >
                  Structure
                </button>
                <button
                  type="button"
                  className={mode === 'reaction' ? 'active' : ''}
                  onClick={() => setMode('reaction')}
                >
                  Reaction
                </button>
              </div>

              <button
                type="button"
                className="btn btn-primary"
                onClick={() => handleAnalyze({ silentEmpty: false })}
                disabled={!editorReady || isAnalyzing}
              >
                <FlaskIcon size={15} />
                <span>{isAnalyzing ? 'Analyzing…' : 'Analyze'}</span>
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowTemplates(true)}
                disabled={!editorReady}
              >
                Templates
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setImportMode((p) => (p === 'name' ? null : 'name'))}
                disabled={!editorReady}
                title="Convert systematic chemical name to structure via OPSIN"
              >
                Name → Structure
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setImportMode((p) => (p === 'smiles' ? null : 'smiles'))}
                disabled={!editorReady}
              >
                SMILES
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleOpenFileClick}
                disabled={!editorReady}
              >
                <FolderOpenIcon size={14} />
                <span>Open</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept={ACCEPTED_FILES}
                onChange={handleFileChange}
                hidden
              />

              <select
                className="sample-select"
                aria-label="Load example molecule"
                value={selectedSample}
                disabled={!editorReady}
                onChange={(e) => handleLoadSample(e.target.value)}
              >
                <option value="">Examples…</option>
                {SAMPLE_MOLECULES.map((mol) => (
                  <option key={mol.id} value={mol.id}>
                    {mol.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="toolbar-group">
              <div className="icon-btn-group" role="group" aria-label="Canvas quick controls">
                <button type="button" className="btn btn-icon" onClick={handleUndo} disabled={!editorReady} title="Undo" aria-label="Undo">
                  <UndoIcon size={15} />
                </button>
                <button type="button" className="btn btn-icon" onClick={handleRedo} disabled={!editorReady} title="Redo" aria-label="Redo">
                  <RedoIcon size={15} />
                </button>
                <button type="button" className="btn btn-icon" onClick={() => handleZoom(-0.15)} disabled={!editorReady} title="Zoom out" aria-label="Zoom out">
                  <ZoomOutIcon size={15} />
                </button>
                <button type="button" className="btn btn-icon" onClick={() => handleZoom(0.15)} disabled={!editorReady} title="Zoom in" aria-label="Zoom in">
                  <ZoomInIcon size={15} />
                </button>
                <button type="button" className="btn btn-icon" onClick={handleClear} disabled={!editorReady} title="Clear canvas" aria-label="Clear canvas">
                  <TrashIcon size={15} />
                </button>
              </div>

              <button type="button" className="btn btn-secondary" onClick={handleClean2D} disabled={!editorReady}>
                Clean 2D
              </button>

              <button type="button" className="btn btn-secondary" onClick={handleOpen3D} disabled={!editorReady}>
                3D View
              </button>

              <button type="button" className="btn btn-secondary" onClick={handleOpenSpectroscopy} disabled={!editorReady}>
                Spectra
              </button>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleCopyImageForWord}
                disabled={!editorReady}
                title="Copy high-resolution PNG image directly to clipboard for MS Word (Ctrl+V)"
              >
                <ImageIcon size={14} />
                <span>Copy Image</span>
              </button>

              <button type="button" className="btn btn-secondary" onClick={handleSave} disabled={!editorReady}>
                {user ? 'Save' : 'Sign in to Save'}
              </button>

              <button type="button" className="btn btn-secondary" onClick={handleCopySmiles} disabled={!editorReady} title="Copy SMILES">
                <CopyIcon size={14} />
              </button>

              <div className="export-dropdown">
                <button
                  type="button"
                  className="btn btn-secondary"
                  disabled={!editorReady}
                  aria-expanded={showExportMenu}
                  onClick={() => setShowExportMenu((prev) => !prev)}
                >
                  <DownloadIcon size={14} />
                  <span>Export</span>
                </button>

                {showExportMenu && (
                  <div className="dropdown-menu" role="menu">
                    <button type="button" role="menuitem" onClick={() => handleExport('mol')}>MOL file (.mol)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('sdf')}>SDF file (.sdf)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('smiles')}>SMILES (.smi)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('rxn')}>Reaction (.rxn)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('ket')}>Ketcher JSON (.ket)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('cdxml')}>CDXML (.cdxml, exp.)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('svg')}>Vector image (.svg)</button>
                    <button type="button" role="menuitem" onClick={() => handleExport('png')}>Raster image (.png)</button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {importMode && (
            <form className="smiles-import-bar" onSubmit={handleImportSubmit}>
              <label htmlFor="chem-import-input">
                {importMode === 'name' ? 'IUPAC / Systematic Name (OPSIN):' : 'SMILES:'}
              </label>
              <input
                id="chem-import-input"
                type="text"
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={
                  importMode === 'name'
                    ? 'e.g. 2-acetoxybenzoic acid or 2-methylpropan-1-ol'
                    : 'e.g. CC(=O)OC1=CC=CC=C1C(=O)O'
                }
                autoFocus
              />
              <button type="submit" className="btn btn-primary btn-sm" disabled={isAnalyzing}>
                {isAnalyzing ? 'Loading…' : 'Load'}
              </button>
              <button
                type="button"
                className="btn btn-icon"
                aria-label="Close import bar"
                onClick={() => setImportMode(null)}
              >
                <XIcon size={14} />
              </button>
            </form>
          )}

          {mode === 'reaction' && (
            <div className="reaction-bar" aria-label="Reaction conditions annotations">
              <span className="reaction-hint">
                Use Ketcher&apos;s arrow &amp; <strong>+</strong> tools to draw reactants and products.
              </span>
              <input
                type="text"
                placeholder="Catalyst / reagent"
                value={rxnConditions.catalyst}
                onChange={(e) => setRxnConditions((p) => ({ ...p, catalyst: e.target.value }))}
              />
              <input
                type="text"
                placeholder="Solvent"
                value={rxnConditions.solvent}
                onChange={(e) => setRxnConditions((p) => ({ ...p, solvent: e.target.value }))}
              />
              <input
                type="text"
                placeholder="Temp (e.g. 80 °C)"
                value={rxnConditions.temperature}
                onChange={(e) => setRxnConditions((p) => ({ ...p, temperature: e.target.value }))}
              />
              <input
                type="text"
                placeholder="Yield (e.g. 86%)"
                value={rxnConditions.yield}
                onChange={(e) => setRxnConditions((p) => ({ ...p, yield: e.target.value }))}
              />
              <label className="auto-toggle">
                <input
                  type="checkbox"
                  checked={rxnConditions.reversible}
                  onChange={(e) => setRxnConditions((p) => ({ ...p, reversible: e.target.checked }))}
                />
                <span>Reversible</span>
              </label>
            </div>
          )}

          <div className="editor-canvas-wrap">
            <ChemicalEditor
              onReady={handleEditorReady}
              onChange={handleEditorChange}
              onError={(msg) => setError(`Editor notice: ${msg}`)}
              onNotice={setNotice}
            />
          </div>

          <div className="editor-statusbar" role="status" aria-live="polite">
            <span>{notice}</span>
            <span className="statusbar-right">
              {editorReady ? `Mode: ${mode}` : 'Loading Ketcher…'}
            </span>
          </div>
        </section>

        <AnalysisPanel
          analysis={analysis}
          isAnalyzing={isAnalyzing}
          error={error}
          validationIssues={validationIssues}
          onAnalyze={() => handleAnalyze({ silentEmpty: false })}
          editorReady={editorReady}
          apiStatus={apiStatus}
          iupacInfo={iupacInfo}
          iupacLoading={iupacLoading}
          onOpenSpectroscopy={handleOpenSpectroscopy}
        />
      </div>

      <TemplateLibraryModal
        isOpen={showTemplates}
        onClose={() => setShowTemplates(false)}
        onSelectTemplate={(tpl) => {
          setMode('structure');
          loadMoleculeIntoKetcher(tpl.molblock, `${tpl.name} template`, { analyzeAfter: true });
        }}
      />

      <Viewer3DModal
        isOpen={viewer3DOpen}
        onClose={() => setViewer3DOpen(false)}
        conformer={conformer3D}
        loading={loading3D}
        error={error3D}
      />

      <SpectroscopyModal
        isOpen={specOpen}
        onClose={() => setSpecOpen(false)}
        data={specData}
        loading={specLoading}
        error={specError}
        formula={analysis?.molecular_formula}
      />
    </div>
  );
}
