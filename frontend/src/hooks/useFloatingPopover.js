import { useCallback, useEffect, useRef, useState } from 'react';

export const useFloatingPopover = (open, onClose, minWidth = 0) => {
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const [coords, setCoords] = useState({ top: 0, left: 0, width: 0, openUp: false, bottom: 0 });

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, minWidth);
    const maxLeft = Math.max(8, window.innerWidth - width - 12);
    const left = Math.min(Math.max(8, rect.left), maxLeft);
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < 260 && rect.top > spaceBelow;

    setCoords({
      top: rect.bottom + 6,
      bottom: window.innerHeight - rect.top + 6,
      left,
      width,
      openUp,
    });
  }, [minWidth]);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };

    const onMouseDown = (e) => {
      if (window.innerWidth < 640) return;
      const inTrigger = triggerRef.current?.contains(e.target);
      const inPopover = popoverRef.current?.contains(e.target);
      if (!inTrigger && !inPopover) {
        onClose?.();
      }
    };

    window.addEventListener('resize', updatePosition, { passive: true });
    window.addEventListener('scroll', updatePosition, { capture: true, passive: true });
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onMouseDown);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, { capture: true });
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onMouseDown);
    };
  }, [open, onClose, updatePosition]);

  useEffect(() => {
    if (!open || window.innerWidth >= 640) return;
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
    };
  }, [open]);

  const popoverStyle = coords.openUp
    ? { position: 'fixed', bottom: coords.bottom, left: coords.left, width: coords.width }
    : { position: 'fixed', top: coords.top, left: coords.left, width: coords.width };

  return { triggerRef, popoverRef, popoverStyle };
};
