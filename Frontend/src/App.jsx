import React, { useState, useEffect } from 'react';

function App() {
  // --- USER STATE ---
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState('');
  const [viewMode, setViewMode] = useState('Month'); 
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  // --- NEW: EVENTS LIST STATE ---
  const [events, setEvents] = useState([]); // This holds all meetings from the database!

  // --- EVENT FORM STATE ---
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState(''); 
  const [fromDate, setFromDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toDate, setToDate] = useState('');
  const [toTime, setToTime] = useState('');
  const [eventPriority, setEventPriority] = useState('No priority');

  // --- NEW: FETCH EVENTS FUNCTION ---
  const fetchEvents = async () => {
    try {
      const response = await fetch('http://localhost:8080/meetings/all');
      if (response.ok) {
        const data = await response.json();
        setEvents(data); // Save the database info into React's memory
      }
    } catch (error) {
      console.error("Failed to fetch events from MySQL:", error);
    }
  };

  // --- CHECK MEMORY ON LOAD ---
  useEffect(() => {
    const savedUser = localStorage.getItem('smart_calendar_user');
    if (savedUser) {
      setIsLoggedIn(true);
      setCurrentUser(savedUser);
      // NEW: Fetch events immediately if the user is already logged in!
      fetchEvents();
    }
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    if (username.trim() === '') return;
    localStorage.setItem('smart_calendar_user', username);
    setCurrentUser(username);
    setIsLoggedIn(true);
    // NEW: Fetch events the moment they log in!
    fetchEvents();
  };

  const handleLogout = () => {
    localStorage.removeItem('smart_calendar_user');
    setIsLoggedIn(false);
    setCurrentUser('');
    setUsername('');
    setPassword('');
    setEvents([]); // Clear the events when logging out
  };

  // --- SAVE EVENT TO DATABASE ---
  const handleSaveEvent = async (e) => {
    e.preventDefault(); 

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
      organizer: { id: 1 }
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
        // Close sidebar and clear form
        setIsSidebarOpen(false);
        setEventTitle('');
        setEventDescription('');
        setFromDate('');
        setFromTime('');
        setToDate('');
        setToTime('');
        setEventPriority('No priority');
        
        // NEW: Fetch the updated list of events so the new one appears instantly!
        fetchEvents();
      } else {
        const errorData = await response.json();
        alert(`Failed to save: ${errorData.message} - ${errorData.error || ''}`);
      }
    } catch (error) {
      console.error("Fetch error:", error);
      alert("Could not connect. Is Spring Boot running?");
    }
  };

  // --- CHANGED: Updated to March (31 days) so you can test current dates! ---
  const daysOfWeek = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  const daysInMonth = Array.from({ length: 31 }, (_, i) => i + 1);

  if (isLoggedIn) {
    return (
      <div className="min-h-screen bg-gray-100 p-8 flex justify-center relative overflow-hidden">
        <div className="w-full max-w-6xl bg-white rounded-3xl shadow-xl border-2 border-gray-800 overflow-hidden flex flex-col relative">
          
          <div className="flex justify-between items-center bg-[#fcfaf5] p-6 border-b-2 border-gray-800">
            <h1 className="text-3xl font-bold text-gray-800 tracking-wide">Smart Calendar</h1>
            <div className="flex items-center gap-4">
              <button onClick={() => setIsSidebarOpen(true)} className="bg-pink-700 text-white font-bold px-6 py-2 rounded-xl hover:bg-pink-800 transition-colors shadow-sm flex items-center gap-2">
                <span className="text-xl">+</span> Add event
              </button>
              <span className="font-bold text-pink-700 text-xl ml-4 flex items-center gap-2">
                <div className="w-8 h-8 rounded-full border-2 border-pink-700 flex items-center justify-center">👤</div>
                {currentUser}
              </span>
              <button onClick={handleLogout} className="bg-gray-800 text-white font-bold px-6 py-2 rounded-xl hover:bg-black transition-colors text-sm">Sign Out</button>
            </div>
          </div>

          <div className="p-8 flex justify-between items-center">
            <h2 className="text-4xl font-black text-gray-800 tracking-wider">March</h2>
            <div className="flex bg-gray-200 rounded-xl p-1 border-2 border-gray-800">
              <button onClick={() => setViewMode('Month')} className={`px-6 py-2 rounded-lg font-bold transition-all ${viewMode === 'Month' ? 'bg-white shadow-sm border-2 border-gray-800 text-pink-700' : 'text-gray-500 hover:text-gray-800'}`}>Month</button>
              <button onClick={() => setViewMode('Week')} className={`px-6 py-2 rounded-lg font-bold transition-all ${viewMode === 'Week' ? 'bg-white shadow-sm border-2 border-gray-800 text-pink-700' : 'text-gray-500 hover:text-gray-800'}`}>Week</button>
            </div>
          </div>

          <div className="p-8 pt-0 flex-grow">
            <div className="grid grid-cols-7 gap-4 mb-4">
              {daysOfWeek.map((day, index) => <div key={index} className="text-center font-black text-xl text-gray-400">{day}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-4">
              
              {/* --- NEW: THE EVENT PAINTER --- */}
              {daysInMonth.map((date) => {
                
                // 1. Look through all database events and find ones matching this specific day
                const eventsForThisDay = events.filter(event => {
                  if (!event.startTime) return false;
                  // Convert the Java date string to a JavaScript Date object
                  const eventDate = new Date(event.startTime);
                  
                  // For this MVP, we just check if the day number and month (March = 2) matches
                  return eventDate.getDate() === date && eventDate.getMonth() === 2; 
                });

                return (
                  <div key={date} className="h-28 border-2 border-gray-200 rounded-2xl p-2 hover:border-pink-500 hover:shadow-md transition-all cursor-pointer flex flex-col justify-start items-end group overflow-hidden">
                    <span className="text-xl font-bold text-gray-600 group-hover:text-pink-700">{date}</span>
                    
                    {/* 2. Draw the colored blocks for any events found! */}
                    <div className="w-full mt-1 flex flex-col gap-1 overflow-y-auto">
                      {eventsForThisDay.map(evt => (
                        <div key={evt.id} className="text-xs bg-pink-100 text-pink-800 font-bold px-2 py-1 rounded truncate w-full text-left border border-pink-200">
                          {evt.title}
                        </div>
                      ))}
                    </div>

                  </div>
                );
              })}
            </div>
          </div>

          {/* SIDEBAR OVERLAY */}
          {isSidebarOpen && <div className="absolute inset-0 bg-black/40 z-10 transition-opacity backdrop-blur-sm" onClick={() => setIsSidebarOpen(false)}></div>}

          {/* SIDEBAR PANEL */}
          <form 
            onSubmit={handleSaveEvent} 
            className={`absolute top-0 right-0 h-full w-96 bg-[#fcfaf5] border-l-4 border-gray-800 shadow-2xl z-20 transform transition-transform duration-300 ease-in-out flex flex-col ${isSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}
          >
            <div className="p-6 border-b-2 border-gray-300 flex justify-between items-center bg-white">
              <h3 className="text-2xl font-black text-gray-800">Add event</h3>
              <button type="button" onClick={() => setIsSidebarOpen(false)} className="text-gray-500 hover:text-pink-700 font-bold text-xl">✕</button>
            </div>

            <div className="p-6 flex-grow overflow-y-auto flex flex-col gap-5">
              <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Title</label>
                <input required type="text" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="e.g., Team Meeting" className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 text-gray-700 focus:border-pink-700 focus:outline-none" />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Description</label>
                <input required type="text" value={eventDescription} onChange={(e) => setEventDescription(e.target.value)} placeholder="e.g., Discuss about the cam module" className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 text-gray-700 focus:border-pink-700 focus:outline-none" />
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-600 mb-1">From</label>
                  <input required type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none mb-2" />
                  <input required type="time" value={fromTime} onChange={(e) => setFromTime(e.target.value)} className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none" />
                </div>
                <div className="flex-1">
                  <label className="block text-sm font-bold text-gray-600 mb-1">To</label>
                  <input required type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none mb-2" />
                  <input required type="time" value={toTime} onChange={(e) => setToTime(e.target.value)} className="w-full border-2 border-gray-300 rounded-xl px-2 py-2 text-gray-700 text-sm focus:border-pink-700 focus:outline-none" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-600 mb-1">Event Priority</label>
                <select value={eventPriority} onChange={(e) => setEventPriority(e.target.value)} className="w-full border-2 border-gray-300 rounded-xl px-4 py-2 text-gray-700 focus:border-pink-700 focus:outline-none bg-white cursor-pointer">
                  <option>High priority</option>
                  <option>Mid priority</option>
                  <option>No priority</option>
                </select>
              </div>
            </div>

            <div className="p-6 border-t-2 border-gray-300 bg-white">
              <button type="submit" className="w-full bg-pink-700 text-white font-bold py-3 rounded-xl hover:bg-pink-800 transition-colors shadow-md">
                + Save Event
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // --- LOGIN SCREEN ---
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100">
      <form onSubmit={handleLogin} className="bg-[#fcfaf5] p-10 rounded-3xl shadow-lg border-2 border-gray-800 w-96 flex flex-col items-center">
        <div className="w-24 h-24 rounded-full border-4 border-pink-700 flex items-center justify-center mb-8 overflow-hidden bg-white">
           <svg className="w-16 h-16 text-pink-700 mt-4" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" />
           </svg>
        </div>
        <div className="w-full mb-6">
          <input type="text" placeholder="USERNAME" value={username} onChange={(e) => setUsername(e.target.value)} required className="w-full border-2 border-gray-600 rounded-xl px-4 py-3 text-gray-700 font-bold tracking-wider focus:outline-none focus:border-pink-700 placeholder-gray-500 bg-transparent" />
        </div>
        <div className="w-full mb-8">
          <input type="password" placeholder="PASSWORD" value={password} onChange={(e) => setPassword(e.target.value)} required className="w-full border-2 border-gray-600 rounded-xl px-4 py-3 text-gray-700 font-bold tracking-wider focus:outline-none focus:border-pink-700 placeholder-gray-500 bg-transparent" />
        </div>
        <button type="submit" className="w-full bg-gray-800 text-white font-bold py-3 rounded-xl hover:bg-black transition-colors shadow-md">LOGIN</button>
      </form>
    </div>
  );
}

export default App;