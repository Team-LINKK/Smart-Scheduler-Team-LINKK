import React, { useState } from 'react';

function Sidebar({ currentUser, isSidebarOpen, setIsSidebarOpen, onEventSaved }) {
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toDate, setToDate] = useState('');
  const [toTime, setToTime] = useState('');
  const [eventPriority, setEventPriority] = useState('No priority');

  const [conflictError, setConflictError] = useState(null);
  const [confirmReplace, setConfirmReplace] = useState(null);

  const resetForm = () => {
    setIsSidebarOpen(false);
    setEventTitle('');
    setEventDescription('');
    setFromDate('');
    setFromTime('');
    setToDate('');
    setToTime('');
    setEventPriority('No priority');
    setConflictError(null);
    setConfirmReplace(null);
  };

  const handleConfirmReplace = async () => {
    if (!confirmReplace) return;
    setConfirmReplace(null);

    try {
      const replaceResponse = await fetch('http://localhost:8080/meetings/schedule/confirm-replace', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(confirmReplace)
      });

      const replaceData = await replaceResponse.json();

      if (replaceData.action === "REPLACED") {
        resetForm();
        if (onEventSaved) onEventSaved();
      } else {
        setConflictError(replaceData.error || "Replacement failed.");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setConflictError("Could not connect. Is Spring Boot running?");
    }
  };

  const handleSaveEvent = async (e) => {
    e.preventDefault();

    const startDateTime = new Date(`${fromDate}T${fromTime}:00`);
    const endDateTime = new Date(`${toDate}T${toTime}:00`);

    if (endDateTime <= startDateTime) {
      setConflictError("Whoops! The meeting's End Time must be after its Start Time.");
      return;
    }

    let mappedPriority = "LOW";
    if (eventPriority === "High priority") mappedPriority = "HIGH";
    if (eventPriority === "Mid priority") mappedPriority = "MEDIUM";

    const newMeeting = {
      eventType: "GROUP",
      title: eventTitle,
      description: eventDescription,
      startTime: `${fromDate}T${fromTime}:00`,
      endTime: `${toDate}T${toTime}:00`,
      priority: mappedPriority,
      status: "CONFIRMED",
      organizer: { id: currentUser.id }
    };

    try {
      const response = await fetch('http://localhost:8080/meetings/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newMeeting)
      });

      const data = await response.json();

      if (data.action === "SAVED") {
        resetForm();
        if (onEventSaved) onEventSaved();
        return;
      }

      if (data.action === "CONFIRM_REPLACE") {
        setConfirmReplace({
          ...newMeeting,
          _conflictTitle: data.conflictingEventTitle,
          _conflictPriority: data.conflictingEventPriority,
          _newPriority: data.newEventPriority,
        });
        return;
      }

      if (data.action === "REJECT") {
        setConflictError(
          data.message ||
          `Cannot schedule this event because "${data.conflictingEventTitle}" has equal or higher priority.`
        );
        return;
      }

      setConflictError(data.error || data.message || "Something went wrong.");
    } catch (error) {
      console.error("Fetch error:", error);
      setConflictError("Could not connect. Is Spring Boot running?");
    }
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          className="absolute inset-0 bg-black/50 z-10 transition-opacity backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      <form
        onSubmit={handleSaveEvent}
        className={`absolute top-0 right-0 h-full w-96 bg-slate-800 border-l border-slate-700 shadow-2xl z-20 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-slate-700 flex justify-between items-center">
          <h3 className="text-xl font-bold text-white">Add event</h3>
          <button type="button" onClick={() => setIsSidebarOpen(false)} className="text-slate-400 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="p-6 flex-grow overflow-y-auto flex flex-col gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Title</label>
            <input required type="text" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="e.g., Team Meeting" className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none placeholder-slate-500 transition" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Description</label>
            <input required type="text" value={eventDescription} onChange={(e) => setEventDescription(e.target.value)} placeholder="e.g., Discuss about the cam module" className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none placeholder-slate-500 transition" />
          </div>

          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">From</label>
              <input required type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full border border-slate-600 rounded-lg px-2 py-2.5 text-white bg-slate-700/50 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none mb-2 [color-scheme:dark]" />
              <input required type="time" value={fromTime} onChange={(e) => setFromTime(e.target.value)} className="w-full border border-slate-600 rounded-lg px-2 py-2.5 text-white bg-slate-700/50 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none [color-scheme:dark]" />
            </div>

            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">To</label>
              <input required type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full border border-slate-600 rounded-lg px-2 py-2.5 text-white bg-slate-700/50 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none mb-2 [color-scheme:dark]" />
              <input required type="time" value={toTime} onChange={(e) => setToTime(e.target.value)} className="w-full border border-slate-600 rounded-lg px-2 py-2.5 text-white bg-slate-700/50 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none [color-scheme:dark]" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Event Priority</label>
            <select value={eventPriority} onChange={(e) => setEventPriority(e.target.value)} className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none cursor-pointer [color-scheme:dark]">
              <option>High priority</option>
              <option>Mid priority</option>
              <option>No priority</option>
            </select>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-700">
            <button type="submit" className="w-full bg-indigo-600 text-white font-bold py-3 rounded-xl hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20 text-sm">
              + Save Event
            </button>
          </div>
        </div>
      </form>

      {confirmReplace && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl ring-1 ring-indigo-500/30 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <span className="text-2xl">🔄</span> Priority Conflict
              </h3>
              <button type="button" onClick={() => setConfirmReplace(null)} className="text-slate-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="mb-6 space-y-3">
              <div className="bg-slate-700/50 p-4 rounded-xl border border-slate-600">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Existing Event</p>
                <p className="text-white font-medium">{confirmReplace._conflictTitle}</p>
                <span className="inline-block mt-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  {confirmReplace._conflictPriority} priority
                </span>
              </div>
              <div className="flex justify-center">
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
              </div>
              <div className="bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/20">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Your New Event</p>
                <p className="text-white font-medium">{confirmReplace.title}</p>
                <span className="inline-block mt-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                  {confirmReplace._newPriority} priority
                </span>
              </div>
            </div>

            <p className="text-slate-300 text-sm mb-6 text-center">
              Your new event has higher priority and will <strong className="text-white">replace</strong> the existing one.
            </p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmReplace(null)}
                className="flex-1 px-4 py-3 bg-slate-700 hover:bg-slate-600 text-slate-300 font-bold rounded-xl transition-all text-sm border border-slate-600"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReplace}
                className="flex-1 px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 text-sm"
              >
                Replace Event
              </button>
            </div>
          </div>
        </div>
      )}

      {conflictError && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-3xl max-w-sm w-full shadow-2xl shadow-red-500/10 ring-1 ring-white/10 overflow-hidden">
            {/* Red accent strip */}
            <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-orange-500 to-amber-500"></div>

            <div className="p-7">
              {/* Icon + close */}
              <div className="flex justify-between items-start mb-5">
                <div className="w-12 h-12 rounded-2xl bg-red-500/15 flex items-center justify-center ring-1 ring-red-500/25">
                  <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                  </svg>
                </div>
                <button type="button" onClick={() => setConflictError(null)} className="text-slate-500 hover:text-white transition-colors p-1 rounded-lg hover:bg-white/5">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </button>
              </div>

              {/* Title */}
              <h3 className="text-lg font-bold text-white mb-2">Scheduling Conflict</h3>
              <p className="text-slate-400 text-sm mb-5">This event couldn't be scheduled due to a conflict.</p>

              {/* Error message card */}
              <div className="relative bg-white/5 rounded-2xl p-4 mb-6 border border-white/5">
                <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-slate-800 rounded-md">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">Details</span>
                </div>
                <p className="text-slate-200 text-sm leading-relaxed mt-1">
                  {conflictError}
                </p>
              </div>

              {/* Button */}
              <button
                type="button"
                onClick={() => setConflictError(null)}
                className="w-full py-3 bg-gradient-to-r from-indigo-600 to-indigo-500 hover:from-indigo-500 hover:to-indigo-400 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-600/25 text-sm active:scale-[0.98]"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;