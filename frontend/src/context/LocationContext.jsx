import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { locationsApi } from '../services/api';
import {
  DEFAULT_TAX_RATE,
  FALLBACK_LOCATIONS,
  applyLocationPrice,
  resolveLocation,
} from '../utils/locations';

const STORAGE_KEY = 'gh_location';
const LocationContext = createContext(null);

export const LocationProvider = ({ children }) => {
  const [locations, setLocations] = useState(FALLBACK_LOCATIONS);
  const [taxRate, setTaxRate] = useState(DEFAULT_TAX_RATE);
  const [locationCode, setLocationCodeState] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return '';
      const matched = FALLBACK_LOCATIONS.find(
        (l) => l.code === saved.trim().toLowerCase()
      );
      return matched ? matched.code : '';
    } catch {
      return '';
    }
  });

  useEffect(() => {
    let active = true;
    locationsApi
      .getAll()
      .then((data) => {
        if (!active || !data) return;
        if (Array.isArray(data.locations) && data.locations.length > 0) {
          setLocations(data.locations);
        }
        if (data.taxRate !== undefined && data.taxRate !== null) {
          setTaxRate(Number(data.taxRate));
        }
      })
      .catch(() => {
        // Fallback constants already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const setLocationCode = useCallback(
    (code) => {
      const trimmed = String(code || '').trim().toLowerCase();
      if (!trimmed) {
        setLocationCodeState('');
        try {
          localStorage.removeItem(STORAGE_KEY);
        } catch {
          // ignore
        }
        return;
      }
      const resolved = resolveLocation(trimmed, locations).code;
      setLocationCodeState(resolved);
      try {
        localStorage.setItem(STORAGE_KEY, resolved);
      } catch {
        // ignore storage errors
      }
    },
    [locations]
  );

  const hasSelectedLocation = Boolean(locationCode);

  const selectedLocation = useMemo(
    () => resolveLocation(locationCode, locations),
    [locationCode, locations]
  );

  const getAdjustedPrice = useCallback(
    (basePrice) => applyLocationPrice(basePrice, locationCode || 'mumbai', locations),
    [locationCode, locations]
  );

  return (
    <LocationContext.Provider
      value={{
        locations,
        locationCode,
        hasSelectedLocation,
        selectedLocation,
        setLocationCode,
        taxRate,
        setTaxRate,
        getAdjustedPrice,
      }}
    >
      {children}
    </LocationContext.Provider>
  );
};

export const useLocationPricing = () => {
  const ctx = useContext(LocationContext);
  if (!ctx) throw new Error('useLocationPricing must be used within LocationProvider');
  return ctx;
};
