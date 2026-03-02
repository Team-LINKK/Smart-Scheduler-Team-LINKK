import React from 'react';

function CalendarGrid({ events, viewMode, setViewMode }) {
  const daysOfWeek = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="p-8 pt-0 flex-grow">
      <div className="p-8 flex justify-between items-center">
        <h2 className="text-4xl font-black text-gray-800 tracking-wider">March</h2>
        <div className="flex bg-gray-200 rounded-xl p-1 border-2 border-gray-800">
          <button
            onClick={() => setViewMode('Month')}
            className={`px-6 py-2 rounded-lg font-bold transition-all ${
              viewMode === 'Month'
                ? 'bg-white shadow-sm border-2 border-gray-800 text-pink-700'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Month
          </button>
          <button
            onClick={() => setViewMode('Week')}
            className={`px-6 py-2 rounded-lg font-bold transition-all ${
              viewMode === 'Week'
                ? 'bg-white shadow-sm border-2 border-gray-800 text-pink-700'
                : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Week
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-4 mb-4">
        {daysOfWeek.map((day, index) => (
          <div key={index} className="text-center font-black text-xl text-gray-400">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-4">
        {daysInMonth.map((date) => {
          const eventsForThisDay = events.filter((event) => {
            if (!event.startTime) return false;
            const eventDate = new Date(event.startTime);
            return eventDate.getDate() === date && eventDate.getMonth() === 2;
          });

          return (
            <div
              key={date}
              className="h-28 border-2 border-gray-200 rounded-2xl p-2 hover:border-pink-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-start items-end group overflow-hidden"
            >
              <span className="text-xl font-bold text-gray-600 group-hover:text-pink-700">
                {date}
              </span>
              <div className="w-full mt-1 flex flex-col gap-1 overflow-y-auto">
                {eventsForThisDay.map((evt) => (
                  <div
                    key={evt.id}
                    className="text-xs bg-pink-100 text-pink-800 font-bold px-2 py-1 rounded truncate w-full text-left border border-pink-200"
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
  );
}

export default CalendarGrid;