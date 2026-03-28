// RoomsPage (Admin) — full CRUD with add modal, delete confirm, search
import { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Search, Monitor } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

const PER_PAGE = 8;

export default function RoomsPage() {
  const toast = useToast();
  const [rooms,     setRooms]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [page,      setPage]      = useState(1);
  const [showAdd,   setShowAdd]   = useState(false);
  const [submitting,setSubmitting]= useState(false);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting,  setDeleting]  = useState(false);
  const [form, setForm] = useState({ name: '', capacity: 4, description: '' });
  const [err,  setErr]  = useState('');

  const load = async () => {
    try { setLoading(true); setRooms(await api.getRooms()); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered  = useMemo(() =>
    rooms.filter(r => r.name.toLowerCase().includes(search.toLowerCase()) || r.description?.toLowerCase().includes(search.toLowerCase())),
    [rooms, search]
  );
  const pages     = Math.ceil(filtered.length / PER_PAGE) || 1;
  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE);

  const save = async (e) => {
    e.preventDefault(); setErr(''); setSubmitting(true);
    try {
      await api.createRoom({ name: form.name.trim(), capacity: Number(form.capacity), description: form.description });
      toast.success(`Room "${form.name}" created!`);
      setShowAdd(false); setForm({ name: '', capacity: 4, description: '' });
      load();
    } catch (e) { setErr(e.message); }
    finally { setSubmitting(false); }
  };

  const doDelete = async () => {
    setDeleting(true);
    try { await api.deleteRoom(confirmId); toast.success('Room deleted.'); load(); }
    catch (e) { toast.error(e.message); }
    finally { setDeleting(false); setConfirmId(null); }
  };

  return (
    <>
      {/* Stats */}
      <div className="stats-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="stat-card" style={{ '--card-color': 'var(--accent)' }}>
          <div className="stat-icon">
            <span className="stat-label">Total Rooms</span>
            <div className="stat-icon-wrap"><Monitor size={18} color="var(--accent)" /></div>
          </div>
          <div className="stat-value">{rooms.length}</div>
        </div>
        <div className="stat-card" style={{ '--card-color': 'var(--green)' }}>
          <div className="stat-icon">
            <span className="stat-label">Total Capacity</span>
            <div className="stat-icon-wrap" style={{background:'var(--green-dim)'}}><Monitor size={18} color="var(--green)" /></div>
          </div>
          <div className="stat-value">{rooms.reduce((s, r) => s + r.capacity, 0)}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">Rooms ({filtered.length})</span>
          <div className="panel-tools">
            <div className="search-wrap">
              <Search size={14} className="search-icon" />
              <input className="input" placeholder="Search rooms…" style={{ width: 200 }}
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
            <button className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)}>
              <Plus size={14} /> Add Room
            </button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state"><Spinner dark /><p>Loading…</p></div>
          ) : paginated.length === 0 ? (
            <div className="empty-state"><Monitor size={40} opacity={.3}/><p>No rooms found. Create one to get started.</p></div>
          ) : (
            <table>
              <thead><tr><th>Name</th><th>Capacity</th><th>Description</th><th>Added</th><th style={{textAlign:'right'}}>Actions</th></tr></thead>
              <tbody>
                {paginated.map(r => (
                  <tr key={r._id}>
                    <td><strong>{r.name}</strong></td>
                    <td><span className="badge badge-blue">{r.capacity} pax</span></td>
                    <td className="text-muted">{r.description || '—'}</td>
                    <td className="text-muted text-sm">{new Date(r.createdAt).toLocaleDateString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button className="btn btn-danger btn-sm" onClick={() => setConfirmId(r._id)}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {pages > 1 && (
          <div className="pagination">
            <span className="page-info">{(page-1)*PER_PAGE+1}–{Math.min(page*PER_PAGE, filtered.length)} of {filtered.length}</span>
            <div className="page-btns">
              <button className="page-btn" disabled={page===1} onClick={() => setPage(p=>p-1)}>‹</button>
              {Array.from({length:pages},(_,i)=>i+1).map(p=>(
                <button key={p} className={`page-btn ${p===page?'active':''}`} onClick={()=>setPage(p)}>{p}</button>
              ))}
              <button className="page-btn" disabled={page===pages} onClick={() => setPage(p=>p+1)}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* Add Room Modal */}
      <Modal open={showAdd} onClose={() => { setShowAdd(false); setErr(''); }} title="Add New Room"
        footer={<div className="flex gap-3 ml-auto">
          <button className="btn btn-ghost" onClick={() => setShowAdd(false)} disabled={submitting}>Cancel</button>
          <button className="btn btn-primary" form="room-form" type="submit" disabled={submitting}>
            {submitting ? <Spinner /> : <><Plus size={14} /> Create</>}
          </button>
        </div>}
      >
        <form id="room-form" onSubmit={save}>
          <div className="field">
            <label>Room Name</label>
            <input className="input" placeholder="e.g. Boardroom, Standup Area…" value={form.name}
              onChange={e => setForm({...form, name: e.target.value})} required />
          </div>
          <div className="field">
            <label>Capacity</label>
            <input className="input" type="number" min="1" max="100" value={form.capacity}
              onChange={e => setForm({...form, capacity: e.target.value})} required />
          </div>
          <div className="field" style={{ marginBottom: 0 }}>
            <label>Description (optional)</label>
            <input className="input" placeholder="e.g. Ground floor, projector included…" value={form.description}
              onChange={e => setForm({...form, description: e.target.value})} />
          </div>
          {err && <div className="err" style={{ marginTop: '1rem' }}>{err}</div>}
        </form>
      </Modal>

      {/* Confirm Delete */}
      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Delete Room"
        confirmMsg="This room and all its bookings context will be deleted. Are you sure?"
        onConfirm={doDelete} loading={deleting} dangerous />
    </>
  );
}
