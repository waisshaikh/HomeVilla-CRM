import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, X, ZoomIn, ZoomOut } from 'lucide-react';
import { resolveMediaUrl } from '../../services/api';

/**
 * Full-screen native <dialog> photo lightbox that safely stacks in the browser
 * top-layer even when triggered from inside another modal <Dialog>.
 */
export default function ImageLightboxDialog({
  open,
  images = [],
  initialIndex = 0,
  title = 'Property Photos',
  onClose,
}) {
  const dialogRef = useRef(null);
  const [index, setIndex] = useState(initialIndex);
  const [zoomed, setZoomed] = useState(false);

  const [prevSession, setPrevSession] = useState({ open: false, initialIndex: 0 });
  if (open !== prevSession.open || initialIndex !== prevSession.initialIndex) {
    setPrevSession({ open, initialIndex });
    if (open) {
      setIndex(Math.max(0, Math.min(initialIndex, Math.max(0, images.length - 1))));
      setZoomed(false);
    }
  }

  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;

    if (open && !el.open) {
      el.showModal();
    } else if (!open && el.open) {
      el.close();
    }
  }, [open]);

  const total = images.length;
  const safeIdx = total > 0 ? Math.max(0, Math.min(index, total - 1)) : 0;
  const activeItem = images[safeIdx];
  const activeUrl = resolveMediaUrl(typeof activeItem === 'string' ? activeItem : activeItem?.url || '');

  const goPrev = () => {
    if (total <= 1) return;
    setZoomed(false);
    setIndex((prev) => (prev - 1 + total) % total);
  };

  const goNext = () => {
    if (total <= 1) return;
    setZoomed(false);
    setIndex((prev) => (prev + 1) % total);
  };

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onClose={() => {
        setZoomed(false);
        onClose?.();
      }}
      onKeyDown={(e) => {
        if (!open) return;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          goPrev();
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          goNext();
        }
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose?.();
      }}
      className="w-[min(96vw,1080px)] max-w-none max-h-[92dvh] rounded-2xl border border-white/15 bg-[#0B0D12] text-white shadow-2xl p-0 overflow-hidden"
    >
      <div className="flex flex-col h-[86dvh] max-h-[820px]">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 bg-[#10131A]">
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{title}</p>
            <p className="text-[11px] text-white/60">
              {total > 0 ? `Photo ${safeIdx + 1} of ${total}` : 'No photos'}
              {activeItem?.caption ? ` • ${activeItem.caption}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setZoomed((z) => !z)}
              title={zoomed ? 'Fit to screen' : 'Zoom in'}
              aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-white hover:bg-white/15"
            >
              {zoomed ? <ZoomOut className="h-3.5 w-3.5" /> : <ZoomIn className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{zoomed ? 'Fit' : 'Zoom'}</span>
            </button>

            {activeUrl && (
              <a
                href={activeUrl}
                target="_blank"
                rel="noreferrer"
                title="Open original image in new tab"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-2.5 text-xs font-medium text-white hover:bg-white/15"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Original</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close photo viewer"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-white hover:bg-white/15"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Main Image Stage */}
        <div className="relative flex-1 min-h-0 flex items-center justify-center bg-black/95 overflow-auto p-3 sm:p-5">
          {activeUrl ? (
            <img
              src={activeUrl}
              alt={`${title} photo ${safeIdx + 1}`}
              onClick={() => setZoomed((z) => !z)}
              className={
                zoomed
                  ? 'max-w-none w-auto max-h-none h-auto cursor-zoom-out select-none transition-transform'
                  : 'max-h-full max-w-full object-contain cursor-zoom-in select-none rounded-lg'
              }
            />
          ) : (
            <p className="text-xs text-white/60">Image preview unavailable</p>
          )}

          {total > 1 && (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous photo"
                className="absolute left-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/65 border border-white/20 flex items-center justify-center text-white hover:bg-black/85 transition-colors"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next photo"
                className="absolute right-3 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full bg-black/65 border border-white/20 flex items-center justify-center text-white hover:bg-black/85 transition-colors"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}
        </div>

        {/* Thumbnail Strip */}
        {total > 1 && (
          <div className="border-t border-white/10 bg-[#10131A] px-4 py-2.5 flex items-center justify-center gap-2 overflow-x-auto">
            {images.map((item, idx) => {
              const thumbUrl = resolveMediaUrl(typeof item === 'string' ? item : item?.url || '');
              const isSelected = idx === safeIdx;
              return (
                <button
                  key={item?.id || `${thumbUrl}-${idx}`}
                  type="button"
                  onClick={() => {
                    setZoomed(false);
                    setIndex(idx);
                  }}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-12 w-16 rounded-md overflow-hidden shrink-0 border-2 transition-all ${
                    isSelected
                      ? 'border-[#16A085] scale-105 opacity-100'
                      : 'border-transparent opacity-55 hover:opacity-90'
                  }`}
                >
                  <img src={thumbUrl} alt="" className="h-full w-full object-cover" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}
