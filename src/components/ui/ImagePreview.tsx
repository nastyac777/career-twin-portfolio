import { useEffect, useId, useRef, useState } from "react";
import Button from "./Button";
import Text from "./Text";

/** A thumbnail that opens the image larger, with a close control and one line of description. */
export default function ImagePreview({ src, full, alt }: { src: string; alt: string; full?: string }) {
  const [open, setOpen] = useState(false);
  const captionId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
      openerRef.current?.focus();
    };
  }, [open]);

  return (
    <>
      <button
        ref={openerRef}
        type="button"
        className="image-preview"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <img src={src} alt={alt} />
      </button>
      {open && (
        <div className="image-preview__overlay" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={captionId}
            className="image-preview__dialog"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="image-preview__bar">
              <Button ref={closeRef} variant="ghost" size="sm" aria-label="Close" onClick={() => setOpen(false)}>
                X
              </Button>
            </div>
            <img className="image-preview__full" src={full ?? src} alt="" />
            <Text id={captionId}>{alt}</Text>
          </div>
        </div>
      )}
    </>
  );
}
