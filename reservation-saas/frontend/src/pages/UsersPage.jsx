// UsersPage (Admin) — search, role toggle, delete
import { useState, useEffect, useMemo } from 'react';
import { Search, ShieldCheck, ShieldOff, Trash2, Users } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

const PER_PAGE = 8;

export default function UsersPage() {
  const toast = useToast();
  const me    = JSON.parse(localStorage.getItem('user') || '{}');
  const [users,     setUsers]     = useState([]);
  const [loading,   setLoading]   = useState(true);
  const [search,    setSearch]    = useState('');
  const [page,      setPage]      = useState(1);
  const [toDelete,  setToDelete]  = useState(null);
  const [deleting,  setDeleting]  = useState(false);
  const [toggling,  setToggling]  = useState(null);

  const load = async () => {
    try { setLoading(true); setUsers(await api.getUsers()); }
    catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const filtered  = useMemo(() =>
    users.filter(u => u.email.toLowerCase().includes(search.toLowerCase())),
    [users, search]
  );
  const pages     = Math.ceil(filtered.length / PER_PAGE) || 1;
  const paginated = filtered.slice((page-1)*PER_PAGE, page*PER_PAGE);

  const toggleRole = async (u) => {
    setToggling(u._id);
    const newRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      await api.setUserRole(u._id, newRole);
      toast.success(`${u.email} is now ${newRole}.`);
      load();
    } catch (e) { toast.error(e.message); }
    finally { setToggling(null); }
  };

  const doDelete = async () => {
    setDeleting(true);
    try { await api.deleteUser(toDelete); toast.success('User deleted.'); load(); }
    catch (e) { toast.error(e.message); }
    finally { setDeleting(false); setToDelete(null); }
  };

  const admins = users.filter(u => u.role === 'admin').length;

  return (
    <>
      <div className="stats-row">
        <div className="stat-card" style={{ '--card-color': 'var(--accent)' }}>
          <div className="stat-icon"><span className="stat-label">Total Users</span><div className="stat-icon-wrap"><Users size={18} color="var(--accent)"/></div></div>
          <div className="stat-value">{users.length}</div>
        </div>
        <div className="stat-card" style={{ '--card-color': 'var(--yellow)' }}>
          <div className="stat-icon"><span className="stat-label">Admins</span><div className="stat-icon-wrap" style={{background:'var(--yellow-dim)'}}><ShieldCheck size={18} color="var(--yellow)"/></div></div>
          <div className="stat-value">{admins}</div>
        </div>
        <div className="stat-card" style={{ '--card-color': 'var(--green)' }}>
          <div className="stat-icon"><span className="stat-label">Regular Users</span><div className="stat-icon-wrap" style={{background:'var(--green-dim)'}}><Users size={18} color="var(--green)"/></div></div>
          <div className="stat-value">{users.length - admins}</div>
        </div>
      </div>

      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">Users ({filtered.length})</span>
          <div className="panel-tools">
            <div className="search-wrap">
              <Search size={14} className="search-icon" />
              <input className="input" placeholder="Search by email…" style={{ width: 220 }}
                value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state"><Spinner dark /><p>Loading…</p></div>
          ) : paginated.length === 0 ? (
            <div className="empty-state"><Users size={40} opacity={.3}/><p>No users found.</p></div>
          ) : (
            <table>
              <thead><tr><th>Email</th><th>Role</th><th>Joined</th><th style={{textAlign:'right'}}>Actions</th></tr></thead>
              <tbody>
                {paginated.map(u => (
                  <tr key={u._id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <div className="sb-avatar" style={{ width:28,height:28,fontSize:'.75rem',flexShrink:0 }}>
                          {u.email[0].toUpperCase()}
                        </div>
                        <span className="font-bold truncate">{u.email}</span>
                        {u._id === me.id && <span className="badge badge-blue">You</span>}
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${u.role === 'admin' ? 'badge-yellow' : 'badge-gray'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="text-muted text-sm">{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      <div className="flex gap-2 justify-end">
                        {u._id !== me.id && (
                          <>
                            <button className="btn btn-ghost btn-sm" title={`Make ${u.role === 'admin' ? 'User' : 'Admin'}`}
                              disabled={toggling === u._id} onClick={() => toggleRole(u)}>
                              {toggling === u._id ? <Spinner sm /> : u.role === 'admin' ? <ShieldOff size={13}/> : <ShieldCheck size={13}/>}
                              {u.role === 'admin' ? ' Demote' : ' Promote'}
                            </button>
                            <button className="btn btn-danger btn-sm" onClick={() => setToDelete(u._id)}>
                              <Trash2 size={13}/>
                            </button>
                          </>
                        )}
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

      <Modal open={!!toDelete} onClose={() => setToDelete(null)} title="Delete User"
        confirmMsg="This user and all their data will be permanently deleted. This action cannot be undone."
        onConfirm={doDelete} loading={deleting} dangerous />
    </>
  );
}
