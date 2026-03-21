import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

interface ProposeTimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userId?: string | number;
  eventId?: string | number;
  eventTitle?: string;
  onSuccess: () => void;
}

export default function ProposeTimeModal({ isOpen, onClose, userId, eventId, eventTitle, onSuccess }: ProposeTimeModalProps) {
  const [fromDate, setFromDate] = useState<Date | null>(null);
  const [fromTime, setFromTime] = useState('');
  const [toDate, setToDate] = useState<Date | null>(null);
  const [toTime, setToTime] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const formatDateToInput = (dateValue: Date | null) => {
    if (!dateValue) return '';
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, '0');
    const day = String(dateValue.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (!fromDate || !fromTime || !toDate || !toTime) {
      setError("Please fill out all date and time fields.");
      return;
    }

    const startStr = `${formatDateToInput(fromDate)}T${fromTime}:00`;
    const endStr = `${formatDateToInput(toDate)}T${toTime}:00`;

    if (new Date(endStr) <= new Date(startStr)) {
      setError("End time must be after the start time.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`http://localhost:8080/meetings/requests/${userId}/propose/${eventId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newStart: startStr,
          newEnd: endStr
        })
      });

      const data = await response.json();

      if (response.ok) {
        onSuccess(); // Trigger UI refresh in parent
        onClose();   // Close the modal
      } else {
        setError(data.error || "Failed to submit proposal.");
      }
    } catch (err) {
      setError("Could not connect to the server.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4">
      <div className="bg-slate-800 border border-slate-700 rounded-2xl p-6 max-w-md w-full shadow-2xl animate-[fadeIn_0.2s_ease-out]">
        
        <div className="flex justify-between items-center mb-5">
          <div>
            <h3 className="text-xl font-bold text-white">Suggest a New Time</h3>
            <p className="text-sm text-indigo-300 mt-1">For: {eventTitle}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-sm p-3 rounded-lg mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            {/* Start Time Block */}
            <div className="bg-slate-700/30 p-3 rounded-xl border border-slate-600">
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Proposed Start</label>
              <DatePicker
                selected={fromDate}
                onChange={(date: Date | null) => setFromDate(date)}
                dateFormat="yyyy-MM-dd"
                placeholderText="Select Date"
                className="w-full border border-slate-600 rounded-lg px-3 py-2 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none mb-2 text-sm"
              />
              <input 
                type="time" 
                value={fromTime} 
                onChange={(e) => setFromTime(e.target.value)} 
                className="w-full border border-slate-600 rounded-lg px-3 py-2 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm [color-scheme:dark]" 
              />
            </div>

            {/* End Time Block */}
            <div className="bg-slate-700/30 p-3 rounded-xl border border-slate-600">
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Proposed End</label>
              <DatePicker
                selected={toDate}
                onChange={(date: Date | null) => setToDate(date)}
                dateFormat="yyyy-MM-dd"
                placeholderText="Select Date"
                className="w-full border border-slate-600 rounded-lg px-3 py-2 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none mb-2 text-sm"
              />
              <input 
                type="time" 
                value={toTime} 
                onChange={(e) => setToTime(e.target.value)} 
                className="w-full border border-slate-600 rounded-lg px-3 py-2 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:outline-none text-sm [color-scheme:dark]" 
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6 pt-4 border-t border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-white font-semibold rounded-xl transition-colors text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl shadow-lg shadow-indigo-600/20 transition-all text-sm disabled:opacity-50"
            >
              {isSubmitting ? 'Sending...' : 'Send Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}