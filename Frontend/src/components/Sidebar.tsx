import React, { useEffect, useState } from 'react';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { Button } from '@/components/ui/button';

interface SidebarUser {
  id: number | string;
  name: string;
  email: string;
}

interface MeetingPayload {
  eventType: string;
  title: string;
  description: string;
  startTime: string;
  endTime: string;
  priority: string;
  status: string;
  organizer: { id: number | string };
  guestEmails: string[];
  mandatoryGuestEmails: string[];
  isPrioritized: boolean;
  _conflictTitle?: string;
  _conflictPriority?: string;
  _newPriority?: string;
}

interface AutoAdjustSummary {
  bestSlot?: { startTime: string; endTime: string };
  alternatives: Array<{ startTime: string; endTime: string }>;
  impactedAttendees: Array<{ userId: number | string; conflictEventId: number | string; name: string; conflictEventTitle: string }>;
}

interface SidebarProps {
  currentUser?: SidebarUser | null;
  isSidebarOpen: boolean;
  setIsSidebarOpen: (isOpen: boolean) => void;
  onEventSaved?: () => void;
  requestedUser?: SidebarUser | null;
  onRequestHandled?: () => void;
}

function Sidebar({ currentUser, isSidebarOpen, setIsSidebarOpen, onEventSaved, requestedUser, onRequestHandled }: SidebarProps) {
  const [eventTitle, setEventTitle] = useState('');
  const [eventDescription, setEventDescription] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [fromTime, setFromTime] = useState('');
  const [toDate, setToDate] = useState('');
  const [toTime, setToTime] = useState('');
  const [eventPriority, setEventPriority] = useState('No priority');

  const [meetingType, setMeetingType] = useState('PERSONAL'); 
  const [guestEmail, setGuestEmail] = useState('');
  const [guests, setGuests] = useState<string[]>([]);

  const [isPrioritizationEnabled, setIsPrioritizationEnabled] = useState(false);
  const [mandatoryGuestEmail, setMandatoryGuestEmail] = useState('');
  const [mandatoryGuests, setMandatoryGuests] = useState<string[]>([]);

  // --- NEW: GOOGLE CALENDAR STYLE RECURRENCE STATES ---
  const [repeatOption, setRepeatOption] = useState('NONE');
  const [customRecurrenceType, setCustomRecurrenceType] = useState('WEEKLY');
  const [customEnds, setCustomEnds] = useState('NEVER');
  const [customEndDate, setCustomEndDate] = useState('');
  const [customOccurrences, setCustomOccurrences] = useState(13);

  const [conflictError, setConflictError] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState<MeetingPayload | null>(null);
  const [pendingAutoAdjustMeeting, setPendingAutoAdjustMeeting] = useState<MeetingPayload | null>(null);
  const [isAutoAdjusting, setIsAutoAdjusting] = useState(false);
  const [autoAdjustSummary, setAutoAdjustSummary] = useState<AutoAdjustSummary | null>(null);

  const parseApiResponse = async (response: Response): Promise<{ data: any; message: string | null }> => {
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      const data = await response.json();
      return { data, message: data?.error || data?.message || null };
    }
    const text = await response.text();
    return { data: null, message: text || null };
  };

  const formatSlotLabel = (startValue?: string, endValue?: string) => {
    if (!startValue || !endValue) return 'Unavailable time format';
    const startDate = new Date(startValue);
    const endDate = new Date(endValue);
    const validStart = !Number.isNaN(startDate.getTime());
    const validEnd = !Number.isNaN(endDate.getTime());
    if (!validStart || !validEnd) return 'Unavailable time format';
    return `${startDate.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} - ${endDate.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}`;
  };

  const formatDateToInput = (dateValue: Date) => {
    const year = dateValue.getFullYear();
    const month = String(dateValue.getMonth() + 1).padStart(2, '0');
    const day = String(dateValue.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const formatTimeToInput = (dateValue: Date) => {
    const hours = String(dateValue.getHours()).padStart(2, '0');
    const minutes = String(dateValue.getMinutes()).padStart(2, '0');
    return `${hours}:${minutes}`;
  };

  const getDefaultTimeWindow = () => {
    const now = new Date();
    const startTime = new Date(now);

    if (startTime.getMinutes() !== 0 || startTime.getSeconds() !== 0 || startTime.getMilliseconds() !== 0) {
      startTime.setHours(startTime.getHours() + 1, 0, 0, 0);
    } else {
      startTime.setMinutes(0, 0, 0);
    }

    const endTime = new Date(startTime);
    endTime.setHours(endTime.getHours() + 2);

    return { startTime, endTime };
  };

  const applyDefaultEventWindow = () => {
    const { startTime, endTime } = getDefaultTimeWindow();
    setFromDate(formatDateToInput(startTime));
    setFromTime(formatTimeToInput(startTime));
    setToDate(formatDateToInput(endTime));
    setToTime(formatTimeToInput(endTime));
  };

  const parseInputDate = (value: string) => {
    if (!value) return null;
    const parsed = new Date(`${value}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  };

  // Get the current day of the week for the dropdown label (e.g. "Weekly on Thursday")
  const currentDayOfWeek = parseInputDate(fromDate)?.toLocaleDateString('en-US', { weekday: 'long' }) || 'Day';
  const currentDayOfMonth = parseInputDate(fromDate)?.getDate() ?? null;

  useEffect(() => {
    if (!requestedUser) return;
    setMeetingType('ONE_ON_ONE');
    setGuests([requestedUser.email]);
    setEventTitle(`Appointment request with ${requestedUser.name}`);
    setEventDescription('Appointment request');
  }, [requestedUser]);

  useEffect(() => {
    if (!isSidebarOpen) return;
    applyDefaultEventWindow();
  }, [isSidebarOpen]);

  const handleCloseSidebar = () => {
    setIsSidebarOpen(false);
    if (onRequestHandled) onRequestHandled();
  };

  const handleAddGuest = (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    if (meetingType === 'ONE_ON_ONE' && guests.length >= 1) return;
    if (guestEmail && !guests.includes(guestEmail) && !mandatoryGuests.includes(guestEmail)) {
      setGuests([...guests, guestEmail]);
      setGuestEmail('');
    }
  };

  const handleRemoveGuest = (emailToRemove: string) => {
    setGuests(guests.filter(email => email !== emailToRemove));
  };

  const handleAddMandatoryGuest = (e: React.FormEvent | React.KeyboardEvent) => {
    e.preventDefault();
    if (mandatoryGuestEmail && !mandatoryGuests.includes(mandatoryGuestEmail) && !guests.includes(mandatoryGuestEmail)) {
      setMandatoryGuests([...mandatoryGuests, mandatoryGuestEmail]);
      setMandatoryGuestEmail('');
    }
  };

  const handleRemoveMandatoryGuest = (emailToRemove: string) => {
    setMandatoryGuests(mandatoryGuests.filter(email => email !== emailToRemove));
  };

  const resetForm = () => {
    setEventTitle('');
    setEventDescription('');
    applyDefaultEventWindow();
    setEventPriority('No priority');
    setMeetingType('PERSONAL');
    setGuestEmail('');
    setGuests([]);
    setIsPrioritizationEnabled(false);
    setMandatoryGuestEmail('');
    setMandatoryGuests([]);
    
    // Reset recurrence defaults
    setRepeatOption('NONE');
    setCustomRecurrenceType('WEEKLY');
    setCustomEnds('NEVER');
    setCustomEndDate('');
    setCustomOccurrences(13);

    setPendingAutoAdjustMeeting(null);
    setAutoAdjustSummary(null);
    if (onRequestHandled) onRequestHandled();
  };

  const handleConfirmReplace = async () => {
    if (!confirmReplace) return;
    setConfirmReplace(null);

    try {
      const replaceResponse = await fetch('http://localhost:8080/meetings/schedule/confirm-replace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(confirmReplace)
      });
      const { data: replaceData, message } = await parseApiResponse(replaceResponse);
      if (replaceResponse.ok && replaceData?.action === "REPLACED") {
        resetForm();
        if (onEventSaved) onEventSaved();
      } else {
        setConflictError(message || "Replacement failed.");
      }
    } catch (error) {
      console.error("Fetch error:", error);
      setConflictError(error instanceof Error && error.message ? error.message : "Could not connect. Is Spring Boot running?");
    }
  };

  const handleAutoAdjustAndSchedule = async () => {
    if (!pendingAutoAdjustMeeting) {
      setConflictError('No meeting is available for auto-adjust.');
      return;
    }
    setIsAutoAdjusting(true);
    try {
      const optionsResponse = await fetch('http://localhost:8080/meetings/auto-adjust?lookAheadDays=7&maxAlternatives=5', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(pendingAutoAdjustMeeting)
      });
      const { data: optionsData, message: optionsMessage } = await parseApiResponse(optionsResponse);

      if (!optionsResponse.ok || optionsData?.action !== 'FOUND' || !optionsData?.bestSlot) {
        setConflictError(optionsMessage || optionsData?.message || 'No shared reschedule slot found.');
        return;
      }

      const adjustedMeeting = {
        ...pendingAutoAdjustMeeting,
        startTime: optionsData.bestSlot.startTime,
        endTime: optionsData.bestSlot.endTime,
      };

      const scheduleResponse = await fetch('http://localhost:8080/meetings/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(adjustedMeeting)
      });
      const { data: scheduleData, message: scheduleMessage } = await parseApiResponse(scheduleResponse);

      if (!scheduleResponse.ok || scheduleData?.action !== 'SAVED') {
        setConflictError(scheduleMessage || scheduleData?.message || 'Auto-adjust found a slot but could not save event.');
        return;
      }

      setConflictError(null);
      setPendingAutoAdjustMeeting(null);
      setAutoAdjustSummary({
        bestSlot: optionsData.bestSlot,
        alternatives: optionsData.alternatives || [],
        impactedAttendees: optionsData.impactedAttendees || [],
      });

      if (onEventSaved) onEventSaved();
    } catch (error) {
      console.error('Auto-adjust workflow failed:', error);
      setConflictError('Auto-adjust failed. Check backend connection and try again.');
    } finally {
      setIsAutoAdjusting(false);
    }
  };

  const handleSaveEvent = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!currentUser?.id) {
      setConflictError('User session is missing. Please sign in again.');
      return;
    }

    const startDateTime = new Date(`${fromDate}T${fromTime}:00`);
    const endDateTime = new Date(`${toDate}T${toTime}:00`);

    if (endDateTime <= startDateTime) {
      setConflictError("Whoops! The meeting's End Time must be after its Start Time.");
      return;
    }

    let mappedPriority = "LOW";
    if (eventPriority === "High priority") mappedPriority = "HIGH";
    if (eventPriority === "Mid priority") mappedPriority = "MEDIUM";

    // ─────────────────────────────────────────────────────────────────────────────
    // BRANCH A: SAVING A RECURRING SERIES
    // ─────────────────────────────────────────────────────────────────────────────
    if (repeatOption !== 'NONE') {
      let durationMins = Math.round((endDateTime.getTime() - startDateTime.getTime()) / 60000);
      if (durationMins <= 0) durationMins = 60; // Fallback

      let finalRecurrenceType = repeatOption;
      let finalEndDate = null;
      let finalMaxOcc = 52; // Default 1 year

      if (repeatOption === 'CUSTOM') {
        finalRecurrenceType = customRecurrenceType;
        if (customEnds === 'ON_DATE') finalEndDate = customEndDate;
        if (customEnds === 'AFTER_OCCURRENCES') finalMaxOcc = customOccurrences;
        if (customEnds === 'NEVER') finalMaxOcc = 52;
      }

      const guestEmailsString = guests.length > 0 ? guests.join(',') : null;
      const mandatoryEmailsString = isPrioritizationEnabled && mandatoryGuests.length > 0 ? mandatoryGuests.join(',') : null;

      const recurringPayload = {
        organiserId: currentUser.id,
        title: eventTitle,
        description: eventDescription,
        startTime: fromTime,
        durationMinutes: durationMins,
        recurrenceType: finalRecurrenceType,
        seriesStartDate: fromDate,
        seriesEndDate: finalEndDate,
        maxOccurrences: finalMaxOcc,
        guestEmails: guestEmailsString,
        mandatoryEmails: mandatoryEmailsString
      };

      try {
        const response = await fetch('http://localhost:8080/api/recurring/create', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(recurringPayload)
        });

        if (response.ok) {
          resetForm();
          if (onEventSaved) onEventSaved();
          return;
        }
        
        const errText = await response.text();
        setConflictError(errText || "Failed to create recurring series.");
      } catch (error) {
        setConflictError("Could not connect. Is Spring Boot running?");
      }
      return; 
    }

    // ─────────────────────────────────────────────────────────────────────────────
    // BRANCH B: SAVING A STANDARD MEETING
    // ─────────────────────────────────────────────────────────────────────────────
    if (meetingType === 'GROUP' && isPrioritizationEnabled && mandatoryGuests.length === 0) {
      setConflictError('Please add at least one priority member before saving a prioritized group meeting.');
      return;
    }

    // For ONE_ON_ONE meetings, all invitees should be marked as mandatory
    let finalMandatoryGuests = isPrioritizationEnabled ? mandatoryGuests : [];
    if (meetingType === 'ONE_ON_ONE') {
      finalMandatoryGuests = guests; // All guests are mandatory for ONE_ON_ONE
    }

    const newMeeting = {
      eventType: meetingType,
      title: eventTitle,
      description: eventDescription,
      startTime: `${fromDate}T${fromTime}:00`,
      endTime: `${toDate}T${toTime}:00`,
      priority: mappedPriority,
      status: "CONFIRMED", 
      organizer: { id: currentUser.id },
      guestEmails: guests,
      mandatoryGuestEmails: finalMandatoryGuests,
      isPrioritized: isPrioritizationEnabled || meetingType === 'ONE_ON_ONE'
    };

    try {
      const response = await fetch('http://localhost:8080/meetings/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newMeeting)
      });

      const { data, message } = await parseApiResponse(response);

      if (response.ok && data?.action === "SAVED") {
        setPendingAutoAdjustMeeting(null);
        resetForm();
        if (onEventSaved) onEventSaved();
        return;
      }

      if (data?.action === "CONFIRM_REPLACE") {
        setPendingAutoAdjustMeeting(newMeeting);
        setConfirmReplace({
          ...newMeeting,
          _conflictTitle: data.conflictingEventTitle,
          _conflictPriority: data.conflictingEventPriority,
          _newPriority: data.newEventPriority,
        });
        return;
      }

      if (data?.action === "REJECT") {
        setPendingAutoAdjustMeeting(newMeeting);
        setConflictError(
          data.message ||
          `Cannot schedule this event because "${data.conflictingEventTitle}" has equal or higher priority.`
        );
        return;
      }

      setConflictError(message || `Request failed (${response.status})`);
    } catch (error) {
      console.error("Fetch error:", error);
      setConflictError("Could not connect. Is Spring Boot running?");
    }
  };

  const handleMeetingTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newType = e.target.value;
    setMeetingType(newType);
    if (newType === 'ONE_ON_ONE' && guests.length > 1) {
      setGuests([guests[0]]);
    }
    if (newType !== 'GROUP') {
      setIsPrioritizationEnabled(false);
      setMandatoryGuests([]);
    }
  };

  return (
    <>
      {isSidebarOpen && (
        <div
          className="absolute inset-0 bg-black/50 z-10 transition-opacity backdrop-blur-sm"
          onClick={handleCloseSidebar}
        ></div>
      )}

      <form
        onSubmit={handleSaveEvent}
        className={`absolute top-0 right-0 h-full w-96 bg-slate-800 border-l border-slate-700 shadow-2xl z-20 transform transition-transform duration-300 ease-in-out flex flex-col ${
          isSidebarOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="p-6 border-b border-slate-700 flex justify-between items-center">
          <h3 className="text-xl font-bold text-white">Add event</h3>
          <Button type="button" size="icon" variant="ghost" onClick={handleCloseSidebar} className="text-slate-400 hover:text-white">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
          </Button>
        </div>

        <div className="p-6 flex-grow overflow-y-auto flex flex-col gap-5">
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Title</label>
            <input required type="text" value={eventTitle} onChange={(e) => setEventTitle(e.target.value)} placeholder="e.g., Team Meeting" className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none placeholder-slate-500 transition" />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Description</label>
            <input required type="text" value={eventDescription} onChange={(e) => setEventDescription(e.target.value)} placeholder="e.g., Discuss about the cam module" className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none placeholder-slate-500 transition" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-3 shadow-[0_20px_60px_-30px_rgba(99,102,241,0.6)] backdrop-blur-xl">
              <label className="block text-xs font-semibold text-indigo-300 mb-2 uppercase tracking-wide">From</label>
              <DatePicker
                selected={parseInputDate(fromDate)}
                onChange={(dateValue: Date | null) => setFromDate(dateValue ? formatDateToInput(dateValue) : '')}
                dateFormat="yyyy-MM-dd"
                placeholderText="YYYY-MM-DD"
                className="date-input w-full border border-white/10 rounded-2xl px-3 py-2.5 text-white bg-slate-900/60 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none transition mb-2 backdrop-blur-md"
                calendarClassName="app-date-picker-popover"
                popperClassName="app-date-picker-popper"
                popperPlacement="bottom-start"
                showPopperArrow={false}
                required
              />
              <input required type="time" value={fromTime} onChange={(e) => setFromTime(e.target.value)} className="time-input w-full border border-white/10 rounded-2xl px-3 py-2.5 text-white bg-slate-900/60 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none transition [color-scheme:dark] backdrop-blur-md" />
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-3 shadow-[0_20px_60px_-30px_rgba(236,72,153,0.45)] backdrop-blur-xl">
              <label className="block text-xs font-semibold text-indigo-300 mb-2 uppercase tracking-wide">To</label>
              <DatePicker
                selected={parseInputDate(toDate)}
                onChange={(dateValue: Date | null) => setToDate(dateValue ? formatDateToInput(dateValue) : '')}
                dateFormat="yyyy-MM-dd"
                placeholderText="YYYY-MM-DD"
                className="date-input w-full border border-white/10 rounded-2xl px-3 py-2.5 text-white bg-slate-900/60 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none transition mb-2 backdrop-blur-md"
                calendarClassName="app-date-picker-popover"
                popperClassName="app-date-picker-popper"
                popperPlacement="bottom-start"
                showPopperArrow={false}
                required
              />
              <input required type="time" value={toTime} onChange={(e) => setToTime(e.target.value)} className="time-input w-full border border-white/10 rounded-2xl px-3 py-2.5 text-white bg-slate-900/60 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none transition [color-scheme:dark] backdrop-blur-md" />
            </div>
          </div>

          {/* --- NEW: GOOGLE CALENDAR STYLE RECURRENCE DROPDOWN --- */}
          <div>
            <select 
              value={repeatOption} 
              onChange={(e) => setRepeatOption(e.target.value)} 
              className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none cursor-pointer [color-scheme:dark] text-sm"
            >
              <option value="NONE">Does not repeat</option>
              <option value="DAILY">Daily</option>
              <option value="WEEKLY">Weekly on {currentDayOfWeek}</option>
              <option value="WEEKDAYS">Every weekday (Monday to Friday)</option>
              <option value="MONTHLY">Monthly{currentDayOfMonth ? ` on day ${currentDayOfMonth}` : ''}</option>
              <option value="CUSTOM">Custom...</option>
            </select>

            {/* Custom Recurrence Panel */}
            {repeatOption === 'CUSTOM' && (
              <div className="mt-3 bg-slate-900/50 p-4 rounded-xl border border-slate-700 animate-[fadeIn_0.2s_ease-out]">
                <h4 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                  <span className="text-indigo-400">🔁</span> Custom recurrence
                </h4>
                
                <div className="mb-5 flex items-center gap-3">
                  <label className="text-sm text-slate-300 whitespace-nowrap">Repeat frequency:</label>
                  <select 
                    value={customRecurrenceType} 
                    onChange={(e) => setCustomRecurrenceType(e.target.value)} 
                    className="flex-grow border border-slate-600 rounded-lg px-3 py-1.5 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none text-sm"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly on {currentDayOfWeek}</option>
                    <option value="WEEKDAYS">Every weekday (Mon-Fri)</option>
                    <option value="MONTHLY">Monthly{currentDayOfMonth ? ` on day ${currentDayOfMonth}` : ''}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Ends</label>
                  <div className="space-y-3">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="radio" name="customEnds" value="NEVER" checked={customEnds === 'NEVER'} onChange={() => setCustomEnds('NEVER')} className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 focus:ring-indigo-500" />
                      <span className="text-sm text-slate-300">Never</span>
                    </label>
                    
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="radio" name="customEnds" value="ON_DATE" checked={customEnds === 'ON_DATE'} onChange={() => setCustomEnds('ON_DATE')} className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 focus:ring-indigo-500" />
                      <span className="text-sm text-slate-300 w-10">On</span>
                      <DatePicker
                        selected={parseInputDate(customEndDate)}
                        onChange={(dateValue: Date | null) => setCustomEndDate(dateValue ? formatDateToInput(dateValue) : '')}
                        dateFormat="yyyy-MM-dd"
                        placeholderText="YYYY-MM-DD"
                        disabled={customEnds !== 'ON_DATE'}
                        className="w-full border border-slate-600 rounded-lg px-3 py-1.5 text-white bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none disabled:opacity-50"
                        popperPlacement="bottom-start"
                      />
                    </label>

                    <label className="flex items-center gap-3 cursor-pointer">
                      <input type="radio" name="customEnds" value="AFTER_OCCURRENCES" checked={customEnds === 'AFTER_OCCURRENCES'} onChange={() => setCustomEnds('AFTER_OCCURRENCES')} className="w-4 h-4 text-indigo-600 bg-slate-800 border-slate-600 focus:ring-indigo-500" />
                      <span className="text-sm text-slate-300 w-10">After</span>
                      <input 
                        type="number" 
                        min="1" 
                        max="500" 
                        value={customOccurrences} 
                        onChange={(e) => setCustomOccurrences(parseInt(e.target.value) || 1)} 
                        disabled={customEnds !== 'AFTER_OCCURRENCES'}
                        className="w-20 border border-slate-600 rounded-lg px-3 py-1.5 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none text-sm disabled:opacity-50" 
                      />
                      <span className="text-sm text-slate-400">occurrences</span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Event Priority</label>
            <select value={eventPriority} onChange={(e) => setEventPriority(e.target.value)} className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none cursor-pointer [color-scheme:dark]">
              <option>High priority</option>
              <option>Mid priority</option>
              <option>No priority</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1.5 uppercase tracking-wide">Meeting Type</label>
            <select 
              value={meetingType} 
              onChange={handleMeetingTypeChange} 
              className="w-full border border-slate-600 rounded-lg px-4 py-2.5 text-white bg-slate-700/50 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none cursor-pointer [color-scheme:dark]"
            >
              <option value="PERSONAL" className="bg-slate-800 text-white">Personal Time Block</option>
              <option value="ONE_ON_ONE" className="bg-slate-800 text-white">1-on-1 Meeting</option>
              <option value="GROUP" className="bg-slate-800 text-white">Group Meeting</option>
            </select>
          </div>

          {meetingType === 'GROUP' && (
            <div className="bg-slate-700/30 p-4 rounded-xl border border-slate-600">
              <label className="flex items-center gap-3 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={isPrioritizationEnabled}
                  onChange={(e) => setIsPrioritizationEnabled(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-500 bg-slate-800 focus:ring-indigo-500 cursor-pointer"
                />
                <span className="text-sm font-semibold text-slate-300">Group meeting member prioritization</span>
              </label>

              {isPrioritizationEnabled && (
                <div className="mt-4 pt-4 border-t border-slate-600/60 animate-[fadeIn_0.2s_ease-out]">
                  <label className="block text-xs font-semibold text-amber-400 mb-2 uppercase tracking-wide">
                    Invite Mandatory Guests (by Email)
                  </label>
                  
                  <div className="flex gap-2 mb-3">
                    <input 
                      type="email" 
                      value={mandatoryGuestEmail} 
                      onChange={(e) => setMandatoryGuestEmail(e.target.value)} 
                      onKeyDown={(e) => { if (e.key === 'Enter') { handleAddMandatoryGuest(e); } }}
                      placeholder="vip@uom.lk" 
                      className="flex-grow border border-slate-600 rounded-lg px-3 py-2 text-white bg-slate-800 focus:ring-2 focus:ring-amber-500 focus:border-transparent focus:outline-none text-sm placeholder-slate-500 transition" 
                    />
                    <Button type="button" variant="solid" size="sm" onClick={handleAddMandatoryGuest}>
                      Add
                    </Button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {mandatoryGuests.map((email, index) => (
                      <span key={`mand-${index}`} className="bg-amber-500/20 text-amber-300 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-amber-500/30">
                        ⭐ {email}
                        <Button type="button" size="sm" variant="ghost" onClick={() => handleRemoveMandatoryGuest(email)} className="ml-1 min-h-0 px-1 py-0 font-black hover:text-red-400">
                          ✕
                        </Button>
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {meetingType !== 'PERSONAL' && (
            <div className="bg-slate-700/30 p-4 rounded-xl border border-slate-600">
              <label className="block text-xs font-semibold text-slate-400 mb-2 uppercase tracking-wide">Invite Guests (by Email)</label>

              {requestedUser && (
                <p className="text-xs text-indigo-300 mb-3">
                  Request target: <span className="font-semibold">{requestedUser.name}</span> ({requestedUser.email})
                </p>
              )}

              <div className="flex gap-2 mb-3">
                <input 
                  type="email" 
                  value={guestEmail} 
                  onChange={(e) => setGuestEmail(e.target.value)} 
                  onKeyDown={(e) => { if (e.key === 'Enter') { handleAddGuest(e); } }}
                  placeholder={meetingType === 'ONE_ON_ONE' && guests.length >= 1 ? "1-on-1 limit reached" : "friend@uom.lk"} 
                  disabled={meetingType === 'ONE_ON_ONE' && guests.length >= 1}
                  className="flex-grow border border-slate-600 rounded-lg px-3 py-2 text-white bg-slate-800 focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:outline-none text-sm placeholder-slate-500 transition disabled:opacity-50 disabled:cursor-not-allowed" 
                />
                <Button
                  type="button"
                  variant="solid"
                  size="sm"
                  onClick={handleAddGuest}
                  disabled={meetingType === 'ONE_ON_ONE' && guests.length >= 1}
                  className="font-bold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Add
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {guests.map((email, index) => (
                  <span key={index} className="bg-indigo-500/20 text-indigo-300 text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-indigo-500/30">
                    {email}
                    <Button type="button" size="sm" variant="ghost" onClick={() => handleRemoveGuest(email)} className="min-h-0 px-1 py-0 font-black hover:text-red-400">
                      ✕
                    </Button>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 pt-4 border-t border-slate-700">
            <Button type="submit" variant="solid" size="lg" className="w-full text-sm font-bold">
              + Save Event
            </Button>
          </div>
        </div>
      </form>

      {confirmReplace && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-slate-800 rounded-2xl p-8 max-w-md w-full shadow-2xl ring-1 ring-indigo-500/30 animate-[fadeIn_0.2s_ease-out]">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xl font-bold text-white flex items-center gap-3">
                <span className="text-2xl">🔄</span> Priority Conflict
              </h3>
              <Button type="button" size="icon" variant="ghost" onClick={() => setConfirmReplace(null)} className="text-slate-400 hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </Button>
            </div>

            <div className="mb-6 space-y-3">
              <div className="bg-slate-700/50 p-4 rounded-xl border border-slate-600">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Existing Event</p>
                <p className="text-white font-medium">{confirmReplace._conflictTitle}</p>
                <span className="inline-block mt-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">
                  {confirmReplace._conflictPriority} priority
                </span>
              </div>
              <div className="flex justify-center">
                <svg className="w-5 h-5 text-indigo-400" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 14l-7 7m0 0l-7-7m7 7V3" /></svg>
              </div>
              <div className="bg-indigo-500/10 p-4 rounded-xl border border-indigo-500/20">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-1">Your New Event</p>
                <p className="text-white font-medium">{confirmReplace.title}</p>
                <span className="inline-block mt-1.5 px-2.5 py-0.5 text-xs font-bold rounded-full bg-green-500/20 text-green-400 border border-green-500/30">
                  {confirmReplace._newPriority} priority
                </span>
              </div>
            </div>

            <p className="text-slate-300 text-sm mb-6 text-center">
              Your new event has higher priority and will <strong className="text-white">replace</strong> the existing one.
            </p>

            <div className="flex gap-3">
              <Button type="button" className="min-w-0 flex-1 text-sm font-bold" onClick={() => setConfirmReplace(null)}>
                Cancel
              </Button>
              <Button type="button" variant="solid" className="min-w-0 flex-1 text-sm font-bold" onClick={handleConfirmReplace}>
                Replace Event
              </Button>
            </div>
          </div>
        </div>
      )}

      {conflictError && (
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
                <Button type="button" size="icon" variant="ghost" onClick={() => setConflictError(null)} className="text-slate-500 hover:text-white">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
                </Button>
              </div>
              <h3 className="text-lg font-bold text-white mb-2">Scheduling Conflict</h3>
              <p className="text-slate-400 text-sm mb-5">This event couldn't be scheduled due to a conflict.</p>
              <div className="relative bg-white/5 rounded-2xl p-4 mb-6 border border-white/5">
                <div className="absolute -top-2.5 left-4 px-2 py-0.5 bg-slate-800 rounded-md">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-red-400">Details</span>
                </div>
                <p className="text-slate-200 text-sm leading-relaxed mt-1">{conflictError}</p>
              </div>
              <Button type="button" variant="solid" size="lg" className="w-full text-sm font-semibold active:scale-[0.98]" onClick={() => setConflictError(null)}>
                Got it
              </Button>

              {pendingAutoAdjustMeeting && (
                <Button
                  type="button"
                  className="mt-3 w-full text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-60"
                  onClick={handleAutoAdjustAndSchedule}
                  disabled={isAutoAdjusting}
                >
                  {isAutoAdjusting ? 'Auto-adjusting...' : 'Auto-adjust & Save Best Slot'}
                </Button>
              )}
            </div>
          </div>
        </div>
      )}

      {autoAdjustSummary && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center backdrop-blur-sm px-4">
          <div className="bg-slate-800 rounded-2xl p-6 max-w-xl w-full shadow-2xl ring-1 ring-indigo-500/30">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-white">Auto-adjust completed</h3>
              <Button type="button" size="icon" variant="ghost" onClick={() => setAutoAdjustSummary(null)} className="text-slate-400 hover:text-white">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
              </Button>
            </div>

            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 mb-4">
              <p className="text-xs font-semibold text-emerald-300 uppercase tracking-wide mb-1">Scheduled Best Slot</p>
              <p className="text-sm text-white font-medium">{formatSlotLabel(autoAdjustSummary.bestSlot?.startTime, autoAdjustSummary.bestSlot?.endTime)}</p>
            </div>

            <div className="mb-4">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Alternative Slots</p>
              {autoAdjustSummary.alternatives?.length === 0 ? (
                <p className="text-sm text-slate-400">No additional alternatives found in this window.</p>
              ) : (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {autoAdjustSummary.alternatives.map((slot, idx) => (
                    <div key={`alt-${idx}`} className="rounded-lg border border-slate-700 bg-slate-700/40 p-2.5 text-sm text-slate-200">
                      {formatSlotLabel(slot.startTime, slot.endTime)}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Affected Attendees</p>
              {autoAdjustSummary.impactedAttendees?.length === 0 ? (
                <p className="text-sm text-slate-400">No attendee conflicts were detected for the original slot.</p>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {autoAdjustSummary.impactedAttendees.map((person) => (
                    <div key={`imp-${person.userId}-${person.conflictEventId}`} className="rounded-lg border border-slate-700 bg-slate-700/40 p-2.5">
                      <p className="text-sm font-medium text-white">{person.name}</p>
                      <p className="text-xs text-slate-400 truncate">Conflict: {person.conflictEventTitle}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default Sidebar;