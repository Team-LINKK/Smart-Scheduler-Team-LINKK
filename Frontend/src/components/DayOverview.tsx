import { getTodaySchedule, formatTime } from "@/lib/schedule-data";
import { EventCard } from "./EventCard";
import { Calendar, Clock, Target } from "lucide-react";

export function DayOverview() {
  const today = getTodaySchedule();
  const confirmedEvents = today.events.filter(e => e.status !== "cancelled");
  const conflicts = today.events.filter(e => e.status === "conflict");
  const focusTime = today.events
    .filter(e => e.category === "focus" && e.status === "confirmed")
    .reduce((sum, e) => sum + e.durationMinutes, 0);

  const now = new Date();
  const currentHour = now.getHours();
  const nextEvent = confirmedEvents.find(e => e.startHour > currentHour || (e.startHour === currentHour && e.startMinute > now.getMinutes()));

  return (
    <div className="space-y-4">
      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3">
        <Stat icon={<Calendar className="h-4 w-4" />} label="Events" value={confirmedEvents.length.toString()} />
        <Stat icon={<Target className="h-4 w-4" />} label="Focus" value={`${Math.round(focusTime / 60)}h`} accent />
        <Stat icon={<Clock className="h-4 w-4" />} label="Conflicts" value={conflicts.length.toString()} warning={conflicts.length > 0} />
      </div>

      {/* Next up */}
      {nextEvent && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3">
          <p className="text-[10px] uppercase tracking-widest text-primary font-semibold mb-1">Next Up</p>
          <p className="text-sm font-medium">{nextEvent.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5">{formatTime(nextEvent.startHour, nextEvent.startMinute)}</p>
        </div>
      )}

      {/* Event list */}
      <div className="space-y-2">
        <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold">Today's Agenda</h3>
        {confirmedEvents.map(event => (
          <EventCard key={event.id} event={event} />
        ))}
      </div>
    </div>
  );
}

function Stat({ icon, label, value, accent, warning }: { icon: React.ReactNode; label: string; value: string; accent?: boolean; warning?: boolean }) {
  return (
    <div className="rounded-lg border border-border/50 bg-card/60 p-3 text-center">
      <div className="flex justify-center mb-1 text-muted-foreground">{icon}</div>
      <p className={`text-xl font-bold ${warning ? "text-warning" : accent ? "text-primary" : "text-foreground"}`}>{value}</p>
      <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
    </div>
  );
}
