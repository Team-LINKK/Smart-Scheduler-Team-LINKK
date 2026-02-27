import { Insight, todayInsights } from "@/lib/schedule-data";
import { cn } from "@/lib/utils";
import { AlertTriangle, Brain, Lightbulb, TrendingUp, Zap } from "lucide-react";
import { useState } from "react";

const severityStyles = {
  info: "border-primary/30 bg-primary/5",
  warning: "border-warning/30 bg-warning/5",
  critical: "border-destructive/30 bg-destructive/5",
};

const typeIcons = {
  conflict: AlertTriangle,
  overrun: Zap,
  suggestion: Lightbulb,
  optimization: TrendingUp,
};

export function InsightPanel() {
  const [dismissed, setDismissed] = useState<Set<string>>(new Set());

  const visibleInsights = todayInsights.filter(i => !dismissed.has(i.id));

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-4">
        <Brain className="h-5 w-5 text-primary" />
        <h3 className="font-semibold text-sm tracking-wide uppercase text-muted-foreground">Smart Insights</h3>
        <span className="ml-auto text-xs font-mono text-primary">{visibleInsights.length} active</span>
      </div>

      {visibleInsights.map((insight, i) => (
        <InsightCard
          key={insight.id}
          insight={insight}
          style={{ animationDelay: `${i * 80}ms` }}
          onDismiss={() => setDismissed(prev => new Set(prev).add(insight.id))}
        />
      ))}

      {visibleInsights.length === 0 && (
        <div className="rounded-lg border border-border/40 bg-card/40 p-6 text-center">
          <p className="text-sm text-muted-foreground">All clear — no active insights.</p>
        </div>
      )}
    </div>
  );
}

function InsightCard({ insight, onDismiss, style }: { insight: Insight; onDismiss: () => void; style?: React.CSSProperties }) {
  const Icon = typeIcons[insight.type];

  return (
    <div
      className={cn("rounded-lg border p-3 animate-slide-in", severityStyles[insight.severity])}
      style={style}
    >
      <div className="flex items-start gap-2.5">
        <Icon className={cn(
          "h-4 w-4 mt-0.5 shrink-0",
          insight.severity === "critical" && "text-destructive",
          insight.severity === "warning" && "text-warning",
          insight.severity === "info" && "text-primary",
        )} />
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium mb-0.5">{insight.title}</h4>
          <p className="text-xs text-muted-foreground leading-relaxed">{insight.description}</p>
          <div className="flex items-center gap-2 mt-2">
            {insight.actionLabel && (
              <button className="text-xs font-medium text-primary hover:text-primary/80 transition-colors">
                {insight.actionLabel} →
              </button>
            )}
            <button onClick={onDismiss} className="text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto">
              Dismiss
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
