import { useCallback, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, Users, X } from 'lucide-react';
import { useFloatingPopover } from '../hooks/useFloatingPopover';

export const GuestSelect = ({
  value = 2,
  onChange,
  options = [1, 2, 3, 4, 5, 6],
  ariaLabel = 'Select number of guests',
}) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { triggerRef, popoverRef, popoverStyle } = useFloatingPopover(open, close);

  const labelFor = (n) => `${n} ${n === 1 ? 'Guest' : 'Guests'}`;

  const renderOptions = () => (
    <div className="space-y-0.5 p-1.5">
      {options.map((n) => {
        const isActive = n === value;
        return (
          <button
            key={n}
            type="button"
            onClick={() => {
              onChange?.(n);
              setOpen(false);
            }}
            className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition ${
              isActive
                ? 'bg-navy text-white'
                : 'text-navy hover:bg-sand/70 active:bg-sand'
            }`}
          >
            <span>{labelFor(n)}</span>
            {isActive && <Check className="h-4 w-4 text-gold" />}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="relative w-full min-w-0">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={ariaLabel}
        aria-expanded={open}
        aria-haspopup="listbox"
        className={`mt-1.5 flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition focus:outline-none focus:ring-2 focus:ring-gold/30 ${
          open ? 'border-gold bg-cream/40' : 'border-navy/15 bg-white hover:border-navy/30'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <Users className="h-4 w-4 shrink-0 text-gold-dark" />
          <span className="truncate text-base font-medium text-navy sm:text-sm">
            {labelFor(value)}
          </span>
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-navy/50 transition-transform duration-200 ${
            open ? 'rotate-180 text-gold-dark' : ''
          }`}
        />
      </button>

      {/* Desktop Dropdown Portal */}
      {open &&
        createPortal(
          <div
            ref={popoverRef}
            role="listbox"
            style={popoverStyle}
            className="z-50 hidden overflow-hidden rounded-xl border border-navy/15 bg-white shadow-2xl sm:block"
          >
            {renderOptions()}
          </div>,
          document.body
        )}

      {/* Mobile Bottom Sheet Portal */}
      {open &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-navy/55 backdrop-blur-[2px] sm:hidden"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
          >
            <div className="w-full overflow-hidden rounded-t-2xl bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-navy/10 px-4 py-3">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-gold-dark" />
                  <span className="font-serif text-base font-bold text-navy">Select Guests</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close guest picker"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 hover:bg-sand"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="pb-4">{renderOptions()}</div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
