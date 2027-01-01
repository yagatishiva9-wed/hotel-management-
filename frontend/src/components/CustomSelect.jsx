import { useCallback, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, X } from 'lucide-react';
import { useFloatingPopover } from '../hooks/useFloatingPopover';

export const CustomSelect = ({
  options = [],
  value = '',
  onChange,
  placeholder = 'Select an option',
  sheetTitle = 'Select Option',
  ariaLabel = 'Select option',
  icon: Icon = null,
}) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { triggerRef, popoverRef, popoverStyle } = useFloatingPopover(open, close);

  const selected = useMemo(
    () => options.find((opt) => opt.value === value) || null,
    [options, value]
  );

  const renderOptions = () => (
    <div className="max-h-72 space-y-0.5 overflow-y-auto overscroll-contain p-1.5">
      {options.map((opt) => {
        const isActive = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => {
              onChange?.(opt.value);
              setOpen(false);
            }}
            className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left transition ${
              isActive
                ? 'bg-navy text-white'
                : 'text-navy hover:bg-sand/70 active:bg-sand'
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{opt.label}</p>
              {opt.sublabel && (
                <p
                  className={`truncate text-[11px] ${
                    isActive ? 'text-gold' : 'text-navy/55'
                  }`}
                >
                  {opt.sublabel}
                </p>
              )}
            </div>
            {isActive && <Check className="h-4 w-4 shrink-0 text-gold" />}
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
        className={`mt-1 flex w-full min-w-0 items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-left transition focus:outline-none focus:ring-2 focus:ring-gold/30 ${
          open ? 'border-gold bg-cream/40' : 'border-navy/15 bg-white hover:border-navy/30'
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {Icon && <Icon className="h-4 w-4 shrink-0 text-gold-dark" />}
          <span
            className={`truncate text-base font-medium sm:text-sm ${
              selected ? 'text-navy' : 'text-navy/50'
            }`}
          >
            {selected ? selected.label : placeholder}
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
                <span className="font-serif text-base font-bold text-navy">{sheetTitle}</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close picker"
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
