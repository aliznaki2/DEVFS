/**
 * ReservationsPage.jsx
 * User's own reservations list with search, sort, pagination, QR view, and cancel.
 * Shows description + participant count for each meeting.
 */
import { useState, useEffect, useMemo } from 'react';
import { Search, CalendarDays, ArrowUpDown, ArrowUp, ArrowDown, QrCode, Users2 } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

const PER_PAGE = 8;
const fmt  = d => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const fmtT = d => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function SortTh({ label, col, sort, onSort }) {
  const Icon = sort.key !== col ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={sort.key === col ? 'sorted' : ''} onClick={() => onSort(col)} style={{ cursor: 'pointer' }}>
      {label} <span className="sort-icon"><Icon size={11} /></span>
    </th>
  );
}

function statusBadge(s, e) {
  const now = Date.now();
  if (new Date(e) < now)  return <span className="badge badge-gray">Past</span>;
  if (new Date(s) < now)  return <span className="badge badge-green">In Progress</span>;
  if (new Date(s) - now < 3600000) return <span className="badge badge-yellow">Soon</span>;
  return <span className="badge badge-blue">Upcoming</span>;
}

export default function ReservationsPage() {
  const toast = useToast();
  const [data,      setData]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [sort,      setSort]      = useState({ key: 'startTime', dir: 'asc' });
  const [page,      setPage]      = useState(1);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting,  setDeleting]  = useState(false);
  const [qrData,    setQrData]    = useState({ qr: null, title: '' });

  const load = async () => {
    try { setLoading(true); setData(await api.getReservations()); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleSort = (key) => {
    setSort(s => ({ key, dir: s.key === key && s.dir === 'asc' ? 'desc' : 'asc' }));
    setPage(1);
  };

  const filtered = useMemo(() => {
    let f = data.filter(r =>
      r.room?.name?.toLowerCase().includes(search.toLowerCase()) ||
      r.user?.email?.toLowerCase().includes(search.toLowerCase()) ||
      r.title?.toLowerCase().includes(search.toLowerCase()) ||
      r.participants?.some(p => p.includes(search.toLowerCase()))
    );
    if (sort.key) {
      f = [...f].sort((a, b) => {
        const get = { room: r => r.room?.name, title: r => r.title, startTime: r => r.startTime };
        const v = (get[sort.key] || (r => r[sort.key]));
        return sort.dir === 'asc' ? (v(a) > v(b) ? 1 : -1) : (v(a) < v(b) ? 1 : -1);
      });
    }
    return f;
  }, [data, search, sort]);

  const pages     = Math.ceil(filtered.length / PER_PAGE) || 1;
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const doDelete = async () => {
    setDeleting(true);
    try { await api.deleteReservation(confirmId); toast.success('Reservation cancelled.'); load(); }
    catch (e) { toast.error(e.message); }
    finally { setDeleting(false); setConfirmId(null); }
  };

  const showQR = async (r) => {
    if (r.qrCode) return setQrData({ qr: r.qrCode, title: r.title });
    try { const d = await api.getReservationQR(r._id); setQrData({ qr: d.qrCode, title: r.title }); }
    catch { toast.error('QR not available.'); }
  };

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">My Bookings ({filtered.length})</span>
          <div className="panel-tools">
            <div className="search-wrap">
              <Search size={14} className="search-icon" />
              <input className="input" placeholder="Search room, title, participant…" value={search}
                onChange={e => { setSearch(e.target.value); setPage(1); }} style={{ width: 260 }} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state"><Spinner dark /><p>Loading…</p></div>
          ) : paginated.length === 0 ? (
            <div className="empty-state"><CalendarDays size={40} opacity={.3}/><p>No reservations found.</p></div>
          ) : (
            <table>
              <thead><tr>
                <SortTh label="Meeting" col="title"     sort={sort} onSort={handleSort} />
                <SortTh label="Room"    col="room"      sort={sort} onSort={handleSort} />
                <SortTh label="Date"    col="startTime" sort={sort} onSort={handleSort} />
                <th>Participants</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr></thead>
              <tbody>
                {paginated.map(r => (
                  <tr key={r._id}>
                    <td>
                      <div className="font-bold">{r.title}</div>
                      {r.description && <div className="text-muted text-sm">{r.description.slice(0, 50)}{r.description.length > 50 ? '…' : ''}</div>}
                    </td>
                    <td><strong>{r.room?.name}</strong> <span className="badge badge-gray" style={{marginLeft:4}}>{r.room?.capacity}p</span></td>
                    <td>
                      <div>{fmt(r.startTime)}</div>
                      <div className="text-muted text-sm">{fmtT(r.startTime)} – {fmtT(r.endTime)}</div>
                    </td>
                    <td>
                      {r.participants?.length > 0
                        ? <div className="flex items-center gap-1"><Users2 size={12} color="var(--muted)"/><span className="text-sm text-muted">{r.participants.length}</span></div>
                        : <span className="text-muted text-sm">—</span>}
                    </td>
                    <td>{statusBadge(r.startTime, r.endTime)}</td>
                    <td>
                      <div className="flex gap-2 justify-end">
                        <button className="btn btn-ghost btn-sm" title="View QR" onClick={() => showQR(r)}><QrCode size={13}/></button>
                        <button className="btn btn-danger btn-sm" onClick={() => setConfirmId(r._id)}>Cancel</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {pages > 1 && (
          <div className="pagination">
            <span className="page-info">{(page-1)*PER_PAGE+1}–{Math.min(page*PER_PAGE,filtered.length)} of {filtered.length}</span>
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

      {/* Modals */}
      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Cancel Reservation"
        confirmMsg="Cancel this reservation?" onConfirm={doDelete} loading={deleting} dangerous />

      <Modal open={!!qrData.qr} onClose={() => setQrData({ qr: null, title: '' })} title="Meeting QR Code"
        footer={<button className="btn btn-ghost ml-auto" onClick={() => setQrData({ qr: null, title: '' })}>Close</button>}
      >
        <div style={{ textAlign: 'center' }}>
          <p className="text-muted" style={{ marginBottom: '1rem', fontSize: '.875rem' }}>
            <strong style={{ color: 'var(--text)' }}>{qrData.title}</strong>
          </p>
          <img src={qrData.qr} alt="QR" style={{ width: 200, height: 200, borderRadius: 10, background: '#fff', padding: 10 }} />
        </div>
      </Modal>
    </>
  );
}
