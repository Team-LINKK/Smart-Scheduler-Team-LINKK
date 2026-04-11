import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Clock3, LogOut, Settings, UserCog, Users, Video } from 'lucide-react';
import Login from './components/Login';
import Register from './components/Register';
import CalendarGrid from './components/CalendarGrid';
import Sidebar from './components/Sidebar';
import ProposeTimeModal from './components/ProposeTimeModal';
import ShaderBackground from '@/components/ui/shader-background';
import { ExpandableTabs } from '@/components/ui/expandable-tabs';
import { Button } from '@/components/ui/button';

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
  _isAcceptedInvitation?: boolean;
  _isOrganizerUnconfirmed?: boolean;
  parentRecurringId?: number | string; // 👇 NEW: So the frontend knows it's a series
  _isOnHold?: boolean;               
  _onHoldMessage?: string;            
  _pendingMandatoryCount?: number;  
  _totalMandatoryCount?: number;    
  _isMandatory?: boolean;  
  _isRenegotiating?: boolean;
  _isMandatoryVoter?: boolean;
  _proposedStartTime?: string;
  _proposedEndTime?: string;
  _proposedBy?: string;
  proposedStartTime?: string;
  proposedEndTime?: string;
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
  const [renegotiatingEvents, setRenegotiatingEvents] = useState<EventItem[]>([]);

  const [acceptConflictData, setAcceptConflictData] = useState<{
    eventId: number | string;
    conflicts: Array<{ title: string; startTime: string }>;
  } | null>(null);

  const [pendingRequests, setPendingRequests] = useState<EventItem[]>([]);
  const [proposals, setProposals] = useState<ProposalItem[]>([]);
  const [reminders, setReminders] = useState<EventItem[]>([]);
  const [onHoldEvents, setOnHoldEvents] = useState<EventItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);

  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const navPanelsRef = useRef<HTMLDivElement | null>(null);

  const [isProposeModalOpen, setIsProposeModalOpen] = useState(false);
  const [selectedEventForProposal, setSelectedEventForProposal] = useState<EventItem | null>(null);

  const notificationCount = useMemo(
    () => pendingRequests.length + reminders.length + proposals.length + alerts.length + onHoldEvents.length + renegotiatingEvents.length,
    [pendingRequests.length, reminders.length, proposals.length, alerts.length, onHoldEvents.length, renegotiatingEvents.length]
  );
  
  const navbarTabs = useMemo(
    () => [
      { title: `Notifications${notificationCount ? ` (${notificationCount})` : ''}`, icon: Bell },
      { type: 'separator' as const },
      { title: 'Settings', icon: Settings },
    ],
    [notificationCount]
  );

  const fetchEvents = async (userToFetch: User | null = currentUser) => {
    if (!userToFetch || !userToFetch.id) return;

    try {
      // 1. Fetch only this user's data from the new secure endpoints, plus on-hold events
      const [organizedRes, requestsRes, confirmedRes, proposalsRes, alertsRes, onHoldRes, renegotiatingRes] = await Promise.all([
        fetch(`http://localhost:8080/meetings/organized/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/requests/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/confirmed/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/proposals/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/alerts/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/on-hold/${userToFetch.id}`),
        fetch(`http://localhost:8080/meetings/renegotiating/${userToFetch.id}`) 
      ]);

      // 2. Parse the responses
      let myOrganizedEvents: EventItem[] = organizedRes.ok ? await organizedRes.json() : [];
      let myConfirmedGuestEvents: EventItem[] = confirmedRes.ok ? await confirmedRes.json() : [];
      let pendingRequestEvents: EventItem[] = requestsRes.ok ? await requestsRes.json() : [];

      if (proposalsRes.ok) setProposals(await proposalsRes.json() as ProposalItem[]);
      if (alertsRes.ok) setAlerts(await alertsRes.json() as AlertItem[]);
      let myOnHoldEvents: EventItem[] = onHoldRes.ok ? await onHoldRes.json() : [];
      setOnHoldEvents(myOnHoldEvents);

      let myRenegotiatingEvents: EventItem[] = renegotiatingRes.ok ? await renegotiatingRes.json() : [];
      setRenegotiatingEvents(myRenegotiatingEvents);

      // 3. Mark pending requests and accepted invitations so the UI styles them correctly
      const normalizedPendingRequests = pendingRequestEvents.map((event: EventItem) => ({
        ...event, _isPendingRequest: true,
      }));

      const normalizedConfirmedGuestEvents = myConfirmedGuestEvents.map((event: EventItem) => ({
        ...event,
        _isAcceptedInvitation: true,
      }));

      // Mark organized events that are not confirmed with the organizer unconfirmed flag
      const normalizedOrganizedEvents = myOrganizedEvents.map((event: EventItem) => ({
        ...event,
        _isOrganizerUnconfirmed: event.status !== 'CONFIRMED',
      }));

      // 🚀 NEW: DEDUPLICATE RECURRING REQUESTS!
      // If 50 invites come in for the same series, only show ONE in the notification tray
      const uniquePendingRequests: EventItem[] = [];
      const seenSeriesIds = new Set<number | string>();

      normalizedPendingRequests.forEach((req: EventItem) => {
        if (req.parentRecurringId) {
          if (!seenSeriesIds.has(req.parentRecurringId)) {
            seenSeriesIds.add(req.parentRecurringId);
            uniquePendingRequests.push(req);
          }
        } else {
          uniquePendingRequests.push(req);
        }
      });

      const mergedById = new Map();
      [...normalizedOrganizedEvents, ...normalizedConfirmedGuestEvents, ...normalizedPendingRequests, ...myOnHoldEvents, ...myRenegotiatingEvents].forEach((event: EventItem) => {
        mergedById.set(event.id, event);
      });

      const activeEvents = Array.from(mergedById.values()) as EventItem[];
      const filteredActiveEvents = activeEvents.filter((event) => event.status !== 'CANCELLED');
      setEvents(filteredActiveEvents);

      // 5. Sort pending requests
      const sortedPending = normalizedPendingRequests
        .slice()
        .sort((a, b) => {
          const aTime = a.startTime ? new Date(a.startTime).getTime() : Number.MAX_SAFE_INTEGER;
          const bTime = b.startTime ? new Date(b.startTime).getTime() : Number.MAX_SAFE_INTEGER;
          return aTime - bTime;
        });
      setPendingRequests(sortedPending);

      // 6. Set upcoming reminders (next 7 days)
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
      setPendingRequests([]); 
      setReminders([]); 
      setProposals([]); 
      setAlerts([]);
      setOnHoldEvents([]);
      setRenegotiatingEvents([]);
    }
  };

  const handleInvitationResponse = async (eventId: number | string, action: string) => {
    if (!currentUser || !currentUser.id) return;

    if (action === 'CONFIRMED') {
      try {
        const conflictRes = await fetch(
          `http://localhost:8080/meetings/requests/${currentUser.id}/check-conflict/${eventId}`
        );
        if (conflictRes.ok) {
          const conflictData = await conflictRes.json();
          if (conflictData.hasConflict) {
            setIsNotificationOpen(false);
            setAcceptConflictData({ eventId, conflicts: conflictData.conflicts });
            return;
          }
        }
      } catch (error) {
        console.error('Conflict check failed:', error);
      }
    }

    setIsNotificationOpen(false);
    try {
      const response = await fetch(
        `http://localhost:8080/meetings/requests/${currentUser.id}/respond/${eventId}?action=${action}`,
        { method: 'POST' }
      );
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
    setIsNotificationOpen(false);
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
      searchResults.length && setSearchResults([]);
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
    setPendingRequests([]); setReminders([]); setProposals([]); setAlerts([]); setOnHoldEvents([]); setRenegotiatingEvents([]);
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
      if (navPanelsRef.current && event.target instanceof Node && !navPanelsRef.current.contains(event.target)) {
        setIsNotificationOpen(false);
        setIsSettingsOpen(false);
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

  const handleNavbarTabChange = (index: number | null) => {
    if (index === 0) {
      setIsNotificationOpen((prev) => !prev);
      setIsSettingsOpen(false);
      return;
    }

    if (index === 2) {
      setIsSettingsOpen((prev) => !prev);
      setIsNotificationOpen(false);
      return;
    }
  };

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

        <div className="flex justify-between items-center bg-slate-900 px-6 py-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24"><path d="M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2V6a2 2 0 00-2-2zm0 16H5V10h14v10zm0-12H5V6h14v2z" /></svg>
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
                    <Button type="button" variant="solid" size="sm" onClick={() => handleStartAppointmentRequest(user)}>
                      Request
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative" ref={navPanelsRef}>
              <ExpandableTabs
                tabs={navbarTabs}
                onChange={handleNavbarTabChange}
                activeColor="text-indigo-100"
                className="border-slate-700/80 bg-slate-800/90 p-1 text-slate-200 shadow-lg shadow-slate-950/30 backdrop-blur-xl"
              />

              {isNotificationOpen && (
                <div className="absolute right-0 mt-3 w-[24rem] rounded-3xl border border-slate-700 bg-slate-800/95 shadow-2xl shadow-slate-950/50 z-40 overflow-hidden backdrop-blur-xl">
                  <div className="px-4 py-3 border-b border-slate-700 flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-white">Notifications</h3>
                    <span className="text-xs text-slate-400">{notificationCount} items</span>
                  </div>

                  <div className="max-h-[32rem] overflow-y-auto">

                    {alerts.length > 0 && (
                      <div className="px-4 py-3 border-b border-slate-700/70">
                        <p className="text-[11px] font-bold tracking-widest text-red-400 uppercase mb-2">Important Alerts</p>
                        <div className="space-y-2">
                          {alerts.map((alert) => (
                            <div key={`alert-${alert.id}`} className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 shadow-inner">
                              <p className="text-sm text-white font-medium leading-snug">{alert.message}</p>
                              <Button size="sm" className="mt-3 w-full text-[10px] font-bold" onClick={() => handleDismissAlert(alert.id)}>
                                Dismiss Alert
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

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
                                  {new Date(prop.proposedStart).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </p>
                              </div>
                              <div className="flex gap-2">
                                <Button variant="solid" size="sm" className="min-w-0 flex-1 text-[10px] font-bold" onClick={() => handleAcceptProposal(prop.eventId, prop.guestId)}>
                                  Accept Time
                                </Button>
                                <Button size="sm" className="min-w-0 flex-1 text-[10px] font-bold" onClick={() => {
                                  setIsNotificationOpen(false);
                                  fetch(`http://localhost:8080/meetings/cancel/${prop.eventId}`, { method: 'DELETE' }).then(() => fetchEvents(currentUser));
                                }}>
                                  Cancel Meeting
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    

                    {/* Renegotiating Events */}
                    {renegotiatingEvents.length > 0 && (
                      <div className="px-4 py-3 border-b border-slate-700/70">
                        <p className="text-[11px] font-bold tracking-widest text-purple-400 uppercase mb-2">
                          Time Renegotiation
                        </p>
                        <div className="space-y-2">
                          {renegotiatingEvents.map((event) => (
                            <div key={`reneg-${event.id}`} className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
                              <p className="text-sm text-white font-medium truncate">{event.title}</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                Proposed by: <span className="text-purple-300 font-semibold">{event._proposedBy || 'A participant'}</span>
                              </p>
                              <div className="mt-2 bg-purple-500/10 border border-purple-500/20 rounded px-2 py-1.5 mb-2">
                                <p className="text-[11px] text-purple-300 font-semibold text-center">
                                  📅 {event._proposedStartTime
                                    ? new Date(event._proposedStartTime).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                                    : 'No time proposed'}
                                </p>
                              </div>
                              {event._isMandatoryVoter ? (
                                <div className="flex gap-2 mt-2">
                                  <Button variant="solid" size="sm" className="min-w-0 flex-1 text-[10px] font-bold"
                                    onClick={async () => {
                                      setIsNotificationOpen(false);
                                      await fetch(`http://localhost:8080/meetings/proposals/${event.id}/vote/${currentUser?.id}`, {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ vote: 'ACCEPT' })
                                      });
                                      fetchEvents(currentUser);
                                    }}>
                                    Accept
                                  </Button>
                                  <Button size="sm" className="min-w-0 flex-1 text-[10px] font-bold"
                                    onClick={async () => {
                                      setIsNotificationOpen(false);
                                      await fetch(`http://localhost:8080/meetings/proposals/${event.id}/vote/${currentUser?.id}`, {
                                        method: 'POST',
                                        headers: { 'Content-Type': 'application/json' },
                                        body: JSON.stringify({ vote: 'REJECT' })
                                      });
                                      fetchEvents(currentUser);
                                    }}>
                                    Reject
                                  </Button>
                                  <Button size="sm" className="min-w-0 flex-1 text-[10px] font-bold"
                                    onClick={() => {
                                      setSelectedEventForProposal(event);
                                      setIsProposeModalOpen(true);
                                      setIsNotificationOpen(false);
                                    }}>
                                    New Time
                                  </Button>
                                </div>
                              ) : (
                                <div className="mt-2 bg-slate-800/50 rounded px-2 py-1.5">
                                  <p className="text-[11px] text-slate-400 text-center">
                                    ⏳ Waiting for mandatory members to agree on a new time
                                  </p>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}


                    {/* On Hold Events */}
                    {onHoldEvents.length > 0 && (
                      <div className="px-4 py-3 border-b border-slate-700/70">
                        <p className="text-[11px] font-bold tracking-widest text-yellow-400 uppercase mb-2">
                          Awaiting Mandatory Confirmations
                        </p>
                        <div className="space-y-2">
                          {onHoldEvents.map((event) => (
                            <div
                              key={`onhold-${event.id}`}
                              className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3"
                            >
                              <p className="text-sm text-white font-medium truncate">{event.title}</p>
                              <p className="text-xs text-slate-400 mt-0.5">
                                {event.startTime
                                  ? new Date(event.startTime).toLocaleString([], {
                                      weekday: 'short', month: 'short', day: 'numeric',
                                      hour: '2-digit', minute: '2-digit',
                                    })
                                  : 'No time set'}
                              </p>
                              <div className="mt-2 bg-yellow-500/10 border border-yellow-500/20 rounded px-2 py-1.5">
                                <p className="text-[11px] text-yellow-300 leading-snug">
                                  ⏳ {event._onHoldMessage}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 👇 NEW: SMART RECURRING NOTIFICATIONS */}
                    <div className="px-4 py-3 border-b border-slate-700/70">
                      <p className="text-[11px] font-bold tracking-widest text-indigo-300 uppercase mb-2">Pending Requests</p>
                      {pendingRequests.length === 0 ? (
                        <p className="text-xs text-slate-400">No pending requests.</p>
                      ) : (
                        <div className="space-y-2">
                          {pendingRequests.map((event) => (
                            <div key={`pending-${event.id}`} className="bg-slate-700/40 border border-slate-600 rounded-lg p-3">
                              <p className="text-sm text-white font-medium truncate">
                                {event.parentRecurringId ? `🔁 ${event.title}` : event.title}
                              </p>
                              <p className="text-xs text-slate-400 truncate mt-0.5">From: {event.organizer?.name || 'Unknown user'}</p>
                              <p className="text-xs text-slate-400 mt-0.5 mb-3">
                                {event.parentRecurringId 
                                  ? `Series starting: ${event.startTime ? new Date(event.startTime).toLocaleDateString() : 'No date'}` 
                                  : (event.startTime ? new Date(event.startTime).toLocaleString() : 'No time set')}
                              </p>
                              <div className="flex gap-2">
                                <Button variant="solid" size="sm" className="min-w-0 flex-1 text-[10px] font-bold" onClick={() => handleInvitationResponse(event.id, 'CONFIRMED')}>
                                  {event.parentRecurringId ? "Accept Series" : "Accept"}
                                </Button>
                                <Button size="sm" className="min-w-0 flex-1 text-[10px] font-bold" onClick={() => handleInvitationResponse(event.id, 'REJECTED')}>
                                  Reject
                                </Button>
                               {event._isMandatory && (
                                  <Button size="sm" className="min-w-0 flex-1 text-[10px] font-bold" onClick={() => { setSelectedEventForProposal(event); setIsProposeModalOpen(true); setIsNotificationOpen(false); }}>
                                    Suggest Time
                                  </Button>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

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

              {isSettingsOpen && (
                <div className="absolute right-0 mt-3 w-72 rounded-3xl border border-slate-700 bg-slate-800/95 p-4 shadow-2xl shadow-slate-950/50 z-40 backdrop-blur-xl">
                  <div className="flex items-center gap-3 rounded-2xl border border-slate-700/70 bg-slate-900/70 p-3">
                    <div className="w-11 h-11 rounded-full bg-indigo-600 flex items-center justify-center text-white text-sm font-bold overflow-hidden border border-indigo-400/30">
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
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{currentUser?.name || 'User'}</p>
                      <p className="truncate text-xs text-slate-400">{currentUser?.email || 'No email'}</p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-indigo-500/10 to-slate-900 p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-200/80">Workspace</p>
                    <p className="mt-1 text-sm text-slate-200">Manage meetings, requests, and calendar updates from one place.</p>
                  </div>

                  <div className="mt-3 space-y-2">
                    <Button type="button" className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-3 text-left text-white">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-200">
                        <Clock3 className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">Working Hours</p>
                        <p className="text-xs text-slate-400">Set your preferred availability and quiet hours.</p>
                      </div>
                    </Button>

                    <Button type="button" className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-3 text-left text-white">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-200">
                        <Users className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">Team Availability</p>
                        <p className="text-xs text-slate-400">Review shared free slots before sending invites.</p>
                      </div>
                    </Button>

                    <Button type="button" className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-3 text-left text-white">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-200">
                        <Video className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">Meeting Defaults</p>
                        <p className="text-xs text-slate-400">Choose duration, reminders, and meeting style.</p>
                      </div>
                    </Button>

                    <Button type="button" className="h-auto w-full justify-start gap-3 rounded-2xl px-3 py-3 text-left text-white">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-200">
                        <UserCog className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium">Profile & Timezone</p>
                        <p className="text-xs text-slate-400">Update identity details and how times are displayed.</p>
                      </div>
                    </Button>
                  </div>

                  <Button type="button" variant="solid" className="mt-3 w-full gap-2 text-sm" onClick={handleLogout}>
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </Button>
                </div>
              )}
            </div>

            <Button variant="solid" className="gap-2 text-sm font-semibold" type="button" onClick={() => setIsSidebarOpen(true)}>
              <span className="text-lg leading-none">+</span> Add event
            </Button>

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

        <CalendarGrid
          currentUser={currentUser}
          events={events}
          viewMode={viewMode}
          setViewMode={setViewMode}
          onUserUpdated={handleUserUpdated}
          onEventDeleted={() => fetchEvents(currentUser)}
        />
        {/* --- ACCEPT CONFLICT MODAL --- */}
        {acceptConflictData && (
          <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
            <div className="bg-gradient-to-b from-slate-800 to-slate-900 rounded-3xl max-w-sm w-full shadow-2xl shadow-red-500/10 ring-1 ring-white/10 overflow-hidden">
              <div className="h-1.5 w-full bg-gradient-to-r from-red-500 via-orange-500 to-amber-500"></div>
              <div className="p-7">
                <div className="flex justify-between items-start mb-5">
                  <div className="w-12 h-12 rounded-2xl bg-red-500/15 flex items-center justify-center ring-1 ring-red-500/25">
                    <svg className="w-6 h-6 text-red-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                    </svg>
                  </div>
                  <Button type="button" size="icon" variant="ghost"
                    onClick={() => setAcceptConflictData(null)}
                    className="text-slate-500 hover:text-white">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </Button>
                </div>

                <h3 className="text-lg font-bold text-white mb-2">Scheduling Conflict</h3>
                <p className="text-slate-400 text-sm mb-5">
                  You already have an event scheduled at this time.
                </p>

                <div className="relative bg-white/5 rounded-2xl p-4 mb-6 border border-white/5">
                  <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-slate-800 rounded-md">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">Conflict</span>
                  </div>
                  <div className="mt-1 space-y-2">
                    {acceptConflictData.conflicts.map((c, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
                        <p className="text-slate-200 text-sm">
                          <span className="font-semibold text-white">{c.title}</span>
                          <span className="text-slate-400"> — {new Date(c.startTime).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</span>
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="text-slate-400 text-sm mb-5 text-center">
                  Do you still want to accept this meeting? It will overlap your existing event.
                </p>

                <div className="flex gap-3">
                  <Button type="button" className="min-w-0 flex-1 text-sm font-bold"
                    onClick={() => setAcceptConflictData(null)}>
                    Cancel
                  </Button>
                  <Button type="button" variant="solid" className="min-w-0 flex-1 text-sm font-bold"
                    onClick={async () => {
                      const eventId = acceptConflictData.eventId;
                      setAcceptConflictData(null);
                      try {
                        const response = await fetch(
                          `http://localhost:8080/meetings/requests/${currentUser?.id}/respond/${eventId}?action=CONFIRMED`,
                          { method: 'POST' }
                        );
                        if (response.ok) fetchEvents(currentUser);
                      } catch (error) {
                        alert("Network Error: Could not reach the Spring Boot server!");
                      }
                    }}>
                    Accept Anyway
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        <Sidebar
          currentUser={currentUser}
          isSidebarOpen={isSidebarOpen}
          setIsSidebarOpen={setIsSidebarOpen}
          onEventSaved={() => fetchEvents(currentUser)}
          requestedUser={selectedRequestUser}
          onRequestHandled={() => setSelectedRequestUser(null)}
        />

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