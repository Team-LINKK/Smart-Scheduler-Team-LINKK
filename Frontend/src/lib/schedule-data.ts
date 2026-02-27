export type Priority = "critical" | "high" | "medium" | "low";
export type EventStatus = "confirmed" | "tentative" | "conflict" | "adjusted" | "cancelled";

export interface ScheduleEvent {
  id: string;
  title: string;
  startHour: number; // 0-23
  startMinute: number;
  durationMinutes: number;
  priority: Priority;
  status: EventStatus;
  location?: string;
  participants?: string[];
  conflictWith?: string;
  adjustmentNote?: string;
  category: "meeting" | "focus" | "break" | "deadline" | "lecture";
}

export interface DaySchedule {
  date: Date;
  events: ScheduleEvent[];
}

export interface Insight {
  id: string;
  type: "conflict" | "overrun" | "suggestion" | "optimization";
  title: string;
  description: string;
  actionLabel?: string;
  relatedEventId?: string;
  severity: "info" | "warning" | "critical";
}

const today = new Date();
const getDay = (offset: number) => {
  const d = new Date(today);
  d.setDate(d.getDate() + offset);
  return d;
};

export const weekEvents: DaySchedule[] = [
  {
    date: getDay(-1),
    events: [
      { id: "e1", title: "Team Standup", startHour: 9, startMinute: 0, durationMinutes: 30, priority: "medium", status: "confirmed", category: "meeting", participants: ["Alex", "Sara", "Dev"] },
      { id: "e2", title: "Deep Work: Thesis Ch.3", startHour: 10, startMinute: 0, durationMinutes: 120, priority: "critical", status: "confirmed", category: "focus" },
      { id: "e3", title: "Lunch Break", startHour: 12, startMinute: 30, durationMinutes: 60, priority: "low", status: "confirmed", category: "break" },
      { id: "e4", title: "Client Review", startHour: 14, startMinute: 0, durationMinutes: 60, priority: "high", status: "confirmed", category: "meeting", participants: ["Client", "PM"] },
    ],
  },
  {
    date: getDay(0),
    events: [
      { id: "e5", title: "Morning Focus Block", startHour: 8, startMinute: 0, durationMinutes: 90, priority: "critical", status: "confirmed", category: "focus" },
      { id: "e6", title: "Sprint Planning", startHour: 10, startMinute: 0, durationMinutes: 60, priority: "high", status: "confirmed", category: "meeting", participants: ["Team A", "PM"], location: "Room 204" },
      { id: "e7", title: "1:1 with Advisor", startHour: 11, startMinute: 0, durationMinutes: 45, priority: "high", status: "conflict", category: "meeting", participants: ["Dr. Chen"], conflictWith: "e6", adjustmentNote: "Sprint Planning likely to overrun by 15min" },
      { id: "e8", title: "Lunch", startHour: 12, startMinute: 0, durationMinutes: 60, priority: "low", status: "confirmed", category: "break" },
      { id: "e9", title: "Research Paper Review", startHour: 13, startMinute: 30, durationMinutes: 90, priority: "medium", status: "confirmed", category: "focus" },
      { id: "e10", title: "Department Seminar", startHour: 15, startMinute: 30, durationMinutes: 60, priority: "medium", status: "tentative", category: "lecture", location: "Auditorium B" },
      { id: "e11", title: "Deadline: Grant Proposal", startHour: 17, startMinute: 0, durationMinutes: 0, priority: "critical", status: "confirmed", category: "deadline" },
    ],
  },
  {
    date: getDay(1),
    events: [
      { id: "e12", title: "Lab Session", startHour: 9, startMinute: 0, durationMinutes: 120, priority: "high", status: "confirmed", category: "lecture", location: "Lab 3" },
      { id: "e13", title: "Peer Review Session", startHour: 13, startMinute: 0, durationMinutes: 60, priority: "medium", status: "confirmed", category: "meeting", participants: ["Maya", "Jordan"] },
      { id: "e14", title: "Deep Work: Algorithm Design", startHour: 14, startMinute: 30, durationMinutes: 120, priority: "critical", status: "confirmed", category: "focus" },
    ],
  },
  {
    date: getDay(2),
    events: [
      { id: "e15", title: "Faculty Meeting", startHour: 10, startMinute: 0, durationMinutes: 90, priority: "high", status: "confirmed", category: "meeting", location: "Conference Hall" },
      { id: "e16", title: "Office Hours", startHour: 14, startMinute: 0, durationMinutes: 120, priority: "medium", status: "confirmed", category: "meeting" },
    ],
  },
  {
    date: getDay(3),
    events: [
      { id: "e17", title: "Thesis Defense Prep", startHour: 9, startMinute: 0, durationMinutes: 180, priority: "critical", status: "confirmed", category: "focus" },
      { id: "e18", title: "Mock Presentation", startHour: 14, startMinute: 0, durationMinutes: 60, priority: "high", status: "tentative", category: "meeting", participants: ["Committee"] },
    ],
  },
];

export const todayInsights: Insight[] = [
  {
    id: "i1",
    type: "conflict",
    title: "Scheduling Overlap Detected",
    description: "Sprint Planning (10:00) historically overruns by 15min, creating a conflict with your 1:1 with Dr. Chen at 11:00.",
    actionLabel: "Auto-adjust",
    relatedEventId: "e7",
    severity: "warning",
  },
  {
    id: "i2",
    type: "overrun",
    title: "Grant Deadline Today",
    description: "Grant Proposal is due at 5:00 PM. You have 2.5hrs of focused time available before the deadline.",
    relatedEventId: "e11",
    severity: "critical",
  },
  {
    id: "i3",
    type: "suggestion",
    title: "Optimize Focus Time",
    description: "Move Department Seminar (tentative) to tomorrow to gain an extra 60min focus block before your deadline.",
    actionLabel: "Reschedule",
    relatedEventId: "e10",
    severity: "info",
  },
  {
    id: "i4",
    type: "optimization",
    title: "Priority Score: 82/100",
    description: "Today's schedule is well-aligned with your stated goals. Critical tasks occupy 65% of available time.",
    severity: "info",
  },
];

export const priorityConfig: Record<Priority, { label: string; className: string }> = {
  critical: { label: "Critical", className: "bg-destructive/20 text-destructive border-destructive/30" },
  high: { label: "High", className: "bg-warning/15 text-warning border-warning/30" },
  medium: { label: "Medium", className: "bg-primary/15 text-primary border-primary/30" },
  low: { label: "Low", className: "bg-muted text-muted-foreground border-border" },
};

export const categoryIcons: Record<string, string> = {
  meeting: "👥",
  focus: "🎯",
  break: "☕",
  deadline: "⚡",
  lecture: "📚",
};

export function formatTime(hour: number, minute: number): string {
  const ampm = hour >= 12 ? "PM" : "AM";
  const h = hour % 12 || 12;
  const m = minute.toString().padStart(2, "0");
  return `${h}:${m} ${ampm}`;
}

export function getTodaySchedule(): DaySchedule {
  return weekEvents.find(d => d.date.toDateString() === today.toDateString()) || weekEvents[1];
}
