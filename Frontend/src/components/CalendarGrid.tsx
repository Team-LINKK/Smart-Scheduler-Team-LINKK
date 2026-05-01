import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import RecurringEventBadge from './RecurringEventBadge';
import MeetingHistoryPanel from './MeetingHistoryPanel';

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
  status?: string; 
  eventType?: string; 
  guestEmails?: string[]; 
  mandatoryGuestEmails?: string[];
  organizer?: CalendarUser;
  _isPendingRequest?: boolean;
  _isAcceptedInvitation?: boolean;
  _isOrganizerUnconfirmed?: boolean;
  parentRecurringId?: number | string;
  proposedStartTime?: string;
  proposedEndTime?: string;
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

// --- The Smarter Theme Engine ---
const getAcceptedTint = (priority?: string) => {
  switch (priority) {
    case 'HIGH':
      return {
        cardBg: 'border-l-rose-400 bg-rose-500/5 border border-rose-500/15 border-dashed',
        dotColor: 'bg-rose-400',
        badgeBg: 'bg-rose-500/8 border-rose-500/15 text-rose-200',
        pillBg: 'bg-rose-500/5 border-rose-500/15 text-rose-200',
        textColor: 'text-white',
        secondaryTextColor: 'text-slate-300',
        tertiaryTextColor: 'text-slate-400'
      };
    case 'MEDIUM':
      return {
        cardBg: 'border-l-amber-400 bg-amber-500/5 border border-amber-500/15 border-dashed',
        dotColor: 'bg-amber-400',
        badgeBg: 'bg-amber-500/8 border-amber-500/15 text-amber-200',
        pillBg: 'bg-amber-500/5 border-amber-500/15 text-amber-200',
        textColor: 'text-white',
        secondaryTextColor: 'text-slate-300',
        tertiaryTextColor: 'text-slate-400'
      };
    default:
      return {
        cardBg: 'border-l-sky-400 bg-sky-500/5 border border-sky-500/15 border-dashed',
        dotColor: 'bg-sky-400',
        badgeBg: 'bg-sky-500/8 border-sky-500/15 text-sky-200',
        pillBg: 'bg-sky-500/5 border-sky-500/15 text-sky-200',
        textColor: 'text-white',
        secondaryTextColor: 'text-slate-300',
        tertiaryTextColor: 'text-slate-400'
      };
  }
};

const getPendingTheme = () => ({
  cardBg: 'border-l-slate-400 bg-slate-500/20 border border-slate-500/40 border-dashed opacity-80',
  dotColor: 'bg-slate-400',
  badgeBg: 'bg-slate-500/20 border-slate-500/40 text-slate-300',
  pillBg: 'bg-slate-500/20 border-slate-500/40 text-slate-300',
  textColor: 'text-slate-300',
  secondaryTextColor: 'text-slate-400',
  tertiaryTextColor: 'text-slate-500',
  ringColor: 'ring-slate-700',
  label: 'PENDING'
});

const getAcceptedPendingTheme = (priority?: string) => ({
  ...getPendingTheme(),
  ...getAcceptedTint(priority)
});

const getOrganizerUnconfirmedTheme = (priority?: string) => {
  return getAcceptedPendingTheme(priority);
};

// Returns a map of eventId -> overlap index (0,1,2...) for events that overlap each other
const getOverlapIndexMap = (dayEvents: CalendarEvent[]): Map<number | string, number> => {
  const indexMap = new Map<number | string, number>();
  const sorted = [...dayEvents].sort((a, b) =>
    new Date(a.startTime ?? 0).getTime() - new Date(b.startTime ?? 0).getTime()
  );

  for (let i = 0; i < sorted.length; i++) {
    const aStart = new Date(sorted[i].startTime ?? 0).getTime();
    const aEnd = new Date(sorted[i].endTime ?? 0).getTime();
    let overlapGroup = -1;

    for (let j = 0; j < i; j++) {
      const bStart = new Date(sorted[j].startTime ?? 0).getTime();
      const bEnd = new Date(sorted[j].endTime ?? 0).getTime();
      const overlaps = aStart < bEnd && aEnd > bStart;
      if (overlaps) {
        // Assign this event the next available index after its overlap partner
        const partnerIndex = indexMap.get(sorted[j].id) ?? 0;
        overlapGroup = partnerIndex + 1;
        break;
      }
    }
    indexMap.set(sorted[i].id, overlapGroup === -1 ? 0 : overlapGroup);
  }

  return indexMap;
};

const getEventTheme = (evt: CalendarEvent) => {
  // Organizer unconfirmed takes priority
  if (evt._isOrganizerUnconfirmed) {
    return getOrganizerUnconfirmedTheme(evt.priority);
  }

  if (evt._isAcceptedInvitation && evt.status !== 'CONFIRMED') {
    return getAcceptedPendingTheme(evt.priority);
  }

  if (evt._isPendingRequest || evt.status !== 'CONFIRMED') {
    return getPendingTheme();
  }

  switch (evt.priority) {
    case 'HIGH': return {
      cardBg: 'border-l-rose-400 bg-rose-500/15 border border-transparent',
      dotColor: 'bg-rose-400',
      badgeBg: 'bg-rose-500/15 border-rose-500/30 text-rose-300',
      pillBg: 'bg-rose-500/10 border-rose-500/20 text-rose-200',
      textColor: 'text-white',
      secondaryTextColor: 'text-slate-200',
      tertiaryTextColor: 'text-slate-300',
      ringColor: 'ring-rose-900',
      label: 'HIGH'
    };
    case 'MEDIUM': return {
      cardBg: 'border-l-amber-400 bg-amber-500/15 border border-transparent',
      dotColor: 'bg-amber-400',
      badgeBg: 'bg-amber-500/15 border-amber-500/30 text-amber-300',
      pillBg: 'bg-amber-500/10 border-amber-500/20 text-amber-200',
      textColor: 'text-white',
      secondaryTextColor: 'text-slate-200',
      tertiaryTextColor: 'text-slate-300',
      ringColor: 'ring-amber-900',
      label: 'MEDIUM'
    };
    default: return { // LOW
      cardBg: 'border-l-sky-400 bg-sky-500/15 border border-transparent',
      dotColor: 'bg-sky-400',
      badgeBg: 'bg-sky-500/15 border-sky-500/30 text-sky-300',
      pillBg: 'bg-sky-500/10 border-sky-500/20 text-sky-200',
      textColor: 'text-white',
      secondaryTextColor: 'text-slate-200',
      tertiaryTextColor: 'text-slate-300',
      ringColor: 'ring-sky-900',
      label: 'LOW'
    };
  }
};

const OVERLAP_THEMES = [
  { // index 0 - use normal priority theme (handled by getEventTheme)
    cardBg: '', dotColor: '', badgeBg: '', pillBg: '', textColor: '', secondaryTextColor: '', tertiaryTextColor: '', ringColor: '', label: ''
  },
  { // index 1 - teal/emerald
    cardBg: 'border-l-emerald-400 bg-emerald-500/15 border border-transparent',
    dotColor: 'bg-emerald-400',
    badgeBg: 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300',
    pillBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-200',
    textColor: 'text-white',
    secondaryTextColor: 'text-slate-200',
    tertiaryTextColor: 'text-slate-300',
    ringColor: 'ring-emerald-900',
    label: 'OVERLAP'
  },
  { // index 2 - violet
    cardBg: 'border-l-violet-400 bg-violet-500/15 border border-transparent',
    dotColor: 'bg-violet-400',
    badgeBg: 'bg-violet-500/15 border-violet-500/30 text-violet-300',
    pillBg: 'bg-violet-500/10 border-violet-500/20 text-violet-200',
    textColor: 'text-white',
    secondaryTextColor: 'text-slate-200',
    tertiaryTextColor: 'text-slate-300',
    ringColor: 'ring-violet-900',
    label: 'OVERLAP'
  },
  { // index 3 - orange
    cardBg: 'border-l-orange-400 bg-orange-500/15 border border-transparent',
    dotColor: 'bg-orange-400',
    badgeBg: 'bg-orange-500/15 border-orange-500/30 text-orange-300',
    pillBg: 'bg-orange-500/10 border-orange-500/20 text-orange-200',
    textColor: 'text-white',
    secondaryTextColor: 'text-slate-200',
    tertiaryTextColor: 'text-slate-300',
    ringColor: 'ring-orange-900',
    label: 'OVERLAP'
  },
];

const getEventThemeWithOverlap = (evt: CalendarEvent, overlapIndex: number) => {
  if (overlapIndex === 0) return getEventTheme(evt); // normal colour
  const theme = OVERLAP_THEMES[Math.min(overlapIndex, OVERLAP_THEMES.length - 1)];
  const baseTheme = getEventTheme(evt);
  if (evt._isAcceptedInvitation && evt.status !== 'CONFIRMED') {
    return {
      ...theme,
      ...getAcceptedTint(evt.priority),
      label: baseTheme.label
    };
  }
  return { ...theme, label: baseTheme.label }; // keep the real priority label
};

// --- The Apple-Style Living Time Line ---
const CurrentTimeLine = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(intervalId);
  }, []);

  const decimalHours = now.getHours() + now.getMinutes() / 60;
  if (decimalHours < 7 || decimalHours > 20) return null; 
  const topPositionRem = (decimalHours - 7) * 5;

  return (
    <div 
      className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
      style={{ top: `${topPositionRem}rem`, transform: 'translateY(-50%)' }}
    >
      <div className="w-2.5 h-2.5 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)] -ml-1.5" />
      <div className="flex-grow h-[2px] bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.8)]" />
    </div>
  );
};

// --- The Apple-Style Axis Time Pill ---
const CurrentTimeAxisPill = () => {
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const intervalId = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(intervalId);
  }, []);

  const decimalHours = now.getHours() + now.getMinutes() / 60;
  if (decimalHours < 7 || decimalHours > 20) return null; 
  const topPositionRem = 4.5 + (decimalHours - 7) * 5;

  return (
    <div 
      className="absolute right-2 z-30 bg-red-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-md shadow-md transform -translate-y-1/2"
      style={{ top: `${topPositionRem}rem` }}
    >
      {now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
    </div>
  );
};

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

  // --- NEW: RECURRING DELETE PROMPT STATES ---
  const [showRecurringDeletePrompt, setShowRecurringDeletePrompt] = useState(false);
  const [recurringDeleteOption, setRecurringDeleteOption] = useState('THIS_EVENT');

  const actualToday = new Date();

  const getParticipantText = (evt: CalendarEvent) => {
    const isPersonal = evt.eventType === 'PERSONAL' || (!evt.guestEmails?.length && !evt.eventType);
    if (isPersonal) return 'Personal';
    
    const guests = evt.guestEmails || [];
    
    if (evt.eventType === 'ONE_ON_ONE' || guests.length === 1) {
      const isOrganizer = String(evt.organizer?.id) === String(currentUser?.id);
      if (isOrganizer) {
        return `with ${guests[0]?.split('@')[0] || 'Guest'}`;
      } else {
        return `with ${evt.organizer?.name?.split(' ')[0] || evt.organizer?.email?.split('@')[0] || 'Organizer'}`;
      }
    }
    
    if (guests.length > 1 || evt.eventType === 'GROUP') {
      return `${guests.length + 1} Attendees`;
    }

    return '';
  };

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

  const handleDayBoxClick = (eventsForThisDay: CalendarEvent[], dayDate: Date) => {
    if (eventsForThisDay.length > 0) {
      setSelectedDayEvents({
        title: `${dayDate.toLocaleString('default', {month:'long'})} ${dayDate.getDate()}`,
        events: eventsForThisDay
      });
    }
  };

  const handleEventClick = (eventTarget: CalendarEvent) => {
    setSelectedDayEvents(null); 
    setSelectedEvent(eventTarget); 
  };

  // --- NEW: THE SMART DELETE HANDLER ---
  const handleDeleteClick = () => {
    if (selectedEvent?.parentRecurringId) {
      setRecurringDeleteOption('THIS_EVENT'); // Reset to default
      setShowRecurringDeletePrompt(true);     // Open the intercept modal!
    } else {
      executeDelete();                        // Standard one-off delete
    }
  };

  // STANDARD DELETE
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

  // RECURRING DELETE
  const executeRecurringDelete = async () => {
    if (!selectedEvent || !selectedEvent.parentRecurringId) return;
    const seriesId = selectedEvent.parentRecurringId;
    const start = new Date(selectedEvent.startTime ?? 0);
    
    // Safely format date manually to prevent timezone jumps
    const occurrenceDateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;

    let url = '';
    if (recurringDeleteOption === 'THIS_EVENT') {
      url = `http://localhost:8080/api/recurring/${seriesId}/skip?date=${occurrenceDateStr}`;
    } else if (recurringDeleteOption === 'THIS_AND_FOLLOWING') {
      url = `http://localhost:8080/api/recurring/${seriesId}/cancel-from?fromDate=${occurrenceDateStr}`;
    } else if (recurringDeleteOption === 'ALL_EVENTS') {
      url = `http://localhost:8080/api/recurring/${seriesId}/cancel-all`;
    }

    try {
      const response = await fetch(url, { method: 'DELETE' });
      if (response.ok) {
        setShowRecurringDeletePrompt(false);
        setSelectedEvent(null);
        if (onEventDeleted) onEventDeleted();
      } else {
        alert("Failed to delete recurring event.");
      }
    } catch (error) {
      console.error("Error deleting recurring event:", error);
      alert("Error connecting. Check Spring Boot.");
    }
  };

  const dashboardHeaderText = `Next 3 Days • ${todayStart.toLocaleDateString('default', { month: 'short', day: 'numeric' })} - ${threeDayEnd.toLocaleDateString('default', { month: 'short', day: 'numeric' })}`;
  const isDashboardView = activeView === 'dashboard';

  return (
    <div className="flex flex-col flex-grow relative bg-slate-950 text-white">

      {/* HEADER */}
      <div className="px-6 pt-5 pb-4 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setDisplayDate(new Date())}
            disabled={isDashboardView}
            className={`rounded-xl border border-slate-700/50 mr-2 ${isDashboardView ? 'cursor-not-allowed opacity-40' : 'text-slate-300 hover:text-white hover:bg-slate-800'}`}
          >
            Today
          </Button>

          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handlePrev}
            disabled={isDashboardView}
            className={`rounded-xl border border-slate-700/50 ${isDashboardView ? 'cursor-not-allowed opacity-40' : 'text-slate-400 hover:scale-105 hover:text-white active:scale-95'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
          </Button>
          <h2 className="text-lg font-bold text-white select-none px-3 mx-3 min-w-[230px] text-center tracking-tight">{activeView === 'dashboard' ? dashboardHeaderText : headerText}</h2>
          <Button
            type="button"
            size="icon"
            variant="ghost"
            onClick={handleNext}
            disabled={isDashboardView}
            className={`rounded-xl border border-slate-700/50 ${isDashboardView ? 'cursor-not-allowed opacity-40' : 'text-slate-400 hover:scale-105 hover:text-white active:scale-95'}`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
          </Button>
        </div>
        <div className="flex bg-slate-800/60 rounded-xl p-1 gap-1 border border-slate-700/40">
          <Button
            type="button"
            size="sm"
            variant={activeView === 'dashboard' ? 'solid' : 'ghost'}
            onClick={() => setActiveView('dashboard')}
            className={`text-sm font-semibold ${activeView === 'dashboard' ? '' : 'text-slate-400 hover:text-white'}`}
          >
            Dashboard
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeView === 'month' ? 'solid' : 'ghost'}
            onClick={() => setActiveView('month')}
            className={`text-sm font-semibold ${activeView === 'month' ? '' : 'text-slate-400 hover:text-white'}`}
          >
            Monthly View
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeView === 'week' ? 'solid' : 'ghost'}
            onClick={() => setActiveView('week')}
            className={`text-sm font-semibold ${activeView === 'week' ? '' : 'text-slate-400 hover:text-white'}`}
          >
            Weekly View
          </Button>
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
                          const theme = getEventTheme(event);
                          const eventStart = new Date(event.startTime ?? 0);
                          const eventEnd = event.endTime ? new Date(event.endTime) : null;
                          return (
                            <div
                              key={event.id}
                              className={`rounded-xl border-l-[3px] px-3 py-2 ${theme.cardBg}`}
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${theme.dotColor}`} />
                                  <p className={`text-sm font-semibold truncate ${theme.textColor}`}>{event.title}</p>
                                </div>
                                <span className={`text-[10px] font-bold px-2 py-1 rounded-full border ${theme.badgeBg}`}>
                                  {theme.label}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 mt-1 font-medium">{getParticipantText(event)}</p>
                              <p className="text-[10px] text-slate-500 mt-0.5">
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
            </div>
          </div>
        </div>
      )}

      {/* ========== WEEK VIEW ========== */}
      {activeView === 'week' && (
        <div className="px-4 pb-4 flex-grow overflow-y-auto">
          <div className="flex min-h-0">
            {/* Time labels column WITH AXIS PILL */}
            <div className="w-16 flex-shrink-0 relative">
              <div className="h-[4.5rem]" />
              {timeSlots.map(hour => (
                <div key={hour} className="h-20 relative">
                  <span className="absolute -top-2.5 right-3 text-[11px] text-slate-600 font-medium whitespace-nowrap">{formatHour(hour)}</span>
                </div>
              ))}
              <CurrentTimeAxisPill />
            </div>

            {/* Day columns */}
            <div className="flex-grow grid grid-cols-7 border border-slate-700/30 rounded-2xl overflow-hidden bg-slate-900">
              {weekDays.map((day, dayIdx) => {
                const isToday = isSameDay(day, actualToday);
                const dayEvents = events.filter(evt => evt.startTime && isSameDay(new Date(evt.startTime), day));
                const proposedDayEvents = events.filter(evt => evt.proposedStartTime && isSameDay(new Date(evt.proposedStartTime), day));

                return (
                  <div key={dayIdx} className="flex flex-col min-w-0">
                    {/* Day header */}
                    <div className={`text-center py-3 border-b transition-colors flex flex-col items-center ${isToday ? 'bg-red-500/[0.04] border-red-500/20' : 'bg-slate-900/80 border-slate-700/20'}`}>
                      <p className={`text-[10px] font-bold tracking-widest ${isToday ? 'text-red-400' : 'text-slate-500'}`}>{dayLabels[dayIdx]}</p>
                      
                      <div className={`mt-1 w-9 h-9 flex items-center justify-center rounded-full ${isToday ? 'bg-red-500 text-white shadow-lg shadow-red-500/40' : 'text-slate-400'}`}>
                        <p className="text-xl font-bold">{day.getDate()}</p>
                      </div>
                    </div>

                    {/* Event area */}
                    <div
                      className={`relative cursor-pointer ${isToday ? 'bg-red-500/[0.02]' : 'bg-slate-900/40'}`}
                      style={{ height: `${timeSlots.length * 5}rem` }}
                      onClick={() => handleDayBoxClick(dayEvents, day)}
                    >
                      {timeSlots.map((_, idx) => (
                        <div key={idx} className="absolute left-0 right-0 border-t border-slate-700/30" style={{ top: `${idx * 5}rem` }} />
                      ))}

                      {isToday && <CurrentTimeLine />}

                      {(() => {
                        const overlapMap = getOverlapIndexMap(dayEvents);
                        return dayEvents.map(evt => {
                          const start = new Date(evt.startTime ?? 0);
                          const end = new Date(evt.endTime ?? 0);
                          const startH = start.getHours() + start.getMinutes() / 60;
                          const endH = end.getHours() + end.getMinutes() / 60;
                          const topRem = (startH - timeSlots[0]) * 5;
                          const heightRem = Math.max((endH - startH) * 5, 2.5);
                          if (topRem < 0) return null;

                          const theme = getEventThemeWithOverlap(evt, overlapMap.get(evt.id) ?? 0);

                          return (
                            <div
                              key={evt.id}
                              onClick={e => { e.stopPropagation(); setSelectedEvent(evt); }}
                              className={`absolute rounded-lg border-l-[3px] px-2.5 py-1.5 cursor-pointer hover:opacity-100 transition overflow-hidden z-10 ${theme.cardBg}`}
                              style={{
                                top: `${topRem}rem`,
                                height: `${heightRem}rem`,
                                left: `${(overlapMap.get(evt.id) ?? 0) * 50}%`,
                                right: `${100 - ((overlapMap.get(evt.id) ?? 0) * 50) - 50}%`,
                                minWidth: '45%',
                                zIndex: 10 + (overlapMap.get(evt.id) ?? 0)
                              }}
                            >
                              <div className="flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full flex-shrink-0 ${theme.dotColor}`} />
                                <span className={`text-xs font-semibold truncate ${theme.textColor}`}>{evt.title}</span>
                              </div>
                              <p className={`text-[10px] mt-0.5 truncate ${theme.secondaryTextColor}`}>
                                {getParticipantText(evt)}
                              </p>
                              <p className={`text-[10px] pl-3.5 ${theme.tertiaryTextColor}`}>
                                {start.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true })}
                              </p>
                            </div>
                          );
                        });
                      })()}
                      {/* Ghost blocks for proposed times */}
                      {/* Ghost blocks for proposed times */}
                      {proposedDayEvents.map(evt => {
                        const start = new Date(evt.proposedStartTime ?? 0);
                        const end = new Date(evt.proposedEndTime ?? 0);
                        const startH = start.getHours() + start.getMinutes() / 60;
                        const endH = end.getHours() + end.getMinutes() / 60;
                        const topRem = (startH - timeSlots[0]) * 5;
                        const heightRem = Math.max((endH - startH) * 5, 2.5);
                        if (topRem < 0) return null;

                        const theme = getEventTheme(evt);
                        const occurrenceDateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;

                        return (
                          <div
                            key={`proposed-${evt.id}`}
                            onClick={e => { e.stopPropagation(); setSelectedEvent(evt); }}
                            className="absolute left-0.5 right-0.5 rounded-lg border-l-[3px] border-l-purple-400 border border-purple-500/40 border-dashed px-2.5 py-1.5 cursor-pointer overflow-hidden z-10 bg-purple-500/10"
                            style={{ top: `${topRem}rem`, height: `${heightRem}rem` }}
                          >
                            <div className="flex items-center gap-1.5 pr-6">
                              <span className={`w-2 h-2 rounded-full flex-shrink-0 ${theme.dotColor}`} />
                              <span className={`text-xs font-semibold truncate ${theme.textColor}`}>{evt.title}</span>
                            </div>

                            {evt.parentRecurringId && (
                              <div className="absolute top-1.5 right-1.5 z-20">
                                <RecurringEventBadge
                                  seriesId={evt.parentRecurringId}
                                  occurrenceDate={occurrenceDateStr}
                                  onActionComplete={() => { if (onEventDeleted) onEventDeleted(); }}
                                />
                              </div>
                            )}

                            <p className={`text-[10px] mt-0.5 truncate ${theme.secondaryTextColor}`}>
                              {getParticipantText(evt)}
                            </p>
                            <p className={`text-[10px] pl-3.5 ${theme.tertiaryTextColor}`}>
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
                      ? 'bg-red-500/[0.04] ring-1 ring-inset ring-red-500/30'
                      : 'bg-slate-900/80 hover:bg-slate-800/60'}
                    ${hasEvents ? 'cursor-pointer' : ''}`}
                >
                  <span className={`text-sm font-semibold mb-1.5 self-end w-7 h-7 flex items-center justify-center rounded-full transition-all
                    ${isToday
                      ? 'bg-red-500 text-white shadow-md shadow-red-500/40'
                      : 'text-slate-500 group-hover:text-slate-200 group-hover:bg-slate-700/50'}`}
                  >
                    {date}
                  </span>

                  <div className="w-full flex flex-col gap-1 overflow-y-auto pointer-events-none flex-grow">
                    {!isCrowded && eventsForThisDay.map(evt => {
                      const theme = getEventTheme(evt);
                      const occurrenceDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(date).padStart(2, '0')}`;
                      
                      return (
                        <div key={evt.id} className={`relative flex items-center gap-1.5 text-[11px] font-medium rounded-lg px-2 py-1 truncate border ${theme.pillBg} ${theme.textColor}`}>
                          <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${theme.dotColor}`} />
                          <span className="truncate pr-4">{evt.title}</span>
                          
                          {evt.parentRecurringId && (
                            <div className="absolute right-1 top-1/2 -translate-y-1/2 z-20">
                              <RecurringEventBadge
                                seriesId={evt.parentRecurringId}
                                occurrenceDate={occurrenceDateStr}
                                onActionComplete={() => { if (onEventDeleted) onEventDeleted(); }}
                              />
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {isCrowded && (
                      <div className="flex flex-wrap gap-1.5 mt-0.5 px-0.5">
                        {eventsForThisDay.map(evt => {
                          const theme = getEventTheme(evt);
                          return <div key={evt.id} className={`w-2 h-2 rounded-full ring-2 ring-slate-900 ${theme.dotColor}`} />;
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
              <Button type="button" size="icon" variant="ghost" onClick={() => setSelectedDayEvents(null)} className="text-white/80 hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </Button>
            </div>

            <div className="p-4 space-y-2 max-h-[50vh] overflow-y-auto">
              {selectedDayEvents.events.map(evt => {
                const theme = getEventTheme(evt);
                const start = new Date(evt.startTime ?? 0);
                const occurrenceDateStr = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-${String(start.getDate()).padStart(2, '0')}`;

                return (
                  <div
                    key={evt.id}
                    onClick={() => handleEventClick(evt)}
                    className="flex items-center gap-4 p-4 rounded-xl hover:bg-slate-700/50 transition-colors cursor-pointer group border border-transparent hover:border-slate-600"
                  >
                    <div className={`w-3 h-3 rounded-full ring-4 flex-shrink-0 ${theme.dotColor} ${theme.ringColor}`} />
                    <div className="flex-grow min-w-0 pr-6 relative">
                      <p className={`text-sm font-semibold group-hover:text-indigo-400 truncate ${theme.textColor}`}>{evt.title}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </p>
                      
                      {evt.parentRecurringId && (
                        <div className="absolute right-0 top-0">
                          <RecurringEventBadge
                            seriesId={evt.parentRecurringId}
                            occurrenceDate={occurrenceDateStr}
                            onActionComplete={() => { setSelectedDayEvents(null); if (onEventDeleted) onEventDeleted(); }}
                          />
                        </div>
                      )}
                    </div>
                    <svg className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 flex-shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  </div>
                );
              })}
            </div>

            <div className="p-4 pt-0">
              <Button type="button" className="w-full text-sm font-semibold" onClick={() => setSelectedDayEvents(null)}>
                Close
              </Button>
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
              <Button type="button" size="icon" variant="ghost" onClick={() => setSelectedEvent(null)} className="text-white/80 hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </Button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Title</p>
                  {selectedEvent.parentRecurringId && (
                     <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1">
                       <span className="text-lg leading-none">🔁</span> Recurring Series
                     </span>
                  )}
                </div>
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

              <div className="bg-slate-900/50 border border-slate-700/80 p-4 rounded-xl mt-3">
                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-3">Attendees</p>
                <div className="space-y-2">
                  
                  <div className="flex items-center justify-between pb-2 border-b border-slate-700/50">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-6 h-6 shrink-0 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center text-[10px] font-bold border border-indigo-500/30">
                        {selectedEvent.organizer?.name?.charAt(0).toUpperCase() || 'O'}
                      </div>
                      <span className="text-sm text-slate-200 truncate">{selectedEvent.organizer?.name || selectedEvent.organizer?.email || 'Unknown Organizer'}</span>
                    </div>
                    <span className="text-[9px] uppercase tracking-wider font-bold bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20 ml-2">Organizer</span>
                  </div>

                  {selectedEvent.guestEmails?.map((email) => {
                    const isMandatory = selectedEvent.mandatoryGuestEmails?.includes(email);
                    return (
                      <div key={email} className="flex items-center justify-between py-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="w-6 h-6 shrink-0 rounded-full bg-slate-700 text-slate-300 flex items-center justify-center text-[10px] font-bold">
                            {email.charAt(0).toUpperCase()}
                          </div>
                          <span className="text-sm text-slate-300 truncate">{email}</span>
                        </div>
                        {isMandatory ? (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded border border-amber-500/20 flex items-center gap-1 ml-2">⭐ Priority</span>
                        ) : (
                          <span className="text-[9px] uppercase tracking-wider font-bold bg-slate-800 text-slate-500 px-2 py-0.5 rounded border border-slate-700 ml-2">Guest</span>
                        )}
                      </div>
                    );
                  })}

                  {(!selectedEvent.guestEmails || selectedEvent.guestEmails.length === 0) && (
                    <p className="text-xs text-slate-500 italic pl-1 pt-1">No guests invited (Personal Block).</p>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Status / Priority</span>
                <span className={`px-2.5 py-0.5 text-[11px] font-bold rounded-full ${getEventTheme(selectedEvent).badgeBg}`}>
                  {getEventTheme(selectedEvent).label}
                </span>
              </div>

              <MeetingHistoryPanel eventId={selectedEvent.id} />
            </div>

            {String(selectedEvent.organizer?.id) === String(currentUser?.id) && (
              <div className="px-6 pb-6">
                <Button type="button" variant="solid" size="lg" className="w-full text-sm font-semibold" onClick={executeDelete}>
                  Delete Event
                </Button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* --- NEW: RECURRING DELETE OPTIONS MODAL --- */}
      {showRecurringDeletePrompt && (
        <div className="fixed inset-0 bg-black/60 z-[60] flex items-center justify-center backdrop-blur-sm px-4" onClick={() => setShowRecurringDeletePrompt(false)}>
          <div className="bg-slate-800 rounded-2xl max-w-sm w-full shadow-2xl ring-1 ring-slate-700 overflow-hidden animate-[fadeIn_0.2s_ease-out]" onClick={e => e.stopPropagation()}>
            <div className="p-6">
              <h3 className="text-lg font-bold text-white mb-4">Delete recurring event</h3>
              <div className="space-y-4">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="radio" 
                    name="deleteOption" 
                    value="THIS_EVENT" 
                    checked={recurringDeleteOption === 'THIS_EVENT'} 
                    onChange={() => setRecurringDeleteOption('THIS_EVENT')} 
                    className="w-4 h-4 text-indigo-600 bg-slate-900 border-slate-600 focus:ring-indigo-500 cursor-pointer" 
                  />
                  <span className="text-sm text-slate-300">This event</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="radio" 
                    name="deleteOption" 
                    value="THIS_AND_FOLLOWING" 
                    checked={recurringDeleteOption === 'THIS_AND_FOLLOWING'} 
                    onChange={() => setRecurringDeleteOption('THIS_AND_FOLLOWING')} 
                    className="w-4 h-4 text-indigo-600 bg-slate-900 border-slate-600 focus:ring-indigo-500 cursor-pointer" 
                  />
                  <span className="text-sm text-slate-300">This and following events</span>
                </label>
                <label className="flex items-center gap-3 cursor-pointer">
                  <input 
                    type="radio" 
                    name="deleteOption" 
                    value="ALL_EVENTS" 
                    checked={recurringDeleteOption === 'ALL_EVENTS'} 
                    onChange={() => setRecurringDeleteOption('ALL_EVENTS')} 
                    className="w-4 h-4 text-indigo-600 bg-slate-900 border-slate-600 focus:ring-indigo-500 cursor-pointer" 
                  />
                  <span className="text-sm text-slate-300">All events</span>
                </label>
              </div>
            </div>
            <div className="px-6 pb-6 flex justify-end gap-3">
              <Button type="button" variant="ghost" onClick={() => setShowRecurringDeletePrompt(false)} className="text-sm">Cancel</Button>
              <Button type="button" variant="solid" onClick={executeRecurringDelete} className="text-sm bg-red-600 hover:bg-red-500 border-none text-white">Delete</Button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default CalendarGrid;