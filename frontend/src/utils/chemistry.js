/**
 * Utility helpers for displaying chemical formulas and downloading exported files.
 */

export const SAMPLE_MOLECULES = [
  { id: 'aspirin', name: 'Aspirin', smiles: 'CC(=O)OC1=CC=CC=C1C(=O)O' },
  { id: 'ethanol', name: 'Ethanol', smiles: 'CCO' },
  { id: 'benzene', name: 'Benzene', smiles: 'c1ccccc1' },
  { id: 'acetic-acid', name: 'Acetic acid', smiles: 'CC(=O)O' },
  { id: 'caffeine', name: 'Caffeine', smiles: 'CN1C=NC2=C1C(=O)N(C(=O)N2C)C' },
  { id: 'glucose', name: 'Glucose', smiles: 'OC[C@H]1OC(O)[C@H](O)[C@@H](O)[C@@H]1O' },
  { id: 'naphthalene', name: 'Naphthalene', smiles: 'c1ccc2ccccc2c1' },
  { id: 'water', name: 'Water', smiles: 'O' },
  { id: 'methane', name: 'Methane', smiles: 'C' },
];

/**
 * Split a molecular formula string (e.g. "C9H8O4") into parts so digits render as <sub>.
 */
export function parseFormulaParts(formula) {
  if (!formula) return [];
  const parts = [];
  const regex = /([A-Z][a-z]?)(\d*)|([^\w\s]+)/g;
  let match;
  let key = 0;

  while ((match = regex.exec(formula)) !== null) {
    if (match[1]) {
      parts.push({ key: key++, text: match[1], isSub: false });
      if (match[2]) {
        parts.push({ key: key++, text: match[2], isSub: true });
      }
    } else if (match[3]) {
      parts.push({ key: key++, text: match[3], isSub: false });
    }
  }
  return parts;
}

/**
 * Trigger a browser download for text content or a Blob.
 */
export function triggerDownload(content, filename, mimeType = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Format an RDKit structure format from a file extension.
 */
export function inferFileFormat(fileName) {
  const ext = fileName.includes('.') ? fileName.split('.').pop().toLowerCase() : '';
  if (ext === 'smi' || ext === 'smiles') return 'smiles';
  if (ext === 'sdf') return 'sdf';
  if (ext === 'mol') return 'mol';
  if (ext === 'ket') return 'ket';
  return 'auto';
}
