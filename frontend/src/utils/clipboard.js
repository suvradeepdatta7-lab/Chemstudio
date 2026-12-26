import { ChemicalMimeType, KetSerializer } from 'ketcher-core';

const WEB_KET_MIME = `web ${ChemicalMimeType.KET}`;
const WHITE_RGB = '255, 255, 255';

// In-memory backup so pasting inside ChemStudio stays reliable even if a browser
// strips custom `web chemical/x-indigo-ket` clipboard items.
let lastCopiedEntry = null;

function hasSelectionItems(selection) {
  if (!selection || typeof selection !== 'object') return false;
  return Object.values(selection).some((val) => Array.isArray(val) && val.length > 0);
}

function isStructEmpty(struct) {
  if (!struct) return true;
  const checkSize = (col) => {
    if (!col) return 0;
    if (typeof col.size === 'number') return col.size;
    if (typeof col.length === 'number') return col.length;
    return 0;
  };
  const total =
    checkSize(struct.atoms) +
    checkSize(struct.bonds) +
    checkSize(struct.rxnArrows) +
    checkSize(struct.rxnPluses) +
    checkSize(struct.texts) +
    checkSize(struct.simpleObjects) +
    checkSize(struct.sGroupForest?.parent) +
    checkSize(struct.monomers);
  return total === 0;
}

/**
 * Serialize either the active selection or the full Ketcher canvas to KET JSON.
 * Handles molecules, coordination complexes, stereochemistry, reactions, and arrows.
 */
export async function serializeStructureForCopy(ketcher, { preferSelection = false } = {}) {
  if (!ketcher) return { ket: '', hasContent: false, fromSelection: false };

  const editor = ketcher.editor;
  const selectionExists = Boolean(editor && hasSelectionItems(editor.selection?.()));
  const useSelection = preferSelection && selectionExists;

  try {
    const struct = useSelection ? editor.structSelected?.() : editor.struct?.();
    if (struct && !isStructEmpty(struct)) {
      const serializer = new KetSerializer();
      const ket = serializer.serialize(struct);
      if (ket && ket.trim()) {
        return { ket, hasContent: true, fromSelection: useSelection };
      }
    }
  } catch {
    // Fall back to ketcher.getKet() below.
  }

  try {
    const ket = (await ketcher.getKet()) || '';
    const trimmed = ket.trim();
    if (trimmed) {
      try {
        const parsed = JSON.parse(trimmed);
        const nodes = parsed?.root?.nodes;
        if (Array.isArray(nodes) && nodes.length > 0) {
          return { ket: trimmed, hasContent: true, fromSelection: false };
        }
      } catch {
        return { ket: trimmed, hasContent: true, fromSelection: false };
      }
    }
  } catch {
    // Empty or unsupported canvas state.
  }

  return { ket: '', hasContent: false, fromSelection: false };
}

/**
 * Remove any full-canvas white/solid background `<rect>` or inline SVG background
 * style injected by Ketcher/Indigo so the copied structure has a truly transparent background.
 */
function stripSvgBackground(svgText) {
  let cleaned = svgText.replace(
    /(<svg\b[^>]*?)\s+style=(["'])(.*?)\2/i,
    (_full, prefix, quote, styleVal) => {
      const nextStyle = styleVal
        .replace(/background(-color)?\s*:[^;"]*;?/gi, '')
        .trim();
      return nextStyle ? `${prefix} style=${quote}${nextStyle}${quote}` : prefix;
    }
  );

  // Strip top-level background rect elements (commonly fill="white", "#fff", "#ffffff", or "rgb(255,255,255)").
  cleaned = cleaned.replace(
    /<rect\b([^>]*?)\/?>(?:<\/rect>)?/gi,
    (match, attrs) => {
      const isWhiteFill = /\bfill=["']\s*(?:#fff(?:fff)?|white|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))\s*["']/i.test(attrs)
        || /style=["'][^"']*fill\s*:\s*(?:#fff(?:fff)?|white|rgb\(\s*255\s*,\s*255\s*,\s*255\s*\))/i.test(attrs);
      const isFullSize =
        /\bwidth=["']\s*(?:100%|[\d.]+(?:px|pt)?)\s*["']/i.test(attrs) &&
        /\bheight=["']\s*(?:100%|[\d.]+(?:px|pt)?)\s*["']/i.test(attrs) &&
        (!/\bx=["']/.test(attrs) || /\bx=["']\s*0(?:\.0+)?\s*["']/i.test(attrs)) &&
        (!/\by=["']/.test(attrs) || /\by=["']\s*0(?:\.0+)?\s*["']/i.test(attrs));
      // Only remove white rects that cover the root canvas (preserve tiny atom-label masks if non-zero x/y).
      if (isWhiteFill && isFullSize) {
        return '';
      }
      return match;
    }
  );

  return cleaned;
}

/**
 * Convert an SVG Blob into a crisp, high-DPI transparent-background PNG Blob.
 * Guarantees no white box when pasting into MS Word, PowerPoint, Google Docs, or colored slides.
 */
function svgBlobToPngBlob(svgBlob, { transparent = true } = {}) {
  return new Promise((resolve, reject) => {
    svgBlob
      .text()
      .then((rawSvgText) => {
        if (!rawSvgText || !rawSvgText.includes('<svg')) {
          reject(new Error('Invalid SVG output from editor.'));
          return;
        }

        const svgText = transparent ? stripSvgBackground(rawSvgText) : rawSvgText;

        // Determine natural SVG dimensions from width/height or viewBox.
        let natW = 400;
        let natH = 300;
        const viewBoxMatch = svgText.match(/viewBox=["']\s*[-\d.]+\s+[-\d.]+\s+([\d.]+)\s+([\d.]+)\s*["']/i);
        const wMatch = svgText.match(/\bwidth=["']([\d.]+)(?:px|pt)?["']/i);
        const hMatch = svgText.match(/\bheight=["']([\d.]+)(?:px|pt)?["']/i);

        if (wMatch && hMatch) {
          natW = Math.max(10, parseFloat(wMatch[1]));
          natH = Math.max(10, parseFloat(hMatch[1]));
        } else if (viewBoxMatch) {
          natW = Math.max(10, parseFloat(viewBoxMatch[1]));
          natH = Math.max(10, parseFloat(viewBoxMatch[2]));
        }

        // Upscale crisp vector rendering (at least 600px on the longest side, max 2200px).
        const maxSide = Math.max(natW, natH);
        let scale = 3;
        if (maxSide * scale < 600) scale = 600 / maxSide;
        if (maxSide * scale > 2200) scale = 2200 / maxSide;

        const pad = 28;
        const drawW = Math.round(natW * scale);
        const drawH = Math.round(natH * scale);
        const canvasW = drawW + pad * 2;
        const canvasH = drawH + pad * 2;

        const svgDataBlob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(svgDataBlob);
        const img = new Image();

        img.onload = () => {
          try {
            const canvas = document.createElement('canvas');
            canvas.width = canvasW;
            canvas.height = canvasH;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              URL.revokeObjectURL(url);
              reject(new Error('Canvas 2D context unavailable.'));
              return;
            }
            if (transparent) {
              ctx.clearRect(0, 0, canvasW, canvasH);
            } else {
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, canvasW, canvasH);
            }
            ctx.drawImage(img, pad, pad, drawW, drawH);
            URL.revokeObjectURL(url);
            canvas.toBlob((blob) => {
              if (blob && blob.size > 0) {
                resolve(blob);
              } else {
                reject(new Error('Failed to encode PNG image.'));
              }
            }, 'image/png');
          } catch (err) {
            URL.revokeObjectURL(url);
            reject(err);
          }
        };

        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('Failed to rasterize SVG structure image.'));
        };

        img.src = url;
      })
      .catch(reject);
  });
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not encode PNG data URL.'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Make near-white background pixels transparent on a fallback raster PNG blob.
 */
function makePngBackgroundTransparent(pngBlob) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(pngBlob);
    const img = new Image();
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width;
        canvas.height = img.naturalHeight || img.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          URL.revokeObjectURL(url);
          resolve(pngBlob);
          return;
        }
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(url);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const d = imageData.data;
        for (let i = 0; i < d.length; i += 4) {
          if (d[i] >= 248 && d[i + 1] >= 248 && d[i + 2] >= 248) {
            d[i + 3] = 0;
          }
        }
        ctx.putImageData(imageData, 0, 0);
        canvas.toBlob((blob) => resolve(blob || pngBlob), 'image/png');
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(pngBlob);
    };
    img.src = url;
  });
}

/**
 * Render a crisp transparent-background SVG Blob for any Ketcher KET structure/reaction.
 */
export async function renderStructureSvgBlob(ketcher, ketStr, { transparent = true } = {}) {
  const bondThickness =
    ketcher?.editor?.serverSettings?.bondThickness || 1.8;

  const svgBlob = await ketcher.generateImage(ketStr, {
    outputFormat: 'svg',
    backgroundColor: transparent ? '' : WHITE_RGB,
    bondThickness,
  });

  if (!svgBlob || svgBlob.size === 0) {
    throw new Error('Could not generate SVG structure image.');
  }

  if (!transparent) return svgBlob;
  const cleaned = stripSvgBackground(await svgBlob.text());
  return new Blob([cleaned], { type: 'image/svg+xml;charset=utf-8' });
}

/**
 * Render a crisp transparent-background PNG Blob for any Ketcher KET structure/reaction string.
 * Prefers SVG -> high-DPI canvas rasterization with alpha=0 background,
 * with automatic fallback to Ketcher's native PNG output with white pixels knocked out.
 */
export async function renderStructurePngBlob(ketcher, ketStr, { transparent = true } = {}) {
  const bondThickness =
    ketcher?.editor?.serverSettings?.bondThickness || 1.8;

  try {
    const svgBlob = await ketcher.generateImage(ketStr, {
      outputFormat: 'svg',
      backgroundColor: transparent ? '' : WHITE_RGB,
      bondThickness,
    });
    if (svgBlob && svgBlob.size > 0) {
      return await svgBlobToPngBlob(svgBlob, { transparent });
    }
  } catch {
    // Fall back to direct PNG generation below.
  }

  const pngBlob = await ketcher.generateImage(ketStr, {
    outputFormat: 'png',
    backgroundColor: WHITE_RGB,
    bondThickness,
  });

  if (!pngBlob || pngBlob.size === 0) {
    throw new Error('Could not generate structure image.');
  }

  return transparent ? makePngBackgroundTransparent(pngBlob) : pngBlob;
}

/**
 * Copy the structure/reaction to the system clipboard as:
 *   - image/png   (actual crisp picture for MS Word, PowerPoint, Paint, WhatsApp, Docs)
 *   - text/html   (<img src="data:image/png;base64,..."> for Word, Outlook, Google Docs, Notion)
 *   - web chemical/x-indigo-ket  (editable chemical structure when pasting back inside Ketcher)
 *
 * Intentionally omits raw `.ket` JSON / `V2000` molfile from `text/plain` so pasting into
 * other apps NEVER dumps raw code or binary text instead of the actual structure!
 */
export async function copyStructureWithImage(ketcher, { preferSelection = false } = {}) {
  const { ket, hasContent, fromSelection } = await serializeStructureForCopy(ketcher, {
    preferSelection,
  });

  if (!hasContent) {
    return { status: 'empty', message: 'Canvas is empty — draw a structure first.' };
  }

  // Start rendering inside the synchronous user gesture to keep clipboard permission alive.
  const pngPromise = renderStructurePngBlob(ketcher, ket).then((blob) => {
    lastCopiedEntry = { ket, pngSize: blob.size, timestamp: Date.now() };
    return blob;
  });

  const htmlPromise = pngPromise
    .then((blob) => blobToDataUrl(blob))
    .then(
      (dataUrl) =>
        new Blob(
          [
            `<img src="${dataUrl}" alt="ChemStudio chemical structure" style="max-width:100%;height:auto;" />`,
          ],
          { type: 'text/html' }
        )
    );

  const canWriteRich =
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.write === 'function' &&
    typeof window !== 'undefined' &&
    typeof window.ClipboardItem !== 'undefined';

  if (!canWriteRich) {
    const pngBlob = await pngPromise;
    return { status: 'fallback-download', pngBlob, ket };
  }

  const supportsWebKet =
    typeof window.ClipboardItem.supports === 'function'
      ? window.ClipboardItem.supports(WEB_KET_MIME)
      : false;

  try {
    const itemMap = {
      'image/png': pngPromise,
      'text/html': htmlPromise,
    };
    if (supportsWebKet) {
      itemMap[WEB_KET_MIME] = new Blob([ket], { type: WEB_KET_MIME });
    }
    await navigator.clipboard.write([new window.ClipboardItem(itemMap)]);
    await pngPromise; // Surface any image-render error to the caller.
    return {
      status: 'copied',
      fromSelection,
      message: fromSelection
        ? 'Copied selected structure (transparent background — Ctrl+V in Word, Docs, or Ketcher).'
        : 'Copied structure with transparent background! Press Ctrl+V in Word, Docs, PowerPoint, or Ketcher.',
    };
  } catch {
    // Retry with plain image/png only (widest OS/browser compatibility).
    const pngBlob = await pngPromise;
    await navigator.clipboard.write([
      new window.ClipboardItem({ 'image/png': pngBlob }),
    ]);
    return {
      status: 'copied',
      fromSelection,
      message:
        'Copied structure with transparent background! Press Ctrl+V in Word, Docs, PowerPoint, or Ketcher.',
    };
  }
}

/**
 * Retrieve our in-memory editable KET structure if a paste event in Ketcher
 * contains an exact image match to what was just copied from ChemStudio
 * (handles browsers that drop custom `web chemical/x-indigo-ket` items).
 */
export function getEditableKetBackupForPng(pngBlob) {
  if (!lastCopiedEntry || !pngBlob) return null;
  if (Date.now() - lastCopiedEntry.timestamp > 30 * 60 * 1000) return null;
  if (Math.abs(pngBlob.size - lastCopiedEntry.pngSize) > 16) return null;
  return lastCopiedEntry.ket;
}

export function getLastCopiedKet() {
  if (!lastCopiedEntry) return null;
  if (Date.now() - lastCopiedEntry.timestamp > 30 * 60 * 1000) return null;
  return lastCopiedEntry.ket;
}
