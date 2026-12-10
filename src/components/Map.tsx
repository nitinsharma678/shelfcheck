import React, { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Shop } from '../types';

// Fix Leaflet marker icons in React bundlers
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom Emerald Marker for Shops
const customShopIcon = L.divIcon({
  className: 'custom-shop-pin',
  html: `
    <div style="
      background: #10b981;
      width: 38px;
      height: 38px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 4px 12px rgba(16, 185, 129, 0.4);
      border: 2.5px solid #ffffff;
    ">
      <div style="transform: rotate(45deg); font-size: 17px;">
        🏪
      </div>
    </div>
  `,
  iconSize: [38, 38],
  iconAnchor: [19, 38],
  popupAnchor: [0, -36],
});

// Custom Blue Pin for User Live Geolocation
const userLocationIcon = L.divIcon({
  className: 'user-live-pin',
  html: `
    <div style="position: relative; width: 26px; height: 26px; display: flex; align-items: center; justify-content: center;">
      <div style="position: absolute; width: 26px; height: 26px; background: rgba(14, 165, 233, 0.3); border-radius: 50%; animation: ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite;"></div>
      <div style="position: relative; width: 14px; height: 14px; background: #0ea5e9; border: 2.5px solid #ffffff; border-radius: 50%; box-shadow: 0 2px 6px rgba(14, 165, 233, 0.7);"></div>
    </div>
  `,
  iconSize: [26, 26],
  iconAnchor: [13, 13],
  popupAnchor: [0, -14],
});

// Custom Amber/Orange Pin for Draggable Manual Shop Location
const draggableShopIcon = L.divIcon({
  className: 'draggable-shop-pin',
  html: `
    <div style="
      background: #f59e0b;
      width: 42px;
      height: 42px;
      border-radius: 50% 50% 50% 0;
      transform: rotate(-45deg);
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 6px 16px rgba(245, 158, 11, 0.5);
      border: 3px solid #ffffff;
      animation: bounce 1.5s infinite;
    ">
      <div style="transform: rotate(45deg); font-size: 18px;">
        📍
      </div>
    </div>
  `,
  iconSize: [42, 42],
  iconAnchor: [21, 42],
  popupAnchor: [0, -40],
});

// Smart Camera Controller: Flies to selected shop or auto-fits all active stores
function MapViewController({
  shops,
  selectedShop,
  manualMarkerPosition,
  userLocation,
  center,
  zoom,
}: {
  shops: Shop[];
  selectedShop?: Shop | null;
  manualMarkerPosition?: [number, number] | null;
  userLocation?: [number, number] | null;
  center: [number, number];
  zoom: number;
}) {
  const map = useMap();

  useEffect(() => {
    map.invalidateSize();
  }, [map]);

  useEffect(() => {
    if (manualMarkerPosition) {
      map.flyTo(manualMarkerPosition, 15, { duration: 1.0 });
      return;
    }

    if (selectedShop) {
      const sLat = Number(selectedShop.latitude);
      const sLng = Number(selectedShop.longitude);
      if (!isNaN(sLat) && !isNaN(sLng)) {
        map.flyTo([sLat, sLng], 15, { duration: 1.0 });
        return;
      }
    }

    // Auto-fit all stores so every store pin (e.g., Mayank & Grupreet) is visible
    const validPoints: [number, number][] = [];
    shops.forEach((s) => {
      const lat = Number(s.latitude);
      const lng = Number(s.longitude);
      if (!isNaN(lat) && !isNaN(lng)) {
        validPoints.push([lat, lng]);
      }
    });

    if (userLocation) {
      validPoints.push(userLocation);
    }

    if (validPoints.length > 1) {
      const bounds = L.latLngBounds(validPoints);
      map.fitBounds(bounds, { padding: [55, 55], maxZoom: 14, animate: true });
    } else if (validPoints.length === 1) {
      map.flyTo(validPoints[0], zoom, { duration: 1.0 });
    } else {
      map.flyTo(center, zoom, { duration: 1.0 });
    }
  }, [shops, selectedShop, manualMarkerPosition, userLocation, center, zoom, map]);

  return null;
}

// Map Click Listener to pick coordinates
function MapClickHandler({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  const map = useMap();
  useEffect(() => {
    if (!onMapClick) return;
    const clickHandler = (e: L.LeafletMouseEvent) => {
      onMapClick(e.latlng.lat, e.latlng.lng);
    };
    map.on('click', clickHandler);
    return () => {
      map.off('click', clickHandler);
    };
  }, [map, onMapClick]);
  return null;
}

// Draggable Marker for Manual Location Selection
function DraggableShopMarker({
  position,
  onDragEnd,
}: {
  position: [number, number];
  onDragEnd: (lat: number, lng: number) => void;
}) {
  const markerRef = useRef<L.Marker>(null);

  const eventHandlers = useMemo(
    () => ({
      dragend() {
        const marker = markerRef.current;
        if (marker != null) {
          const { lat, lng } = marker.getLatLng();
          onDragEnd(lat, lng);
        }
      },
    }),
    [onDragEnd]
  );

  return (
    <Marker
      draggable={true}
      eventHandlers={eventHandlers}
      position={position}
      ref={markerRef}
      icon={draggableShopIcon}
    >
      <Popup minWidth={170} maxWidth={240}>
        <div style={{ fontFamily: 'inherit', padding: '2px' }}>
          <div style={{ fontSize: '13px', fontWeight: 800, color: '#b45309', marginBottom: '2px' }}>
            📍 New Store Pin
          </div>
          <p style={{ fontSize: '11px', color: '#4b5563', margin: 0 }}>
            Drag and release this marker anywhere to pinpoint your exact shop coordinates!
          </p>
          <div style={{ fontSize: '10px', color: '#9ca3af', fontFamily: 'monospace', marginTop: '4px' }}>
            {position[0].toFixed(4)}° N, {position[1].toFixed(4)}° E
          </div>
        </div>
      </Popup>
    </Marker>
  );
}

export interface MapProps {
  shops: Shop[];
  selectedShop?: Shop | null;
  onSelectShop?: (shop: Shop) => void;
  onMapClickCoordinates?: (lat: number, lng: number) => void;
  center?: [number, number];
  zoom?: number;
  userLocation?: [number, number] | null;
  locationLabel?: string;
  // Manual Location setting props for vendors
  manualMarkerPosition?: [number, number] | null;
  onManualMarkerDrag?: (lat: number, lng: number) => void;
}

export const Map: React.FC<MapProps> = ({
  shops,
  selectedShop,
  onSelectShop,
  onMapClickCoordinates,
  center = [31.0667, 75.3833], // Rail, Punjab default center
  zoom = 13,
  userLocation = null,
  locationLabel = 'Your Current Live Location',
  manualMarkerPosition = null,
  onManualMarkerDrag,
}) => {
  const initialCenter: [number, number] =
    manualMarkerPosition ||
    (selectedShop ? [Number(selectedShop.latitude), Number(selectedShop.longitude)] : null) ||
    userLocation ||
    center;

  // Slightly separate markers if two shops were registered at the exact same coordinates
  const positionedShops = useMemo(() => {
    const coordCount: Record<string, number> = {};
    return shops
      .map((shop) => {
        const rawLat = Number(shop.latitude);
        const rawLng = Number(shop.longitude);
        if (isNaN(rawLat) || isNaN(rawLng)) return null;

        const key = `${rawLat.toFixed(4)}_${rawLng.toFixed(4)}`;
        const count = coordCount[key] || 0;
        coordCount[key] = count + 1;

        const offsetLat = rawLat + count * 0.00018;
        const offsetLng = rawLng + count * 0.00018;

        return {
          shop,
          position: [offsetLat, offsetLng] as [number, number],
        };
      })
      .filter((entry): entry is { shop: Shop; position: [number, number] } => entry !== null);
  }, [shops]);

  return (
    <div className="relative w-full h-full min-h-[340px] sm:min-h-[400px] lg:min-h-[460px] rounded-2xl overflow-hidden border border-gray-200 shadow-sm bg-white">
      <MapContainer
        center={initialCenter}
        zoom={zoom}
        scrollWheelZoom={true}
        className="w-full h-full min-h-[340px] sm:min-h-[400px] lg:min-h-[460px] z-0"
      >
        {/* FREE OPENSTREETMAP STANDARD TILES */}
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        />

        <MapViewController
          shops={shops}
          selectedShop={selectedShop}
          manualMarkerPosition={manualMarkerPosition}
          userLocation={userLocation}
          center={center}
          zoom={zoom}
        />
        <MapClickHandler onMapClick={onMapClickCoordinates} />

        {/* User Live Geolocation Marker */}
        {userLocation && (
          <Marker position={userLocation} icon={userLocationIcon}>
            <Popup maxWidth={230}>
              <div style={{ fontFamily: 'inherit', fontSize: '12px', fontWeight: 700, color: '#0284c7' }}>
                📍 {locationLabel}
                <div style={{ fontSize: '10px', color: '#64748b', fontWeight: 400, marginTop: '2px' }}>
                  [{userLocation[0].toFixed(4)}° N, {userLocation[1].toFixed(4)}° E]
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Draggable Marker for Manual Location Selection */}
        {manualMarkerPosition && onManualMarkerDrag && (
          <DraggableShopMarker
            position={manualMarkerPosition}
            onDragEnd={onManualMarkerDrag}
          />
        )}

        {/* Shop Markers */}
        {positionedShops.map(({ shop, position }) => (
          <Marker
            key={shop.id}
            position={position}
            icon={customShopIcon}
            eventHandlers={{
              click: () => onSelectShop && onSelectShop(shop),
            }}
          >
            <Popup minWidth={185} maxWidth={245}>
              <div style={{ fontFamily: 'inherit', padding: '3px' }}>
                <div style={{ fontSize: '13px', fontWeight: 800, color: '#111827', marginBottom: '3px' }}>
                  {shop.name}
                </div>
                <p style={{ fontSize: '11px', color: '#4b5563', margin: '0 0 6px 0', lineHeight: 1.35 }}>
                  {shop.category || 'Store'} • {shop.address}
                </p>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    fontSize: '11px',
                    background: '#f0fdf4',
                    border: '1px solid #bbf7d0',
                    padding: '4px 8px',
                    borderRadius: '6px',
                  }}
                >
                  <span style={{ color: '#166534', fontWeight: 600 }}>Available Stock:</span>
                  <span style={{ color: '#15803d', fontWeight: 800 }}>
                    {shop.inventoryCount ?? (shop.items ? shop.items.length : 0)} items
                  </span>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {/* Floating HUD info placed at bottom-left so it never overlaps the top search bar */}
      <div className="absolute bottom-3 left-3 z-[1000] max-w-[calc(100%-24px)] bg-white/95 backdrop-blur-md border border-gray-200/90 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs flex items-center gap-2 sm:gap-2.5 shadow-md pointer-events-none">
        {manualMarkerPosition ? (
          <div className="flex items-center gap-1.5 text-amber-600 font-semibold truncate">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse flex-shrink-0" />
            <span className="truncate">
              Pin: {manualMarkerPosition[0].toFixed(4)}° N, {manualMarkerPosition[1].toFixed(4)}° E
            </span>
          </div>
        ) : userLocation ? (
          <div className="flex items-center gap-1.5 text-sky-600 font-semibold truncate">
            <span className="w-2 h-2 rounded-full bg-sky-500 animate-pulse flex-shrink-0" />
            <span className="truncate">
              GPS: {userLocation[0].toFixed(4)}° N, {userLocation[1].toFixed(4)}° E
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 text-emerald-700 font-semibold truncate">
            <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0" />
            <span className="truncate">
              {center[0].toFixed(4)}° N, {center[1].toFixed(4)}° E
            </span>
          </div>
        )}
        <span className="text-gray-300 flex-shrink-0">|</span>
        <div className="text-gray-700 font-bold flex-shrink-0">
          <span>
            {shops.length} {shops.length === 1 ? 'Store' : 'Stores'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default Map;
