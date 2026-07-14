import { useEffect, useMemo, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const FALLBACK_CENTER = { lat: 28.6139, lng: 77.209 };
const DEFAULT_ZOOM = 15;

const STATUS_COLORS = {
  available: {
    color: "#16a34a",
    glow: "rgba(34, 197, 94, 0.35)",
    label: "Available PG",
  },
  few: {
    color: "#f97316",
    glow: "rgba(249, 115, 22, 0.35)",
    label: "Few beds left",
  },
  full: {
    color: "#ef4444",
    glow: "rgba(239, 68, 68, 0.35)",
    label: "Full",
  },
  selected: {
    color: "#2563eb",
    glow: "rgba(37, 99, 235, 0.35)",
    label: "Selected PG",
  },
};

const isValidCoord = (value) => typeof value === "number" && Number.isFinite(value);

const normalizeLatLng = (value, fallback = FALLBACK_CENTER) => {
  if (!value) return fallback;

  const lat = Number(value.lat ?? value.latitude);
  const lng = Number(value.lng ?? value.longitude);

  if (!isValidCoord(lat) || !isValidCoord(lng)) {
    return fallback;
  }

  return { lat, lng };
};

const resolveStatus = (marker) => {
  if (marker?.selected) return "selected";
  if (marker?.status === "few" || marker?.status === "few-beds") return "few";
  if (marker?.status === "full") return "full";
  return "available";
};

const getIconMarkup = (marker, isActive) => {
  const status = resolveStatus(marker);
  const theme = STATUS_COLORS[status] || STATUS_COLORS.available;
  const initials = (marker?.title || marker?.name || "PG").slice(0, 2).toUpperCase();

  return `
    <div class="premium-marker-shell ${isActive ? "premium-marker-shell--active" : ""}" style="--marker-color:${theme.color}; --marker-glow:${theme.glow};">
      <div class="premium-marker-pulse"></div>
      <div class="premium-marker-pin">
        <div class="premium-marker-core">
          <span class="premium-marker-initials">${initials}</span>
        </div>
      </div>
      <div class="premium-marker-badge">${theme.label}</div>
    </div>
  `;
};

const createMarkerIcon = (marker, isActive) =>
  L.divIcon({
    className: "osm-marker-icon",
    html: getIconMarkup(marker, isActive),
    iconSize: [64, 88],
    iconAnchor: [32, 76],
    popupAnchor: [0, -64],
  });

function MapEvents({ onMarkerFocus }) {
  useMapEvents({
    click: () => {
      onMarkerFocus?.(null);
    },
  });

  return null;
}

function MapResizeSync() {
  const map = useMapEvents({});

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      map.invalidateSize();
    });

    return () => window.cancelAnimationFrame(frame);
  }, [map]);

  return null;
}

function MarkerPopupCard({ marker, onViewDetails }) {
  const image = marker?.image || marker?.images?.[0] || "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=1200&q=80";
  const price = Number(marker?.price || 0).toLocaleString("en-IN");
  const rating = Number(marker?.rating || 0).toFixed(1);
  const availableBeds = Number.isFinite(Number(marker?.availableBeds)) ? Number(marker.availableBeds) : marker?.availableBeds ?? "N/A";
  const directionsUrl = marker?.position?.lat && marker?.position?.lng
    ? `https://www.google.com/maps/dir/?api=1&destination=${marker.position.lat},${marker.position.lng}`
    : "https://www.google.com/maps";

  return (
    <div className="w-[220px] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-[0_16px_40px_rgba(15,23,42,0.15)]">
      <div className="relative h-24 w-full overflow-hidden bg-gray-100">
        <img src={image} alt={marker?.title || marker?.name || "PG"} className="h-full w-full object-cover" loading="lazy" />
        <div className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-gray-800 backdrop-blur">
          {STATUS_COLORS[resolveStatus(marker)]?.label || "Available PG"}
        </div>
      </div>

      <div className="space-y-2 p-3">
        <div>
          <h3 className="line-clamp-1 text-xs font-semibold text-gray-900">{marker?.title || marker?.name || "PG Name"}</h3>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-gray-500">
            <span className="font-semibold text-gray-900">₹{price}</span>
            <span>/ month</span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-amber-50 px-1.5 py-0.5 text-[9px] font-semibold text-amber-700">
              ★ {rating}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-50 p-2 text-[10px] text-gray-600">
          <div>
            <div className="font-semibold text-gray-900">Beds</div>
            <div>{availableBeds}</div>
          </div>
          <div>
            <div className="font-semibold text-gray-900">Status</div>
            <div>{STATUS_COLORS[resolveStatus(marker)]?.label || "Available PG"}</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <a
            href={directionsUrl}
            target="_blank"
            rel="noreferrer"
            className="flex-1 rounded-full border border-gray-200 bg-white px-2 py-1.5 text-center text-[10px] font-semibold text-gray-800 transition hover:border-emerald-200 hover:bg-emerald-50"
          >
            Directions
          </a>
          <button
            type="button"
            onClick={() => onViewDetails?.(marker)}
            className="flex-1 rounded-full bg-emerald-700 px-2 py-1.5 text-[10px] font-semibold text-white transition hover:bg-emerald-800"
          >
            View Details
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MapView({
  center,
  zoom = DEFAULT_ZOOM,
  markers = [],
  userLocation = null,
  className = "",
  onMarkerClick,
  onViewDetails,
  onMapReady,
  height = 480,
}) {
  const [activeMarkerId, setActiveMarkerId] = useState(null);

  const resolvedCenter = useMemo(() => normalizeLatLng(center, FALLBACK_CENTER), [center]);
  const userPosition = useMemo(() => (userLocation ? normalizeLatLng(userLocation, null) : null), [userLocation]);

  const memoMarkers = useMemo(() => {
    return (Array.isArray(markers) ? markers : []).map((marker) => ({
      ...marker,
      position: normalizeLatLng(marker?.position || marker, resolvedCenter),
    }));
  }, [markers, resolvedCenter]);

  useEffect(() => {
    if (memoMarkers.length > 0 && activeMarkerId == null) {
      setActiveMarkerId(memoMarkers[0]?.id || memoMarkers[0]?.slug || memoMarkers[0]?.title || 0);
    }
  }, [activeMarkerId, memoMarkers]);

  const handleMarkerClick = (marker) => {
    const markerId = marker?.id || marker?.slug || marker?.title || marker?.name;
    setActiveMarkerId(markerId);
    onMarkerClick?.(marker);
  };

  return (
    <div
      className={`overflow-hidden rounded-[28px] border border-gray-200 bg-white shadow-[0_18px_60px_rgba(15,23,42,0.12)] ${className}`}
      style={{ height: `${height}px`, minHeight: `${height}px` }}
    >
      <style>{`
        .leaflet-control-zoom {
          border: 1px solid rgba(226, 232, 240, 0.95) !important;
          border-radius: 18px !important;
          overflow: hidden;
          box-shadow: 0 10px 24px rgba(15, 23, 42, 0.12) !important;
        }
        .leaflet-control-zoom a {
          width: 36px !important;
          height: 36px !important;
          line-height: 36px !important;
          background: rgba(255, 255, 255, 0.96) !important;
          color: #0f172a !important;
          border: none !important;
          transition: background-color 180ms ease, color 180ms ease, transform 180ms ease;
        }
        .leaflet-control-zoom a:hover {
          background: #ecfdf5 !important;
          color: #047857 !important;
        }
        .leaflet-control-zoom a:first-child {
          border-bottom: 1px solid rgba(226, 232, 240, 0.95) !important;
        }
        .leaflet-control-zoom a:active {
          transform: scale(0.97);
        }
        .osm-marker-icon { background: transparent; border: none; }
        .premium-marker-shell {
          position: relative;
          display: grid;
          place-items: center;
          width: 72px;
          height: 96px;
          transform-origin: center bottom;
          transition: transform 220ms ease, filter 220ms ease;
          cursor: pointer;
        }
        .premium-marker-shell--active {
          transform: translateY(-5px) scale(1.1);
          filter: drop-shadow(0 18px 22px var(--marker-glow));
        }
        .premium-marker-pulse {
          position: absolute;
          width: 34px;
          height: 34px;
          border-radius: 9999px;
          background: radial-gradient(circle, var(--marker-glow) 0%, rgba(255,255,255,0) 70%);
          animation: osmPulse 1.8s ease-out infinite;
        }
        .premium-marker-pin {
          position: relative;
          width: 48px;
          height: 48px;
          border-radius: 9999px 9999px 9999px 4px;
          background: linear-gradient(180deg, color-mix(in srgb, var(--marker-color) 88%, white 12%), var(--marker-color));
          transform: rotate(45deg);
          box-shadow: 0 12px 20px rgba(15, 23, 42, 0.18);
          display: grid;
          place-items: center;
        }
        .premium-marker-core {
          width: 28px;
          height: 28px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.94);
          transform: rotate(-45deg);
          display: grid;
          place-items: center;
          border: 1px solid rgba(255,255,255,0.75);
        }
        .premium-marker-initials {
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.06em;
          color: var(--marker-color);
        }
        .premium-marker-badge {
          position: absolute;
          bottom: 0;
          transform: translateY(18px);
          padding: 5px 10px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.95);
          border: 1px solid rgba(226, 232, 240, 0.95);
          box-shadow: 0 8px 20px rgba(15, 23, 42, 0.08);
          font-size: 10px;
          font-weight: 700;
          color: #0f172a;
          white-space: nowrap;
        }
        .premium-marker-shell--active .premium-marker-badge {
          color: var(--marker-color);
        }
        @keyframes osmPulse {
          0% { transform: scale(0.85); opacity: 0.95; }
          70% { transform: scale(1.6); opacity: 0; }
          100% { transform: scale(1.6); opacity: 0; }
        }
      `}</style>

      <MapContainer
        center={resolvedCenter}
        zoom={zoom}
        scrollWheelZoom
        className="h-full w-full"
        style={{ height: "100%", width: "100%" }}
      >
        <MapResizeSync />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
          eventHandlers={{
            tileerror: () => {
              onMapReady?.(false, new Error("Tile loading error"));
            },
            load: () => {
              onMapReady?.(true);
            },
          }}
        />

        <MapEvents onMarkerFocus={setActiveMarkerId} />

        {userPosition ? (
          <Marker
            position={userPosition}
            icon={L.divIcon({
              className: "osm-user-location-icon",
              html: `
                <div style="width:18px;height:18px;border-radius:9999px;background:#0ea5e9;border:3px solid #fff;box-shadow:0 0 0 10px rgba(14,165,233,.16),0 10px 20px rgba(15,23,42,.16);"></div>
              `,
              iconSize: [18, 18],
              iconAnchor: [9, 9],
            })}
          >
            <Popup>
              <div className="space-y-1 text-sm">
                <div className="font-semibold text-gray-900">Your current location</div>
                <div className="text-gray-500">Used to calculate distance and route.</div>
              </div>
            </Popup>
          </Marker>
        ) : null}

        {memoMarkers.map((marker) => {
          const markerId = marker?.id || marker?.slug || marker?.title || marker?.name;
          const isActive = activeMarkerId === markerId;
          return (
            <Marker
              key={markerId}
              position={marker.position}
              icon={createMarkerIcon(marker, isActive)}
              eventHandlers={{
                click: () => handleMarkerClick(marker),
              }}
            >
              <Popup autoPan closeButton className="osm-popup-wrapper">
                <MarkerPopupCard marker={marker} onViewDetails={onViewDetails} />
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
