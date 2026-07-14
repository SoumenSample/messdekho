import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { AlertCircle, MapPin, Navigation, Search, Trash2 } from "lucide-react";

const DEFAULT_CENTER = { lat: 28.6139, lng: 77.209 };
const DEFAULT_ZOOM = 15;
const DEBOUNCE_MS = 400;
const PHOTON_LIMIT = 5;

const MARKER_ICON = L.icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const isValidCoord = (value) => typeof value === "number" && Number.isFinite(value);

const normalizeLocation = (value) => {
  if (!value) return null;
  const latitude = Number(value.latitude ?? value.lat);
  const longitude = Number(value.longitude ?? value.lng);
  const address = (value.address || value.formattedAddress || "").trim();
  if (!isValidCoord(latitude) || !isValidCoord(longitude)) {
    return { address, latitude: null, longitude: null };
  }
  return { address, latitude, longitude };
};

const buildEmptyLocation = () => ({ address: "", latitude: null, longitude: null });

function buildSearchQuery(userText, city) {
  const text = userText.trim();
  if (!text) return "";

  const lower = text.toLowerCase();
  const cityLower = (city || "").toLowerCase();

  if (cityLower && !lower.includes(cityLower)) {
    return `${text}, ${city}, India`;
  }
  if (!lower.includes("india")) {
    return `${text}, India`;
  }
  return text;
}

function buildPhotonUrl(query) {
  return `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=${PHOTON_LIMIT}&lang=en`;
}

function getPhotonMeta(feature) {
  const p = feature?.properties || {};
  const name = p.name || p.housenumber || "";
  const street = p.street || "";
  const city = p.city || p.town || p.village || p.municipality || "";
  const state = p.state || p.state_district || "";
  const postcode = p.postcode || "";
  const country = p.country || "India";

  const location = [name, street].filter(Boolean).join(" ") || "Unnamed location";
  const detail = [city, state, postcode, country].filter(Boolean).join(", ");

  return { location, city, state, detail };
}

function MapCenterSync({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && isValidCoord(center.lat) && isValidCoord(center.lng)) {
      map.setView(center, zoom, { animate: true });
    }
  }, [center, map, zoom]);
  return null;
}

function MapClickHandler({ onPickLocation, readOnly }) {
  useMapEvents({
    click(event) {
      if (!readOnly) onPickLocation?.(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

function LocationSearchInput({ value, disabled, city, onResolvePlace, onClear, error }) {
  const [query, setQuery] = useState(value?.address || "");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const abortRef = useRef(null);
  const debounceRef = useRef(null);
  const selectingRef = useRef(false);
  const lastExternalAddress = useRef(value?.address || "");

  useEffect(() => {
    const nextAddress = value?.address || "";
    if (nextAddress !== lastExternalAddress.current) {
      lastExternalAddress.current = nextAddress;
      selectingRef.current = true;
      setQuery(nextAddress);
    }
  }, [value?.address]);

  useEffect(() => () => {
    abortRef.current?.abort?.();
    clearTimeout(debounceRef.current);
  }, []);

  const applyResult = useCallback((feature) => {
    if (!feature?.geometry?.coordinates) return;
    const [lng, lat] = feature.geometry.coordinates;
    const latNum = Number(lat);
    const lngNum = Number(lng);
    if (!isValidCoord(latNum) || !isValidCoord(lngNum)) return;

    const { location, detail } = getPhotonMeta(feature);
    const address = [location, detail].filter(Boolean).join(", ");

    selectingRef.current = true;
    setQuery(address);
    setResults([]);
    setShowResults(false);

    onResolvePlace?.({ address, latitude: latNum, longitude: lngNum, zoom: 17 });
  }, [onResolvePlace]);

  const fetchSuggestions = useCallback(async (rawText) => {
    const text = (rawText || "").trim();
    if (!text) {
      setSearchError("");
      setResults([]);
      setShowResults(false);
      return;
    }

    setSearching(true);
    setSearchError("");
    abortRef.current?.abort?.();
    abortRef.current = new AbortController();

    try {
      const fullQuery = buildSearchQuery(text, city);
      const apiUrl = buildPhotonUrl(fullQuery);

      const response = await fetch(apiUrl, {
        signal: abortRef.current.signal,
        headers: { Accept: "application/json" },
      });

      if (!response.ok) throw new Error(`Search failed (HTTP ${response.status})`);

      const data = await response.json();
      const features = Array.isArray(data?.features) ? data.features : [];

      if (features.length === 0) {
        setResults([]);
        setShowResults(true);
        setSearchError("No matching location found. Try a different search term.");
        return;
      }

      setResults(features);
      setShowResults(true);
    } catch (err) {
      if (err?.name === "AbortError") return;
      setSearchError(err?.message || "Could not search location.");
    } finally {
      setSearching(false);
    }
  }, [city]);

  useEffect(() => {
    clearTimeout(debounceRef.current);

    if (selectingRef.current) {
      selectingRef.current = false;
      return;
    }

    const text = query.trim();
    if (!text) {
      setSearchError("");
      setResults([]);
      setShowResults(false);
      return;
    }

    debounceRef.current = setTimeout(() => fetchSuggestions(text), DEBOUNCE_MS);
    return () => clearTimeout(debounceRef.current);
  }, [fetchSuggestions, query]);

  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-gray-800">Search location</label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <input
          value={query}
          onChange={(e) => {
            selectingRef.current = false;
            setQuery(e.target.value);
            setSearchError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              fetchSuggestions(query);
            }
          }}
          disabled={disabled}
          placeholder="Search locality, landmark, building, or address"
          className="w-full rounded-2xl border border-gray-200 bg-white py-3 pl-10 pr-24 text-sm outline-none transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 disabled:cursor-not-allowed disabled:bg-gray-50"
        />
        <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
          {query ? (
            <button
              type="button"
              onClick={() => {
                selectingRef.current = false;
                setQuery("");
                setSearchError("");
                setResults([]);
                setShowResults(false);
                onClear?.();
              }}
              className="rounded-full p-1.5 text-gray-400 transition hover:bg-gray-100 hover:text-gray-700"
              aria-label="Clear location search"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => fetchSuggestions(query)}
            disabled={disabled || searching}
            className="rounded-full bg-emerald-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {searching ? "Loading..." : "Search"}
          </button>
        </div>
      </div>
      {showResults && (
        <div className="max-h-64 overflow-auto rounded-2xl border border-gray-200 bg-white shadow-lg">
          {results.length > 0 ? (
            results.map((feature, index) => {
              const { location, detail } = getPhotonMeta(feature);
              return (
                <button
                  type="button"
                  key={`${feature?.osm_id || index}-${location}`}
                  className="flex w-full items-start gap-3 border-b border-gray-100 px-4 py-3 text-left transition last:border-b-0 hover:bg-emerald-50"
                  onClick={() => applyResult(feature)}
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-gray-900">{location}</div>
                    <div className="mt-0.5 text-xs text-gray-500">{detail || "Location detail unavailable"}</div>
                  </div>
                </button>
              );
            })
          ) : (
            <div className="px-4 py-3 text-sm text-gray-500">No matching location found.</div>
          )}
        </div>
      )}
      {error && (
        <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {searchError && (
        <div className="flex items-start gap-2 rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{searchError}</span>
        </div>
      )}
    </div>
  );
}

function SelectedLocationPopup({ value }) {
  return (
    <div className="space-y-1 text-sm">
      <div className="font-semibold text-gray-900">Selected location</div>
      <div className="max-w-[240px] text-gray-500">{value?.address || "No address selected yet"}</div>
      <div className="text-xs text-gray-400">
        {isValidCoord(value?.latitude) && isValidCoord(value?.longitude)
          ? `${value.latitude.toFixed(6)}, ${value.longitude.toFixed(6)}`
          : "Latitude / Longitude not set"}
      </div>
    </div>
  );
}

function LocationMap({ center, zoom, value, onSelect, onDragMarker, readOnly, onMapError, fallbackMessage }) {
  const [markerPosition, setMarkerPosition] = useState(center);
  const [mapReady, setMapReady] = useState(false);
  const [localError, setLocalError] = useState("");

  useEffect(() => {
    setMarkerPosition(center);
  }, [center]);

  const pickLocation = useCallback(async (lat, lng) => {
    if (!isValidCoord(lat) || !isValidCoord(lng)) {
      setLocalError("Invalid coordinates selected on map.");
      onMapError?.("Invalid coordinates selected on map.");
      return;
    }

    setLocalError("");
    setMarkerPosition({ lat, lng });

    try {
      const params = new URLSearchParams({
        format: "jsonv2",
        lat: String(lat),
        lon: String(lng),
        zoom: "18",
        addressdetails: "1",
        "accept-language": "en",
      });
      const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
        headers: { Accept: "application/json" },
      });
      if (!response.ok) throw new Error(`Reverse geocode failed (HTTP ${response.status})`);
      const result = await response.json();
      onSelect?.({ latitude: lat, longitude: lng, address: result?.display_name || value?.address || "" });
    } catch {
      onSelect?.({ latitude: lat, longitude: lng, address: value?.address || "" });
    }
  }, [onMapError, onSelect, value?.address]);

  const handleMarkerDragEnd = useCallback((event) => {
    const { lat, lng } = event.target.getLatLng();
    onDragMarker?.({ latitude: lat, longitude: lng });
    pickLocation(lat, lng);
  }, [onDragMarker, pickLocation]);

  return (
    <div className="relative overflow-hidden rounded-[28px] border border-gray-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.10)]">
      <div className="absolute left-4 top-4 z-[500] rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm backdrop-blur">
        {readOnly ? "Selected PG location" : "Tap map or drag marker"}
      </div>
      <div className="absolute right-4 top-4 z-[500] rounded-full border border-white/70 bg-white/90 px-3 py-1.5 text-xs font-semibold text-gray-700 shadow-sm backdrop-blur">
        {mapReady ? "Map ready" : "Loading map"}
      </div>

      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom
        className="h-[380px] w-full md:h-[480px]"
        whenReady={() => setMapReady(true)}
      >
        <MapCenterSync center={center} zoom={zoom} />
        <MapClickHandler onPickLocation={pickLocation} readOnly={readOnly} />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions" target="_blank" rel="noreferrer">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
        />

        {isValidCoord(markerPosition?.lat) && isValidCoord(markerPosition?.lng) && (
          <Marker
            position={markerPosition}
            draggable={!readOnly}
            eventHandlers={{ dragend: handleMarkerDragEnd }}
            icon={MARKER_ICON}
          >
            <Popup>
              <SelectedLocationPopup value={value || {}} />
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {localError && (
        <div className="absolute bottom-4 left-4 z-[500] max-w-[calc(100%-2rem)] rounded-2xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 shadow-sm">
          {localError}
          {fallbackMessage && <div className="mt-1 text-xs text-red-600">{fallbackMessage}</div>}
        </div>
      )}
    </div>
  );
}

export default function LocationPicker({
  value,
  onChange,
  onError,
  city = "",
  defaultCenter = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  className = "",
  disabled = false,
  readOnly = false,
  fallbackMessage = "If the map fails to load, the form can still continue with manual address entry.",
}) {
  const [internalError, setInternalError] = useState("");
  const [overrideCenter, setOverrideCenter] = useState(null);

  const normalizedValue = useMemo(() => normalizeLocation(value) || buildEmptyLocation(), [value]);

  const center = useMemo(() => {
    if (overrideCenter && isValidCoord(overrideCenter.lat) && isValidCoord(overrideCenter.lng)) {
      return overrideCenter;
    }
    if (isValidCoord(normalizedValue.latitude) && isValidCoord(normalizedValue.longitude)) {
      return { lat: normalizedValue.latitude, lng: normalizedValue.longitude };
    }
    return defaultCenter;
  }, [defaultCenter, normalizedValue.latitude, normalizedValue.longitude, overrideCenter]);

  const emitChange = useCallback((next) => {
    const merged = {
      address: next.address ?? normalizedValue.address ?? "",
      latitude: isValidCoord(next.latitude) ? next.latitude : normalizedValue.latitude,
      longitude: isValidCoord(next.longitude) ? next.longitude : normalizedValue.longitude,
    };
    if (!isValidCoord(merged.latitude) || !isValidCoord(merged.longitude)) {
      const msg = "Selected coordinates are invalid.";
      setInternalError(msg);
      onError?.(msg);
      return;
    }
    setOverrideCenter({ lat: merged.latitude, lng: merged.longitude });
    setInternalError("");
    onChange?.(merged);
  }, [normalizedValue.address, normalizedValue.latitude, normalizedValue.longitude, onChange, onError]);

  const handleResolvePlace = useCallback(({ address, latitude, longitude }) => {
    emitChange({ address, latitude, longitude });
  }, [emitChange]);

  const handleClear = useCallback(() => {
    setInternalError("");
    setOverrideCenter(null);
    onChange?.({ address: "", latitude: null, longitude: null });
  }, [onChange]);

  const handleDragMarker = useCallback(({ latitude, longitude }) => {
    emitChange({ address: normalizedValue.address, latitude, longitude });
  }, [emitChange, normalizedValue.address]);

  return (
    <div className={`space-y-4 ${className}`}>
      <div className="rounded-[28px] border border-gray-200 bg-white p-4 shadow-sm md:p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Location Picker</h3>
            <p className="mt-1 text-sm text-gray-500">Search a location, click on the map, or drag the marker to update PG address and coordinates.</p>
          </div>
          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800">
            <Navigation className="h-3.5 w-3.5" /> Modern map input
          </div>
        </div>

        <div className="space-y-4">
          <LocationSearchInput
            value={normalizedValue}
            disabled={disabled}
            city={city}
            onResolvePlace={handleResolvePlace}
            onClear={handleClear}
            error={internalError}
          />

          <div className="grid gap-3 md:grid-cols-[1fr_auto]">
            <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              <div className="flex items-center gap-2 font-semibold text-gray-900">
                <MapPin className="h-4 w-4 text-emerald-700" />
                Selected location
              </div>
              <div className="mt-1 break-words text-gray-600">
                {normalizedValue.address || "No address selected yet"}
              </div>
            </div>
            <div className="rounded-2xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              <div className="font-semibold text-gray-900">Coordinates</div>
              <div className="mt-1 tabular-nums text-gray-600">
                {isValidCoord(normalizedValue.latitude) && isValidCoord(normalizedValue.longitude)
                  ? `${normalizedValue.latitude.toFixed(6)}, ${normalizedValue.longitude.toFixed(6)}`
                  : "Latitude / Longitude not set"}
              </div>
            </div>
          </div>

          <LocationMap
            center={center}
            zoom={zoom}
            value={normalizedValue}
            onSelect={handleResolvePlace}
            onDragMarker={handleDragMarker}
            readOnly={readOnly}
            onMapError={onError}
            fallbackMessage={fallbackMessage}
          />

          {fallbackMessage && (
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              {fallbackMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
