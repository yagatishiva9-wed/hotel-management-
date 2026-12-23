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
      return resolveLocation(saved, FALLBACK_LOCATIONS).code;
    } catch {
      return 'mumbai';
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
      const resolved = resolveLocation(code, locations).code;
      setLocationCodeState(resolved);
      try {
        localStorage.setItem(STORAGE_KEY, resolved);
      } catch {
        // ignore storage errors
      }
    },
    [locations]
  );

  const selectedLocation = useMemo(
    () => resolveLocation(locationCode, locations),
    [locationCode, locations]
  );

  const getAdjustedPrice = useCallback(
    (basePrice) => applyLocationPrice(basePrice, locationCode, locations),
    [locationCode, locations]
  );

  return (
    <LocationContext.Provider
      value={{
        locations,
        locationCode,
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
