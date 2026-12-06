/**
 * SignaturePad: the e-signature capture box for Step 7 (and the
 * co-applicant signature in Step 6, which reuses it).
 *
 * The brief's rules: react-signature-canvas, mouse and touch, a
 * Clear button, PNG base64 export, non-empty validation, responsive
 * sizing, and a blur overlay so the saved signature is not
 * screen-capture-friendly.
 *
 * Behaviour: the user draws on the canvas; when a stroke ends, the
 * pad exports a PNG data URL and reports it through `onChange`. The
 * captured signature is then shown below the canvas as a preview
 * that is blurred until the user taps "Show signature" — that is
 * the blur overlay: the live drawing surface stays clear so signing
 * is usable, and the stored signature is never shown clean by
 * default. Clear wipes the canvas and the stored value together.
 *
 * Sizing: a ResizeObserver measures the wrapper and the canvas is
 * sized to it (180 px tall). Resizing a canvas wipes it, so a
 * drawing in progress is saved and restored across resizes.
 * `clearOnResize` is off: the component owns the resize, the
 * library must not clear the drawing behind it.
 *
 * Known limit: a drawn signature has no keyboard equivalent — a
 * canvas cannot be signed from a keyboard. The pad is labelled and
 * focusable, but keyboard-only users cannot produce a drawing.
 * That gap is recorded here rather than papered over; Step 7 will
 * need a decision on it (see the progress log).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import SignatureCanvas from 'react-signature-canvas';
import Button from '../ui/Button.jsx';

/** Fixed pad height; the width follows the container. */
const PAD_HEIGHT = 180;

export default function SignaturePad({ value = '', onChange, error, id = 'signature' }) {
  const wrapRef = useRef(null);
  const sigRef = useRef(null);
  const savedDrawingRef = useRef(null);
  const [width, setWidth] = useState(0);
  const [revealed, setRevealed] = useState(false);

  // Measure the wrapper; the canvas follows it. Only re-render when
  // the width actually changed, so a resize does not loop. The
  // observer fires while the canvas still has its old size, so the
  // drawing is saved here, before the new size wipes the canvas.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      const pad = sigRef.current;
      if (pad && !pad.isEmpty()) {
        savedDrawingRef.current = pad.toDataURL('image/png');
      }
      const next = el.clientWidth;
      setWidth((current) => (current === next ? current : next));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // A canvas resize wipes its pixels. Before the size state changes,
  // the current drawing is held in a ref; once the canvas has its
  // new size, the drawing is painted back in.
  useEffect(() => {
    const pad = sigRef.current;
    if (!pad || width === 0) return;
    if (savedDrawingRef.current) {
      pad.fromDataURL(savedDrawingRef.current);
      savedDrawingRef.current = null;
    }
  }, [width]);

  const handleBegin = useCallback(() => {
    // A new stroke hides the old preview until the stroke ends.
    setRevealed(false);
  }, []);

  const handleEnd = useCallback(() => {
    const pad = sigRef.current;
    if (!pad || pad.isEmpty()) return;
    onChange?.(pad.toDataURL('image/png'));
  }, [onChange]);

  const handleClear = useCallback(() => {
    const pad = sigRef.current;
    pad?.clear();
    savedDrawingRef.current = null;
    setRevealed(false);
    onChange?.('');
  }, [onChange]);

  // The canvas is uncontrolled (it holds the live drawing), while
  // `value` is the stored signature. When the parent clears the
  // stored value — for example the harness "Clear" button, or a
  // draft being discarded — the canvas must be wiped too, or a stale
  // drawing would sit there looking signed while nothing is stored.
  useEffect(() => {
    const pad = sigRef.current;
    if (!value && pad && !pad.isEmpty()) {
      pad.clear();
      savedDrawingRef.current = null;
      setRevealed(false);
    }
  }, [value]);

  const signed = Boolean(value);

  return (
    <div>
      <div
        ref={wrapRef}
        className="overflow-hidden rounded-md border border-gray-300 bg-white"
      >
        {width > 0 ? (
          <SignatureCanvas
            ref={sigRef}
            penColor="#1F4E79"
            clearOnResize={false}
            onBegin={handleBegin}
            onEnd={handleEnd}
            canvasProps={{
              width,
              height: PAD_HEIGHT,
              id,
              className: 'block touch-none',
              role: 'img',
              'aria-label':
                'Signature pad. Draw your signature here with a mouse or touch.',
            }}
          />
        ) : (
          <div style={{ height: PAD_HEIGHT }} aria-hidden="true" />
        )}
      </div>
      <p className="mt-1 text-[13px] text-gray-500">
        Draw your signature in the box above, with a mouse or your finger.
      </p>

      <div className="mt-2 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={handleClear} disabled={!signed}>
          Clear signature
        </Button>
        {signed ? (
          <Button
            variant="secondary"
            onClick={() => setRevealed((current) => !current)}
            aria-pressed={revealed}
          >
            {revealed ? 'Hide signature' : 'Show signature'}
          </Button>
        ) : null}
      </div>

      {signed ? (
        <figure className="mt-3">
          <figcaption className="text-[13px] text-gray-500">
            Saved signature (blurred until you choose to show it)
          </figcaption>
          <img
            src={value}
            alt="Your saved signature"
            data-testid="signature-preview"
            className={`mt-1 h-[90px] w-full rounded-md border border-gray-200 bg-white object-contain ${
              revealed ? '' : 'blur-md'
            }`}
          />
        </figure>
      ) : null}

      {error ? (
        <p role="alert" className="mt-2 text-sm text-error-dark">
          {error}
        </p>
      ) : null}
    </div>
  );
}
