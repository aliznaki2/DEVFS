/**
 * Dashboard.jsx
 * Main user dashboard: stats cards, upcoming meetings list, booking modal.
 * New meeting form includes: title, description, participants (emails), room, date/time.
 * Shows QR code after booking.
 */
import { useState, useEffect } from 'react';
import { CalendarDays, Monitor, ListChecks, Clock, Plus, X, TrendingUp, QrCode, Users2, ChevronRight } from 'lucide-react';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import Modal from '../components/Modal';
import Spinner from '../components/Spinner';

const fmt  = d => new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const fmtT = d => new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function statusBadge(start, end) {
  const now = Date.now();
  if (new Date(end)   < now)  return <span className="badge badge-gray">Past</span>;
  if (new Date(start) < now)  return <span className="badge badge-green">In Progress</span>;
  if (new Date(start) - now < 3600000) return <span className="badge badge-yellow">Starting Soon</span>;
  return                               <span className="badge badge-blue">Upcoming</span>;
}

// Participant email tag input component
function ParticipantInput({ value, onChange }) {
  const [input, setInput] = useState('');

  const add = () => {
    const email = input.trim().toLowerCase();
    if (!email || !email.includes('@')) return;
    if (!value.includes(email)) onChange([...value, email]);
    setInput('');
  };

  const remove = (e) => onChange(value.filter(x => x !== e));

  return (
    <div>
      <div className="flex gap-2 mb-2" style={{ flexWrap: 'wrap' }}>
        {value.map(e => (
          <span key={e} className="tag" style={{ display: 'inline-flex', alignItems: 'center', gap: '.35rem' }}>
            {e}
            <button type="button" onClick={() => remove(e)}
              style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 0, lineHeight: 1 }}>
              <X size={11} />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input className="input" type="email" placeholder="participant@email.com" value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => (e.key === 'Enter' || e.key === ',') && (e.preventDefault(), add())} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={add} style={{ flexShrink: 0 }}>
          Add
        </button>
      </div>
      <p style={{ fontSize: '.72rem', color: 'var(--muted)', marginTop: '.4rem' }}>
        Press Enter or comma to add. Participants receive email confirmation + QR code.
      </p>
    </div>
  );
}

// QR Code viewer modal
function QRModal({ qr, title, onClose }) {
  return (
    <Modal open={!!qr} onClose={onClose} title="Meeting QR Code"
      footer={<button className="btn btn-ghost ml-auto" onClick={onClose}>Close</button>}
    >
      <div style={{ textAlign: 'center' }}>
        <p style={{ color: 'var(--muted)', marginBottom: '1.25rem', fontSize: '.875rem' }}>
          Scan to view details for <strong style={{ color: 'var(--text)' }}>{title}</strong>
        </p>
        <img src={qr} alt="QR Code" style={{ width: 220, height: 220, borderRadius: 12, background: '#fff', padding: 12 }} />
        <p style={{ fontSize: '.75rem', color: 'var(--muted)', marginTop: '1rem' }}>
          Participants received this QR code by email.
        </p>
      </div>
    </Modal>
  );
}

const EMPTY_FORM = {
  title: '', description: '', room: '',
  date:  new Date().toISOString().split('T')[0],
  start: '09:00', end: '10:00',
  participants: []
};

export default function Dashboard() {
  const toast = useToast();
  const [reservations, setReservations] = useState([]);
  const [rooms,        setRooms]        = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [showModal,    setShowModal]    = useState(false);
  const [submitting,   setSubmitting]   = useState(false);
  const [confirmId,    setConfirmId]    = useState(null);
  const [deleting,     setDeleting]     = useState(null);
  const [qrData,       setQrData]       = useState({ qr: null, title: '' });
  const [err,          setErr]          = useState('');
  const [form,         setForm]         = useState(EMPTY_FORM);

  const load = async () => {
    try {
      setLoading(true);
      const [r, rm] = await Promise.all([api.getReservations(), api.getRooms()]);
      setReservations(r);
      setRooms(rm);
      if (rm.length && !form.room) setForm(f => ({ ...f, room: rm[0]._id }));
    } catch (e) { toast.error(e.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const openModal = () => {
    setForm({ ...EMPTY_FORM, room: rooms[0]?._id || '' });
    setErr('');
    setShowModal(true);
  };

  const book = async (e) => {
    e.preventDefault(); setErr(''); setSubmitting(true);
    try {
      const created = await api.createReservation({
        room:         form.room,
        title:        form.title || 'Meeting',
        description:  form.description,
        participants: form.participants,
        startTime:    new Date(`${form.date}T${form.start}`).toISOString(),
        endTime:      new Date(`${form.date}T${form.end}`).toISOString(),
      });
      toast.success('Meeting booked! Emails sent to participants.');
      setShowModal(false);
      // Show QR immediately
      if (created.qrCode) setQrData({ qr: created.qrCode, title: created.title });
      load();
    } catch (e) { setErr(e.message); }
    finally { setSubmitting(false); }
  };

  const cancel = async () => {
    const id = confirmId; setConfirmId(null);
    setDeleting(id);
    try { await api.deleteReservation(id); toast.success('Reservation cancelled.'); load(); }
    catch (e) { toast.error(e.message); }
    finally { setDeleting(null); }
  };

  const showQR = async (r) => {
    if (r.qrCode) return setQrData({ qr: r.qrCode, title: r.title });
    try { const d = await api.getReservationQR(r._id); setQrData({ qr: d.qrCode, title: r.title }); }
    catch (e) { toast.error('Could not load QR code.'); }
  };

  // Stats
  const now      = Date.now();
  const today    = reservations.filter(r => new Date(r.startTime).toDateString() === new Date().toDateString());
  const upcoming = reservations.filter(r => new Date(r.startTime) > now);

  return (
    <>
      {/* ── Stats ──────────────────────────────────────────── */}
      <div className="stats-row">
        {[
          { label: "Today's Meetings", value: today.length,       icon: CalendarDays, color: '--accent',  dim: '--accent-dim'  },
          { label: 'Upcoming',         value: upcoming.length,    icon: ListChecks,   color: '--purple',  dim: '--purple-dim'  },
          { label: 'Rooms Available',  value: rooms.length,       icon: Monitor,      color: '--green',   dim: '--green-dim'   },
          { label: 'Total Bookings',   value: reservations.length,icon: Clock,        color: '--yellow',  dim: '--yellow-dim'  },
        ].map(({ label, value, icon: Icon, color, dim }) => (
          <div key={label} className="stat-card" style={{ '--card-color': `var(${color})`, '--card-dim': `var(${dim})` }}>
            <div className="stat-icon">
              <span className="stat-label">{label}</span>
              <div className="stat-icon-wrap" style={{ background: `var(${dim})` }}>
                <Icon size={18} color={`var(${color})`} />
              </div>
            </div>
            <div className="stat-value">{value}</div>
          </div>
        ))}
      </div>

      {/* ── Reservations table ─────────────────────────────── */}
      <div className="panel">
        <div className="panel-header">
          <span className="panel-title">My Meetings</span>
          <div className="panel-tools">
            <button className="btn btn-primary btn-sm" onClick={openModal} disabled={rooms.length === 0}>
              <Plus size={14} /> New Meeting
            </button>
          </div>
        </div>

        <div className="table-wrap">
          {loading ? (
            <div className="empty-state"><Spinner dark /><p>Loading meetings…</p></div>
          ) : reservations.length === 0 ? (
            <div className="empty-state">
              <CalendarDays size={42} opacity={.3} />
              <p>No meetings yet. Click "New Meeting" to book a room.</p>
              <button className="btn btn-primary btn-sm" onClick={openModal} disabled={rooms.length === 0}>
                Book a Room
              </button>
            </div>
          ) : (
            <table>
              <thead><tr>
                <th>Meeting</th><th>Room</th><th>Date / Time</th><th>Participants</th><th>Status</th><th style={{ textAlign: 'right' }}>Actions</th>
              </tr></thead>
              <tbody>
                {reservations.map(r => (
                  <tr key={r._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.title}</div>
                      {r.description && <div className="text-muted text-sm" style={{ marginTop: 2 }}>{r.description.slice(0, 60)}{r.description.length > 60 ? '…' : ''}</div>}
                    </td>
                    <td>
                      <div className="flex items-center gap-2">
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent)', display: 'inline-block', flexShrink: 0 }} />
                        <strong>{r.room?.name}</strong>
                        <span className="text-muted text-sm">({r.room?.capacity}p)</span>
                      </div>
                    </td>
                    <td>
                      <div>{fmt(r.startTime)}</div>
                      <div className="text-muted text-sm">{fmtT(r.startTime)} – {fmtT(r.endTime)}</div>
                    </td>
                    <td>
                      {(r.participants?.length > 0)
                        ? <div className="flex items-center gap-2">
                            <Users2 size={13} color="var(--muted)" />
                            <span className="text-sm text-muted">{r.participants.length} invited</span>
                          </div>
                        : <span className="text-muted text-sm">—</span>
                      }
                    </td>
                    <td>{statusBadge(r.startTime, r.endTime)}</td>
                    <td>
                      <div className="flex gap-2 justify-end">
                        <button className="btn btn-ghost btn-sm" title="View QR Code" onClick={() => showQR(r)}>
                          <QrCode size={13} />
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => setConfirmId(r._id)}
                          disabled={deleting === r._id}>
                          {deleting === r._id ? <Spinner sm /> : 'Cancel'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ── Book Meeting Modal ──────────────────────────────── */}
      <Modal open={showModal} onClose={() => setShowModal(false)} title="New Meeting"
        footer={
          <div className="flex gap-3 ml-auto">
            <button className="btn btn-ghost" onClick={() => setShowModal(false)} disabled={submitting}>Cancel</button>
            <button className="btn btn-primary" form="book-form" type="submit" disabled={submitting}>
              {submitting ? <Spinner /> : <><Plus size={14} /> Book Meeting</>}
            </button>
          </div>
        }
      >
        <form id="book-form" onSubmit={book}>
          {/* Title */}
          <div className="field">
            <label>Meeting Title</label>
            <input className="input" placeholder="e.g. Weekly Sync, Sprint Planning…" value={form.title}
              onChange={e => setForm({ ...form, title: e.target.value })} />
          </div>

          {/* Description */}
          <div className="field">
            <label>Description / Agenda</label>
            <textarea className="input" rows={2} placeholder="Optional agenda or notes…" value={form.description}
              style={{ resize: 'none' }} onChange={e => setForm({ ...form, description: e.target.value })} />
          </div>

          {/* Room */}
          <div className="field">
            <label>Room</label>
            <select className="input input-select" value={form.room}
              onChange={e => setForm({ ...form, room: e.target.value })} required>
              {rooms.map(r => <option key={r._id} value={r._id}>{r.name} — {r.capacity} pax</option>)}
            </select>
          </div>

          {/* Date + Time */}
          <div className="field">
            <label>Date</label>
            <input className="input" type="date" value={form.date} min={new Date().toISOString().split('T')[0]}
              onChange={e => setForm({ ...form, date: e.target.value })} required />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="field">
              <label>Start Time</label>
              <input className="input" type="time" value={form.start}
                onChange={e => setForm({ ...form, start: e.target.value })} required />
            </div>
            <div className="field">
              <label>End Time</label>
              <input className="input" type="time" value={form.end}
                onChange={e => setForm({ ...form, end: e.target.value })} required />
            </div>
          </div>

          {/* Participants */}
          <div className="field" style={{ marginBottom: 0 }}>
            <label><Users2 size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />Participants</label>
            <ParticipantInput value={form.participants} onChange={p => setForm({ ...form, participants: p })} />
          </div>

          {err && <div className="err" style={{ marginTop: '1rem' }}>{err}</div>}
        </form>
      </Modal>

      {/* ── Confirm Cancel ─────────────────────────────────── */}
      <Modal open={!!confirmId} onClose={() => setConfirmId(null)} title="Cancel Reservation"
        confirmMsg="Are you sure you want to cancel this meeting?" onConfirm={cancel} loading={!!deleting} dangerous />

      {/* ── QR Code Modal ──────────────────────────────────── */}
      <QRModal qr={qrData.qr} title={qrData.title} onClose={() => setQrData({ qr: null, title: '' })} />
    </>
  );
}
