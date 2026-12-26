import { useEffect, useMemo, useRef, useState } from 'react';
import { Editor } from 'ketcher-react';
import { StandaloneStructServiceProvider } from 'ketcher-standalone';
import {
  copyStructureWithImage,
  getEditableKetBackupForPng,
} from '../utils/clipboard.js';
import 'ketcher-react/dist/index.css';

/**
 * Reusable Ketcher chemical structure editor wrapper for ChemStudio.
 * Uses Ketcher's official standalone client-side Indigo/WASM provider.
 *
 * Clipboard upgrade:
 * Intercepts Ctrl+C / Copy toolbar events inside Ketcher so copying a structure
 * writes a crisp white-background PNG + HTML <img> (for MS Word, Docs, PowerPoint,
 * WhatsApp, etc.) PLUS editable KET data for pasting back inside Ketcher — instead
 * of dumping raw MOL/KET JSON code into `text/plain`.
 */
export function ChemicalEditor({ onReady, onChange, onError, onNotice }) {
  const [initError, setInitError] = useState(null);
  const hostRef = useRef(null);
  const ketcherRef = useRef(null);
  const onReadyRef = useRef(onReady);
  const onChangeRef = useRef(onChange);
  const onErrorRef = useRef(onError);
  const onNoticeRef = useRef(onNotice);
  const subscriptionRef = useRef(null);

  useEffect(() => {
    onReadyRef.current = onReady;
    onChangeRef.current = onChange;
    onErrorRef.current = onError;
    onNoticeRef.current = onNotice;
  });

  // Create the WASM-backed standalone service provider once per mounted editor.
  const structServiceProvider = useMemo(() => {
    try {
      return new StandaloneStructServiceProvider();
    } catch (err) {
      setInitError(err?.message || 'Failed to initialize Ketcher standalone service.');
      return null;
    }
  }, []);

  // Intercept copy/paste in capture phase so Ctrl+C copies the actual visual structure image.
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const isEditableNonClipArea = (target) => {
      if (!target || !(target instanceof Element)) return false;
      if (target.matches('textarea[data-cliparea="true"]')) return false;
      return Boolean(target.closest('input, textarea, select, [contenteditable="true"]:not([data-cliparea="true"])'));
    };

    const handleCopyCapture = (event) => {
      const ketcher = ketcherRef.current;
      if (!ketcher) return;
      if (!host.contains(event.target)) return;
      if (isEditableNonClipArea(event.target)) return;

      // Prevent Ketcher's default raw-JSON/MOL text copy and write real image + editable KET.
      event.preventDefault();
      event.stopPropagation();

      copyStructureWithImage(ketcher, { preferSelection: true })
        .then((res) => {
          if (res.message && onNoticeRef.current) {
            onNoticeRef.current(res.message);
          }
        })
        .catch((err) => {
          if (onErrorRef.current) {
            onErrorRef.current(
              `Could not copy structure image: ${err?.message || 'Try using Copy Image.'}`
            );
          }
        });
    };

    const handlePasteCapture = async (event) => {
      const ketcher = ketcherRef.current;
      if (!ketcher) return;
      if (!host.contains(event.target)) return;
      if (isEditableNonClipArea(event.target)) return;

      // If clipboard already contains custom KET text or plain text (e.g. SMILES/MOL),
      // let Ketcher's native paste handler process it directly.
      const dt = event.clipboardData;
      if (dt) {
        const hasKetOrText =
          dt.getData('chemical/x-indigo-ket') ||
          dt.getData('chemical/x-mdl-molfile') ||
          (dt.getData('text/plain') || '').trim();
        if (hasKetOrText) return;

        // If clipboard has an image that matches what the user just copied from ChemStudio,
        // restore the exact editable KET molecule/reaction onto the canvas!
        const items = Array.from(dt.items || []);
        const imgItem = items.find((it) => it.type === 'image/png');
        if (imgItem) {
          const blob = imgItem.getAsFile();
          const backupKet = getEditableKetBackupForPng(blob);
          if (backupKet) {
            event.preventDefault();
            event.stopPropagation();
            try {
              if (typeof ketcher.addFragment === 'function') {
                await ketcher.addFragment(backupKet);
              } else {
                await ketcher.setMolecule(backupKet);
              }
              onNoticeRef.current?.('Pasted editable structure onto the canvas.');
            } catch {
              // Ignore and leave canvas intact.
            }
          }
        }
      }
    };

    host.addEventListener('copy', handleCopyCapture, true);
    host.addEventListener('paste', handlePasteCapture, true);
    return () => {
      host.removeEventListener('copy', handleCopyCapture, true);
      host.removeEventListener('paste', handlePasteCapture, true);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (subscriptionRef.current && typeof subscriptionRef.current.remove === 'function') {
        try {
          subscriptionRef.current.remove();
        } catch {
          // Ignore cleanup errors from Ketcher internals.
        }
      }
    };
  }, []);

  if (initError || !structServiceProvider) {
    return (
      <div className="editor-error" role="alert">
        <h3>Chemical editor failed to start</h3>
        <p>{initError || 'Ketcher standalone provider is unavailable in this browser.'}</p>
      </div>
    );
  }

  return (
    <div ref={hostRef} className="ketcher-host" aria-label="Ketcher chemical structure editor">
      <Editor
        staticResourcesUrl={import.meta.env.BASE_URL}
        structServiceProvider={structServiceProvider}
        disableMacromoleculesEditor={true}
        errorHandler={(message) => {
          const text = typeof message === 'string' ? message : String(message || 'Editor error');
          if (onErrorRef.current) {
            onErrorRef.current(text);
          }
        }}
        onInit={(ketcher) => {
          ketcherRef.current = ketcher;
          window.ketcher = ketcher;

          try {
            if (ketcher?.editor && typeof ketcher.editor.subscribe === 'function') {
              subscriptionRef.current = ketcher.editor.subscribe('change', () => {
                if (onChangeRef.current) {
                  onChangeRef.current(ketcher);
                }
              });
            }
          } catch {
            // Manual Analyze still works even if the change event API differs.
          }

          if (onReadyRef.current) {
            onReadyRef.current(ketcher);
          }
        }}
      />
    </div>
  );
}
