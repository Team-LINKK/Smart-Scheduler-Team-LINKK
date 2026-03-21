import React, { useEffect, useMemo, useRef, useState } from 'react';
import Login from './components/Login';
import Register from './components/Register';
import CalendarGrid from './components/CalendarGrid';
import Sidebar from './components/Sidebar';
import ProposeTimeModal from './components/ProposeTimeModal'; 
import ShaderBackground from '@/components/ui/shader-background';

interface User {
  id: number | string;
  name: string;
  email: string;
  profileImage?: string;
}

interface EventItem {
  id: number | string;
  title: string;
  startTime?: string;
  endTime?: string;
  status?: string;
  organizer?: User;
  _isPendingRequest?: boolean;
}

interface ProposalItem {
  participantId: number | string;
  eventId: number | string;
  eventTitle: string;
  guestId: number | string;
  guestName: string;
  proposedStart: string;
}

interface AlertItem {
  id: number | string;
  message: string;
}

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null); 
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [viewMode, setViewMode] = useState('Month');
  const [showRegister, setShowRegister] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedRequestUser, setSelectedRequestUser] = useState<User | null>(null);
  
  const [pendingRequests, setPendingRequests] = useState<EventItem[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]); 
  const [reminders, setReminders] = useState<EventItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const notificationRef = useRef<HTMLDivElement | null>(null);

  const [isProposeModalOpen, setIsProposeModalOpen] = useState(false);
  const [selectedEventForProposal, setSelectedEventForProposal] = useState<EventItem | null>(null);

  const notificationCount = useMemo(
    () => pendingRequests.length + reminders.length + proposals.length + alerts.length,
    [pendingRequests.length, reminders.length, proposals.length, alerts.length]
  );

  const fetchEvents = async (userToFetch: User | null = currentUser) => {
    if (!userToFetch || !userToFetch.id) return; 

    try {
      const [allMeetingsRes, requestsRes, confirmedRes, proposalsRes, alertsRes] = await Promise.all([
        fetch('http://localhost:8080/meetings/all'),
        fetch(`http://localhost:8080/meetings/requests/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/confirmed/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/proposals/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/alerts/${userToFetch.id}`)
      ]);

      let allMeetings: EventItem[] = allMeetingsRes.ok ? await allMeetingsRes.json() : [];
      let myConfirmedGuestEvents: EventItem[] = confirmedRes.ok ? await confirmedRes.json() : [];
      let pendingRequestEvents: EventItem[] = requestsRes.ok ? await requestsRes.json() : [];
      
      if (proposalsRes.ok) setProposals(await proposalsRes.json() as ProposalItem[]);
      if (alertsRes.ok) setAlerts(await alertsRes.json() as AlertItem[]);

      const myOrganizedEvents = allMeetings.filter(
        (event: EventItem) => String(event.organizer?.id) === String(userToFetch.id)
      );

      const normalizedPendingRequests = pendingRequestEvents.map((event: EventItem) => ({
        ...event, _isPendingRequest: true,
      }));

      const mergedById = new Map();
      [...myOrganizedEvents, ...myConfirmedGuestEvents, ...normalizedPendingRequests].forEach((event: EventItem) => {
        mergedById.set(event.id, event);
      });

      const activeEvents = Array.from(mergedById.values()) as EventItem[];
      const filteredActiveEvents = activeEvents.filter((event) => event.status !== 'CANCELLED');
      setEvents(filteredActiveEvents);

      const sortedPending = normalizedPendingRequests
        .slice()
        .sort((a, b) => {
          const aTime = a.startTime ? new Date(a.startTime).getTime() : Number.MAX_SAFE_INTEGER;
          const bTime = b.startTime ? new Date(b.startTime).getTime() : Number.MAX_SAFE_INTEGER;
          return aTime - bTime;
        });
      setPendingRequests(sortedPending);

      const now = new Date();
      const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

      const upcomingReminders = filteredActiveEvents
        .filter((event: EventItem) => {
          if (!event.startTime) return false;
          const eventStart = new Date(event.startTime);
          return !Number.isNaN(eventStart.getTime()) && eventStart >= now && eventStart <= nextWeek;
        })
        .sort((a, b) => new Date(a.startTime ?? 0).getTime() - new Date(b.startTime ?? 0).getTime())
        .slice(0, 8);

      setReminders(upcomingReminders);
    } catch (error) {
      console.error('Failed to fetch events:', error);
      setPendingRequests([]); setReminders([]); setProposals([]); setAlerts([]);
    }
  };

  // --- UI FIX: INSTANT CLICK FEEDBACK & ALERTS ---
  const handleInvitationResponse = async (eventId: number | string, action: string) => {
    if (!currentUser || !currentUser.id) return;
    
    // SNAP THE DROPDOWN SHUT INSTANTLY SO IT FEELS LIKE A CLICK!
    setIsNotificationOpen(false); 

    try {
      const response = await fetch(`http://localhost:8080/meetings/requests/${currentUser.id}/respond/${eventId}?action=${action}`, {
        method: 'POST',
      });
      if (response.ok) {
        fetchEvents(currentUser);
      } else {
        const errData = await response.json().catch(() => ({}));
        alert("Backend Error: " + (errData.error || "Something crashed"));
        fetchEvents(currentUser);
      }
    } catch (error) {
      alert("Network Error: Could not reach the Spring Boot server!");
    }
  };

  const handleAcceptProposal = async (eventId: number | string, guestId: number | string) => {
    if (!currentUser?.id) return;
    setIsNotificationOpen(false); // Snap shut
    try {
      const response = await fetch(`http://localhost:8080/meetings/requests/${currentUser.id}/accept-proposal/${eventId}/guest/${guestId}`, { method: 'POST' });
      if (response.ok) fetchEvents(currentUser);
    } catch (error) {
      console.error("Failed to accept proposal:", error);
    }
  };

  const handleDismissAlert = async (participantId: number | string) => {
    try {
      await fetch(`http://localhost:8080/meetings/alerts/dismiss/${participantId}`, { method: 'DELETE' });
      fetchEvents(currentUser);
    } catch (error) {
      console.error("Failed to dismiss alert:", error);
    }
  };

  const handleSearchUsers = async (query: string) => {
    setSearchQuery(query);
    if (!query.trim() || !currentUser?.id) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      const response = await fetch(`http://localhost:8080/users/search?query=${encodeURIComponent(query)}&excludeUserId=${currentUser.id}`);
      if (!response.ok) {
        setSearchResults([]); return;
      }
      setSearchResults(await response.json() as User[]);
    } catch (error) {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleStartAppointmentRequest = (user: User) => {
    setSelectedRequestUser(user); setIsSidebarOpen(true); setSearchQuery(''); setSearchResults([]);
  };

  const handleLogout = () => {
    localStorage.removeItem('smart_calendar_user');
    setIsLoggedIn(false); setCurrentUser(null); setEvents([]);
    setPendingRequests([]); setReminders([]); setProposals([]); setAlerts([]);
    setIsNotificationOpen(false); setIsProposeModalOpen(false);
  };

  const handleUserUpdated = (updatedFields: Partial<User>) => {
    setCurrentUser((previousUser: User | null) => {
      if (!previousUser) return previousUser;
      const nextUser = { ...previousUser, ...updatedFields };
      localStorage.setItem('smart_calendar_user', JSON.stringify(nextUser));
      return nextUser;
    });
  };

  useEffect(() => {
    const savedUser = localStorage.getItem('smart_calendar_user');
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        setIsLoggedIn(true); setCurrentUser(user); fetchEvents(user);    
      } catch (error) {
        handleLogout(); 
      }
    }
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && event.target instanceof Node && !notificationRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isLoggedIn || !currentUser?.id) return;
    const intervalId = setInterval(() => { fetchEvents(currentUser); }, 60000);
    return () => clearInterval(intervalId);
  }, [isLoggedIn, currentUser]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen relative overflow-hidden">
        <ShaderBackground />
        <div className="relative z-10">
          {showRegister ? (
            <Register onRegister={(user) => { const typedUser = user as unknown as User; setIsLoggedIn(true); setCurrentUser(typedUser); fetchEvents(typedUser); }} onBackToLogin={() => setShowRegister(false)} />
          ) : (
            <Login onLogin={(user) => { const typedUser = user as unknown as User; setIsLoggedIn(true); setCurrentUser(typedUser); fetchEvents(typedUser); }} onSwitchToRegister={() => setShowRegister(true)} />
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex justify-center relative overflow-hidden">
      <ShaderBackground />
      <div className="w-full max-w-7xl bg-slate-900/80 backdrop-blur-[2px] overflow-hidden flex flex-col relative z-10">
        
        {/* Navbar */}
        <div className="flex justify-between items-center bg-slate-900 px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z"/></svg>
            </div>
            <div>
              <h1 className="text-lg font-bold text-white leading-tight">Smart Scheduler</h1>
              <p className="text-xs text-slate-400">{new Date().toLocaleDateString('default', { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            </div>
          </div>

          <div className="relative w-full max-w-md mx-6">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchUsers(e.target.value)}
              placeholder="Search users by name or email"
              className="w-full border border-slate-700 rounded-xl px-4 py-2.5 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none placeholder-slate-500 text-sm"
            />

            {(searchQuery.trim() || searchResults.length > 0) && (
              <div className="absolute top-12 left-0 right-0 bg-slate-800 border border-slate-700 rounded-xl shadow-2xl z-30 max-h-64 overflow-y-auto">
                {isSearching && <p className="px-4 py-3 text-sm text-slate-400">Searching...</p>}
                {!isSearching && searchResults.length === 0 && searchQuery.trim() && <p className="px-4 py-3 text-sm text-slate-400">No users found.</p>}
                {!isSearching && searchResults.map((user) => (
                  <div key={user.id} className="px-4 py-3 border-b border-slate-700/60 last:border-b-0 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm text-white font-medium truncate">{user.name}</p>
                      <p className="text-xs text-slate-400 truncate">{user.email}</p>
                    </div>
                    <button type="button" onClick={() => handleStartAppointmentRequest(user)} className="bg-indigo-600 text-white text-xs font-semibold px-3 py-1.5 rounded-lg hover:bg-indigo-500 transition-colors">Request</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative" ref={notificationRef}>
              <button onClick={() => setIsNotificationOpen((prev) => !prev)} className="relative w-10 h-10 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition-colors flex items-center justify-center">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9a6 6 0 00-12 0v.05-.05v.7a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.08 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                {notificationCount > 0 && <span className="absolute -top-1 -right-1 min-w-5 h-5 rounded-full bg-indigo-600 text-white text-[10px] font-bold px-1.5 flex items-center justify-center border-2 border-slate-900">{notificationCount > 99 ? '99+' : notificationCount}</span>}
              </button>

              {isNotificationOpen && (
                <div className="absolute right-0 mt-2 w-96 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Notifications</h3>
                    <span className="text-xs text-slate-400">{notificationCount} items</span>
                  </div>

                  <div className="max-h-[32rem] overflow-y-auto">
                    
                    {/* --- NEW: RED ALERT SECTION --- */}
                    {alerts.length > 0 && (
                      <div className="px-4 py-3 border-b border-slate-700/70">
                        <p className="text-[11px] font-bold tracking-widest text-red-400 uppercase mb-2">Important Alerts</p>
                        <div className="space-y-2">
                          {alerts.map((alert) => (
                            <div key={`alert-${alert.id}`} className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 shadow-inner">
                              <p className="text-sm text-white font-medium leading-snug">{alert.message}</p>
                              <button 
                                onClick={() => handleDismissAlert(alert.id)}
                                className="mt-3 w-full bg-slate-800 hover:bg-slate-700 text-slate-300 text-[10px] font-bold py-1.5 rounded-md transition-colors border border-slate-600"
                              >
                                Dismiss Alert
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Counter Proposals */}
                    {proposals.length > 0 && (
                      <div className="px-4 py-3 border-b border-slate-700/70">
                        <p className="text-[11px] font-bold tracking-widest text-emerald-400 uppercase mb-2">Counter-Proposals</p>
                        <div className="space-y-2">
                          {proposals.map((prop) => (
                            <div key={`prop-${prop.participantId}`} className="bg-slate-700/40 border border-slate-600 rounded-lg p-3 shadow-inner">
                              <p className="text-sm text-white font-medium truncate">{prop.eventTitle}</p>
                              <p className="text-xs text-slate-400 mt-0.5">Guest: <span className="text-white font-semibold">{prop.guestName}</span> suggested a new time:</p>
                              <div className="bg-slate-800/80 border border-emerald-500/30 rounded px-2 py-1.5 mt-2 mb-3">
                                <p className="text-[11px] font-bold text-emerald-400 text-center">
                                  {new Date(prop.proposedStart).toLocaleString([], {weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute:'2-digit'})}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <button onClick={() => handleAcceptProposal(prop.eventId, prop.guestId)} className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold py-1.5 rounded-md transition-colors border border-emerald-500/50">Accept Time</button>
                                <button onClick={() => {
                                  setIsNotificationOpen(false); // Snap shut
                                  fetch(`http://localhost:8080/meetings/cancel/${prop.eventId}`, {method: 'DELETE'}).then(()=>fetchEvents(currentUser));
                                }} className="flex-1 bg-slate-600 hover:bg-slate-500 text-white text-[10px] font-bold py-1.5 rounded-md transition-colors border border-slate-500/50">Cancel Meeting</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pending Requests */}
                    <div className="px-4 py-3 border-b border-slate-700/70">
                      <p className="text-[11px] font-bold tracking-widest text-indigo-300 uppercase mb-2">Pending Requests</p>
                      {pendingRequests.length === 0 ? (
                        <p className="text-xs text-slate-400">No pending requests.</p>
                      ) : (
                        <div className="space-y-2">
                          {pendingRequests.map((event) => (
                            <div key={`pending-${event.id}`} className="bg-slate-700/40 border border-slate-600 rounded-lg p-3">
                              <p className="text-sm text-white font-medium truncate">{event.title}</p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">From: {event.organizer?.name || 'Unknown user'}</p>
                              <p className="text-xs text-slate-400 mt-0.5 mb-3">{event.startTime ? new Date(event.startTime).toLocaleString() : 'No time set'}</p>
                              <div className="flex gap-2">
                                <button onClick={() => handleInvitationResponse(event.id, 'CONFIRMED')} className="flex-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[10px] font-bold py-1.5 rounded-md transition-colors border border-indigo-500/50">Accept</button>
                                <button onClick={() => handleInvitationResponse(event.id, 'REJECTED')} className="flex-1 bg-slate-600 hover:bg-slate-500 text-white text-[10px] font-bold py-1.5 rounded-md transition-colors border border-slate-500/50">Reject</button>
                                <button onClick={() => { setSelectedEventForProposal(event); setIsProposeModalOpen(true); setIsNotificationOpen(false); }} className="flex-1 bg-amber-600/80 hover:bg-amber-500 text-white text-[10px] font-bold py-1.5 rounded-md transition-colors border border-amber-500/50">Suggest Time</button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Upcoming Reminders */}
                    <div className="px-4 py-3">
                      <p className="text-[11px] font-bold tracking-widest text-amber-300 uppercase mb-2">Upcoming Reminders (24h)</p>
                      {reminders.length === 0 ? (
                        <p className="text-xs text-slate-400">No active reminders in the next 24 hours.</p>
                      ) : (
                        <div className="space-y-2">
                          {reminders.map((event) => (
                            <div key={`reminder-${event.id}`} className="bg-slate-700/40 border border-slate-600 rounded-lg p-2.5">
                              <p className="text-sm text-white font-medium truncate">{event.title}</p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">{event._isPendingRequest ? 'Type: Pending request' : 'Type: Scheduled event'}</p>
                              <p className="text-xs text-slate-400 mt-0.5">{event.startTime ? new Date(event.startTime).toLocaleString() : 'No time set'}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button onClick={() => setIsSidebarOpen(true)} className="bg-indigo-600 text-white font-semibold px-4 py-2 rounded-xl hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/20 flex items-center gap-2 text-sm">
              <span className="text-lg leading-none">+</span> Add event
            </button>
            
            <button
              onClick={handleLogout}
              className="text-slate-400 hover:text-white text-sm font-medium px-3 py-2 rounded-lg hover:bg-slate-800 transition-colors"
            >
              Sign Out
            </button>
            
            <div className="w-9 h-9 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold overflow-hidden border border-indigo-400/30">
              {currentUser?.profileImage ? (
                <img
                  src={currentUser.profileImage}
                  alt={currentUser?.name || 'User'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span>{currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
              )}
            </div>
          </div>
        </div>

        {/* Calendar Grid */}
        <CalendarGrid
          currentUser={currentUser}
          events={events}
          viewMode={viewMode}
          setViewMode={setViewMode}
          onUserUpdated={handleUserUpdated}
          onEventDeleted={() => fetchEvents(currentUser)}
        />

        {/* Sidebar */}
        <Sidebar
          currentUser={currentUser}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          onEventSaved={() => fetchEvents(currentUser)}
          requestedUser={selectedRequestUser}
          onRequestHandled={() => setSelectedRequestUser(null)}
        />

        {/* Async Negotiation Modal */}
        <ProposeTimeModal 
          isOpen={isProposeModalOpen} 
          onClose={() => setIsProposeModalOpen(false)} 
          userId={currentUser?.id} 
          eventId={selectedEventForProposal?.id} 
          eventTitle={selectedEventForProposal?.title} 
          onSuccess={() => fetchEvents(currentUser)} 
        />
      </div>
    </div>
  );
}

export default App;