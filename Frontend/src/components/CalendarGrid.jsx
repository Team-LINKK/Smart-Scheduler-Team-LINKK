import React, { useState } from 'react';

function CalendarGrid({ events, viewMode, setViewMode, onEventDeleted }) {
  
  const [displayDate, setDisplayDate] = useState(new Date());
  
  // Modal states
  const [selectedDayEvents, setSelectedDayEvents] = useState(null); // The List Modal
  const [selectedEvent, setSelectedEvent] = useState(null);         // The Detail/Delete Modal

  const currentMonth = displayDate.getMonth(); 
  const currentYear = displayDate.getFullYear();
  const monthName = displayDate.toLocaleString('default', { month: 'long' });

  const handlePrevMonth = () => setDisplayDate(new Date(currentYear, currentMonth - 1, 1));
  const handleNextMonth = () => setDisplayDate(new Date(currentYear, currentMonth + 1, 1));

  const daysInMonthCount = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: daysInMonthCount }, (_, i) => i + 1);

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const blankDays = Array.from({ length: startOffset }, (_, i) => i);

  const daysOfWeek = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const actualToday = new Date();

  // 1. User clicks the DAY -> Opens the List
  const handleDayBoxClick = (eventsForThisDay, dayDate) => {
    if (eventsForThisDay.length > 0) {
      setSelectedDayEvents({
        title: `${dayDate.toLocaleString('default', {month:'long'})} ${dayDate.getDate()}`,
        events: eventsForThisDay
      });
    }
  };

  // 2. User clicks an EVENT TITLE in the list -> Opens Details
  const handleEventClick = (eventTarget) => {
    setSelectedDayEvents(null); // Close the list
    setSelectedEvent(eventTarget); // Open the details
  };

  const executeDelete = async () => {
    if (!selectedEvent) return;
    try {
      const response = await fetch(`http://localhost:8080/meetings/cancel/${selectedEvent.id}`, {
        method: 'DELETE',
      });
      if (response.ok) {
        setSelectedEvent(null); 
        if (onEventDeleted) onEventDeleted(); 
      } else {
        alert("Failed to delete the event.");
      }
    } catch (error) {
      console.error("Error deleting event:", error);
      alert("Error connecting. Check Spring Boot.");
    }
  };

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case 'HIGH': return 'border-red-500 bg-red-50 text-red-700';
      case 'MEDIUM': return 'border-orange-500 bg-orange-50 text-orange-700';
      default: return 'border-green-500 bg-green-50 text-green-700';
    }
  };

  return (
    <div className="flex flex-col flex-grow relative">
      
      {/* HEADER */}
      <div className="p-8 flex justify-between items-center">
        <div className="flex items-center gap-4">
          <button onClick={handlePrevMonth} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-600 font-black text-xl">&lt;</button>
          <h2 className="text-4xl font-black text-gray-800 tracking-wider w-64 text-center">
            {monthName} {currentYear}
          </h2>
          <button onClick={handleNextMonth} className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-600 font-black text-xl">&gt;</button>
        </div>
        <div className="flex bg-gray-200 rounded-xl p-1 border-2 border-gray-800">
          <button className="px-6 py-2 rounded-lg font-bold transition-all bg-white shadow-sm border-2 border-gray-800 text-pink-700">Month</button>
          <button className="px-6 py-2 rounded-lg font-bold transition-all text-gray-500 hover:text-gray-800">Week</button>
        </div>
      </div>

      {/* GRID */}
      <div className="p-8 pt-0 flex-grow">
        <div className="grid grid-cols-7 gap-4 mb-4">
          {daysOfWeek.map((day, index) => <div key={index} className="text-center font-black text-xl text-gray-400">{day}</div>)}
        </div>
        
        <div className="grid grid-cols-7 gap-4">
          {blankDays.map((_, index) => <div key={`blank-${index}`} className="h-28 border-2 border-transparent rounded-2xl p-2 bg-gray-50/50"></div>)}

          {daysInMonth.map((date) => {
            const eventsForThisDay = events.filter(event => {
              if (!event.startTime) return false;
              const eventDate = new Date(event.startTime);
              return eventDate.getDate() === date && 
                     eventDate.getMonth() === currentMonth && 
                     eventDate.getFullYear() === currentYear;
            });

            const isToday = date === actualToday.getDate() && 
                            currentMonth === actualToday.getMonth() && 
                            currentYear === actualToday.getFullYear();

            const isCrowded = eventsForThisDay.length > 2;
            const hasEvents = eventsForThisDay.length > 0;
            const currentDayDate = new Date(currentYear, currentMonth, date);

            return (
              <div 
                key={date} 
                // --- CHANGED: Clicking the day box handles ALL event interactions now ---
                onClick={() => handleDayBoxClick(eventsForThisDay, currentDayDate)}
                className={`h-28 border-2 rounded-2xl p-2 transition-all flex flex-col justify-start items-end group overflow-hidden 
                  ${isToday ? 'border-pink-300 bg-pink-50 shadow-sm' : 'border-gray-200 hover:border-pink-500 hover:shadow-md'}
                  ${hasEvents ? 'cursor-pointer hover:bg-pink-50/30' : ''}`} // Soft pink hover if it has events!
              >
                <span className={`text-xl font-bold ${isToday ? 'text-pink-700' : 'text-gray-600 group-hover:text-pink-700'}`}>
                  {date}
                </span>
                
                <div className="w-full mt-1 flex flex-col gap-1 overflow-y-auto pointer-events-none">
                  {/* Notice pointer-events-none: The whole day box captures the click now, not these elements! */}
                  
                  {!isCrowded && eventsForThisDay.map(evt => (
                    <div key={evt.id} className="text-xs bg-pink-100 text-pink-800 font-bold px-2 py-1 rounded truncate w-full text-left border border-pink-200">
                      {evt.title}
                    </div>
                  ))}

                  {isCrowded && (
                    <div className="flex flex-wrap gap-2 mt-1 justify-end w-full px-1">
                      {eventsForThisDay.map(evt => (
                        <div 
                          key={evt.id} 
                          className={`w-5 h-5 rounded-full border-2 transition-all shadow-sm ${getPriorityStyle(evt.priority)}`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* --- STEP 1: APPLE REMINDERS STYLE LIST MODAL --- */}
      {selectedDayEvents && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-white rounded-3xl p-8 max-w-lg w-full shadow-2xl border-2 border-gray-800 transform transition-all">
            
            <div className="flex justify-between items-center mb-6 border-b-2 border-gray-100 pb-4">
              <h3 className="text-3xl font-black text-gray-800">{selectedDayEvents.title}</h3>
              <button onClick={() => setSelectedDayEvents(null)} className="text-gray-400 hover:text-pink-700 font-bold text-xl">✕</button>
            </div>

            <div className="space-y-4 mb-6 max-h-[50vh] overflow-y-auto pr-2">
              {/* Here we generate the beautiful list of events for the clicked day */}
              {selectedDayEvents.events.map(evt => {
                const style = getPriorityStyle(evt.priority);
                return (
                  <div 
                    key={evt.id}
                    onClick={() => handleEventClick(evt)} 
                    className="flex items-center gap-4 p-4 bg-gray-50/50 hover:bg-pink-50 rounded-2xl border-2 border-gray-100 hover:border-pink-200 transition-colors cursor-pointer group"
                  >
                    <div className={`w-8 h-8 rounded-full border-[3px] flex items-center justify-center shadow-sm ${style}`} />
                    <div className="flex-grow">
                      <p className="text-lg font-bold text-gray-800 group-hover:text-pink-700">{evt.title}</p>
                      <p className="text-xs text-gray-400 font-medium">
                        {new Date(evt.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <span className="text-2xl text-gray-300 group-hover:text-pink-500">›</span>
                  </div>
                );
              })}
            </div>

            <button onClick={() => setSelectedDayEvents(null)} className="w-full px-4 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 font-bold rounded-xl transition-colors border-2 border-gray-200 text-lg">
              Close
            </button>
          </div>
        </div>
      )}

      {/* --- STEP 2: DETAIL / DELETE MODAL --- */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl border-2 border-gray-800 transform transition-all">
            
            <div className="flex justify-between items-center mb-6 border-b-2 border-gray-100 pb-4">
              <h3 className="text-2xl font-black text-gray-800">Event Details</h3>
              <button onClick={() => setSelectedEvent(null)} className="text-gray-400 hover:text-pink-700 font-bold text-xl">✕</button>
            </div>
            
            <div className="space-y-4 mb-8">
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Title</p>
                <p className="text-lg font-bold text-gray-800">{selectedEvent.title}</p>
              </div>
              <div>
                <p className="text-sm font-bold text-gray-400 uppercase tracking-wider">Description</p>
                <p className="text-gray-700 bg-gray-50 p-3 rounded-xl border-2 border-gray-100">{selectedEvent.description || 'No description provided.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-pink-50 p-3 rounded-xl border-2 border-pink-100">
                  <p className="text-xs font-bold text-pink-600 uppercase tracking-wider mb-1">Start</p>
                  <p className="text-sm font-bold text-gray-800">{new Date(selectedEvent.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                </div>
                <div className="bg-gray-50 p-3 rounded-xl border-2 border-gray-100">
                  <p className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">End</p>
                  <p className="text-sm font-bold text-gray-800">{new Date(selectedEvent.endTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-sm font-bold text-gray-400 uppercase tracking-wider">Priority:</span>
                <span className={`px-3 py-1 text-xs font-bold rounded-full ${getPriorityStyle(selectedEvent.priority)}`}>
                  {selectedEvent.priority}
                </span>
              </div>
            </div>
            
            <div className="pt-4 border-t-2 border-gray-100 mt-6">
              <button onClick={executeDelete} className="w-full px-4 py-3 bg-red-100 hover:bg-red-600 hover:text-white text-red-700 font-bold rounded-xl transition-all border-2 border-red-200 hover:border-red-600 shadow-sm text-lg">
                Delete Event
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}

export default CalendarGrid;