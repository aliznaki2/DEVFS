import { useState, useEffect } from 'react';
import { Plus, Trash2, ShieldCheck, ShieldOff } from 'lucide-react';
import { api } from '../api';

/* ── Reusable delete helper ── */
const confirmDel = async (msg, fn) => {
  if (!confirm(msg)) return;
  try { await fn(); } catch (e) { alert(e.message); }
};

/* ── Users Tab ─────────────────────────────────── */
function UsersTab() {
  const [users, setUsers] = useState([]);
  const me = JSON.parse(localStorage.getItem('user') || '{}');

  const load = () => api.getUsers().then(setUsers);
  useEffect(() => { load(); }, []);

  return (
    <div className="panel">
      <div className="panel-header"><span className="panel-title">Users ({users.length})</span></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Email</th><th>Role</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody>
            {users.map(u => (
              <tr key={u._id}>
                <td>{u.email} {u._id === me.id && <span className="badge badge-blue">You</span>}</td>
                <td><span className={`badge ${u.role === 'admin' ? 'badge-yellow' : 'badge-gray'}`}>{u.role}</span></td>
                <td style={{color:'var(--muted)'}}>{new Date(u.createdAt).toLocaleDateString()}</td>
                <td style={{display:'flex',gap:'.5rem'}}>
                  {u._id !== me.id && <>
                    <button className="btn btn-ghost btn-sm" title="Toggle role"
                      onClick={() => confirmDel(`Set role to ${u.role === 'admin' ? 'user' : 'admin'}?`,
                        () => api.setUserRole(u._id, u.role === 'admin' ? 'user' : 'admin').then(load))}>
                      {u.role === 'admin' ? <ShieldOff size={14} /> : <ShieldCheck size={14} />}
                    </button>
                    <button className="btn btn-danger btn-sm"
                      onClick={() => confirmDel('Delete user permanently?', () => api.deleteUser(u._id).then(load))}>
                      <Trash2 size={14} />
                    </button>
                  </>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Rooms Tab ─────────────────────────────────── */
function RoomsTab() {
  const [rooms, setRooms] = useState([]);
  const [form,  setForm]  = useState({ name: '', capacity: 4, description: '' });
  const [show,  setShow]  = useState(false);
  const [err,   setErr]   = useState('');

  const load = () => api.getRooms().then(setRooms);
  useEffect(() => { load(); }, []);

  const save = async (e) => {
    e.preventDefault(); setErr('');
    try {
      await api.createRoom(form);
      setShow(false);
      setForm({ name: '', capacity: 4, description: '' });
      load();
    } catch (e) { setErr(e.message); }
  };

  return (
    <div className="panel">
      <div className="panel-header">
        <span className="panel-title">Rooms ({rooms.length})</span>
        <button className="btn btn-primary btn-sm" onClick={() => setShow(!show)}><Plus size={14}/> New Room</button>
      </div>

      {show && (
        <form onSubmit={save} style={{ padding: '1.25rem', borderBottom: '1px solid var(--border)', display:'flex', gap:'1rem', flexWrap:'wrap', alignItems:'flex-end' }}>
          <div className="field" style={{margin:0,flex:'1 1 150px'}}>
            <label>Name</label>
            <input className="input" value={form.name} onChange={e => setForm({...form,name:e.target.value})} required />
          </div>
          <div className="field" style={{margin:0,width:'90px'}}>
            <label>Capacity</label>
            <input className="input" type="number" min="1" value={form.capacity} onChange={e => setForm({...form,capacity:+e.target.value})} required />
          </div>
          <div className="field" style={{margin:0,flex:'2 1 200px'}}>
            <label>Description</label>
            <input className="input" value={form.description} onChange={e => setForm({...form,description:e.target.value})} />
          </div>
          <button className="btn btn-primary" type="submit">Save</button>
          {err && <div className="err" style={{width:'100%'}}>{err}</div>}
        </form>
      )}

      <div className="table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Capacity</th><th>Description</th><th>Action</th></tr></thead>
          <tbody>
            {rooms.length === 0
              ? <tr><td colSpan="4"><div className="empty"><p>No rooms yet.</p></div></td></tr>
              : rooms.map(r => (
                <tr key={r._id}>
                  <td><b>{r.name}</b></td>
                  <td>{r.capacity} pax</td>
                  <td style={{color:'var(--muted)'}}>{r.description || '—'}</td>
                  <td>
                    <button className="btn btn-danger btn-sm"
                      onClick={() => confirmDel('Delete this room?', () => api.deleteRoom(r._id).then(load))}>
                      <Trash2 size={14}/> Delete
                    </button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Reservations Tab ──────────────────────────── */
function ReservationsTab() {
  const [list, setList] = useState([]);
  const load = () => api.getReservations().then(setList);
  useEffect(() => { load(); }, []);

  return (
    <div className="panel">
      <div className="panel-header"><span className="panel-title">All Bookings ({list.length})</span></div>
      <div className="table-wrap">
        <table>
          <thead><tr><th>User</th><th>Room</th><th>Start</th><th>End</th><th>Action</th></tr></thead>
          <tbody>
            {list.length === 0
              ? <tr><td colSpan="5"><div className="empty"><p>No reservations yet.</p></div></td></tr>
              : list.map(r => (
                <tr key={r._id}>
                  <td>{r.user?.email}</td>
                  <td>{r.room?.name}</td>
                  <td style={{color:'var(--muted)', fontSize:'.85rem'}}>{new Date(r.startTime).toLocaleString()}</td>
                  <td style={{color:'var(--muted)', fontSize:'.85rem'}}>{new Date(r.endTime).toLocaleString()}</td>
                  <td>
                    <button className="btn btn-danger btn-sm"
                      onClick={() => confirmDel('Cancel this reservation?', () => api.deleteReservation(r._id).then(load))}>
                      <Trash2 size={14}/> Cancel
                    </button>
                  </td>
                </tr>
              ))
            }
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ── Admin Page ────────────────────────────────── */
export default function Admin({ initialTab = 'users' }) {
  const [tab, setTab] = useState(initialTab);

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="page-title">Admin Panel</h1>
          <p className="page-sub">Manage users, rooms, and all reservations</p>
        </div>
      </div>

      <div className="tabs" style={{ marginBottom: '1.5rem' }}>
        <button className={`tab ${tab==='users'?'active':''}`}        onClick={() => setTab('users')}>Users</button>
        <button className={`tab ${tab==='rooms'?'active':''}`}        onClick={() => setTab('rooms')}>Rooms</button>
        <button className={`tab ${tab==='reservations'?'active':''}`} onClick={() => setTab('reservations')}>All Bookings</button>
      </div>

      {tab === 'users'        && <UsersTab />}
      {tab === 'rooms'        && <RoomsTab />}
      {tab === 'reservations' && <ReservationsTab />}
    </>
  );
}
