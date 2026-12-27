import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { CENTER } from '../constants';

const icon = (emoji, faded = false) =>
  L.divIcon({
    html: `<div style="font-size:30px;line-height:1;opacity:${faded ? 0.4 : 1}">${emoji}</div>`,
    className: '',
    iconSize: [30, 30],
    iconAnchor: [15, 15],
  });

function ClickHandler({ onClick }) {
  useMapEvents({ click: (e) => onClick && onClick(e.latlng) });
  return null;
}

export default function ShuttleMap({ shuttles = [], requests = [], pin = null, onMapClick = null }) {
  return (
    <MapContainer center={CENTER} zoom={16} className="map">
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onClick={onMapClick} />

      {shuttles
        .filter((s) => s.location && s.location.lat != null)
        .map((s) => (
          <Marker
            key={s.id}
            position={[s.location.lat, s.location.lng]}
            icon={icon('🚌', s.status !== 'running')}
          >
            <Popup>{s.name}</Popup>
          </Marker>
        ))}

      {requests.map((r) => (
        <Marker key={r._id} position={[r.location.lat, r.location.lng]} icon={icon('🧍')}>
          <Popup>
            {r.student?.name}
            {r.hasLuggage ? ' (has luggage)' : ''}
            {r.note ? ` - ${r.note}` : ''}
          </Popup>
        </Marker>
      ))}

      {pin && <Marker position={[pin.lat, pin.lng]} icon={icon('📍')} />}
    </MapContainer>
  );
}