import * as React from 'react';
import { Settings, Plus, Edit2, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  format,
  addMonths,
  subMonths,
  isSameDay,
  isToday,
  getDate,
  getDaysInMonth,
  startOfMonth,
} from 'date-fns';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface Day {
  date: Date;
  isToday: boolean;
  isSelected: boolean;
}

interface GlassCalendarProps extends React.HTMLAttributes<HTMLDivElement> {
  selectedDate?: Date;
  onDateSelect?: (date: Date) => void;
  className?: string;
}

const ScrollbarHide = () => (
  <style>{`
    .scrollbar-hide::-webkit-scrollbar {
      display: none;
    }
    .scrollbar-hide {
      -ms-overflow-style: none;
      scrollbar-width: none;
    }
  `}</style>
);

export const GlassCalendar = React.forwardRef<HTMLDivElement, GlassCalendarProps>(
  ({ className, selectedDate: propSelectedDate, onDateSelect, ...props }, ref) => {
    const fallbackDate = propSelectedDate || new Date();
    const [currentMonth, setCurrentMonth] = React.useState(fallbackDate);
    const [selectedDate, setSelectedDate] = React.useState(fallbackDate);

    React.useEffect(() => {
      if (!propSelectedDate) return;
      setSelectedDate(propSelectedDate);
      setCurrentMonth(propSelectedDate);
    }, [propSelectedDate]);

    const monthDays = React.useMemo(() => {
      const start = startOfMonth(currentMonth);
      const totalDays = getDaysInMonth(currentMonth);
      const days: Day[] = [];

      for (let i = 0; i < totalDays; i += 1) {
        const date = new Date(start.getFullYear(), start.getMonth(), i + 1);
        days.push({
          date,
          isToday: isToday(date),
          isSelected: isSameDay(date, selectedDate),
        });
      }

      return days;
    }, [currentMonth, selectedDate]);

    const handleDateClick = (date: Date) => {
      setSelectedDate(date);
      onDateSelect?.(date);
    };

    return (
      <div
        ref={ref}
        className={cn(
          'w-full max-w-[360px] rounded-3xl p-5 shadow-2xl overflow-hidden',
          'bg-black/20 backdrop-blur-xl border border-white/10',
          'text-white font-sans',
          className
        )}
        {...props}
      >
        <ScrollbarHide />

        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1 rounded-lg bg-black/20 p-1">
            <Button type="button" variant="solid" size="sm" className="text-xs font-bold shadow-md">
              Weekly
            </Button>
            <Button type="button" variant="ghost" size="sm" className="text-xs font-semibold text-white/70 hover:text-white">
              Monthly
            </Button>
          </div>
          <Button type="button" size="icon" variant="ghost" className="text-white/70 hover:text-white">
            <Settings className="h-5 w-5" />
          </Button>
        </div>

        <div className="my-6 flex items-center justify-between">
          <motion.p
            key={format(currentMonth, 'MMMM')}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="text-4xl font-bold tracking-tight"
          >
            {format(currentMonth, 'MMMM')}
          </motion.p>
          <div className="flex items-center space-x-2">
            <Button type="button" size="icon" variant="ghost" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="text-white/70 hover:text-white">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button type="button" size="icon" variant="ghost" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="text-white/70 hover:text-white">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>
        </div>

        <div className="scrollbar-hide -mx-5 overflow-x-auto px-5">
          <div className="flex space-x-4">
            {monthDays.map((day) => (
              <div
                key={format(day.date, 'yyyy-MM-dd')}
                className="flex flex-shrink-0 flex-col items-center space-y-2"
              >
                <span className="text-xs font-bold text-white/50">
                  {format(day.date, 'E').charAt(0)}
                </span>
                <Button
                  type="button"
                  variant={day.isSelected ? 'solid' : 'ghost'}
                  size="sm"
                  onClick={() => handleDateClick(day.date)}
                  className={cn(
                    'relative h-8 w-8 p-0 text-sm font-semibold',
                    !day.isSelected && 'text-white hover:bg-white/10'
                  )}
                >
                  {day.isToday && !day.isSelected && (
                    <span className="absolute bottom-1 h-1 w-1 rounded-full bg-pink-400" />
                  )}
                  {getDate(day.date)}
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 h-px bg-white/20" />

        <div className="mt-4 flex items-center justify-between space-x-4">
          <Button type="button" variant="ghost" size="sm" className="gap-2 text-sm font-medium text-white/70 hover:text-white">
            <Edit2 className="h-4 w-4" />
            <span>Add a note...</span>
          </Button>
          <Button type="button" variant="solid" size="sm" className="gap-2 text-xs font-bold shadow-md">
            <Plus className="h-4 w-4" />
            <span>New Event</span>
          </Button>
        </div>
      </div>
    );
  }
);

GlassCalendar.displayName = 'GlassCalendar';
