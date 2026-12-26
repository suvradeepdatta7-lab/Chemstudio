import { useRef, useState } from 'react';
import { FileTextIcon, FolderOpenIcon, GridIcon, PlusIcon, XIcon } from './Icons.jsx';

const ACCEPTED_EXTENSIONS = '.mol,.sdf,.smi,.smiles,.ket,.rxn,.json,.txt';

function formatFileSize(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFormatLabel(fileName) {
  const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';
  const map = {
    mol: 'MDL Molfile',
    sdf: 'Structure Data File',
    smi: 'SMILES',
    smiles: 'SMILES',
    ket: 'Ketcher JSON',
    rxn: 'MDL Reaction',
    json: 'JSON',
    txt: 'Plain text',
  };
  return map[ext] || (ext ? ext.toUpperCase() : 'Unknown');
}

export function WorkspaceCanvas({
  documentName,
  documentMeta,
  loadedFile,
  gridMode,
  onToggleGrid,
  onNewStructure,
  onFileSelected,
  onCloseFile,
}) {
  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleOpenClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const readFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const lines = text.split(/\r?\n/);
      onFileSelected({
        name: file.name,
        format: getFormatLabel(file.name),
        sizeLabel: formatFileSize(file.size),
        lineCount: lines.length,
        preview: lines.slice(0, 80).join('\n'),
        truncated: lines.length > 80,
      });
    };
    reader.readAsText(file);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    readFile(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    readFile(file);
  };

  return (
    <section className="workspace-card" aria-label="Chemical drawing workspace">
      <div className="workspace-toolbar">
        <div className="toolbar-group">
          <button type="button" className="btn btn-primary" onClick={onNewStructure}>
            <PlusIcon size={15} />
            <span>New Structure</span>
          </button>

          <button type="button" className="btn btn-secondary" onClick={handleOpenClick}>
            <FolderOpenIcon size={15} />
            <span>Open File</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept={ACCEPTED_EXTENSIONS}
            onChange={handleFileChange}
            hidden
          />
        </div>

        <div className="toolbar-meta">
          <span className="doc-indicator" title={documentName}>
            <FileTextIcon size={14} />
            <strong>{documentName}</strong>
            <span className="doc-state-text">{documentMeta}</span>
          </span>

          <button
            type="button"
            className="btn btn-ghost"
            onClick={onToggleGrid}
            title={`Canvas pattern: ${gridMode} (click to switch)`}
          >
            <GridIcon size={14} />
            <span className="grid-label">{gridMode}</span>
          </button>
        </div>
      </div>

      <div
        className={`canvas-surface pattern-${gridMode} ${isDragging ? 'is-dragging' : ''}`}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={handleDrop}
      >
        {loadedFile ? (
          <div className="file-preview">
            <div className="file-preview-header">
              <div>
                <h2 className="file-preview-title">{loadedFile.name}</h2>
                <p className="file-preview-meta">
                  {loadedFile.format} · {loadedFile.sizeLabel} · {loadedFile.lineCount} lines
                  (loaded locally in browser)
                </p>
              </div>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={onCloseFile}
                aria-label="Close opened file"
              >
                <XIcon size={14} />
                <span>Close</span>
              </button>
            </div>

            <pre className="file-preview-body" aria-label="File content preview">
              <code>{loadedFile.preview || '(File is empty)'}</code>
            </pre>

            {loadedFile.truncated && (
              <p className="file-preview-note">
                Showing the first 80 lines. Full structure parsing will be enabled with RDKit.
              </p>
            )}
          </div>
        ) : (
          <div className="canvas-empty">
            <svg
              className="canvas-guide-diagram"
              viewBox="0 0 180 120"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polygon points="62,22 94,40.5 94,77.5 62,96 30,77.5 30,40.5" />
              <line x1="62" y1="30" x2="87" y2="44.5" strokeLinecap="round" />
              <line x1="87" y1="73.5" x2="62" y2="88" strokeLinecap="round" />
              <line x1="37" y1="44.5" x2="37" y2="73.5" strokeLinecap="round" />
              <line x1="94" y1="40.5" x2="126" y2="22" strokeLinecap="round" strokeDasharray="4 4" />
              <line x1="126" y1="22" x2="152" y2="37" strokeLinecap="round" strokeDasharray="4 4" />
              <circle cx="152" cy="37" r="4" strokeDasharray="0" />
            </svg>

            <h1 className="canvas-title">Chemical workspace ready</h1>
            <p className="canvas-subtitle">
              This drafting area is reserved for the Ketcher structure editor. Start a blank draft
              or open a local structure file (<code>.mol</code>, <code>.sdf</code>,{' '}
              <code>.smi</code>, <code>.ket</code>) to inspect it.
            </p>
          </div>
        )}
      </div>

      <div className="workspace-statusbar">
        <span>Stage: Task 1 foundation</span>
        <span>Editor engine: Ketcher (next milestone)</span>
      </div>
    </section>
  );
}
