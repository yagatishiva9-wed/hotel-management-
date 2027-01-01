import { useCallback, useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useFloatingPopover } from '../hooks/useFloatingPopover';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const parseISO = (iso) => {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};

const toISO = (year, monthIndex, day) => {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const formatDisplayDate = (iso) => {
  const dt = parseISO(iso);
  if (!dt) return 'Select date';
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const DatePickerInput = ({
  value = '',
  min = '',
  onChange,
  label = 'Select Date',
  ariaLabel = 'Select date',
}) => {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const { triggerRef, popoverRef, popoverStyle } = useFloatingPopover(open, close, 290);

  const initialDate = parseISO(value) || parseISO(min) || new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  useEffect(() => {
    if (!open) return;
    const target = parseISO(value) || parseISO(min) || new Date();
    setViewYear(target.getFullYear());
    setViewMonth(target.getMonth());
  }, [open, value, min]);

  const calendarDays = useMemo(() => {
    const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells = [];

    for (let i = 0; i < firstDayOfWeek; i++) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = toISO(viewYear, viewMonth, day);
      cells.push({
        day,
        iso,
        disabled: Boolean(min && iso < min),
      });
    }
    return cells;
  }, [viewYear, viewMonth, min]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const renderCalendar = () => (
    <div className="p-3 sm:p-3.5">
      <div className="flex items-center justify-between gap-2 pb-2.5">
        <button
          type="button"
          onClick={goPrevMonth}
          aria-label="Previous month"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-navy/10 text-navy transition hover:bg-sand/70"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="font-serif text-sm font-bold text-navy">
          {MONTHS[viewMonth]} {viewYear}
        </span>
        <button
          type="button"
          onClick={goNextMonth}
          aria-label="Next month"
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-navy/10 text-navy transition hover:bg-sand/70"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((w) => (
          <span
            key={w}
            className="py-1 text-[10px] font-bold uppercase tracking-wider text-navy/45"
          >
            {w}
          </span>
        ))}
        {calendarDays.map((cell, idx) => {
          if (!cell) {
            return <span key={`empty-${idx}`} className="h-9" />;
          }
          const isSelected = cell.iso === value;
          return (
            <button
              key={cell.iso}
              type="button"
              disabled={cell.disabled}
              onClick={() => {
                onChange?.(cell.iso);
                setOpen(false);
              }}
              className={`flex h-9 items-center justify-center rounded-lg text-xs font-semibold transition ${
                cell.disabled
                  ? 'cursor-not-allowed text-navy/25'
                  : isSelected
                    ? 'bg-navy text-gold shadow-sm'
                    : 'text-navy hover:bg-sand/80 active:bg-sand'
              }`}
            >
              {cell.day}
            </button>
          );
        })}
      </div>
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
        className={`mt-1.5 flex w-full min-w-0 items-center gap-2 rounded-lg border px-3 py-2 text-left transition focus:outline-none focus:ring-2 focus:ring-gold/30 ${
          open ? 'border-gold bg-cream/40' : 'border-navy/15 bg-white hover:border-navy/30'
        }`}
      >
        <Calendar className="h-4 w-4 shrink-0 text-gold-dark" />
        <span className="truncate text-base font-medium text-navy sm:text-sm">
          {formatDisplayDate(value)}
        </span>
      </button>

      {/* Desktop Popover Portal */}
      {open &&
        createPortal(
          <div
            ref={popoverRef}
            style={popoverStyle}
            className="z-50 hidden overflow-hidden rounded-xl border border-navy/15 bg-white shadow-2xl sm:block"
          >
            {renderCalendar()}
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
                  <Calendar className="h-4 w-4 text-gold-dark" />
                  <span className="font-serif text-base font-bold text-navy">{label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close calendar"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 hover:bg-sand"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="pb-4">{renderCalendar()}</div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
