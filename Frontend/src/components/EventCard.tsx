import { ScheduleEvent, priorityConfig, categoryIcons, formatTime } from "@/lib/schedule-data";
import { cn } from "@/lib/utils";
import { AlertTriangle, Clock, MapPin, Users } from "lucide-react";

interface EventCardProps {
  event: ScheduleEvent;
  compact?: boolean;
}

export function EventCard({ event, compact = false }: EventCardProps) {
  const priority = priorityConfig[event.priority];
  const isConflict = event.status === "conflict";
  const isTentative = event.status === "tentative";
  const isDeadline = event.category === "deadline";

  return (
    <div
      className={cn(
        "group relative rounded-lg border p-3 transition-all duration-200 hover:border-primary/40",
        isConflict && "border-warning/50 glow-warning",
        isDeadline && "border-destructive/50",
        !isConflict && !isDeadline && "border-border/60 hover:bg-accent/40",
        "bg-card/80 backdrop-blur-sm animate-slide-in"
      )}
    >
      {isConflict && (
        <div className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-warning">
          <AlertTriangle className="h-3 w-3 text-warning-foreground" />
        </div>
      )}

      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-lg">{categoryIcons[event.category]}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4 className={cn("font-medium text-sm truncate", isTentative && "text-muted-foreground italic")}>
              {event.title}
            </h4>
            <span className={cn("inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium shrink-0", priority.className)}>
              {priority.label}
            </span>
          </div>

          {!compact && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatTime(event.startHour, event.startMinute)}
                {event.durationMinutes > 0 && ` · ${event.durationMinutes}min`}
              </span>
              {event.location && (
                <span className="flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {event.location}
                </span>
              )}
              {event.participants && (
                <span className="flex items-center gap-1">
                  <Users className="h-3 w-3" />
                  {event.participants.length}
                </span>
              )}
            </div>
          )}

          {event.adjustmentNote && (
            <p className="mt-1.5 text-xs text-warning/80 italic">⚠ {event.adjustmentNote}</p>
          )}
        </div>
      </div>
    </div>
  );
}
