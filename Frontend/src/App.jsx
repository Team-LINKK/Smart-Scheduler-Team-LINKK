import React, { useState, useEffect } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import CalendarGrid from './components/CalendarGrid';
import Sidebar from './components/Sidebar';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState(null); // Changed to null (it will hold an object)
  const [events, setEvents] = useState([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState('Month');
  const [showRegister, setShowRegister] = useState(false);

  // --- CHANGED: Now it accepts the user directly so it doesn't have to wait for React state! ---
  const fetchEvents = async (userToFetch = currentUser) => {
    if (!userToFetch || !userToFetch.id) return; 

    try {
      const response = await fetch('http://localhost:8080/meetings/all');
      if (response.ok) {
        const data = await response.json();
        const myEvents = data.filter(event => event.organizer?.id === userToFetch.id);
        setEvents(myEvents);
      }
    } catch (error) {
      console.error('Failed to fetch events:', error);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('smart_calendar_user');
    setIsLoggedIn(false);
    setCurrentUser(null);
    setEvents([]);
  };

  useEffect(() => {
    const savedUser = localStorage.getItem('smart_calendar_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setIsLoggedIn(true);
        setCurrentUser(user); // Save the WHOLE object, not just the name
        fetchEvents(user);    // Pass the object directly to the fetch function
      } catch (error) {
        handleLogout(); // If old string data is stuck in local storage, clear it out
      }
    }
  }, []);

  if (!isLoggedIn) {
    if (showRegister) {
      return <Register 
        onRegister={(user) => {
          setIsLoggedIn(true);
          setCurrentUser(user); // Save the object
          fetchEvents(user);    // Pass the object
        }}
        onBackToLogin={() => setShowRegister(false)}
      />;
    }
    return <Login 
      onLogin={(user) => {
        setIsLoggedIn(true);
        setCurrentUser(user); // Save the object
        fetchEvents(user);    // Pass the object
      }}
      onSwitchToRegister={() => setShowRegister(true)}
    />;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex justify-center relative overflow-hidden">
      <div className="w-full max-w-7xl bg-slate-900 overflow-hidden flex flex-col relative">
        
        {/* Navbar */}
        <div className="flex justify-between items-center bg-slate-900 px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z"/></svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Plan</h1>
              <p className="text-xs text-slate-400">{new Date().toLocaleDateString('default', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsSidebarOpen(true)}
              className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-xl hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20 flex items-center gap-2 text-sm"
            >
              <span className="text-lg leading-none">+</span> Add event
            </button>
            
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-white text-sm font-medium px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Sign Out
            </button>
            
            <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold">
              {currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <CalendarGrid 
          events={events} 
          viewMode={viewMode} 
          setViewMode={setViewMode} 
          onEventDeleted={() => fetchEvents(currentUser)} 
        />

        {/* Sidebar */}
        <Sidebar
          currentUser={currentUser}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          onEventSaved={() => fetchEvents(currentUser)}
        />
      </div>
    </div>
  );
}

export default App;