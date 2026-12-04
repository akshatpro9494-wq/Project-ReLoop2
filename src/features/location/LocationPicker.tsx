import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Crosshair, MapPin, Navigation, ShieldCheck } from 'lucide-react';
import { useReLoop } from '../../context/ReLoopContext';
import { JABALPUR_CENTER, JABALPUR_LOCALITIES } from '../../lib/jabalpur';
import type { LocationSourceMode } from '../../types/domain';

const LeafletMapCanvas = lazy(() => import('./LeafletMapCanvas'));

export interface LocationValue {
  city: string;
  locality: string;
  street: string;
  building: string;
  landmark: string;
  instructions: string;
  lat?: number;
  lng?: number;
  accuracyMeters?: number;
  sourceMode: LocationSourceMode;
}

interface LocationPickerProps {
  value: LocationValue;
  onChange: (next: LocationValue) => void;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({ value, onChange }) => {
  const { t, savedAddresses } = useReLoop();
  const [mode, setMode] = useState<LocationSourceMode>(value.sourceMode || 'manual');
  const [locating, setLocating] = useState(false);
  const request = useRef(0);
  const latest = useRef(value);
  latest.current = value;
  useEffect(() => () => { request.current++; }, []);

  function switchMode(next: LocationSourceMode) {
    request.current++;
    setLocating(false);
    setGeoError(null);
    setMode(next);
  }

  const [geoError, setGeoError] = useState<string | null>(null);

  const handleRequestGeolocation = () => {
    switchMode('geolocation');
    const active = request.current;

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGeoError('Browser geolocation is unavailable. Enter your pickup address manually.');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        if (request.current !== active) return;
        setLocating(false);
        onChange({
          ...latest.current,
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: Math.round(pos.coords.accuracy),
          sourceMode: 'geolocation',
        });
      },
      (err) => {
        if (request.current !== active) return;
        setLocating(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGeoError(
            'Location permission denied. Switch to Pick on Map or Enter Manually below.'
          );
        } else if (err.code === err.TIMEOUT) {
          setGeoError('Location request timed out. Adjust pin on map or enter address manually.');
        } else {
          setGeoError('Location unavailable from device sensors. Enter address manually.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  return (
    <div className="space-y-4">
      {/* Mode Switcher */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 p-1 rounded-xl bg-[#EFECE1]">
        <button
          type="button"
          onClick={handleRequestGeolocation}
          disabled={locating}
          aria-pressed={mode === 'geolocation'}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
            mode === 'geolocation'
              ? 'bg-[#163D2B] text-[#F7F6EF]'
              : 'text-[#242D28] hover:bg-white/60'
          }`}
        >
          <Crosshair className="w-4 h-4" aria-hidden="true" />
          <span>{t.location.currentLocation}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            switchMode('map_pin');
            onChange({
              ...value,
              accuracyMeters: undefined,
              sourceMode: 'map_pin',
            });
          }}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
            mode === 'map_pin'
              ? 'bg-[#163D2B] text-[#F7F6EF]'
              : 'text-[#242D28] hover:bg-white/60'
          }`}
        >
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <span>{t.location.interactiveMap}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            switchMode('manual');
            onChange({ ...value, lat: undefined, lng: undefined, accuracyMeters: undefined, sourceMode: 'manual' });
          }}
          className={`flex items-center justify-center gap-2 px-3 py-2.5 min-h-[44px] rounded-lg text-xs font-medium transition-colors ${
            mode === 'manual'
              ? 'bg-[#163D2B] text-[#F7F6EF]'
              : 'text-[#242D28] hover:bg-white/60'
          }`}
        >
          <Navigation className="w-4 h-4" aria-hidden="true" />
          <span>{t.location.manualAddress}</span>
        </button>
      </div>

      {/* Saved Addresses Quick Pick */}
      {savedAddresses.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#55615A]">Saved Pickup Addresses</p>
          <div className="flex flex-wrap gap-2">
            {savedAddresses.map((addr) => (
              <button
                key={addr.id}
                type="button"
                onClick={() =>
                  onChange({
                    city: addr.city,
                    locality: addr.locality,
                    street: addr.street,
                    building: addr.building || '',
                    landmark: addr.landmark || '',
                    instructions: addr.instructions || '',
                    lat: addr.lat,
                    lng: addr.lng,
                    sourceMode: 'manual',
                  })
                }
                className="px-3 py-1.5 rounded-lg border border-[#242D28]/20 bg-white text-xs text-[#163D2B] hover:bg-[#EFECE1]"
              >
                {addr.label} · {addr.locality}
              </button>
            ))}
          </div>
        </div>
      )}

      {locating && (
        <div className="p-3 rounded-lg bg-[#EFECE1] text-xs text-[#163D2B]">
          {t.location.detecting}
        </div>
      )}

      {geoError && (
        <div role="alert" className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900">
          {geoError}
        </div>
      )}

      {/* Coordinates summary when detected or pinned */}
      {typeof value.lat === 'number' && typeof value.lng === 'number' && (
        <div className="p-3 rounded-lg bg-white border border-[#242D28]/12 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-mono tabular-nums text-[#163D2B]">
            Coordinates: {value.lat.toFixed(5)}, {value.lng.toFixed(5)}
          </span>
          {typeof value.accuracyMeters === 'number' && (
            <span className="text-[#55615A] tabular-nums">
              {t.location.accuracyPrefix}: ±{value.accuracyMeters} m
            </span>
          )}
        </div>
      )}

      {/* Lazy-Loaded Interactive Map */}
      {mode === 'map_pin' && (
        <div className="space-y-3">
          <Suspense
            fallback={
              <div className="w-full h-64 rounded-xl bg-[#EFECE1] animate-pulse flex items-center justify-center text-xs text-[#55615A]">
                Loading Jabalpur map...
              </div>
            }
          >
            <LeafletMapCanvas
              lat={value.lat ?? JABALPUR_CENTER[0]}
              lng={value.lng ?? JABALPUR_CENTER[1]}
              onSelectCoordinates={(lat, lng) =>
                onChange({ ...value, lat, lng, sourceMode: 'map_pin' })
              }
            />
          </Suspense>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <label htmlFor="pin-lat" className="block text-[#55615A] mb-1">
                Latitude (keyboard adjustment)
              </label>
              <input
                id="pin-lat"
                type="number"
                step="0.0001"
                value={value.lat ?? JABALPUR_CENTER[0]}
                onChange={(e) =>
                  onChange({ ...value, lat: Number(e.target.value), sourceMode: 'map_pin' })
                }
                className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 font-mono tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="pin-lng" className="block text-[#55615A] mb-1">
                Longitude (keyboard adjustment)
              </label>
              <input
                id="pin-lng"
                type="number"
                step="0.0001"
                value={value.lng ?? JABALPUR_CENTER[1]}
                onChange={(e) =>
                  onChange({ ...value, lng: Number(e.target.value), sourceMode: 'map_pin' })
                }
                className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 font-mono tabular-nums"
              />
            </div>
          </div>
        </div>
      )}

      {/* Structured Address Fields (always available for confirmation/correction) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="loc-city" className="block text-xs font-medium text-[#242D28] mb-1">
            City
          </label>
          <input
            id="loc-city"
            type="text"
            value={value.city}
            onChange={(e) => onChange({ ...value, city: e.target.value })}
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="loc-locality" className="block text-xs font-medium text-[#242D28] mb-1">
            Locality (Jabalpur)
          </label>
          <select
            id="loc-locality"
            value={value.locality}
            onChange={(e) => onChange({ ...value, locality: e.target.value })}
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
          >
            {JABALPUR_LOCALITIES.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="loc-street" className="block text-xs font-medium text-[#242D28] mb-1">
            Street / House or Pickup Point
          </label>
          <input
            id="loc-street"
            type="text"
            value={value.street}
            onChange={(e) => onChange({ ...value, street: e.target.value })}
            placeholder="e.g., 14 Narmada Link Road, Near Model School"
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
            required
          />
        </div>

        <div>
          <label htmlFor="loc-building" className="block text-xs font-medium text-[#242D28] mb-1">
            Building / Gate (Optional)
          </label>
          <input
            id="loc-building"
            type="text"
            value={value.building}
            onChange={(e) => onChange({ ...value, building: e.target.value })}
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div>
          <label htmlFor="loc-landmark" className="block text-xs font-medium text-[#242D28] mb-1">
            Nearby Landmark (Optional)
          </label>
          <input
            id="loc-landmark"
            type="text"
            value={value.landmark}
            onChange={(e) => onChange({ ...value, landmark: e.target.value })}
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="loc-instructions" className="block text-xs font-medium text-[#242D28] mb-1">
            Collection Instructions (Optional)
          </label>
          <input
            id="loc-instructions"
            type="text"
            value={value.instructions}
            onChange={(e) => onChange({ ...value, instructions: e.target.value })}
            placeholder="e.g., Call on arrival at courtyard gate"
            className="w-full rounded-lg border border-[#242D28]/20 bg-white px-3 py-2 text-sm"
          />
        </div>
      </div>

      <p className="flex items-center gap-2 text-xs text-[#55615A]">
        <ShieldCheck className="w-4 h-4 text-[#287A50] shrink-0" aria-hidden="true" />
        <span>{t.location.privacyNote}</span>
      </p>
    </div>
  );
};
