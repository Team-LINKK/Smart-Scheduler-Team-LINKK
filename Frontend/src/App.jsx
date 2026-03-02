import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import CalendarGrid from './components/CalendarGrid';
import Sidebar from './components/Sidebar';

function App() {
  // Core state
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState('');
  const [events, setEvents] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState('Month');
  const [showRegister, setShowRegister] = useState(false);

  // Fetch events from the backend
  const fetchEvents = async () => {
    try {
      const response = await fetch('http://localhost:8080/meetings/all');
      if (response.ok) {
        const data = await response.json();
        setEvents(data);
      }
    } catch (error) {
      console.error('Failed to fetch events:', error);
    }
  };

  // Handle logout
  const handleLogout = () => {
    localStorage.removeItem('smart_calendar_user');
    setIsLoggedIn(false);
    setCurrentUser('');
    setEvents([]);
  };

  // Check local storage for logged-in user on load
  useEffect(() => {
    const savedUser = localStorage.getItem('smart_calendar_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setIsLoggedIn(true);
        setCurrentUser(user.name || user);
        fetchEvents();
      } catch (error) {
        // If parsing fails, treat as old format string
        setIsLoggedIn(true);
        setCurrentUser(savedUser);
        fetchEvents();
      }
    }
  }, []);

  // Render Login, Register, or Dashboard
  if (!isLoggedIn) {
    if (showRegister) {
      return <Register 
        onRegister={(user) => {
          setIsLoggedIn(true);
          setCurrentUser(user.name || user);
          fetchEvents();
        }}
        onBackToLogin={() => setShowRegister(false)}
      />;
    }
    return <Login 
      onLogin={(user) => {
        setIsLoggedIn(true);
        setCurrentUser(user.name || user);
        fetchEvents();
      }}
      onSwitchToRegister={() => setShowRegister(true)}
    />;
  }

  return (
    <div className="min-h-screen bg-gray-100 p-8 flex justify-center relative overflow-hidden">
      <div className="w-full max-w-6xl bg-white rounded-3xl shadow-xl border-2 border-gray-800 overflow-hidden flex flex-col relative">
        {/* Navbar */}
        <div className="flex justify-between items-center bg-[#fcfaf5] p-6 border-b-2 border-gray-800">
          <h1 className="text-3xl font-bold text-gray-800 tracking-wide">Smart Calendar</h1>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="bg-pink-700 text-white font-bold px-6 py-2 rounded-xl hover:bg-pink-800 transition-colors shadow-sm flex items-center gap-2"
            >
              <span className="text-xl">+</span> Add event
            </button>
            <span className="font-bold text-pink-700 text-xl ml-4 flex items-center gap-2">
              <div className="w-8 h-8 rounded-full border-2 border-pink-700 flex items-center justify-center">👤</div>
              {currentUser}
            </span>
            <button
              onClick={handleLogout}
              className="bg-gray-800 text-white font-bold px-6 py-2 rounded-xl hover:bg-black transition-colors text-sm"
            >
              Sign Out
            </button>
          </div>
        </div>

        {/* Calendar Grid */}
        <CalendarGrid 
          events={events} 
          viewMode={viewMode} 
          setViewMode={setViewMode} 
          onEventDeleted={fetchEvents} /* <--- Make sure this is here! */
        />

        {/* Sidebar */}
        <Sidebar
          currentUser={currentUser}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          onEventSaved={fetchEvents}
        />
      </div>
    </div>
  );
}

export default App;