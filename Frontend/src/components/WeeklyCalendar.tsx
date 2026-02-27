import { weekEvents, formatTime, priorityConfig, categoryIcons, ScheduleEvent } from "@/lib/schedule-data";
import { cn } from "@/lib/utils";
import { useState } from "react";

const HOUR_HEIGHT = 64;
const START_HOUR = 8;
const END_HOUR = 18;
const hours = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i);

const dayLabels = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WeeklyCalendar() {
  const [hoveredEvent, setHoveredEvent] = useState<string | null>(null);
  const today = new Date();

  return (
    <div className="rounded-xl border border-border/60 bg-card/40 backdrop-blur-sm overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-[56px_repeat(5,1fr)] border-b border-border/40">
        <div className="p-2" />
        {weekEvents.map((day) => {
          const isToday = day.date.toDateString() === today.toDateString();
          return (
            <div key={day.date.toISOString()} className={cn("p-3 text-center border-l border-border/30", isToday && "bg-primary/5")}>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-medium">
                {dayLabels[day.date.getDay()]}
              </p>
              <p className={cn(
                "text-lg font-semibold mt-0.5",
                isToday ? "text-primary" : "text-foreground"
              )}>
                {day.date.getDate()}
              </p>
              {isToday && <div className="mx-auto mt-1 h-1 w-1 rounded-full bg-primary" />}
            </div>
          );
        })}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-[56px_repeat(5,1fr)] relative" style={{ height: hours.length * HOUR_HEIGHT }}>
        {/* Time labels */}
        <div className="relative">
          {hours.map((hour) => (
            <div
              key={hour}
              className="absolute left-0 right-0 flex items-start justify-end pr-2 -translate-y-2"
              style={{ top: (hour - START_HOUR) * HOUR_HEIGHT }}
            >
              <span className="text-[10px] font-mono text-muted-foreground">{formatTime(hour, 0)}</span>
            </div>
          ))}
        </div>

        {/* Day columns */}
        {weekEvents.map((day) => {
          const isToday = day.date.toDateString() === today.toDateString();
          return (
            <div key={day.date.toISOString()} className={cn("relative border-l border-border/30", isToday && "bg-primary/[0.02]")}>
              {/* Hour lines */}
              {hours.map((hour) => (
                <div
                  key={hour}
                  className="absolute left-0 right-0 border-t border-border/20"
                  style={{ top: (hour - START_HOUR) * HOUR_HEIGHT }}
                />
              ))}

              {/* Events */}
              {day.events
                .filter(e => e.startHour >= START_HOUR && e.startHour < END_HOUR)
                .map((event) => (
                  <CalendarEvent
                    key={event.id}
                    event={event}
                    isHovered={hoveredEvent === event.id}
                    onHover={setHoveredEvent}
                  />
                ))}

              {/* Now indicator */}
              {isToday && <NowLine />}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function CalendarEvent({ event, isHovered, onHover }: { event: ScheduleEvent; isHovered: boolean; onHover: (id: string | null) => void }) {
  const top = (event.startHour - START_HOUR) * HOUR_HEIGHT + (event.startMinute / 60) * HOUR_HEIGHT;
  const height = Math.max((event.durationMinutes / 60) * HOUR_HEIGHT, 24);
  const priority = priorityConfig[event.priority];
  const isConflict = event.status === "conflict";

  return (
    <div
      className={cn(
        "absolute left-1 right-1 rounded-md border px-1.5 py-1 cursor-pointer transition-all duration-150 overflow-hidden",
        isConflict ? "border-warning/60 bg-warning/10" : "border-border/50 bg-secondary/80",
        isHovered && "scale-[1.02] z-10 shadow-lg",
        event.category === "deadline" && "border-destructive/60 bg-destructive/10"
      )}
      style={{ top, height }}
      onMouseEnter={() => onHover(event.id)}
      onMouseLeave={() => onHover(null)}
    >
      <div className="flex items-center gap-1">
        <span className="text-[10px]">{categoryIcons[event.category]}</span>
        <span className="text-[11px] font-medium truncate">{event.title}</span>
      </div>
      {height > 36 && (
        <p className="text-[10px] text-muted-foreground mt-0.5">
          {formatTime(event.startHour, event.startMinute)}
        </p>
      )}
    </div>
  );
}

function NowLine() {
  const now = new Date();
  const hour = now.getHours();
  const minute = now.getMinutes();
  const top = (hour - START_HOUR) * HOUR_HEIGHT + (minute / 60) * HOUR_HEIGHT;

  if (hour < START_HOUR || hour >= 18) return null;

  return (
    <div className="absolute left-0 right-0 z-20 pointer-events-none" style={{ top }}>
      <div className="flex items-center">
        <div className="h-2.5 w-2.5 rounded-full bg-destructive -ml-1 animate-pulse-glow" />
        <div className="flex-1 h-px bg-destructive/60" />
      </div>
    </div>
  );
}
