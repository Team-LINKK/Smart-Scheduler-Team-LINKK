import React, { useState } from 'react';

function Sidebar({ currentUser, isSidebarOpen, setIsSidebarOpen, onEventSaved }) {
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toDate, setToDate] = useState('');
  const [toTime, setToTime] = useState('');
  const [eventPriority, setEventPriority] = useState('No priority');

  const handleSaveEvent = async (e) => {
    e.preventDefault();

    let mappedPriority = 'LOW';
    if (eventPriority === 'High priority') mappedPriority = 'HIGH';
    if (eventPriority === 'Mid priority') mappedPriority = 'MEDIUM';

    const newMeeting = {
      eventType: 'GROUP',
      title: eventTitle,
      description: eventDescription,
      startTime: `${fromDate}T${fromTime}:00`,
      endTime: `${toDate}T${toTime}:00`,
      priority: mappedPriority,
      status: 'CONFIRMED',
      organizer: { id: 1 }, // Replace with dynamic user ID if needed
    };

    try {
      const response = await fetch('http://localhost:8080/meetings/schedule', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newMeeting),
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
        onEventSaved();
      } else {
        const errorData = await response.json();
        alert(`Failed to save: ${errorData.message} - ${errorData.error || ''}`);
      }
    } catch (error) {
      console.error('Fetch error:', error);
      alert('Could not connect. Is Spring Boot running?');
    }
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          className="absolute inset-0 bg-black/40 z-10 transition-opacity backdrop-blur-sm"
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}
      <form
        onSubmit={handleSaveEvent}
        className={`absolute top-0 right-0 h-full w-96 bg-[#fcfaf5] border-l-4 border-gray-800 shadow-2xl z-20 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-6 border-b-2 border-gray-300 flex justify-between items-center bg-white">
          <h3 className="text-2xl font-black text-gray-800">Add event</h3>
          <button
            type="button"
            onClick={() => setIsSidebarOpen(false)}
            className="text-gray-500 hover:text-pink-700 font-bold text-xl"
          >
            ✕
          </button>
        </div>
        <div className="p-6 flex-grow overflow-y-auto flex flex-col gap-5">
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-1">Title</label>
            <input
              required
              type="text"
              value={eventTitle}
              onChange={(e) => setEventTitle(e.target.value)}
              placeholder="e.g., Team Meeting"
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 text-gray-700 focus:border-pink-700 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-1">Description</label>
            <input
              required
              type="text"
              value={eventDescription}
              onChange={(e) => setEventDescription(e.target.value)}
              placeholder="e.g., Discuss about the cam module"
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 text-gray-700 focus:border-pink-700 focus:outline-none"
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-bold text-gray-600 mb-1">From</label>
              <input
                required
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none mb-2"
              />
              <input
                required
                type="time"
                value={fromTime}
                onChange={(e) => setFromTime(e.target.value)}
                className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none"
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-bold text-gray-600 mb-1">To</label>
              <input
                required
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none mb-2"
              />
              <input
                required
                type="time"
                value={toTime}
                onChange={(e) => setToTime(e.target.value)}
                className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-bold text-gray-600 mb-1">Event Priority</label>
            <select
              value={eventPriority}
              onChange={(e) => setEventPriority(e.target.value)}
              className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 text-gray-700 focus:border-pink-700 focus:outline-none bg-white cursor-pointer"
            >
              <option>High priority</option>
              <option>Mid priority</option>
              <option>No priority</option>
            </select>
          </div>
        </div>
        <div className="p-6 border-t-2 border-gray-300 bg-white">
          <button
            type="submit"
            className="w-full bg-pink-700 text-white font-bold py-3 rounded-xl hover:bg-pink-800 transition-colors shadow-md"
          >
            + Save Event
          </button>
        </div>
      </form>
    </>
  );
}

export default Sidebar;