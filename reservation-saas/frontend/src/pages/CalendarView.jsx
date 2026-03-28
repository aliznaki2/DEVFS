import { useState, useEffect } from 'react';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import { format, parse, startOfWeek, getDay } from 'date-fns';
import { enUS } from 'date-fns/locale';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { api } from '../api';
import { useToast } from '../hooks/useToast';
import Spinner from '../components/Spinner';

const localizer = dateFnsLocalizer({ format, parse, startOfWeek, getDay, locales: { 'en-US': enUS } });

// Assign a persistent color per user email
const USER_COLORS = ['var(--team-1)','var(--team-2)','var(--team-3)','var(--team-4)','var(--team-5)','var(--team-6)'];
const colorCache = {};
let colorIdx = 0;
const colorFor = (email) => {
  if (!colorCache[email]) colorCache[email] = USER_COLORS[colorIdx++ % USER_COLORS.length];
  return colorCache[email];
};

export default function CalendarView() {
  const toast = useToast();
  const [events,  setEvents]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [legend,  setLegend]  = useState([]);

  useEffect(() => {
    api.getReservations()
      .then(data => {
        const legendMap = {};
        const evts = data.map(r => {
          const email = r.user?.email || 'Unknown';
          const color = colorFor(email);
          legendMap[email] = color;
          return {
            title: `${r.room?.name} — ${email.split('@')[0]}`,
            start: new Date(r.startTime),
            end:   new Date(r.endTime),
            color,
          };
        });
        setEvents(evts);
        setLegend(Object.entries(legendMap));
      })
      .catch(e => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      {/* Color legend */}
      {legend.length > 0 && (
        <div className="flex flex-wrap gap-3 mb-4" style={{ padding: '.75rem 0' }}>
          {legend.map(([email, color]) => (
            <div key={email} className="flex items-center gap-2 tag">
              <span className="color-dot" style={{ background: color }} />
              <span style={{ fontSize: '.78rem' }}>{email.split('@')[0]}</span>
            </div>
          ))}
        </div>
      )}

      <div className="panel" style={{ padding: '1.5rem', height: 'calc(100vh - 230px)', minHeight: '520px' }}>
        {loading
          ? <div className="empty-state"><Spinner dark /><p>Loading calendar…</p></div>
          : <Calendar
              localizer={localizer}
              events={events}
              startAccessor="start"
              endAccessor="end"
              views={['month', 'week', 'day']}
              defaultView="week"
              style={{ height: '100%' }}
              eventPropGetter={evt => ({
                style: { backgroundColor: evt.color, border: 'none', borderRadius: '5px', paddingLeft: '6px' }
              })}
            />
        }
      </div>
    </>
  );
}
