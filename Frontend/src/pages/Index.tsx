import { Header } from "@/components/Header";
import { DayOverview } from "@/components/DayOverview";
import { InsightPanel } from "@/components/InsightPanel";
import { WeeklyCalendar } from "@/components/WeeklyCalendar";
import { useState } from "react";
import { cn } from "@/lib/utils";

type View = "dashboard" | "calendar";

const Index = () => {
  const [view, setView] = useState<View>("dashboard");

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />

      {/* Tab Switcher */}
      <div className="px-6 pt-4">
        <div className="inline-flex rounded-lg border border-border/40 bg-card/40 p-1">
          {(["dashboard", "calendar"] as const).map(v => (
            <button
              key={v}
              onClick={() => setView(v)}
              className={cn(
                "rounded-md px-4 py-1.5 text-xs font-medium transition-all",
                view === v
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {v === "dashboard" ? "Dashboard" : "Week View"}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      <main className="flex-1 p-6">
        {view === "dashboard" ? (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 max-w-7xl mx-auto">
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold mb-1">Good {getGreeting()}</h2>
                <p className="text-sm text-muted-foreground">
                  You have {getEventCount()} events today. {getConflictMessage()}
                </p>
              </div>
              <DayOverview />
            </div>
            <aside className="space-y-6">
              <InsightPanel />
              <PriorityScore />
            </aside>
          </div>
        ) : (
          <div className="max-w-7xl mx-auto">
            <WeeklyCalendar />
          </div>
        )}
      </main>
    </div>
  );
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "morning";
  if (h < 17) return "afternoon";
  return "evening";
}

function getEventCount() { return 7; }
function getConflictMessage() { return "1 conflict needs your attention."; }

function PriorityScore() {
  return (
    <div className="rounded-xl border border-border/40 bg-card/40 p-4">
      <h3 className="text-xs uppercase tracking-widest text-muted-foreground font-semibold mb-3">Schedule Health</h3>
      <div className="flex items-center gap-4">
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90">
            <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3" className="stroke-muted" />
            <circle
              cx="18" cy="18" r="15.5" fill="none" strokeWidth="3"
              className="stroke-primary"
              strokeDasharray={`${82} ${100 - 82}`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-primary">82</span>
        </div>
        <div>
          <p className="text-sm font-medium">Good alignment</p>
          <p className="text-xs text-muted-foreground mt-0.5">Critical tasks: 65% of time</p>
          <p className="text-xs text-muted-foreground">Focus blocks: 2 protected</p>
        </div>
      </div>
    </div>
  );
}

export default Index;
