import React, { useState } from 'react';

interface RecurringEventBadgeProps {
  /** The recurring series ID — stored as parentRecurringId on the Event */
  seriesId: number | string;
  /** ISO date string of this specific occurrence (e.g. "2025-10-07") */
  occurrenceDate: string;
  /** Callback fired after a skip / cancel action succeeds, so the calendar refreshes */
  onActionComplete?: () => void;
}

const RecurringEventBadge: React.FC<RecurringEventBadgeProps> = ({
  seriesId,
  occurrenceDate,
  onActionComplete,
}) => {
  const [menuOpen, setMenuOpen]   = useState(false);
  const [loading,  setLoading]    = useState(false);
  const [feedback, setFeedback]   = useState<string | null>(null);

  // ── Action helpers ────────────────────────────────────────────────────────

  const skipOccurrence = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:8080/api/recurring/${seriesId}/skip?date=${occurrenceDate}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to skip');
      setFeedback('Skipped ✓');
      setTimeout(() => { setFeedback(null); onActionComplete?.(); }, 1200);
    } catch {
      setFeedback('Error — try again');
    } finally {
      setLoading(false);
      setMenuOpen(false);
    }
  };

  const cancelFromHere = async () => {
    if (!window.confirm('Cancel this and all future occurrences?')) return;
    setLoading(true);
    try {
      const res = await fetch(
        `http://localhost:8080/api/recurring/${seriesId}/cancel-from?fromDate=${occurrenceDate}`,
        { method: 'DELETE' }
      );
      if (!res.ok) throw new Error('Failed to cancel series');
      setFeedback('Series cancelled ✓');
      setTimeout(() => { setFeedback(null); onActionComplete?.(); }, 1500);
    } catch {
      setFeedback('Error — try again');
    } finally {
      setLoading(false);
      setMenuOpen(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <span style={styles.wrapper}>
      {/* The recurring icon badge — click to open the mini action menu */}
      <button
        onClick={e => { e.stopPropagation(); setMenuOpen(v => !v); }}
        style={styles.badge}
        title="Recurring meeting — click for options"
        aria-label="Recurring meeting options"
        disabled={loading}
      >
        🔁
      </button>

      {/* Feedback toast */}
      {feedback && <span style={styles.feedback}>{feedback}</span>}

      {/* Mini context menu */}
      {menuOpen && !feedback && (
        <div style={styles.menu} onClick={e => e.stopPropagation()}>
          <p style={styles.menuTitle}>Recurring series</p>
          <button style={styles.menuItem} onClick={skipOccurrence} disabled={loading}>
            Skip this occurrence
          </button>
          <button style={{ ...styles.menuItem, ...styles.menuDanger }}
                  onClick={cancelFromHere} disabled={loading}>
            Cancel this &amp; all future
          </button>
          <button style={styles.menuClose} onClick={() => setMenuOpen(false)}>
            Close
          </button>
        </div>
      )}
    </span>
  );
};

// ── Styles ─────────────────────────────────────────────────────────────────

const styles: Record<string, React.CSSProperties> = {
  wrapper: { position: 'relative', display: 'inline-flex', alignItems: 'center' },
  badge: {
    background: 'none', border: 'none',
    fontSize: 12, cursor: 'pointer', padding: '0 2px',
    lineHeight: 1, opacity: 0.85,
  },
  feedback: {
    fontSize: 10, color: '#4ade80', marginLeft: 4, whiteSpace: 'nowrap',
  },
  menu: {
    position: 'absolute', top: '100%', left: 0, zIndex: 200,
    background: '#1e1e2e', border: '1px solid #3a3a5e',
    borderRadius: 8, padding: '8px 0', minWidth: 190,
    boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
  },
  menuTitle: {
    fontSize: 10, color: '#666', textTransform: 'uppercase',
    padding: '0 12px', margin: '0 0 4px',
  },
  menuItem: {
    display: 'block', width: '100%', padding: '7px 12px',
    textAlign: 'left', background: 'none', border: 'none',
    color: '#e2e2f0', fontSize: 12, cursor: 'pointer',
  },
  menuDanger: { color: '#f87171' },
  menuClose: {
    display: 'block', width: '100%', padding: '6px 12px',
    textAlign: 'center', background: 'none', border: 'none',
    color: '#666', fontSize: 11, cursor: 'pointer',
    borderTop: '1px solid #2e2e3e', marginTop: 4,
  },
};

export default RecurringEventBadge;
