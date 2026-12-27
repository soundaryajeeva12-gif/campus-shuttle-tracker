import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
import api from '../api';
import { connectSocket } from '../socket';
import ShuttleMap from '../components/ShuttleMap';
import { STATUS_LABELS, SIM_ROUTE } from '../constants';

export default function Driver() {
  const { user, logout } = useAuth();
  const [shuttle, setShuttle] = useState(null);
  const [requests, setRequests] = useState([]);
  const [status, setStatus] = useState('driver_absent');
  const [note, setNote] = useState('');
  const [sharing, setSharing] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [msg, setMsg] = useState('');
  const socketRef = useRef(null);
  const watchRef = useRef(null);
  const simRef = useRef(null);

  useEffect(() => {
    const socket = connectSocket();
    socketRef.current = socket;

    socket.on('request:new', (r) => setRequests((prev) => [...prev, r]));
    socket.on('request:update', ({ id }) =>
      setRequests((prev) => prev.filter((r) => r._id !== id))
    );

    api.get('/api/requests/pending').then((res) => setRequests(res.data));
    api.get('/api/shuttles').then((res) => {
      const mine = res.data.find((s) => s.id === user.shuttle);
      if (mine) {
        setShuttle(mine);
        setStatus(mine.status);
        setNote(mine.statusNote || '');
      }
    });

    return () => {
      socket.disconnect();
      if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
      clearInterval(simRef.current);
    };
  }, [user.shuttle]);

  const saveStatus = async () => {
    try {
      await api.patch('/api/shuttles/status', { status, statusNote: note });
      setShuttle((s) => (s ? { ...s, status, statusNote: note } : s));
      setMsg('Status updated');
    } catch {
      setMsg('Could not update status');
    }
  };

  const setLocation = (p) =>
    setShuttle((s) => (s ? { ...s, location: { lat: p.lat, lng: p.lng } } : s));
  const goRunning = async () => {
    if (status !== 'running') {
      await api.patch('/api/shuttles/status', { status: 'running', statusNote: '' });
      setStatus('running');
      setShuttle((s) => (s ? { ...s, status: 'running' } : s));
    }
  };

  const startSharing = () => {
     goRunning();
    if (!navigator.geolocation) return setMsg('Location is not supported on this device');
    watchRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        socketRef.current.emit('driver:location', p);
        setLocation(p);
      },
      () => setMsg('Please allow location access to share your position'),
      { enableHighAccuracy: true, maximumAge: 2000 }
    );
    setSharing(true);
  };

  const stopSharing = () => {
    navigator.geolocation.clearWatch(watchRef.current);
    setSharing(false);
  };

  // Demo mode: moves the shuttle along a fake route
  const startSim = () => {
     goRunning();
    let i = 0;
    let t = 0;
    simRef.current = setInterval(() => {
      const a = SIM_ROUTE[i];
      const b = SIM_ROUTE[(i + 1) % SIM_ROUTE.length];
      const p = { lat: a[0] + (b[0] - a[0]) * t, lng: a[1] + (b[1] - a[1]) * t };
      socketRef.current.emit('driver:location', p);
      setLocation(p);
      t += 0.1;
      if (t >= 1) {
        t = 0;
        i = (i + 1) % SIM_ROUTE.length;
      }
    }, 1000);
    setSimulating(true);
  };

  const stopSim = () => {
    clearInterval(simRef.current);
    setSimulating(false);
  };

  const pickup = (id) => api.patch(`/api/requests/${id}/pickup`);

  return (
    <div className="container">
      <div className="header">
        <h2>🚌 {shuttle ? shuttle.name : 'Driver'}</h2>
        <button className="small secondary" onClick={logout}>Logout</button>
      </div>
      {msg && <p className="msg">{msg}</p>}

      <div className="card">
        <label>Shuttle status</label>
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          {Object.entries(STATUS_LABELS).map(([k, v]) => (
            <option key={k} value={k}>{v}</option>
          ))}
        </select>
        <input
          placeholder="Optional note (e.g. back at 2:45 PM)"
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <button onClick={saveStatus}>Update status</button>
      </div>

      <div className="card">
        {!sharing ? (
          <button onClick={startSharing}>Start sharing my location</button>
        ) : (
          <button className="danger" onClick={stopSharing}>Stop sharing</button>
        )}
        {!simulating ? (
          <button className="secondary" onClick={startSim}>Demo: simulate movement</button>
        ) : (
          <button className="danger" onClick={stopSim}>Stop simulation</button>
        )}
      </div>

      <ShuttleMap shuttles={shuttle ? [shuttle] : []} requests={requests} />

      <h3>Waiting students ({requests.length})</h3>
      {requests.length === 0 && <p className="muted">No one is waiting right now.</p>}
      {requests.map((r) => (
        <div className="card" key={r._id}>
          <div className="row">
            <strong>{r.student?.name}</strong>
            {r.hasLuggage && <span className="badge other">Has luggage</span>}
          </div>
          {r.note && <p className="muted">{r.note}</p>}
          <button onClick={() => pickup(r._id)}>Mark picked up</button>
        </div>
      ))}
    </div>
  );
}