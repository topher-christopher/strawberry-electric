import { useCallback, useEffect, useRef, useState } from 'react';
import { feedback } from '@/utils/feedback';
import { receiptFile, shareReceiptFile, type ReceiptSpec } from '@/utils/receiptImage';

/**
 * Builds the receipt picture in the background while its sheet is open, so the
 * Share tap can hand it to the share sheet straight away (iOS only opens the
 * share sheet right after a tap, not after a slow render).
 */
export function useReceiptShare(spec: ReceiptSpec, open: boolean, filename: string, fallbackText: string) {
  const key = JSON.stringify(spec);
  const [file, setFile] = useState<{ key: string; file: File | null } | null>(null);
  const specRef = useRef(spec);
  specRef.current = spec;

  useEffect(() => {
    if (!open) return;
    let live = true;
    // Let the sheet's slide-up animation finish first.
    const t = window.setTimeout(() => {
      receiptFile(specRef.current, filename)
        .then((f) => live && setFile({ key, file: f }))
        .catch(() => live && setFile({ key, file: null }));
    }, 250);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [open, key, filename]);

  const ready = file?.key === key;
  const share = useCallback(async () => {
    feedback('tap');
    const f = ready ? file!.file : await receiptFile(specRef.current, filename).catch(() => null);
    await shareReceiptFile(f, fallbackText);
  }, [ready, file, filename, fallbackText]);

  return { share, ready };
}
