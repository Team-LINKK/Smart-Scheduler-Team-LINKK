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

      if (response.ok) {
        setIsSidebarOpen(false);
        setEventTitle('');
        setEventDescription('');
        setFromDate('');
        setFromTime('');
        setToDate('');
        setToTime('');
        setEventPriority('No priority');
        if (onEventSaved) onEventSaved();
      } else {
        // --- CHANGED: Ignore the backend's generic text and show our custom message! ---
        setConflictError("There is an ongoing meeting at that time. Please choose a different time slot.");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setConflictError("Could not connect. Is Spring Boot running?");
    }
  };

  return (
    <>
      {/* SIDEBAR OVERLAY */}
      {isSidebarOpen && (
        <div
          className="absolute inset-0 bg-black/50 z-10 transition-opacity backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* SIDEBAR PANEL */}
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

      {/* CONFLICT / ERROR MODAL */}
      {conflictError && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl ring-1 ring-amber-500/30">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <span className="text-2xl">⚠️</span> Whoops!
              </h3>
              <button type="button" onClick={() => setConflictError(null)} className="text-slate-400 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>
            <p className="text-slate-200 font-medium mb-8 bg-amber-500/10 p-5 rounded-xl border border-amber-500/20">
              {conflictError}
            </p>
            <button 
              type="button"
              onClick={() => setConflictError(null)} 
              className="w-full px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-indigo-600/20 text-sm"
            >
              Okay, I'll fix it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;