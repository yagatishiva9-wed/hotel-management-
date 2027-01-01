import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown, MapPin, Search, X } from 'lucide-react';
import { groupLocationsByRegion } from '../utils/locations';
import { useFloatingPopover } from '../hooks/useFloatingPopover';

export const LocationSelect = ({
  locations = [],
  value = '',
  onChange,
  placeholder = 'Select Location',
  ariaLabel = 'Select hotel location',
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef(null);
  const close = useCallback(() => setOpen(false), []);
  const { triggerRef, popoverRef, popoverStyle } = useFloatingPopover(open, close, 280);

  const selected = useMemo(
    () => locations.find((loc) => loc.code === value) || null,
    [locations, value]
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const filtered = q
      ? locations.filter(
          (loc) =>
            loc.name.toLowerCase().includes(q) ||
            loc.state.toLowerCase().includes(q) ||
            loc.region.toLowerCase().includes(q)
        )
      : locations;
    return groupLocationsByRegion(filtered);
  }, [locations, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    const t = setTimeout(() => searchInputRef.current?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  const handleSelect = (code) => {
    onChange?.(code);
    setOpen(false);
  };

  const renderOptionsList = () => (
    <>
      <div className="border-b border-navy/10 p-2.5">
        <div className="flex items-center gap-2 rounded-lg border border-navy/15 bg-cream/60 px-2.5 py-1.5 focus-within:border-gold focus-within:ring-2 focus-within:ring-gold/25">
          <Search className="h-3.5 w-3.5 shrink-0 text-navy/45" />
          <input
            ref={searchInputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search city or state..."
            className="w-full min-w-0 bg-transparent text-sm text-navy placeholder-navy/40 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="rounded p-0.5 text-navy/45 hover:text-navy"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="max-h-64 overflow-y-auto overscroll-contain p-1.5 sm:max-h-72">
        {filteredGroups.length === 0 ? (
          <p className="px-3 py-6 text-center text-xs text-navy/55">
            No matching cities found.
          </p>
        ) : (
          filteredGroups.map((group) => (
            <div key={group.region} className="mb-1.5 last:mb-0">
              <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-dark">
                {group.region}
              </p>
              <div className="space-y-0.5">
                {group.items.map((loc) => {
                  const isActive = loc.code === value;
                  return (
                    <button
                      key={loc.code}
                      type="button"
                      onClick={() => handleSelect(loc.code)}
                      className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                        isActive
                          ? 'bg-navy text-white'
                          : 'text-navy hover:bg-sand/70 active:bg-sand'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">
                          {loc.name}{' '}
                          <span
                            className={`text-xs font-normal ${
                              isActive ? 'text-cream/75' : 'text-navy/55'
                            }`}
                          >
                            ({loc.state})
                          </span>
                        </p>
                        <p
                          className={`truncate text-[10px] ${
                            isActive ? 'text-gold' : 'text-navy/50'
                          }`}
                        >
                          {loc.priceNote}
                        </p>
                      </div>
                      {isActive && <Check className="h-4 w-4 shrink-0 text-gold" />}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </>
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
          <MapPin className="h-4 w-4 shrink-0 text-gold-dark" />
          <span
            className={`truncate text-base font-medium sm:text-sm ${
              selected ? 'text-navy' : 'text-navy/50'
            }`}
          >
            {selected ? `${selected.name} (${selected.state})` : placeholder}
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
            {renderOptionsList()}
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
                  <MapPin className="h-4 w-4 text-gold-dark" />
                  <span className="font-serif text-base font-bold text-navy">
                    Select Hotel Location
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Close location picker"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-navy/60 hover:bg-sand"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="pb-4">{renderOptionsList()}</div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
