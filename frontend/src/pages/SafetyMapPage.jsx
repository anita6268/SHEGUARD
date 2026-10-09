import { useEffect, useState, useRef } from 'react';
import { MapPin, Flag, AlertCircle, Navigation } from 'lucide-react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Circle,
  Polyline,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { reportService } from '../services/reportService';
import { journeyService } from '../services/journeyService';
import { REPORT_CATEGORIES } from '../constants';
import Loader from '../components/Loader';
import EmptyState from '../components/EmptyState';
import { getCurrentLocation, watchLocation, clearWatch } from '../utils';

// Fix Leaflet marker icon for Vite
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

const userIcon = new L.Icon({
  iconUrl: 'https://cdn-icons-png.flaticon.com/512/147/147144.png',
  iconSize: [30, 30],
  iconAnchor: [15, 30],
  popupAnchor: [0, -30],
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  shadowSize: [41, 41],
});

const reportIcon = (cat) =>
  new L.Icon({
    iconUrl: 'https://cdn-icons-png.flaticon.com/512/147/147142.png',
    iconSize: [25, 25],
    iconAnchor: [12, 25],
    popupAnchor: [0, -25],
  });

function LocationMarker({ position, accuracy }) {
  return (
    <>
      <Marker position={position} icon={userIcon}>
        <Popup>You are here</Popup>
      </Marker>
      {accuracy && accuracy > 0 && (
        <Circle
          center={position}
          radius={accuracy}
          pathOptions={{ color: '#3b82f6', fillColor: '#93c5fd', fillOpacity: 0.2 }}
        />
      )}
    </>
  );
}

function MapClickHandler({ onMapClick }) {
  useMapEvents({
    click: onMapClick,
  });
  return null;
}


export default function SafetyMapPage() {
  const [location, setLocation] = useState(null);
  const [locError, setLocError] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeJourney, setActiveJourney] = useState(null);
  const [journeyPath, setJourneyPath] = useState([]);

  useEffect(() => {
    let watchId = null;
    let cancelled = false;
    (async () => {
      try {
        const loc = await getCurrentLocation();
        if (!cancelled) setLocation(loc);
      } catch (err) {
        if (!cancelled) setLocError(err.message);
      }
      watchId = watchLocation(
        (loc) => { if (!cancelled) setLocation(loc); },
        (err) => { if (!cancelled) setLocError(err.message); }
      );
      try {
        const r = await reportService.list();
        if (!cancelled) setReports(r.filter((rep) => rep.location?.lat));
      } catch {}
      try {
        const journey = await journeyService.getActive();
        if (!cancelled && journey) {
          setActiveJourney(journey);
          if (journey.events && journey.events.length > 1) {
            setJourneyPath(journey.events.map((e) => [e.location?.lat, e.location?.lng]).filter((p) => p[0] && p[1]));
          }
        }
      } catch {}
      setLoading(false);
    })();
    return () => { cancelled = true; if (watchId !== null) clearWatch(watchId); };
  }, []);

  if (loading) return <Loader />;
  const mapCenter = location ? [location.lat, location.lng] : [20.5937, 78.9629];

  return (
    <div className="p-4 lg:p-6 max-w-7xl mx-auto space-y-5">
      <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Safety Map</h1>
      <div className="glass-card">
        <div className="flex items-center gap-2 mb-3">
          <MapPin size={18} className="text-teal-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Your Location</h3>
        </div>
        {location ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-600 dark:text-slate-300">Lat: {location.lat.toFixed(5)}</p>
            <p className="text-sm text-slate-600 dark:text-slate-300">Lng: {location.lng.toFixed(5)}</p>
            <p className="text-xs text-slate-400">Accuracy: ±{Math.round(location.accuracy)}m</p>
          </div>
        ) : locError ? (
          <div className="bg-orange-50 dark:bg-orange-900/30 text-orange-600 dark:text-orange-300 rounded-xl p-3 text-sm">
            <AlertCircle size={16} className="inline mr-1.5" />
            {locError}. Enable location permissions in browser settings.
          </div>
        ) : (
          <p className="text-sm text-slate-400">Locating...</p>
        )}
      </div>

            <div className="glass-card overflow-hidden h-[320px] sm:h-[400px] lg:h-[500px]">
        <MapContainer center={mapCenter} zoom={13} style={{ height: '100%', width: '100%' }}>
          <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' />
          {location && <LocationMarker position={[location.lat, location.lng]} accuracy={location.accuracy} />}
          {journeyPath.length > 1 && <Polyline positions={journeyPath} pathOptions={{ color: '#10b981', weight: 4, opacity: 0.7 }} />}
          {activeJourney?.lastLocation?.lat && (
            <Marker position={[activeJourney.lastLocation.lat, activeJourney.lastLocation.lng]} icon={userIcon}>
              <Popup><div className="text-sm"><p className="font-medium">Active Journey</p>
                <p className="text-xs">{activeJourney.destination || 'In progress'}</p></div></Popup>
            </Marker>
          )}
          {reports.map((r) => (
            <Marker key={r._id} position={[r.location.lat, r.location.lng]} icon={reportIcon(r.category)}>
              <Popup><div className="text-sm"><p className="font-medium capitalize">{String(r.category).replace(/_/g, ' ')}</p>
                <p className="text-xs text-slate-500 mt-1">{r.description}</p>
                {r.location?.label && <p className="text-xs text-slate-400 mt-1">{r.location.label}</p>}</div></Popup>
            </Marker>
          ))}
        </MapContainer>
      </div>

      <div className="glass-card">
        <div className="flex items-center gap-2 mb-3">
          <Flag size={18} className="text-orange-500" />
          <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-200">Community Reports</h3>
        </div>
        {reports.length > 0 ? (
          <div className="space-y-2">
            {reports.map((r) => (
              <div key={r._id} className="flex items-start gap-3 p-2 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800">
                <MapPin size={16} className="text-orange-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-202 capitalize">{String(r.category).replace(/_/g, ' ')}</p>
                  <p className="text-xs text-slate-400">{r.location?.label || [r.location?.lat?.toFixed(3), r.location?.lng?.toFixed(3)].join(', ')}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{r.description}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon={Flag} title="No Mapped Reports" message="Community reports with location data will appear here." />
        )}
        <p className="text-xs text-slate-400 mt-3 italic">Community-reported information. Verify locally.</p>
      </div>
    </div>
  );
}
