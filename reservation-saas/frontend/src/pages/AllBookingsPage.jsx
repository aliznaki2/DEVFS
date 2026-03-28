// AllBookingsPage (Admin) — see every reservation, search, sort, paginate, cancel
import { useState, useEffect, useMemo } from 'react';
import { Search, CalendarDays, Trash2, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

const PER_PAGE = 10;

function SortTh({ label, col, sort, onSort }) {
  const Icon = sort.key !== col ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th className={sort.key === col ? 'sorted' : ''} onClick={() => onSort(col)}>
      {label} <span className="sort-icon"><Icon size={11} /></span>
    </th>
  );
}

export default function AllBookingsPage() {
  const toast = useToast();
  const [data,      setData]      = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [sort,      setSort]      = useState({ key: 'startTime', dir: 'asc' });
  const [page,      setPage]      = useState(1);
  const [confirmId, setConfirmId] = useState(null);
  const [deleting,  setDeleting]  = useState(false);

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
      r.user?.email?.toLowerCase().includes(search.toLowerCase())
    );
    if (sort.key) {
      f = [...f].sort((a, b) => {
        const map = { room: r => r.room?.name, user: r => r.user?.email, startTime: r => r.startTime };
        const getter = map[sort.key] || (r => r[sort.key]);
        return sort.dir === 'asc' ? (getter(a) > getter(b) ? 1 : -1) : (getter(a) < getter(b) ? 1 : -1);
      });
    }
    return f;
  }, [data, search, sort]);

  const pages     = Math.ceil(filtered.length / PER_PAGE) || 1;
  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE);

  const doDelete = async () => {
    setDeleting(true);
    try { await api.deleteReservation(confirmId); toast.success('Reservation cancelled.'); load(); }
    catch (e) { toast.error(e.message); }
    finally { setDeleting(false); setConfirmId(null); }
  };

  const fmtDt = d => new Date(d).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });

  return (
    <>
      <div className="stats-row" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="stat-card" style={{ '--card-color': 'var(--accent)' }}>
          <div className="stat-icon"><span className="stat-label">Total Bookings</span><div className="stat-icon-wrap"><CalendarDays size={18} color="var(--accent)"/></div></div>
          <div className="stat-value">{data.length}</div>
        </div>
        <div className="stat-card" style={{ '--card-color': 'var(--green)' }}>
          <div className="stat-icon"><span className="stat-label">Upcoming</span><div className="stat-icon-wrap" style={{background:'var(--green-dim)'}}><CalendarDays size={18} color="var(--green)"/></div></div>
          <div className="stat-value">{data.filter(r => new Date(r.startTime) > Date.now()).length}</div>
        </div>
        <div className="stat-card" style={{ '--card-color': 'var(--muted)' }}>
          <div className="stat-icon"><span className="stat-label">Past</span><div className="stat-icon-wrap" style={{background:'var(--surface3)'}}><CalendarDays size={18} color="var(--muted)"/></div></div>
          <div className="stat-value">{data.filter(r => new Date(r.endTime) < Date.now()).length}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">All Reservations ({filtered.length})</span>
          <div className="panel-tools">
            <div className="search-wrap">
              <Search size={14} className="search-icon" />
              <input className="input" placeholder="Search room or user…" style={{ width: 240 }}
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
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
                <SortTh label="User"  col="user"      sort={sort} onSort={handleSort} />
                <SortTh label="Room"  col="room"      sort={sort} onSort={handleSort} />
                <SortTh label="Start" col="startTime" sort={sort} onSort={handleSort} />
                <th>End</th>
                <th style={{textAlign:'right'}}>Action</th>
              </tr></thead>
              <tbody>
                {paginated.map(r => (
                  <tr key={r._id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="sb-avatar" style={{ width:26,height:26,fontSize:'.72rem',flexShrink:0 }}>{r.user?.email?.[0]?.toUpperCase()}</div>
                        <span className="text-sm truncate" style={{maxWidth:160}}>{r.user?.email}</span>
                      </div>
                    </td>
                    <td><strong>{r.room?.name}</strong> <span className="badge badge-gray" style={{marginLeft:4}}>{r.room?.capacity}p</span></td>
                    <td className="text-muted text-sm">{fmtDt(r.startTime)}</td>
                    <td className="text-muted text-sm">{fmtDt(r.endTime)}</td>
                    <td style={{textAlign:'right'}}>
                      <button className="btn btn-danger btn-sm" onClick={() => setConfirmId(r._id)}>
                        <Trash2 size={12}/> Cancel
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

      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Cancel Reservation"
        confirmMsg="Cancel this reservation on behalf of the user?" onConfirm={doDelete} loading={deleting} dangerous />
    </>
  );
}
