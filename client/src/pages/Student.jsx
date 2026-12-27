import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext';
import api from '../api';
import { connectSocket } from '../socket';
import ShuttleMap from '../components/ShuttleMap';
import { STATUS_LABELS } from '../constants';

export default function Student() {
  const { user, logout } = useAuth();
  const [shuttles, setShuttles] = useState([]);
  const [myRequest, setMyRequest] = useState(null);
  const [pin, setPin] = useState(null);
  const [shuttleId, setShuttleId] = useState('');
  const [hasLuggage, setHasLuggage] = useState(false);
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const socket = connectSocket();

    api.get('/api/shuttles').then((r) => setShuttles(r.data));
    api.get('/api/requests/mine').then((r) => setMyRequest(r.data));

    socket.on('shuttle:location', ({ id, lat, lng, updatedAt }) =>
      setShuttles((prev) =>
        prev.map((s) => (s.id === id ? { ...s, location: { lat, lng, updatedAt } } : s))
      )
    );
    socket.on('shuttle:status', (u) =>
      setShuttles((prev) =>
        prev.map((s) =>
          s.id === u.id
            ? { ...s, status: u.status, statusNote: u.statusNote, expectedBackAt: u.expectedBackAt }
            : s
        )
      )
    );
    socket.on('request:update', ({ status }) => {
      setMyRequest(null);
      if (status === 'picked_up') setMsg('You have been picked up. Have a safe ride!');
    });

    return () => socket.disconnect();
  }, []);

  const locateMe = () =>
    navigator.geolocation.getCurrentPosition(
      (p) => setPin({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => setMsg('Could not get your location. Tap on the map to drop a pin instead.')
    );

  const submit = async () => {
    if (!shuttleId) return setMsg('Choose a shuttle first');
    if (!pin) return setMsg('Tap the map or use your location to show where you are waiting');
    try {
      const r = await api.post('/api/requests', {
        shuttleId, lat: pin.lat, lng: pin.lng, hasLuggage, note,
      });
      setMyRequest(r.data);
      setMsg('Request sent to the driver');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Could not send request');
    }
  };

  const cancel = async () => {
    await api.patch(`/api/requests/${myRequest._id}/cancel`);
    setMyRequest(null);
    setMsg('Request cancelled');
  };

  return (
    <div className="container">
      <div className="header">
        <h2>Hi, {user.name}</h2>
        <button className="small secondary" onClick={logout}>Logout</button>
      </div>
      {msg && <p className="msg">{msg}</p>}

      {shuttles.map((s) => (
        <div className="card" key={s.id}>
          <div className="row">
            <strong>🚌 {s.name}</strong>
            <span className={`badge ${s.status}`}>{STATUS_LABELS[s.status]}</span>
          </div>
          {s.status !== 'running' && s.statusNote && <p className="muted">{s.statusNote}</p>}
          {s.status === 'running' && s.location?.lat == null && (
            <p className="muted">Waiting for the driver's location...</p>
          )}
        </div>
      ))}

      <ShuttleMap
        shuttles={shuttles}
        pin={myRequest ? myRequest.location : pin}
        onMapClick={myRequest ? null : (ll) => setPin({ lat: ll.lat, lng: ll.lng })}
      />

      {myRequest ? (
        <div className="card">
          <strong>Your pickup request is active</strong>
          <p className="muted">The driver can see where you are waiting.</p>
          <button className="danger" onClick={cancel}>Cancel request</button>
        </div>
      ) : (
        <div className="card">
          <h3>Request a pickup</h3>
          <select value={shuttleId} onChange={(e) => setShuttleId(e.target.value)}>
            <option value="">Choose a shuttle</option>
            {shuttles.map((s) => (
              <option key={s.id} value={s.id} disabled={s.status !== 'running'}>
                {s.name} {s.status !== 'running' ? `(${STATUS_LABELS[s.status]})` : ''}
              </option>
            ))}
          </select>
          <button className="secondary" onClick={locateMe}>Use my location</button>
          <p className="muted">
            {pin ? 'Pin set. You can tap the map to move it.' : 'Or tap the map to drop a pin where you are waiting.'}
          </p>
          <label className="checkbox">
            <input type="checkbox" checked={hasLuggage} onChange={(e) => setHasLuggage(e.target.checked)} />
            I have luggage
          </label>
          <input placeholder="Note for driver (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <button onClick={submit}>Send pickup request</button>
        </div>
      )}
    </div>
  );
}