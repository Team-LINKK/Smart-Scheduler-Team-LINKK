import React, { useState } from 'react';

// Notice we still have onEventDeleted ready for later!
function CalendarGrid({ events, viewMode, setViewMode, onEventDeleted }) {
  
  // --- NEW: CALENDAR MEMORY ---
  // We store the date the user is currently looking at (defaults to right now)
  const [displayDate, setDisplayDate] = useState(new Date());

  const currentMonth = displayDate.getMonth(); 
  const currentYear = displayDate.getFullYear();
  const monthName = displayDate.toLocaleString('default', { month: 'long' });

  // --- NEW: ARROW NAVIGATION LOGIC ---
  const handlePrevMonth = () => {
    // Subtract 1 from the current month
    setDisplayDate(new Date(currentYear, currentMonth - 1, 1));
  };

  const handleNextMonth = () => {
    // Add 1 to the current month
    setDisplayDate(new Date(currentYear, currentMonth + 1, 1));
  };

  // Calculate days and padding for the displayed month
  const daysInMonthCount = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: daysInMonthCount }, (_, i) => i + 1);

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const blankDays = Array.from({ length: startOffset }, (_, i) => i);

  const daysOfWeek = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  // We need to know the ACTUAL today so we only highlight it in the correct month/year
  const actualToday = new Date();

  return (
    <div className="flex flex-col flex-grow">
      
      {/* DYNAMIC CALENDAR HEADER WITH ARROWS */}
      <div className="p-8 flex justify-between items-center">
        
        {/* NEW: Navigation Arrows and Title */}
        <div className="flex items-center gap-4">
          <button 
            onClick={handlePrevMonth} 
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-600 font-black text-xl"
          >
            &lt;
          </button>
          
          <h2 className="text-4xl font-black text-gray-800 tracking-wider w-64 text-center">
            {monthName} {currentYear}
          </h2>
          
          <button 
            onClick={handleNextMonth} 
            className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-600 font-black text-xl"
          >
            &gt;
          </button>
        </div>

        <div className="flex bg-gray-200 rounded-xl p-1 border-2 border-gray-800">
          <button className="px-6 py-2 rounded-lg font-bold transition-all bg-white shadow-sm border-2 border-gray-800 text-pink-700">Month</button>
          <button className="px-6 py-2 rounded-lg font-bold transition-all text-gray-500 hover:text-gray-800">Week</button>
        </div>
      </div>

      <div className="p-8 pt-0 flex-grow">
        <div className="grid grid-cols-7 gap-4 mb-4">
          {daysOfWeek.map((day, index) => (
            <div key={index} className="text-center font-black text-xl text-gray-400">{day}</div>
          ))}
        </div>
        
        <div className="grid grid-cols-7 gap-4">
          {blankDays.map((_, index) => (
            <div key={`blank-${index}`} className="h-28 border-2 border-transparent rounded-2xl p-2 bg-gray-50/50"></div>
          ))}

          {daysInMonth.map((date) => {
            
            // Filter events strictly for the currently displayed month and year
            const eventsForThisDay = events.filter(event => {
              if (!event.startTime) return false;
              const eventDate = new Date(event.startTime);
              return eventDate.getDate() === date && 
                     eventDate.getMonth() === currentMonth && 
                     eventDate.getFullYear() === currentYear;
            });

            // STRICT TODAY CHECK: Must match Day, Month, AND Year!
            const isToday = date === actualToday.getDate() && 
                            currentMonth === actualToday.getMonth() && 
                            currentYear === actualToday.getFullYear();

            return (
              <div 
                key={date} 
                className={`h-28 border-2 rounded-2xl p-2 transition-all flex flex-col justify-start items-end group overflow-hidden 
                  ${isToday ? 'border-pink-300 bg-pink-50 shadow-sm' : 'border-gray-200 hover:border-pink-500 hover:shadow-md'}`}
              >
                <span className={`text-xl font-bold ${isToday ? 'text-pink-700' : 'text-gray-600 group-hover:text-pink-700'}`}>
                  {date}
                </span>
                
                <div className="w-full mt-1 flex flex-col gap-1 overflow-y-auto">
                  {eventsForThisDay.map(evt => (
                    // We left the onClick structure here ready for the Delete feature!
                    <div 
                      key={evt.id} 
                      className="cursor-pointer text-xs bg-pink-100 text-pink-800 font-bold px-2 py-1 rounded truncate w-full text-left border border-pink-200 hover:bg-pink-200 transition-colors"
                    >
                      {evt.title}
                    </div>
                  ))}
                </div>

              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default CalendarGrid;