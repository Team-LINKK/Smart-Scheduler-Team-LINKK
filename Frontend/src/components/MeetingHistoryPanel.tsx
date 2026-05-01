import { useEffect, useState } from 'react';

interface HistoryEntry {
  id: number;
  eventId: number;
  action: string;
  performedByUserId?: number | null;
  oldStartTime?: string | null;
  oldEndTime?: string | null;
  newStartTime?: string | null;
  newEndTime?: string | null;
  oldStatus?: string | null;
  newStatus?: string | null;
  notes?: string | null;
  timestamp: string;
}

interface MeetingHistoryPanelProps {
  eventId: number | string | null | undefined;
}

const ACTION_THEME: Record<string, { dot: string; label: string }> = {
  CREATED: { dot: 'bg-emerald-400', label: 'text-emerald-300' },
  CANCELLED: { dot: 'bg-red-400', label: 'text-red-300' },
  RESCHEDULED: { dot: 'bg-amber-400', label: 'text-amber-300' },
  STATUS_CHANGED: { dot: 'bg-indigo-400', label: 'text-indigo-300' },
  UPDATED: { dot: 'bg-slate-400', label: 'text-slate-300' },
};

function formatDateTime(value?: string | null): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString([], { dateStyle: 'short', timeStyle: 'short' });
}

export default function MeetingHistoryPanel({ eventId }: MeetingHistoryPanelProps) {
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (eventId == null) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch(`http://localhost:8080/meetings/history/${eventId}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: HistoryEntry[]) => {
        if (!cancelled) setEntries(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load history');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [eventId]);

  return (
    <div className="bg-slate-900/50 border border-slate-700/80 p-4 rounded-xl mt-3">
      <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Meeting History</p>

      {loading && <p className="text-xs text-slate-500 italic">Loading history...</p>}
      {error && <p className="text-xs text-red-400">Failed to load: {error}</p>}
      {!loading && !error && entries.length === 0 && (
        <p className="text-xs text-slate-500 italic">No history recorded yet.</p>
      )}

      {!loading && !error && entries.length > 0 && (
        <ol className="space-y-3">
          {entries.map((entry) => {
            const theme = ACTION_THEME[entry.action] ?? ACTION_THEME.UPDATED;
            const oldStart = formatDateTime(entry.oldStartTime);
            const newStart = formatDateTime(entry.newStartTime);
            const ts = formatDateTime(entry.timestamp);

            return (
              <li key={entry.id} className="flex gap-3">
                <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${theme.dot}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-bold uppercase tracking-wider ${theme.label}`}>
                      {entry.action.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] text-slate-500">{ts}</span>
                  </div>
                  {entry.notes && (
                    <p className="text-xs text-slate-300 mt-0.5 leading-snug">{entry.notes}</p>
                  )}
                  {entry.action === 'RESCHEDULED' && oldStart && newStart && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      <span className="line-through text-slate-500">{oldStart}</span>
                      <span className="mx-1.5">→</span>
                      <span className="text-slate-200 font-medium">{newStart}</span>
                    </p>
                  )}
                  {entry.action === 'STATUS_CHANGED' && entry.oldStatus && entry.newStatus && (
                    <p className="text-[11px] text-slate-400 mt-1">
                      <span className="line-through text-slate-500">{entry.oldStatus}</span>
                      <span className="mx-1.5">→</span>
                      <span className="text-slate-200 font-medium">{entry.newStatus}</span>
                    </p>
                  )}
                  {entry.performedByUserId != null && (
                    <p className="text-[10px] text-slate-500 mt-0.5">By user #{entry.performedByUserId}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
