import React, { useEffect, useState } from 'react';

interface CalendarUser {
  id: number | string;
  name: string;
  email: string;
  profileImage?: string;
}

interface CalendarEvent {
  id: number | string;
  title: string;
  description?: string;
  startTime?: string;
  endTime?: string;
  priority?: 'HIGH' | 'MEDIUM' | 'LOW' | string;
  organizer?: CalendarUser;
  _isPendingRequest?: boolean;
}

interface DayEventGroup {
  title: string;
  events: CalendarEvent[];
}

interface CalendarGridProps {
  currentUser?: CalendarUser | null;
  events: CalendarEvent[];
  viewMode?: string;
  setViewMode?: (view: string) => void;
  onEventDeleted?: () => void;
  onUserUpdated?: (fields: Partial<CalendarUser>) => void;
}

function CalendarGrid({ currentUser, events, viewMode, setViewMode, onEventDeleted, onUserUpdated }: CalendarGridProps) {
  
  const [displayDate, setDisplayDate] = useState(new Date());
  
  // Modal states
  const [selectedDayEvents, setSelectedDayEvents] = useState<DayEventGroup | null>(null);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [activeView, setActiveView] = useState('week');
  const [friendSearchQuery, setFriendSearchQuery] = useState('');
  const [friendSearchResults, setFriendSearchResults] = useState<CalendarUser[]>([]);
  const [isFriendSearching, setIsFriendSearching] = useState(false);
  const [friends, setFriends] = useState<CalendarUser[]>([]);
  const [friendRequests, setFriendRequests] = useState<CalendarUser[]>([]);

  const actualToday = new Date();

  // ===== Month view calculations =====
  const currentMonth = displayDate.getMonth(); 
  const currentYear = displayDate.getFullYear();
  const monthName = displayDate.toLocaleString('default', { month: 'long' });

  const daysInMonthCount = new Date(currentYear, currentMonth + 1, 0).getDate();
  const daysInMonth = Array.from({ length: daysInMonthCount }, (_, i) => i + 1);

  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const startOffset = firstDayOfMonth === 0 ? 6 : firstDayOfMonth - 1;
  const blankDays = Array.from({ length: startOffset }, (_, i) => i);
  const daysOfWeek = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

  // ===== Week view calculations =====
  const getStartOfWeek = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day + (day === 0 ? -6 : 1);
    return new Date(d.getFullYear(), d.getMonth(), diff);
  };

  const weekStart = getStartOfWeek(displayDate);
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });

  const dayLabels = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
  const timeSlots = Array.from({ length: 13 }, (_, i) => i + 7);
  const socialStorageKey = currentUser?.id ? `smart_scheduler_social_${currentUser.id}` : null;

  const priorityStyles = {
    HIGH: {
      dot: 'bg-rose-400',
      badge: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
      card: 'border-l-rose-400 bg-rose-500/[0.06]'
    },
    MEDIUM: {
      dot: 'bg-amber-400',
      badge: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
      card: 'border-l-amber-400 bg-amber-500/[0.06]'
    },
    LOW: {
      dot: 'bg-sky-400',
      badge: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
      card: 'border-l-sky-400 bg-sky-500/[0.06]'
    }
  };

  const formatHour = (h: number) => {
    if (h === 0) return '12 AM';
    if (h < 12) return `${h}:00 AM`;
    if (h === 12) return '12:00 PM';
    return `${h - 12}:00 PM`;
  };

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear();

  // Navigation (handles both views)
  const handlePrev = () => {
    if (activeView === 'month') {
      setDisplayDate(new Date(currentYear, currentMonth - 1, 1));
    } else {
      const d = new Date(displayDate);
      d.setDate(d.getDate() - 7);
      setDisplayDate(d);
    }
  };

  const handleNext = () => {
    if (activeView === 'month') {
      setDisplayDate(new Date(currentYear, currentMonth + 1, 1));
    } else {
      const d = new Date(displayDate);
      d.setDate(d.getDate() + 7);
      setDisplayDate(d);
    }
  };

  // Header display text
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  const headerText = activeView === 'week'
    ? `${weekStart.toLocaleDateString('default', { month: 'short', day: 'numeric' })} – ${weekEnd.toLocaleDateString('default', { month: 'short', day: 'numeric', year: 'numeric' })}`
    : `${monthName} ${currentYear}`;

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const threeDayEnd = new Date(todayStart);
  threeDayEnd.setDate(threeDayEnd.getDate() + 2);
  threeDayEnd.setHours(23, 59, 59, 999);

  const upcomingThreeDays = events
    .filter((event) => {
      if (!event.startTime) return false;
      const eventStart = new Date(event.startTime);
      return !Number.isNaN(eventStart.getTime()) && eventStart >= todayStart && eventStart <= threeDayEnd;
    })
    .sort((a, b) => new Date(a.startTime ?? 0).getTime() - new Date(b.startTime ?? 0).getTime());

  const groupedThreeDayEvents = upcomingThreeDays.reduce<Record<string, { label: string; events: CalendarEvent[] }>>((acc, event) => {
    const eventDate = new Date(event.startTime ?? 0);
    const dateKey = eventDate.toDateString();
    if (!acc[dateKey]) {
      acc[dateKey] = {
        label: eventDate.toLocaleDateString('default', {
          weekday: 'long',
          month: 'short',
          day: 'numeric'
        }),
        events: []
      };
    }
    acc[dateKey].events.push(event);
    return acc;
  }, {});

  const highCount = upcomingThreeDays.filter((event) => event.priority === 'HIGH').length;
  const mediumCount = upcomingThreeDays.filter((event) => event.priority === 'MEDIUM').length;
  const lowCount = upcomingThreeDays.filter((event) => event.priority === 'LOW').length;

  const getPriorityToken = (priority: string | undefined) => priorityStyles[priority as keyof typeof priorityStyles] || priorityStyles.LOW;

  useEffect(() => {
    if (!socialStorageKey) {
      setFriends([]);
      setFriendRequests([]);
      return;
    }

    try {
      const savedSocial = localStorage.getItem(socialStorageKey);
      if (!savedSocial) {
        setFriends([]);
        setFriendRequests([]);
        return;
      }

      const parsedSocial = JSON.parse(savedSocial);
      setFriends(Array.isArray(parsedSocial.friends) ? parsedSocial.friends : []);
      setFriendRequests(Array.isArray(parsedSocial.friendRequests) ? parsedSocial.friendRequests : []);
    } catch (error) {
      console.error('Failed to load social data:', error);
      setFriends([]);
      setFriendRequests([]);
    }
  }, [socialStorageKey]);

  useEffect(() => {
    if (!socialStorageKey) return;

    localStorage.setItem(
      socialStorageKey,
      JSON.stringify({
        friends,
        friendRequests,
      })
    );
  }, [socialStorageKey, friends, friendRequests]);

  const handleFriendSearch = async (query: string) => {
    setFriendSearchQuery(query);

    if (!query.trim() || !currentUser?.id) {
      setFriendSearchResults([]);
      return;
    }

    setIsFriendSearching(true);
    try {
      const response = await fetch(
        `http://localhost:8080/users/search?query=${encodeURIComponent(query)}&excludeUserId=${currentUser.id}`
      );

      if (!response.ok) {
        setFriendSearchResults([]);
        return;
      }

      const users: CalendarUser[] = await response.json();
      const friendIds = new Set(friends.map((friend) => String(friend.id)));
      const requestIds = new Set(friendRequests.map((request) => String(request.id)));

      const filteredUsers = users.filter(
        (user: CalendarUser) => !friendIds.has(String(user.id)) && !requestIds.has(String(user.id))
      );

      setFriendSearchResults(filteredUsers);
    } catch (error) {
      console.error('Failed to search users for friends:', error);
      setFriendSearchResults([]);
    } finally {
      setIsFriendSearching(false);
    }
  };

  const sendFriendRequest = (user: CalendarUser) => {
    if (!user?.id) return;

    const alreadyFriend = friends.some((friend) => String(friend.id) === String(user.id));
    const requestExists = friendRequests.some((request) => String(request.id) === String(user.id));
    if (alreadyFriend || requestExists) return;

    setFriendRequests((previous) => [...previous, user]);
    setFriendSearchResults((previous) => previous.filter((candidate) => String(candidate.id) !== String(user.id)));
  };

  const approveFriendRequest = (userId: number | string) => {
    const userToApprove = friendRequests.find((request) => String(request.id) === String(userId));
    if (!userToApprove) return;

    setFriends((previous) => {
      const exists = previous.some((friend) => String(friend.id) === String(userId));
      return exists ? previous : [...previous, userToApprove];
    });

    setFriendRequests((previous) => previous.filter((request) => String(request.id) !== String(userId)));
  };

  const removeFriend = (userId: number | string) => {
    setFriends((previous) => previous.filter((friend) => String(friend.id) !== String(userId)));
  };

  const handleProfileImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile || !onUserUpdated) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onUserUpdated({ profileImage: reader.result });
      }
    };
    reader.readAsDataURL(selectedFile);
  };

  // 1. User clicks the DAY -> Opens the List
  const handleDayBoxClick = (eventsForThisDay: CalendarEvent[], dayDate: Date) => {
    if (eventsForThisDay.length > 0) {
      setSelectedDayEvents({
        title: `${dayDate.toLocaleString('default', {month:'long'})} ${dayDate.getDate()}`,
        events: eventsForThisDay
      });
    }
  };

  // 2. User clicks an EVENT TITLE in the list -> Opens Details
  const handleEventClick = (eventTarget: CalendarEvent) => {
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

  const getPriorityStyle = (priority: string | undefined) => {
    switch (priority) {
      case 'HIGH': return 'border-rose-500 bg-rose-500/20 text-rose-300';
      case 'MEDIUM': return 'border-amber-500 bg-amber-500/20 text-amber-300';
      default: return 'border-emerald-500 bg-emerald-500/20 text-emerald-300';
    }
  };

  const dashboardHeaderText = `Next 3 Days • ${todayStart.toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${threeDayEnd.toLocaleDateString('default', { month: 'short', day: 'numeric' })}`;
  const isDashboardView = activeView === 'dashboard';

  return (
    <div className="flex flex-col flex-grow relative bg-slate-950 text-white">

      {/* HEADER */}
      <div className="px-6 pt-5 pb-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrev}
            disabled={isDashboardView}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border border-slate-700/50 transition-all ${isDashboardView ? 'bg-slate-800/40 text-slate-600 cursor-not-allowed' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white hover:scale-105 active:scale-95'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </button>
          <h2 className="text-lg font-bold text-white select-none px-3 mx-3 min-w-[230px] text-center tracking-tight">{activeView === 'dashboard' ? dashboardHeaderText : headerText}</h2>
          <button
            onClick={handleNext}
            disabled={isDashboardView}
            className={`w-9 h-9 rounded-xl flex items-center justify-center border border-slate-700/50 transition-all ${isDashboardView ? 'bg-slate-800/40 text-slate-600 cursor-not-allowed' : 'bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white hover:scale-105 active:scale-95'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <div className="flex bg-slate-800/60 rounded-xl p-1 gap-1 border border-slate-700/40">
          <button
            onClick={() => setActiveView('dashboard')}
            className={`px-5 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeView === 'dashboard' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}
          >Dashboard</button>
          <button
            onClick={() => setActiveView('month')}
            className={`px-5 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeView === 'month' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}
          >Monthly View</button>
          <button
            onClick={() => setActiveView('week')}
            className={`px-5 py-1.5 rounded-lg text-sm font-semibold transition-all ${activeView === 'week' ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-500/25' : 'text-slate-400 hover:text-white'}`}
          >Weekly View</button>
        </div>
      </div>

      {/* ========== DASHBOARD VIEW ========== */}
      {activeView === 'dashboard' && (
        <div className="px-6 pb-6 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-700/50 bg-slate-900/70 p-4">
              <p className="text-[11px] font-bold tracking-widest text-slate-500 uppercase">Total Planned</p>
              <p className="mt-2 text-2xl font-bold text-white">{upcomingThreeDays.length}</p>
              <p className="text-xs text-slate-400 mt-1">Events in next 3 days</p>
            </div>
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4">
              <p className="text-[11px] font-bold tracking-widest text-rose-300 uppercase">High Priority</p>
              <p className="mt-2 text-2xl font-bold text-rose-300">{highCount}</p>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <p className="text-[11px] font-bold tracking-widest text-amber-300 uppercase">Medium Priority</p>
              <p className="mt-2 text-2xl font-bold text-amber-300">{mediumCount}</p>
            </div>
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
              <p className="text-[11px] font-bold tracking-widest text-sky-300 uppercase">Low Priority</p>
              <p className="mt-2 text-2xl font-bold text-sky-300">{lowCount}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
            <div className="xl:col-span-2 rounded-2xl border border-slate-700/50 bg-slate-900/70 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-700/50 flex items-center justify-between">
                <h3 className="text-sm font-bold tracking-wide text-white">3-Day Planning Summary</h3>
                <span className="text-xs text-slate-400">Priority colors: High, Medium, Low</span>
              </div>

              {Object.keys(groupedThreeDayEvents).length === 0 ? (
                <div className="p-6 text-center text-slate-400 text-sm">No events planned for the next 3 days.</div>
              ) : (
                <div className="divide-y divide-slate-700/40">
                  {Object.entries(groupedThreeDayEvents).map(([dateKey, dayGroup]: [string, { label: string; events: CalendarEvent[] }]) => (
                    <div key={dateKey} className="p-4">
                      <p className="text-xs font-bold tracking-widest uppercase text-indigo-300 mb-3">{dayGroup.label}</p>
                      <div className="space-y-2">
                        {dayGroup.events.map((event: CalendarEvent) => {
                          const token = getPriorityToken(event.priority);
                          const eventStart = new Date(event.startTime ?? 0);
                          const eventEnd = event.endTime ? new Date(event.endTime) : null;
                          return (
                            <div
                              key={event.id}
                              className={`rounded-xl border border-slate-700/60 border-l-[3px] px-3 py-2 ${token.card}`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${token.dot}`} />
                                  <p className="text-sm font-semibold text-white truncate">{event.title}</p>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${token.badge}`}>
                                  {event.priority || 'LOW'}
                                </span>
                              </div>
                              <p className="text-xs text-slate-400 mt-1">
                                {eventStart.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}
                                {eventEnd && ` - ${eventEnd.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}`}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-slate-700/50 bg-slate-900/70 p-4">
                <h3 className="text-sm font-bold text-white">Mini Profile</h3>
                <div className="mt-3 flex items-center gap-3">
                  <div className="w-14 h-14 rounded-full bg-indigo-600 overflow-hidden border border-indigo-400/40 flex items-center justify-center">
                    {currentUser?.profileImage ? (
                      <img src={currentUser.profileImage} alt={currentUser?.name || 'User'} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-white font-bold text-lg">{currentUser?.name?.charAt(0)?.toUpperCase() || 'U'}</span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{currentUser?.name || 'User'}</p>
                    <p className="text-xs text-slate-400 truncate">{currentUser?.email || 'No email'}</p>
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-3">Friends: {friends.length} • Pending requests: {friendRequests.length}</p>
                <label className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-indigo-300 cursor-pointer hover:text-indigo-200">
                  <input type="file" accept="image/*" className="hidden" onChange={handleProfileImageChange} />
                  Change profile photo
                </label>
              </div>

              <div className="rounded-2xl border border-slate-700/50 bg-slate-900/70 p-4">
                <h3 className="text-sm font-bold text-white">Add Friends</h3>
                <input
                  type="text"
                  value={friendSearchQuery}
                  onChange={(event) => handleFriendSearch(event.target.value)}
                  placeholder="Search by name or email"
                  className="mt-3 w-full border border-slate-700 rounded-xl px-3 py-2 text-sm text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none placeholder-slate-500"
                />
                <div className="mt-3 space-y-2 max-h-44 overflow-y-auto">
                  {isFriendSearching && <p className="text-xs text-slate-400">Searching users...</p>}
                  {!isFriendSearching && friendSearchQuery.trim() && friendSearchResults.length === 0 && (
                    <p className="text-xs text-slate-400">No users found for friend requests.</p>
                  )}
                  {!isFriendSearching && friendSearchResults.map((user) => (
                    <div key={`search-user-${user.id}`} className="rounded-xl border border-slate-700/60 bg-slate-800/70 p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm text-white font-medium truncate">{user.name}</p>
                        <p className="text-xs text-slate-400 truncate">{user.email}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendFriendRequest(user)}
                        className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white"
                      >
                        Request
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700/50 bg-slate-900/70 p-4">
                <h3 className="text-sm font-bold text-white">Friend Requests</h3>
                <div className="mt-3 space-y-2 max-h-32 overflow-y-auto">
                  {friendRequests.length === 0 ? (
                    <p className="text-xs text-slate-400">No pending friend requests.</p>
                  ) : (
                    friendRequests.map((requestUser) => (
                      <div key={`request-${requestUser.id}`} className="rounded-xl border border-slate-700/60 bg-slate-800/70 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm text-white font-medium truncate">{requestUser.name}</p>
                          <p className="text-xs text-slate-400 truncate">{requestUser.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => approveFriendRequest(requestUser.id)}
                          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white"
                        >
                          Add
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-700/50 bg-slate-900/70 p-4">
                <h3 className="text-sm font-bold text-white">Friends</h3>
                <div className="mt-3 space-y-2 max-h-36 overflow-y-auto">
                  {friends.length === 0 ? (
                    <p className="text-xs text-slate-400">No friends added yet.</p>
                  ) : (
                    friends.map((friend) => (
                      <div key={`friend-${friend.id}`} className="rounded-xl border border-slate-700/60 bg-slate-800/70 p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm text-white font-medium truncate">{friend.name}</p>
                          <p className="text-xs text-slate-400 truncate">{friend.email}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFriend(friend.id)}
                          className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-slate-200"
                        >
                          Remove
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========== WEEK VIEW ========== */}
      {activeView === 'week' && (
        <div className="px-4 pb-4 flex-grow overflow-y-auto">
          <div className="flex min-h-0">
            {/* Time labels column */}
            <div className="w-16 flex-shrink-0">
              <div className="h-[4.5rem]" />
              {timeSlots.map(hour => (
                <div key={hour} className="h-20 relative">
                  <span className="absolute -top-2.5 right-3 text-[11px] text-slate-600 font-medium whitespace-nowrap">{formatHour(hour)}</span>
                </div>
              ))}
            </div>

            {/* Day columns */}
            <div className="flex-grow grid grid-cols-7 border border-slate-700/30 rounded-2xl overflow-hidden bg-slate-900">
              {weekDays.map((day, dayIdx) => {
                const isToday = isSameDay(day, actualToday);
                const dayEvents = events.filter(evt => evt.startTime && isSameDay(new Date(evt.startTime), day));

                return (
                  <div key={dayIdx} className="flex flex-col min-w-0">
                    {/* Day header */}
                    <div className={`text-center py-3 border-b transition-colors ${isToday ? 'bg-indigo-500/[0.07] border-indigo-500/20' : 'bg-slate-900/80 border-slate-700/20'}`}>
                      <p className={`text-[10px] font-bold tracking-widest ${isToday ? 'text-indigo-400' : 'text-slate-500'}`}>{dayLabels[dayIdx]}</p>
                      <p className={`text-2xl font-bold mt-0.5 ${isToday ? 'text-white' : 'text-slate-400'}`}>{day.getDate()}</p>
                      {isToday && <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 mx-auto mt-1 shadow-sm shadow-indigo-400/50" />}
                    </div>

                    {/* Event area */}
                    <div
                      className={`relative cursor-pointer ${isToday ? 'bg-indigo-500/[0.04]' : 'bg-slate-900/40'}`}
                      style={{ height: `${timeSlots.length * 5}rem` }}
                      onClick={() => handleDayBoxClick(dayEvents, day)}
                    >
                      {timeSlots.map((_, idx) => (
                        <div key={idx} className="absolute left-0 right-0 border-t border-slate-700/30" style={{ top: `${idx * 5}rem` }} />
                      ))}

                      {dayEvents.map(evt => {
                        const start = new Date(evt.startTime ?? 0);
                        const end = new Date(evt.endTime ?? 0);
                        const startH = start.getHours() + start.getMinutes() / 60;
                        const endH = end.getHours() + end.getMinutes() / 60;
                        const topRem = (startH - timeSlots[0]) * 5;
                        const heightRem = Math.max((endH - startH) * 5, 2.5);
                        if (topRem < 0) return null;

                        const cardBg = evt.priority === 'HIGH'
                          ? 'border-l-rose-400 bg-rose-500/15'
                          : evt.priority === 'MEDIUM'
                          ? 'border-l-amber-400 bg-amber-500/15'
                          : 'border-l-sky-400 bg-sky-500/15';
                        const dot = evt.priority === 'HIGH' ? 'bg-rose-400' : evt.priority === 'MEDIUM' ? 'bg-amber-400' : 'bg-sky-400';

                        return (
                          <div
                            key={evt.id}
                            onClick={e => { e.stopPropagation(); setSelectedEvent(evt); }}
                            className={`absolute left-0.5 right-0.5 rounded-lg border-l-[3px] px-2.5 py-1.5 cursor-pointer hover:brightness-125 transition overflow-hidden z-10 backdrop-blur-sm ${cardBg}`}
                            style={{ top: `${topRem}rem`, height: `${heightRem}rem` }}
                          >
                            <div className="flex items-center gap-1.5">
                              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${dot}`} />
                              <span className="text-xs font-semibold text-white truncate">{evt.title}</span>
                            </div>
                            <p className="text-[10px] text-slate-400 mt-0.5 pl-3.5">
                              {start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========== MONTHLY VIEW ========== */}
      {activeView === 'month' && (
        <div key={`${currentYear}-${currentMonth}`} className="month-change-space px-6 pb-6 pt-2 flex-grow">
          {/* Day-of-week headers */}
          <div className="grid grid-cols-7 mb-3">
            {daysOfWeek.map((day, index) => (
              <div key={index} className="text-center text-[11px] font-bold tracking-widest text-slate-500 uppercase py-2">{day}</div>
            ))}
          </div>

          {/* Calendar grid */}
          <div className="grid grid-cols-7 border border-slate-700/40 rounded-2xl overflow-hidden bg-slate-900">
            {blankDays.map((_, index) => (
              <div key={`blank-${index}`} className="min-h-[6.5rem] bg-slate-900/80 border-b border-r border-slate-700/20 p-2.5" />
            ))}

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
                  onClick={() => handleDayBoxClick(eventsForThisDay, currentDayDate)}
                  className={`min-h-[6.5rem] p-2.5 transition-all duration-200 flex flex-col group overflow-hidden border-b border-r border-slate-700/20
                    ${isToday
                      ? 'bg-indigo-500/[0.07] ring-1 ring-inset ring-indigo-500/20'
                      : 'bg-slate-900/80 hover:bg-slate-800/60'}
                    ${hasEvents ? 'cursor-pointer' : ''}`}
                >
                  <span className={`text-sm font-semibold mb-1.5 self-end w-7 h-7 flex items-center justify-center rounded-full transition-all
                    ${isToday
                      ? 'bg-indigo-500 text-white shadow-md shadow-indigo-500/30'
                      : 'text-slate-500 group-hover:text-slate-200 group-hover:bg-slate-700/50'}`}
                  >
                    {date}
                  </span>

                  <div className="w-full flex flex-col gap-1 overflow-y-auto pointer-events-none flex-grow">
                    {!isCrowded && eventsForThisDay.map(evt => {
                      const dotColor = evt.priority === 'HIGH' ? 'bg-rose-400' : evt.priority === 'MEDIUM' ? 'bg-amber-400' : 'bg-sky-400';
                      const pillBg = evt.priority === 'HIGH' ? 'bg-rose-500/10 border-rose-500/20' : evt.priority === 'MEDIUM' ? 'bg-amber-500/10 border-amber-500/20' : 'bg-sky-500/10 border-sky-500/20';
                      return (
                        <div key={evt.id} className={`flex items-center gap-1.5 text-[11px] font-medium text-slate-200 rounded-lg px-2 py-1 truncate border ${pillBg}`}>
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${dotColor}`} />
                          <span className="truncate">{evt.title}</span>
                        </div>
                      );
                    })}

                    {isCrowded && (
                      <div className="flex flex-wrap gap-1.5 mt-0.5 px-0.5">
                        {eventsForThisDay.map(evt => {
                          const dotColor = evt.priority === 'HIGH' ? 'bg-rose-400' : evt.priority === 'MEDIUM' ? 'bg-amber-400' : 'bg-sky-400';
                          return <div key={evt.id} className={`w-2 h-2 rounded-full ${dotColor} ring-2 ring-slate-900`} />;
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* --- DAY EVENTS LIST MODAL --- */}
      {selectedDayEvents && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm px-4" onClick={() => setSelectedDayEvents(null)}>
          <div className="bg-slate-800 rounded-2xl max-w-md w-full shadow-2xl ring-1 ring-slate-700 overflow-hidden" onClick={e => e.stopPropagation()}>

            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-5 flex justify-between items-center">
              <h3 className="text-xl font-bold text-white">{selectedDayEvents.title}</h3>
              <button onClick={() => setSelectedDayEvents(null)} className="text-white/60 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
              {selectedDayEvents.events.map(evt => {
                const dotColor = evt.priority === 'HIGH' ? 'bg-rose-400 ring-rose-900' : evt.priority === 'MEDIUM' ? 'bg-amber-400 ring-amber-900' : 'bg-sky-400 ring-sky-900';
                return (
                  <div
                    key={evt.id}
                    onClick={() => handleEventClick(evt)}
                    className="flex items-center gap-4 p-4 rounded-xl hover:bg-slate-700/50 transition-colors cursor-pointer group border border-transparent hover:border-slate-600"
                  >
                    <div className={`w-3 h-3 rounded-full ring-4 flex-shrink-0 ${dotColor}`} />
                    <div className="flex-grow min-w-0">
                      <p className="text-sm font-semibold text-slate-200 group-hover:text-indigo-400 truncate">{evt.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {new Date(evt.startTime ?? 0).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                    </div>
                    <svg className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </div>
                );
              })}
            </div>

            <div className="p-4 pt-0">
              <button onClick={() => setSelectedDayEvents(null)} className="w-full py-2.5 text-sm font-semibold text-slate-400 hover:text-white bg-slate-700 hover:bg-slate-600 rounded-xl transition-colors">
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- EVENT DETAIL / DELETE MODAL --- */}
      {selectedEvent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center backdrop-blur-sm px-4" onClick={() => setSelectedEvent(null)}>
          <div className="bg-slate-800 rounded-2xl max-w-md w-full shadow-2xl ring-1 ring-slate-700 overflow-hidden" onClick={e => e.stopPropagation()}>

            <div className="bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-5 flex justify-between items-center">
              <h3 className="text-lg font-bold text-white">Event Details</h3>
              <button onClick={() => setSelectedEvent(null)} className="text-white/60 hover:text-white transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Title</p>
                <p className="text-lg font-bold text-white">{selectedEvent.title}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-1">Description</p>
                <p className="text-sm text-slate-300 bg-slate-700/50 p-3 rounded-xl border border-slate-700 leading-relaxed">{selectedEvent.description || 'No description provided.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-indigo-500/10 p-3 rounded-xl border border-indigo-500/20">
                  <p className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider mb-1">Start</p>
                  <p className="text-sm font-semibold text-slate-200">{new Date(selectedEvent.startTime ?? 0).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                </div>
                <div className="bg-slate-700/30 p-3 rounded-xl border border-slate-700">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">End</p>
                  <p className="text-sm font-semibold text-slate-200">{new Date(selectedEvent.endTime ?? 0).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Priority</span>
                <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full ${getPriorityStyle(selectedEvent.priority)}`}>
                  {selectedEvent.priority}
                </span>
              </div>
            </div>

            <div className="px-6 pb-6">
              <button onClick={executeDelete} className="w-full py-3 bg-red-500/10 hover:bg-red-600 text-red-400 hover:text-white font-semibold rounded-xl transition-all text-sm border border-red-500/20 hover:border-red-600 hover:shadow-lg hover:shadow-red-900/30">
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