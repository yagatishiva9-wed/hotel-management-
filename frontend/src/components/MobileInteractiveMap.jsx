import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

const parseCoordsFromDirectionsUrl = (url) => {
  const match = String(url || '').match(/destination=([-\d.]+),([-\d.]+)/);
  if (!match) return [18.921984, 72.834654];
  return [parseFloat(match[1]), parseFloat(match[2])];
};

export const MobileInteractiveMap = ({
  hotel,
  restaurant,
  mapMode,
  customMapLabel,
}) => {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);

  const [lat, lng] = parseCoordsFromDirectionsUrl(hotel.directionsUrl);

  useEffect(() => {
    if (!containerRef.current) return;

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: mapMode === 'restaurants' ? 15 : 16,
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    L.control.zoom({ position: 'topright' }).addTo(map);

    const pinIcon = L.divIcon({
      className: 'gh-map-pin',
      html: `
        <div style="display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
          <div style="background:#0F1E36;color:#C9A24D;border:2px solid #C9A24D;border-radius:9999px;padding:4px 10px;font-size:11px;font-weight:700;white-space:nowrap;box-shadow:0 4px 12px rgba(15,30,54,0.35);">
            ${customMapLabel || hotel.name.replace('Grand Horizon Hotel — ', 'Grand Horizon ')}
          </div>
          <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:8px solid #0F1E36;margin-top:-1px;"></div>
          <div style="width:10px;height:10px;border-radius:9999px;background:#C9A24D;border:2px solid #0F1E36;margin-top:2px;box-shadow:0 2px 6px rgba(0,0,0,0.3);"></div>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    const marker = L.marker([lat, lng], { icon: pinIcon }).addTo(map);
    marker.bindPopup(
      `<div style="font-family:inherit;min-width:160px;">
        <div style="font-weight:700;color:#0F1E36;font-size:13px;">${hotel.name}</div>
        <div style="color:#6b7280;font-size:11px;margin-top:2px;">${hotel.addressLine1}</div>
        ${restaurant?.name ? `<div style="color:#A58135;font-size:11px;font-weight:600;margin-top:4px;">Dining: ${restaurant.name}</div>` : ''}
      </div>`
    );

    mapRef.current = map;
    markerRef.current = marker;

    const ro = new ResizeObserver(() => {
      map.invalidateSize();
    });
    ro.observe(containerRef.current);

    // Ensure accurate sizing after initial mount
    const t = setTimeout(() => map.invalidateSize(), 150);

    return () => {
      clearTimeout(t);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
  }, [lat, lng, hotel.name, hotel.addressLine1, restaurant?.name, mapMode, customMapLabel]);

  return (
    <div
      ref={containerRef}
      className="isolate z-0 h-full w-full"
      aria-label={`${hotel.name} & Nearby Restaurants Interactive Map`}
    />
  );
};
